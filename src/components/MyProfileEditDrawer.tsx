import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Mail,
  Pencil,
  Phone,
  Shield,
  X,
} from 'lucide-react';
import {
  ORG_SCOPE_MAP,
  SystemRole,
  UserItem,
} from '../data/users';
import { SpinningUserOrb } from './SpinningUserOrb';
import { RankBadge, SystemRoleBadge } from './SystemRoleBadge';

export interface ProfileSaveResult {
  ok: boolean;
  errorMessage?: string;
}

interface MyProfileEditDrawerProps {
  isOpen: boolean;
  user: UserItem;
  currentSystemRole: SystemRole;
  avatarUrl: string;
  onSaveProfile: (patch: { phone: string; email: string }) => ProfileSaveResult;
  onClose: () => void;
  onSuccessToast?: (message: string) => void;
}

/** Auto-format digits into Korean phone number with hyphens (010-1234-5678 / 02-1234-5678) */
function formatKoreanPhoneInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.startsWith('02')) {
    if (digits.length <= 2) return digits;
    if (digits.length <= 5) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
    if (digits.length <= 9) {
      return `${digits.slice(0, 2)}-${digits.slice(2, 5)}-${digits.slice(5)}`;
    }
    return `${digits.slice(0, 2)}-${digits.slice(2, 6)}-${digits.slice(6, 10)}`;
  }
  if (digits.length <= 3) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7, 11)}`;
}

function validatePhone(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return '연락처를 입력해 주세요.';
  if (!/^0\d{1,2}-\d{3,4}-\d{4}$/.test(trimmed)) {
    return '올바른 연락처 형식이 아닙니다. (예: 010-1234-5678)';
  }
  return null;
}

function validateEmail(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return '이메일을 입력해 주세요.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return '올바른 이메일 형식을 입력해 주세요. (예: name@d-seeker.io)';
  }
  return null;
}

/** Standard password policy check: 8+ chars and at least 2 of letters/numbers/symbols */
function validateNewPassword(value: string): string | null {
  if (!value) return null;
  if (value.length < 8) {
    return '새 비밀번호는 8자 이상이어야 합니다.';
  }
  const hasLetter = /[A-Za-z]/.test(value);
  const hasNumber = /\d/.test(value);
  const hasSymbol = /[^A-Za-z0-9]/.test(value);
  const categories = [hasLetter, hasNumber, hasSymbol].filter(Boolean).length;
  if (categories < 2) {
    return '영문, 숫자, 특수문자 중 2가지 이상 조합해 주세요.';
  }
  return null;
}

export const MyProfileEditDrawer: React.FC<MyProfileEditDrawerProps> = ({
  isOpen,
  user,
  currentSystemRole,
  avatarUrl,
  onSaveProfile,
  onClose,
  onSuccessToast,
}) => {
  // Editable personal info fields
  const [phone, setPhone] = useState(user.phone);
  const [email, setEmail] = useState(user.email);
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Collapsible password section (collapsed by default)
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);

  // Unsaved changes confirmation dialog
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);

  // Reset form state whenever drawer opens
  useEffect(() => {
    if (!isOpen) return;
    setPhone(user.phone);
    setEmail(user.email);
    setPhoneTouched(false);
    setEmailTouched(false);
    setSaveError(null);
    setPasswordOpen(false);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowCurrentPw(false);
    setShowNewPw(false);
    setShowConfirmPw(false);
    setPasswordNotice(null);
    setShowDiscardConfirm(false);
  }, [isOpen, user.phone, user.email]);

  const phoneError = validatePhone(phone);
  const emailError = validateEmail(email);

  const hasProfileChanges =
    phone.trim() !== user.phone.trim() || email.trim() !== user.email.trim();
  const hasPasswordDraft = Boolean(
    currentPassword || newPassword || confirmPassword
  );
  const hasUnsavedChanges = hasProfileChanges || hasPasswordDraft;

  const canSaveProfile =
    hasProfileChanges && phoneError === null && emailError === null;

  // Real-time password validation
  const newPasswordPolicyError = validateNewPassword(newPassword);
  const passwordMismatch =
    confirmPassword.length > 0 && newPassword !== confirmPassword;
  const passwordMatched =
    confirmPassword.length > 0 &&
    newPassword.length > 0 &&
    newPassword === confirmPassword &&
    newPasswordPolicyError === null;
  const canSubmitPassword = Boolean(
    currentPassword.trim().length > 0 &&
      newPassword.length > 0 &&
      newPasswordPolicyError === null &&
      confirmPassword === newPassword
  );

  // Resolve read-only viewing scopes (primary + +N with full hover list)
  const resolvedScopes = useMemo(() => {
    const labels = (user.viewScopes ?? [])
      .map((id) => ORG_SCOPE_MAP[id]?.label)
      .filter((label): label is string => Boolean(label));
    if (labels.length === 0) {
      return {
        primary: `${user.department} 기본`,
        extraCount: 0,
        allLabels: [`${user.department} 기본`],
      };
    }
    return {
      primary: labels[0],
      extraCount: Math.max(0, labels.length - 1),
      allLabels: labels,
    };
  }, [user.viewScopes, user.department]);

  const requestClose = () => {
    if (hasUnsavedChanges) {
      setShowDiscardConfirm(true);
      return;
    }
    onClose();
  };

  // ESC key closes discard dialog first, otherwise triggers requestClose
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (showDiscardConfirm) {
        setShowDiscardConfirm(false);
        return;
      }
      requestClose();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, showDiscardConfirm, hasUnsavedChanges]);

  const handleSave = () => {
    setPhoneTouched(true);
    setEmailTouched(true);
    if (!canSaveProfile) return;

    const result = onSaveProfile({
      phone: phone.trim(),
      email: email.trim(),
    });
    if (!result.ok) {
      setSaveError(
        result.errorMessage ?? '정보 저장 중 오류가 발생했습니다. 다시 시도해 주세요.'
      );
      return;
    }
    setSaveError(null);
    onSuccessToast?.('내 정보가 저장되었습니다.');
    onClose();
  };

  const handlePasswordChangeAttempt = () => {
    if (!canSubmitPassword) return;
    // Security policy: NEVER store passwords in localStorage or mock state.
    // Clear sensitive inputs immediately and clearly report backend integration requirement.
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowCurrentPw(false);
    setShowNewPw(false);
    setShowConfirmPw(false);
    setPasswordNotice(
      '비밀번호 형식 및 일치 여부 검증을 통과했습니다. 실제 비밀번호 변경은 인증 서버(백엔드 API) 연동 후 적용되며, 입력한 비밀번호는 브라우저에 저장되지 않습니다.'
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="my-profile-edit-drawer-backdrop"
          data-ui-chrome
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={requestClose}
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed inset-0 z-[220] ds-modal-scrim flex justify-end"
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="내 정보 수정"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] h-[100dvh] ds-modal-shell border-l border-ds-ink/16 shadow-2xl flex flex-col text-ds-ink overflow-hidden"
          >
            {/* Sticky Header */}
            <div className="px-5 py-4 border-b border-ds-ink/10 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl ds-accent-badge flex items-center justify-center shrink-0">
                  <Pencil className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-[15px] font-bold text-ds-ink truncate">
                    내 정보 수정
                  </h2>
                  <p className="text-[11px] text-ds-ink/55 truncate">
                    본인 계정의 연락처·이메일 및 비밀번호 설정
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={requestClose}
                aria-label="내 정보 수정 닫기"
                className="w-8 h-8 rounded-xl bg-ds-ink/8 hover:bg-ds-ink/16 flex items-center justify-center text-ds-ink/75 hover:text-ds-ink transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div
              data-scroll-area
              className="flex-1 min-h-0 overflow-y-auto mr-scroll px-5 py-4 space-y-5"
            >
              {/* ==================== SECTION 1: 기본 정보 (읽기 전용) ==================== */}
              <section aria-label="기본 정보" className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-ds-ink/75">
                    기본 정보
                  </h3>
                  <span className="text-[10.5px] text-ds-ink/48">읽기 전용</span>
                </div>

                {/* Profile Identity Summary (reuses SpinningUserOrb + RankBadge + SystemRoleBadge) */}
                <div className="flex items-center gap-3.5 py-2">
                  <div className="shrink-0 overflow-visible pt-1">
                    <SpinningUserOrb
                      rank={user.rank}
                      roleCrest={currentSystemRole}
                      size={48}
                      avatarUrl={avatarUrl}
                      userName={user.name}
                      showFloorGlow={false}
                      spinDurationSec={6.2}
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-display text-[15px] font-bold text-ds-ink">
                        {user.name}
                      </span>
                      <RankBadge rank={user.rank} size="xs" />
                      <SystemRoleBadge role={currentSystemRole} size="xs" />
                    </div>
                    <div className="text-xs text-ds-ink/60 truncate">
                      {user.department} · {user.team}
                    </div>
                  </div>
                </div>

                {/* Read-Only Metadata Grid */}
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs pt-2 border-t border-ds-ink/8">
                  <div>
                    <dt className="text-[11px] text-ds-ink/50">사번</dt>
                    <dd className="font-medium text-ds-ink tabular-nums mt-0.5">
                      {user.employeeNo}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-ds-ink/50">이름</dt>
                    <dd className="font-medium text-ds-ink mt-0.5">
                      {user.name}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-ds-ink/50">본부</dt>
                    <dd className="font-medium text-ds-ink mt-0.5">
                      {user.department}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-ds-ink/50">부서</dt>
                    <dd className="font-medium text-ds-ink mt-0.5">
                      {user.team}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-ds-ink/50">직급</dt>
                    <dd className="mt-1">
                      <RankBadge rank={user.rank} size="xs" />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-ds-ink/50">시스템 권한</dt>
                    <dd className="mt-1">
                      <SystemRoleBadge role={currentSystemRole} size="xs" />
                    </dd>
                  </div>
                  <div className="col-span-2 pt-0.5">
                    <dt className="text-[11px] text-ds-ink/50">열람 범위</dt>
                    <dd className="mt-1 flex items-center gap-1.5 flex-wrap">
                      <span
                        title={resolvedScopes.allLabels.join(', ')}
                        className="group relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-ds-ink/[0.07] border border-ds-ink/12 text-[11.5px] font-medium text-ds-ink cursor-default"
                      >
                        <Shield className="w-3 h-3 ds-accent-icon shrink-0" />
                        <span>{resolvedScopes.primary}</span>
                        {resolvedScopes.extraCount > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full ds-accent-badge text-[10px] font-bold tabular-nums">
                            +{resolvedScopes.extraCount}
                          </span>
                        )}
                        {resolvedScopes.allLabels.length > 1 && (
                          <span
                            role="tooltip"
                            className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-0 bottom-full mb-1.5 z-30 w-max max-w-[300px] rounded-xl ds-modal-shell border border-ds-border shadow-xl px-3 py-2 text-[11px] text-ds-ink leading-relaxed"
                          >
                            <span className="block text-[10px] font-semibold text-ds-ink/55 mb-1">
                              전체 열람 범위 ({resolvedScopes.allLabels.length})
                            </span>
                            {resolvedScopes.allLabels.join(', ')}
                          </span>
                        )}
                      </span>
                    </dd>
                  </div>
                </dl>

                <p className="text-[10.5px] text-ds-ink/48 leading-relaxed">
                  직급, 시스템 권한, 열람 범위는 관리자 정책에 따라 직접 변경할 수 없습니다.
                </p>
              </section>

              <div className="h-px bg-ds-ink/10" />

              {/* ==================== SECTION 2: 개인정보 수정 ==================== */}
              <section aria-label="개인정보 수정" className="space-y-3.5">
                <h3 className="text-xs font-semibold text-ds-ink/75">
                  개인정보 수정
                </h3>

                {/* 연락처 */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="my-profile-phone"
                    className="flex items-center gap-1.5 text-xs font-medium text-ds-ink/85"
                  >
                    <Phone className="w-3.5 h-3.5 text-ds-ink/55" />
                    <span>연락처</span>
                  </label>
                  <input
                    id="my-profile-phone"
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={(e) => {
                      setPhone(formatKoreanPhoneInput(e.target.value));
                      setPhoneTouched(true);
                      if (saveError) setSaveError(null);
                    }}
                    onBlur={() => setPhoneTouched(true)}
                    placeholder="010-0000-0000"
                    className={`w-full rounded-xl ds-input px-3.5 py-2.5 text-xs text-ds-ink placeholder:text-ds-ink/40 focus:outline-none tabular-nums ${
                      phoneTouched && phoneError
                        ? 'border-status-danger-border ring-1 ring-status-danger'
                        : ''
                    }`}
                  />
                  {phoneTouched && phoneError && (
                    <p className="text-[11px] text-status-danger-text">
                      {phoneError}
                    </p>
                  )}
                </div>

                {/* 이메일 */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="my-profile-email"
                    className="flex items-center gap-1.5 text-xs font-medium text-ds-ink/85"
                  >
                    <Mail className="w-3.5 h-3.5 text-ds-ink/55" />
                    <span>이메일</span>
                  </label>
                  <input
                    id="my-profile-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setEmailTouched(true);
                      if (saveError) setSaveError(null);
                    }}
                    onBlur={() => setEmailTouched(true)}
                    placeholder="name@d-seeker.io"
                    className={`w-full rounded-xl ds-input px-3.5 py-2.5 text-xs text-ds-ink placeholder:text-ds-ink/40 focus:outline-none ${
                      emailTouched && emailError
                        ? 'border-status-danger-border ring-1 ring-status-danger'
                        : ''
                    }`}
                  />
                  {emailTouched && emailError && (
                    <p className="text-[11px] text-status-danger-text">
                      {emailError}
                    </p>
                  )}
                </div>

                {saveError && (
                  <div
                    role="alert"
                    className="rounded-xl ds-badge-danger px-3 py-2 text-[11.5px] flex items-start gap-2"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{saveError}</span>
                  </div>
                )}
              </section>

              <div className="h-px bg-ds-ink/10" />

              {/* ==================== SECTION 3: 비밀번호 변경 (접힘 기본) ==================== */}
              <section aria-label="비밀번호 변경" className="space-y-3">
                <button
                  type="button"
                  onClick={() => setPasswordOpen((prev) => !prev)}
                  aria-expanded={passwordOpen}
                  className="w-full flex items-center justify-between gap-2 py-1 text-left cursor-pointer group"
                >
                  <span className="flex items-center gap-2 text-xs font-semibold text-ds-ink/80 group-hover:text-ds-ink">
                    <KeyRound className="w-3.5 h-3.5 ds-accent-icon" />
                    <span>비밀번호 변경</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-ds-ink/55 transition-transform duration-200 ${
                      passwordOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {passwordOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-3 pt-1">
                        {/* 현재 비밀번호 */}
                        <div className="space-y-1">
                          <label
                            htmlFor="my-profile-current-pw"
                            className="block text-[11.5px] font-medium text-ds-ink/78"
                          >
                            현재 비밀번호
                          </label>
                          <div className="relative">
                            <input
                              id="my-profile-current-pw"
                              type={showCurrentPw ? 'text' : 'password'}
                              autoComplete="current-password"
                              value={currentPassword}
                              onChange={(e) => {
                                setCurrentPassword(e.target.value);
                                if (passwordNotice) setPasswordNotice(null);
                              }}
                              placeholder="현재 비밀번호 입력"
                              className="w-full rounded-xl ds-input pl-3.5 pr-9 py-2 text-xs text-ds-ink placeholder:text-ds-ink/40 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => setShowCurrentPw((p) => !p)}
                              aria-label={
                                showCurrentPw
                                  ? '현재 비밀번호 숨기기'
                                  : '현재 비밀번호 표시'
                              }
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ds-ink/50 hover:text-ds-ink cursor-pointer"
                            >
                              {showCurrentPw ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* 새 비밀번호 */}
                        <div className="space-y-1">
                          <label
                            htmlFor="my-profile-new-pw"
                            className="block text-[11.5px] font-medium text-ds-ink/78"
                          >
                            새 비밀번호
                          </label>
                          <div className="relative">
                            <input
                              id="my-profile-new-pw"
                              type={showNewPw ? 'text' : 'password'}
                              autoComplete="new-password"
                              value={newPassword}
                              onChange={(e) => {
                                setNewPassword(e.target.value);
                                if (passwordNotice) setPasswordNotice(null);
                              }}
                              placeholder="8자 이상, 영문·숫자·특수문자 중 2종 이상"
                              className={`w-full rounded-xl ds-input pl-3.5 pr-9 py-2 text-xs text-ds-ink placeholder:text-ds-ink/40 focus:outline-none ${
                                newPasswordPolicyError
                                  ? 'border-status-danger-border ring-1 ring-status-danger'
                                  : ''
                              }`}
                            />
                            <button
                              type="button"
                              onClick={() => setShowNewPw((p) => !p)}
                              aria-label={
                                showNewPw
                                  ? '새 비밀번호 숨기기'
                                  : '새 비밀번호 표시'
                              }
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ds-ink/50 hover:text-ds-ink cursor-pointer"
                            >
                              {showNewPw ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                          {newPasswordPolicyError && (
                            <p className="text-[11px] text-status-danger-text">
                              {newPasswordPolicyError}
                            </p>
                          )}
                        </div>

                        {/* 새 비밀번호 확인 */}
                        <div className="space-y-1">
                          <label
                            htmlFor="my-profile-confirm-pw"
                            className="block text-[11.5px] font-medium text-ds-ink/78"
                          >
                            새 비밀번호 확인
                          </label>
                          <div className="relative">
                            <input
                              id="my-profile-confirm-pw"
                              type={showConfirmPw ? 'text' : 'password'}
                              autoComplete="new-password"
                              value={confirmPassword}
                              onChange={(e) => {
                                setConfirmPassword(e.target.value);
                                if (passwordNotice) setPasswordNotice(null);
                              }}
                              placeholder="새 비밀번호를 한 번 더 입력"
                              className={`w-full rounded-xl ds-input pl-3.5 pr-9 py-2 text-xs text-ds-ink placeholder:text-ds-ink/40 focus:outline-none ${
                                passwordMismatch
                                  ? 'border-status-danger-border ring-1 ring-status-danger'
                                  : ''
                              }`}
                            />
                            <button
                              type="button"
                              onClick={() => setShowConfirmPw((p) => !p)}
                              aria-label={
                                showConfirmPw
                                  ? '새 비밀번호 확인 숨기기'
                                  : '새 비밀번호 확인 표시'
                              }
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ds-ink/50 hover:text-ds-ink cursor-pointer"
                            >
                              {showConfirmPw ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                          {passwordMismatch && (
                            <p className="text-[11px] text-status-danger-text">
                              새 비밀번호가 일치하지 않습니다.
                            </p>
                          )}
                          {passwordMatched && (
                            <p className="text-[11px] text-status-success-text inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>새 비밀번호가 일치합니다.</span>
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className="text-[10.5px] text-ds-ink/48">
                            인증 서버 연동 시 실제 반영됩니다.
                          </span>
                          <button
                            type="button"
                            disabled={!canSubmitPassword}
                            onClick={handlePasswordChangeAttempt}
                            className="px-3.5 py-1.5 rounded-xl bg-ds-ink/10 hover:bg-ds-ink/18 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-ds-ink transition-colors cursor-pointer shrink-0"
                          >
                            비밀번호 변경
                          </button>
                        </div>

                        {passwordNotice && (
                          <div
                            role="status"
                            aria-live="polite"
                            className="rounded-xl ds-badge-warning px-3 py-2 text-[11px] flex items-start gap-2 leading-relaxed"
                          >
                            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>{passwordNotice}</span>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </section>
            </div>

            {/* Sticky Footer: Cancel / Save */}
            <div className="px-5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-ds-ink/10 flex items-center justify-end gap-2 shrink-0 bg-ds-ink/[0.02]">
              <button
                type="button"
                onClick={requestClose}
                className="px-4 py-2 rounded-xl bg-ds-ink/10 hover:bg-ds-ink/18 text-xs font-semibold text-ds-ink/85 transition-colors cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                disabled={!canSaveProfile}
                onClick={handleSave}
                className="px-5 py-2 rounded-xl ds-btn-accent disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold shadow-sm cursor-pointer"
              >
                저장
              </button>
            </div>
          </motion.aside>

          {/* Unsaved Changes Confirmation Dialog */}
          <AnimatePresence>
            {showDiscardConfirm && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDiscardConfirm(false);
                }}
                className="fixed inset-0 z-[240] ds-modal-scrim flex items-center justify-center p-4"
              >
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-label="저장하지 않은 변경 사항 확인"
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-[360px] rounded-2xl ds-modal-shell border border-ds-border shadow-2xl p-5 text-ds-ink space-y-4"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="w-9 h-9 rounded-xl ds-badge-warning flex items-center justify-center shrink-0">
                      <AlertTriangle className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-ds-ink">
                        저장하지 않은 변경 사항이 있습니다
                      </h3>
                      <p className="text-xs text-ds-ink/68 mt-1 leading-relaxed">
                        저장하지 않고 닫으면 입력한 내용이 사라집니다. 계속하시겠습니까?
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowDiscardConfirm(false)}
                      className="px-3.5 py-2 rounded-xl bg-ds-ink/10 hover:bg-ds-ink/18 text-xs font-semibold text-ds-ink cursor-pointer"
                    >
                      계속 편집
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowDiscardConfirm(false);
                        onClose();
                      }}
                      className="px-4 py-2 rounded-xl ds-btn-danger-solid text-xs font-semibold cursor-pointer"
                    >
                      저장 안 함
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
