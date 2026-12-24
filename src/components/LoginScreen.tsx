import React, { useId, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { LOGIN_SCENE_IMAGE } from '../types/bedroom';
import { alpha, FOUNDATION_COLORS } from '../styles/designSystem';

interface LoginScreenProps {
  onLogin: (userId: string) => void;
  backdropSrc?: string;
}

const SAVED_ID_KEY = 'dseeker_saved_user_id';
const C = FOUNDATION_COLORS;

export const DSeekerOrbLogo: React.FC<{ className?: string }> = ({
  className = 'w-8 h-8 shrink-0 overflow-visible',
}) => {
  const uid = useId();
  const sphereId = `dseekerSphere-${uid}`;
  const glowId = `dseekerGlow-${uid}`;
  const ringId = `dseekerRing-${uid}`;

  return (
    <svg
      viewBox="0 0 64 56"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={sphereId} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor={C.sky[300]} />
          <stop offset="34%" stopColor={C.blue[500]} />
          <stop offset="72%" stopColor={C.violet[600]} />
          <stop offset="100%" stopColor={C.navy[800]} />
        </radialGradient>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={C.violet[500]} stopOpacity="0.65" />
          <stop offset="100%" stopColor={C.blue[500]} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={ringId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={C.sky[300]} stopOpacity="0.95" />
          <stop offset="48%" stopColor={C.white} stopOpacity="0.95" />
          <stop offset="100%" stopColor={C.violet[300]} stopOpacity="0.88" />
        </linearGradient>
      </defs>

      <circle cx="32" cy="28" r="26" fill={`url(#${glowId})`} />
      <ellipse
        cx="32"
        cy="28"
        rx="26"
        ry="9"
        transform="rotate(-24 32 28)"
        fill="none"
        stroke={alpha(C.sky[300], 0.35)}
        strokeWidth="1.5"
      />
      <circle cx="32" cy="28" r="17.5" fill={`url(#${sphereId})`} />
      <ellipse
        cx="26"
        cy="21"
        rx="6.5"
        ry="3.8"
        transform="rotate(-26 26 21)"
        fill={alpha(C.white, 0.45)}
      />
      <circle
        cx="32"
        cy="28"
        r="17"
        fill="none"
        stroke={alpha(C.white, 0.32)}
        strokeWidth="1"
      />
      <path
        d="M 8 38 C 14 45 48 33 56 18"
        fill="none"
        stroke={`url(#${ringId})`}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <circle cx="48.5" cy="24.5" r="3.4" fill={C.white} opacity="0.45" />
      <circle cx="48.5" cy="24.5" r="1.7" fill={C.white} />
    </svg>
  );
};

const MicrosoftWindowIcon: React.FC = () => (
  <svg
    viewBox="0 0 16 16"
    className="w-3.5 h-3.5 shrink-0"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M0.5 2.4L6.8 1.5V7.5H0.5V2.4Z" />
    <path d="M7.6 1.4L15.5 0.3V7.5H7.6V1.4Z" />
    <path d="M0.5 8.3H6.8V14.4L0.5 13.5V8.3Z" />
    <path d="M7.6 8.3H15.5V15.6L7.6 14.5V8.3Z" />
  </svg>
);

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLogin,
  backdropSrc,
}) => {
  const [userId, setUserId] = useState<string>(() => {
    try {
      return window.localStorage.getItem(SAVED_ID_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [rememberId, setRememberId] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [resetEmail, setResetEmail] = useState<string>('');
  const [resetSent, setResetSent] = useState<boolean>(false);

  const persistIdPreference = (idValue: string) => {
    try {
      if (rememberId && idValue.trim()) {
        window.localStorage.setItem(SAVED_ID_KEY, idValue.trim());
      } else if (!rememberId) {
        window.localStorage.removeItem(SAVED_ID_KEY);
      }
    } catch {
      // Ignore storage quota / iframe restrictions
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    const resolvedId = userId.trim() || 'admin';
    persistIdPreference(resolvedId);
    window.setTimeout(() => {
      onLogin(resolvedId);
    }, 120);
  };

  const handleSsoLogin = () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    window.setTimeout(() => {
      onLogin('sso-user');
    }, 120);
  };

  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    setResetSent(true);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{
        opacity: 0,
        transition: { duration: 0.68, delay: 0.12, ease: [0.22, 1, 0.36, 1] },
      }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[90] h-[100dvh] flex items-center justify-center overflow-hidden select-none bg-ds-base"
    >
      {/* Full-Bleed Pulled-Back Wide Room Background — Dollies Forward on Login */}
      <motion.img
        src={backdropSrc || LOGIN_SCENE_IMAGE}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        initial={{ scale: 1.17, y: '-5%' }}
        animate={{ scale: isSubmitting ? 1.22 : 1.12, y: '-5%' }}
        exit={{ scale: 1.34, y: '-5%' }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 w-full h-full object-cover object-center will-change-transform"
        style={{
          transformOrigin: '50% 50%',
          filter: 'brightness(0.98) contrast(1.03) saturate(1.02)',
        }}
        draggable={false}
      />
      {/* Gentle Vignette — Keeps Corridor Luminous While Preserving Login Text Contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(ellipse 78% 78% at 50% 48%, ${alpha(C.black, 0.08)} 0%, ${alpha(C.black, 0.22)} 100%)`,
        }}
      />

      {/* Centered Crystal-Clear Diamond Frosted Glass Container */}
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 14 }}
        animate={
          isSubmitting
            ? { opacity: 0.45, scale: 1.08, y: -4 }
            : { opacity: 1, scale: 1, y: 0 }
        }
        exit={{
          opacity: 0,
          scale: 1.22,
          y: -12,
          transition: { duration: 0.44, ease: [0.22, 1, 0.36, 1] },
        }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex items-center justify-center w-[90vw] max-w-[390px] sm:max-w-none sm:w-[min(780px,92vw)] sm:h-[min(680px,84dvh)]"
      >
        {/* Grounded Floor Cast Shadow directly beneath the floating login diamond */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 -translate-x-1/2 top-[calc(100%+8px)] w-[260px] sm:w-[460px] h-[36px] sm:h-[42px] pointer-events-none"
        >
          <div
            className="w-full h-full rounded-full"
            style={{
              background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(C.black, 0.7)} 0%, ${alpha(C.black, 0.34)} 52%, transparent 100%)`,
              filter: 'blur(13px)',
            }}
          />
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[52%] h-[16px] rounded-full"
            style={{
              background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(C.black, 0.84)} 0%, ${alpha(C.black, 0.36)} 62%, transparent 100%)`,
              filter: 'blur(6px)',
            }}
          />
        </div>

        {/* Desktop/Tablet Crystal Frosted Diamond Glass Pane */}
        <div
          aria-hidden="true"
          className="hidden sm:block absolute inset-0 pointer-events-none"
          style={{
            clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
            background: alpha(C.white, 0.05),
            backdropFilter: 'blur(var(--fd-blur-sm)) saturate(94%)',
            WebkitBackdropFilter: 'blur(var(--fd-blur-sm)) saturate(94%)',
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(ellipse 65% 38% at 50% 14%, ${alpha(C.white, 0.08)} 0%, transparent 72%)`,
            }}
          />
        </div>

        {/* Crisp Hairline Refractive Diamond Border (SVG Overlay) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="hidden sm:block absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <linearGradient
              id="diamondRimStroke"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor={alpha(C.white, 0.72)} />
              <stop offset="50%" stopColor={alpha(C.white, 0.36)} />
              <stop offset="100%" stopColor={alpha(C.white, 0.64)} />
            </linearGradient>
          </defs>
          <polygon
            points="50,0.25 99.75,50 50,99.75 0.25,50"
            fill="none"
            stroke="url(#diamondRimStroke)"
            strokeWidth="1.15"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* Mobile Fallback Crystal Glass Card */}
        <div
          aria-hidden="true"
          className="sm:hidden absolute inset-0 rounded-3xl pointer-events-none"
          style={{
            background: alpha(C.white, 0.05),
            backdropFilter: 'blur(var(--fd-blur-sm)) saturate(94%)',
            WebkitBackdropFilter: 'blur(var(--fd-blur-sm)) saturate(94%)',
            border: `1px solid ${alpha(C.white, 0.42)}`,
            boxShadow: 'var(--fd-shadow-lg)',
          }}
        />

        {/* Inner Centered Form Column */}
        <div className="relative z-10 w-full max-w-[318px] px-5 sm:px-0 py-9 sm:py-0 text-white">
          {/* Brand Header: Glowing D-Seeker Orb + Wordmark + Subtitle */}
          <div className="flex flex-col items-center text-center mb-6">
            <div className="flex items-center justify-center gap-2">
              <DSeekerOrbLogo />
              <h1
                className="font-display text-[28px] font-semibold tracking-tight text-white leading-none"
                style={{ textShadow: `0 2px 14px ${alpha(C.navy[900], 0.45)}` }}
              >
                D-Seeker
              </h1>
            </div>
            <p
              className="mt-2 text-[12px] font-medium text-white/90 tracking-wide"
              style={{ textShadow: `0 1px 8px ${alpha(C.navy[900], 0.45)}` }}
            >
              통합 업무 지원 플랫폼
            </p>
          </div>

          <AnimatePresence mode="wait">
            {mode === 'login' ? (
              <motion.form
                key="login-form"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleSubmit}
                className="flex flex-col gap-3"
              >
                {/* User ID Input */}
                <label className="ds-input relative flex items-center h-[44px] rounded-md px-3.5 gap-2.5 focus-within:border-ds-accent">
                  <User className="w-[16px] h-[16px] text-ds-ink/75 shrink-0 stroke-[1.75]" />
                  <input
                    type="text"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    placeholder="아이디를 입력하세요"
                    aria-label="아이디"
                    autoComplete="username"
                    className="w-full bg-transparent text-[13px] text-ds-ink placeholder:text-ds-ink/55 focus:outline-none"
                  />
                </label>

                {/* Password Input with Visibility Toggle */}
                <label className="ds-input relative flex items-center h-[44px] rounded-md px-3.5 gap-2.5 focus-within:border-ds-accent">
                  <Lock className="w-[16px] h-[16px] text-ds-ink/75 shrink-0 stroke-[1.75]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="비밀번호를 입력하세요"
                    aria-label="비밀번호"
                    autoComplete="current-password"
                    className="w-full bg-transparent text-[13px] text-ds-ink placeholder:text-ds-ink/55 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 표시'}
                    className="text-ds-ink/70 hover:text-ds-ink transition-colors cursor-pointer shrink-0 p-1"
                  >
                    {showPassword ? (
                      <Eye className="w-[16px] h-[16px] stroke-[1.75]" />
                    ) : (
                      <EyeOff className="w-[16px] h-[16px] stroke-[1.75]" />
                    )}
                  </button>
                </label>

                {/* Save ID Checkbox + Forgot Password Link */}
                <div className="flex items-center justify-between pt-0.5 pb-1 px-0.5 text-[12px]">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={rememberId}
                    onClick={() => setRememberId((prev) => !prev)}
                    className="flex items-center gap-2 text-white/95 hover:text-white transition-colors cursor-pointer"
                  >
                    <span
                      className={`w-[16px] h-[16px] rounded-xs flex items-center justify-center transition-colors ${
                        rememberId
                          ? 'ds-btn-accent shadow-sm'
                          : 'ds-surface-deep border-white/40 text-transparent'
                      }`}
                    >
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                    <span
                      style={{ textShadow: `0 1px 6px ${alpha(C.black, 0.42)}` }}
                    >
                      아이디 저장
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(userId);
                      setResetSent(false);
                      setMode('forgot');
                    }}
                    className="text-white/90 hover:text-white transition-colors cursor-pointer"
                    style={{ textShadow: `0 1px 6px ${alpha(C.black, 0.42)}` }}
                  >
                    비밀번호 찾기
                  </button>
                </div>

                {/* Primary Solid Login Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="ds-btn-solid w-full h-[44px] rounded-md text-[14px] font-semibold transition-all active:scale-[0.99] disabled:opacity-70 cursor-pointer shadow-lg"
                >
                  {isSubmitting ? '로그인 중...' : '로그인'}
                </button>

                {/* Subtle Divider */}
                <div className="flex items-center justify-center my-0.5">
                  <span
                    className="text-[11px] text-white/85"
                    style={{ textShadow: `0 1px 6px ${alpha(C.black, 0.45)}` }}
                  >
                    또는
                  </span>
                </div>

                {/* SSO Button */}
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleSsoLogin}
                  className="ds-surface-card w-full h-[42px] rounded-md text-[12.5px] font-medium text-ds-ink flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-70 cursor-pointer shadow-md"
                >
                  <MicrosoftWindowIcon />
                  <span>사내 계정으로 로그인 (SSO)</span>
                </button>
              </motion.form>
            ) : (
              /* Inline Forgot Password Flow */
              <motion.form
                key="forgot-form"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleResetSubmit}
                className="flex flex-col gap-3.5"
              >
                <div className="text-center">
                  <h2 className="font-display text-sm font-semibold text-white">
                    비밀번호 재설정
                  </h2>
                  <p className="text-[11.5px] text-white/85 mt-1">
                    가입된 사내 아이디 또는 이메일을 입력해 주세요.
                  </p>
                </div>

                {resetSent ? (
                  <div className="ds-surface-card rounded-md px-4 py-3.5 text-center text-xs text-ds-ink/90 leading-relaxed">
                    입력하신 계정(<strong>{resetEmail}</strong>)으로 비밀번호
                    재설정 안내 메일이 발송되었습니다.
                  </div>
                ) : (
                  <>
                    <label className="ds-input relative flex items-center h-[44px] rounded-md px-3.5 gap-2.5 focus-within:border-ds-accent">
                      <Mail className="w-[16px] h-[16px] text-ds-ink/75 shrink-0 stroke-[1.75]" />
                      <input
                        type="text"
                        required
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        placeholder="사내 아이디 또는 이메일 입력"
                        className="w-full bg-transparent text-[13px] text-ds-ink placeholder:text-ds-ink/55 focus:outline-none"
                      />
                    </label>
                    <button
                      type="submit"
                      className="ds-btn-solid w-full h-[44px] rounded-md text-[13.5px] font-semibold cursor-pointer transition-all"
                    >
                      재설정 링크 받기
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="ds-surface-card w-full py-2.5 rounded-md text-xs font-medium text-ds-ink/90 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>로그인 화면으로 돌아가기</span>
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
};
