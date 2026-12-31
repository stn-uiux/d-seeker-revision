import {
  DocumentDeleteRequestRecord,
  DocumentDeleteRequestStatus,
} from '../types/bedroom';

export const ALREADY_PROCESSED_MESSAGE = '이미 처리된 요청입니다.';
export const DELETE_REQUESTS_SYNC_CHANNEL = 'dseeker_delete_requests_sync_v1';

export type DeleteRequestActionType = 'approve' | 'reject' | 'cancel';

export type DeleteRequestActionResult =
  | {
      ok: true;
      action: DeleteRequestActionType;
      nextRequests: DocumentDeleteRequestRecord[];
      updatedRecord: DocumentDeleteRequestRecord;
    }
  | {
      ok: false;
      action: DeleteRequestActionType;
      reason: 'already_processed' | 'not_found' | 'unauthorized' | 'invalid_reason';
      message: string;
      latestRequests: DocumentDeleteRequestRecord[];
      currentRecord?: DocumentDeleteRequestRecord;
    };

export interface DeleteRequestStorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function getDefaultStorage(): DeleteRequestStorageAdapter | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore storage access errors (private mode / SSR / test)
  }
  return null;
}

/**
 * Synchronously reads the latest authoritative delete request list from storage,
 * falling back to the in-memory list when storage has no persisted array yet.
 */
export function readLatestDeleteRequests(
  fallback: DocumentDeleteRequestRecord[],
  storageKey: string,
  storage: DeleteRequestStorageAdapter | null = getDefaultStorage()
): DocumentDeleteRequestRecord[] {
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(storageKey);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as DocumentDeleteRequestRecord[];
    }
  } catch {
    // Ignore malformed JSON and fall back safely
  }
  return fallback;
}

export function writeLatestDeleteRequests(
  requests: DocumentDeleteRequestRecord[],
  storageKey: string,
  storage: DeleteRequestStorageAdapter | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(storageKey, JSON.stringify(requests));
  } catch {
    // Ignore quota/private-mode storage errors
  }
}

export interface TransitionDeleteRequestParams {
  action: DeleteRequestActionType;
  requestId: string;
  currentRequests: DocumentDeleteRequestRecord[];
  storageKey: string;
  actorId: string;
  actorName: string;
  canApprove: boolean;
  processedAt: string;
  rejectReason?: string;
  storage?: DeleteRequestStorageAdapter | null;
}

/**
 * Atomically validates the latest persisted request status right before applying
 * approve / reject / cancel. Only `pending` requests may transition; any request
 * already transitioned by another tab or concurrent actor is rejected without
 * overwriting the first-completed result.
 */
export function transitionDeleteRequest(
  params: TransitionDeleteRequestParams
): DeleteRequestActionResult {
  const {
    action,
    requestId,
    currentRequests,
    storageKey,
    actorId,
    actorName,
    canApprove,
    processedAt,
    rejectReason,
    storage = getDefaultStorage(),
  } = params;

  const latestRequests = readLatestDeleteRequests(
    currentRequests,
    storageKey,
    storage
  );
  const target = latestRequests.find((r) => r.id === requestId);

  if (!target) {
    return {
      ok: false,
      action,
      reason: 'not_found',
      message: ALREADY_PROCESSED_MESSAGE,
      latestRequests,
    };
  }

  // First-completed wins: block any state transition once no longer `pending`
  if (target.status !== 'pending') {
    return {
      ok: false,
      action,
      reason: 'already_processed',
      message: ALREADY_PROCESSED_MESSAGE,
      latestRequests,
      currentRecord: target,
    };
  }

  if (action === 'cancel') {
    if (target.requestedById !== actorId) {
      return {
        ok: false,
        action,
        reason: 'unauthorized',
        message: '본인이 등록한 삭제 요청만 취소할 수 있습니다.',
        latestRequests,
        currentRecord: target,
      };
    }
  } else {
    if (!canApprove) {
      return {
        ok: false,
        action,
        reason: 'unauthorized',
        message: '삭제 요청 승인·반려 권한이 없습니다.',
        latestRequests,
        currentRecord: target,
      };
    }
    if (action === 'reject' && !(rejectReason ?? '').trim()) {
      return {
        ok: false,
        action,
        reason: 'invalid_reason',
        message: '반려 사유를 입력해 주세요.',
        latestRequests,
        currentRecord: target,
      };
    }
  }

  const nextStatus: DocumentDeleteRequestStatus =
    action === 'approve'
      ? 'approved'
      : action === 'reject'
        ? 'rejected'
        : 'cancelled';

  const trimmedRejectReason =
    action === 'reject' ? (rejectReason ?? '').trim() : undefined;

  const updatedRecord: DocumentDeleteRequestRecord = {
    ...target,
    status: nextStatus,
    ...(trimmedRejectReason ? { rejectReason: trimmedRejectReason } : {}),
    processedAt,
    processedBy: actorName,
    processedById: actorId,
  };

  const nextRequests = latestRequests.map((r) =>
    r.id === requestId ? updatedRecord : r
  );

  writeLatestDeleteRequests(nextRequests, storageKey, storage);

  return {
    ok: true,
    action,
    nextRequests,
    updatedRecord,
  };
}
