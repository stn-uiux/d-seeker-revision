import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ChatHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface AccessibleDocPayload {
  id: string;
  title: string;
  author: string;
  content: string;
  docType: string;
  date: string;
  minPermission: number;
}

interface ChatRequestBody {
  messages?: ChatHistoryMessage[];
  permissionLevel?: number;
  permissionRole?: string;
  permissionColor?: string;
  accessibleDocs?: AccessibleDocPayload[];
  lockedDocCount?: number;
  attachedDocId?: string | null;
  roomSummary?: string;
}

const chatResponseSchema = {
  type: Type.OBJECT,
  properties: {
    reply: {
      type: Type.STRING,
      description:
        '자연스럽고 명료한 한국어 답변. 근거 문서의 내용을 인용해 설명하며, 열람 권한 밖의 문서 내용은 추측하지 않습니다.',
    },
    citations: {
      type: Type.ARRAY,
      description:
        '답변에 실제로 근거로 참조한 문서 목록. 제공된 열람 가능 문서의 id와 일치해야 합니다.',
      items: {
        type: Type.OBJECT,
        properties: {
          docId: {
            type: Type.STRING,
            description: '참조한 문서의 id (예: doc-1)',
          },
          excerpt: {
            type: Type.STRING,
            description: '해당 문서에서 근거로 삼은 핵심 한 줄 요약',
          },
        },
        required: ['docId', 'excerpt'],
      },
    },
  },
  required: ['reply', 'citations'],
};

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));

  app.post('/api/chat', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          error:
            '서버에 GEMINI_API_KEY가 설정되어 있지 않습니다. 환경 변수를 확인해 주세요.',
        });
        return;
      }

      const body = (req.body ?? {}) as ChatRequestBody;
      const rawMessages = Array.isArray(body.messages) ? body.messages : [];
      const sanitizedMessages = rawMessages
        .filter(
          (m): m is ChatHistoryMessage =>
            Boolean(m) &&
            (m.role === 'user' || m.role === 'assistant') &&
            typeof m.content === 'string' &&
            m.content.trim().length > 0
        )
        .slice(-16);

      if (sanitizedMessages.length === 0) {
        res.status(400).json({ error: '질문 메시지를 입력해 주세요.' });
        return;
      }

      const permissionLevel = Math.min(
        7,
        Math.max(1, Number(body.permissionLevel) || 1)
      );
      const permissionRole =
        typeof body.permissionRole === 'string'
          ? body.permissionRole.slice(0, 40)
          : `Lv.${permissionLevel}`;
      const permissionColor =
        typeof body.permissionColor === 'string'
          ? body.permissionColor.slice(0, 20)
          : '';

      const accessibleDocs = Array.isArray(body.accessibleDocs)
        ? body.accessibleDocs
            .filter(
              (d): d is AccessibleDocPayload =>
                Boolean(d) &&
                typeof d.id === 'string' &&
                typeof d.title === 'string' &&
                typeof d.content === 'string' &&
                Number(d.minPermission) <= permissionLevel
            )
            .slice(0, 30)
        : [];

      const lockedDocCount = Math.max(0, Number(body.lockedDocCount) || 0);
      const attachedDoc = body.attachedDocId
        ? accessibleDocs.find((d) => d.id === body.attachedDocId) ?? null
        : null;
      const roomSummary =
        typeof body.roomSummary === 'string'
          ? body.roomSummary.slice(0, 400)
          : '';

      const docsContext =
        accessibleDocs.length > 0
          ? accessibleDocs
              .map(
                (d) =>
                  `- [id: ${d.id}] 제목: "${d.title}" | 유형: ${d.docType} | 작성자: ${d.author} | 등록일: ${d.date} | 필요권한: Lv.${d.minPermission}\n  내용: ${d.content}`
              )
              .join('\n')
          : '현재 권한으로 열람 가능한 문서가 없습니다.';

      const systemInstruction = [
        '당신은 스마트 공간 아카이브의 출처 기반 AI 챗봇입니다.',
        `현재 사용자의 권한 등급은 ${permissionRole} (${permissionColor}, Lv.${permissionLevel})입니다.`,
        `이 권한으로 열람 가능한 문서는 총 ${accessibleDocs.length}건이며, 상위 권한이 필요해 잠겨 있는 문서는 ${lockedDocCount}건입니다.`,
        '',
        '[열람 가능 문서 목록]',
        docsContext,
        attachedDoc
          ? `\n[사용자가 직접 첨부/지정한 문서]\n- [id: ${attachedDoc.id}] ${attachedDoc.title} (${attachedDoc.docType}): ${attachedDoc.content}`
          : '',
        roomSummary ? `\n[현재 스마트 공간 상태]\n${roomSummary}` : '',
        '',
        '[답변 원칙]',
        '1. 항상 정중하고 간결한 한국어로 답변하세요.',
        '2. 문서 관련 질문에는 반드시 위의 [열람 가능 문서 목록]에 근거해 답변하고, 참조한 문서의 id를 citations 배열에 빠짐없이 포함하세요.',
        '3. 현재 권한으로 열람할 수 없는 상위 문서 내용에 대해 질문받으면, 권한 제한 안내(설정에서 권한 등급을 상향하면 열람 가능)를 명확히 전달하고 내용을 지어내지 마세요.',
        '4. 일반 인사나 공간 제어 관련 질문에는 친절히 답하되, 문서 근거가 없는 경우 citations는 빈 배열로 두세요.',
        '5. citations의 docId는 반드시 [열람 가능 문서 목록]에 존재하는 id만 사용하세요.',
      ]
        .filter(Boolean)
        .join('\n');

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const contents = sanitizedMessages.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content.trim().slice(0, 4000) }],
      }));

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: chatResponseSchema,
        },
      });

      const rawText = response.text?.trim() ?? '';
      let parsedReply = rawText;
      let parsedCitations: Array<{ docId: string; excerpt: string }> = [];

      try {
        const json = JSON.parse(rawText) as {
          reply?: string;
          citations?: Array<{ docId?: string; excerpt?: string }>;
        };
        if (typeof json.reply === 'string' && json.reply.trim()) {
          parsedReply = json.reply.trim();
        }
        if (Array.isArray(json.citations)) {
          const validIds = new Set(accessibleDocs.map((d) => d.id));
          parsedCitations = json.citations
            .filter(
              (c): c is { docId: string; excerpt: string } =>
                Boolean(c) &&
                typeof c.docId === 'string' &&
                validIds.has(c.docId)
            )
            .map((c) => ({
              docId: c.docId,
              excerpt:
                typeof c.excerpt === 'string' ? c.excerpt.slice(0, 160) : '',
            }));
        }
      } catch {
        // If model returned plain text, return it cleanly without failing
      }

      // Deduplicate citations by docId
      const seen = new Set<string>();
      const uniqueCitations = parsedCitations.filter((c) => {
        if (seen.has(c.docId)) return false;
        seen.add(c.docId);
        return true;
      });

      res.json({
        reply: parsedReply || '답변을 생성하지 못했습니다. 다시 질문해 주세요.',
        citations: uniqueCitations,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'AI 응답 생성 중 오류가 발생했습니다.';
      res.status(502).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
