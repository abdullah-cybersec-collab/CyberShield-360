import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import QRCode from 'qrcode';
import {
  CheckCircle2,
  Database,
  KeyRound,
  Languages,
  MailCheck,
  Moon,
  Palette,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { generateTotpSecret, verifyTotpCode } from '../../lib/cryptoClient';
import { THEMES } from '../../lib/themes';
import { EASE_OUT_EXPO } from '../MotionPrimitives';
import type {
  ColorMode,
  CryptoStatus,
  Language,
  SecurityEventItem,
  ThemeKey,
  UserProfileDecrypted,
} from '../../types';

interface SecurityCenterViewProps {
  profile: UserProfileDecrypted | null;
  isSignedIn?: boolean;
  emailVerified?: boolean;
  authEmail?: string;
  onRequireAuth?: () => void;
  onSendVerificationEmail?: () => Promise<void>;
  onRefreshVerification?: () => Promise<boolean>;
  onSendRecoveryEmail?: () => Promise<void>;
  cryptoStatus: CryptoStatus | null;
  securityEvents: SecurityEventItem[];
  themeKey: ThemeKey;
  colorMode: ColorMode;
  language: Language;
  particlesEnabled: boolean;
  cursorFxEnabled: boolean;
  animationsEnabled: boolean;
  onThemeChange: (theme: ThemeKey) => Promise<void>;
  onToggleColorMode: () => void;
  onToggleLanguage: () => void;
  onToggleParticles: () => void;
  onToggleCursorFx: () => void;
  onToggleAnimations: () => void;
  onUpdateIdentity: (username: string, email: string) => Promise<void>;
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
  onSpeakText?: (id: string, text: string) => void;
  speakingId?: string | null;
}

const EVENT_LABELS: Record<SecurityEventItem['eventType'], string> = {
  sign_in: 'Signed in',
  vault_write: 'Encrypted vault updated',
  vault_decrypt: 'Vault decrypted',
  profile_update: 'Encrypted profile updated',
  security_audit: 'Security check verified',
};

export function SecurityCenterView({
  profile,
  isSignedIn = Boolean(profile),
  emailVerified = false,
  authEmail = '',
  onRequireAuth,
  onSendVerificationEmail,
  onRefreshVerification,
  onSendRecoveryEmail,
  cryptoStatus,
  securityEvents,
  themeKey,
  colorMode,
  language,
  particlesEnabled,
  cursorFxEnabled,
  animationsEnabled,
  onThemeChange,
  onToggleColorMode,
  onToggleLanguage,
  onToggleParticles,
  onToggleCursorFx,
  onToggleAnimations,
  onUpdateIdentity,
  onNotify,
  onSpeakText,
  speakingId,
}: SecurityCenterViewProps) {
  const [editUsername, setEditUsername] = useState(profile?.username || '');
  const [editEmail, setEditEmail] = useState(profile?.email || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [sendingVerify, setSendingVerify] = useState(false);
  const [refreshingVerify, setRefreshingVerify] = useState(false);
  const [sendingRecovery, setSendingRecovery] = useState(false);

  // Authenticator App TOTP setup tester
  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [totpCode, setTotpCode] = useState('');
  const [totpVerified, setTotpVerified] = useState(false);

  const isUr = language === 'ur';

  useEffect(() => {
    setEditUsername(profile?.username || '');
    setEditEmail(profile?.email || '');
  }, [profile?.username, profile?.email]);

  useEffect(() => {
    if (!totpSecret) {
      setQrDataUrl('');
      return;
    }
    const uri = `otpauth://totp/CyberShield%20360:${encodeURIComponent(
      profile?.email || 'security@cybershield360.app'
    )}?secret=${totpSecret}&issuer=CyberShield%20360&algorithm=SHA1&digits=6&period=30`;
    QRCode.toDataURL(uri, { width: 168, margin: 1 })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [totpSecret, profile?.email]);

  const handleSaveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUsername.trim() || !editEmail.trim()) {
      onNotify('Username and email cannot be empty.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await onUpdateIdentity(editUsername.trim(), editEmail.trim());
    } finally {
      setSavingProfile(false);
    }
  };

  const handleVerifyTotp = async () => {
    if (!totpSecret) return;
    const valid = await verifyTotpCode(totpSecret, totpCode.trim());
    if (valid) {
      setTotpVerified(true);
      onNotify('Authenticator TOTP code verified successfully.');
    } else {
      onNotify('Code did not match. Check your authenticator clock and try again.', 'error');
    }
  };

  const protections = [
    ['Firebase Auth cross-browser account sync', isSignedIn],
    ['Email verification active for account recovery', isSignedIn && emailVerified],
    ['Username & email encrypted with AES-256-GCM in Firestore', isSignedIn],
    ['Vault passwords encrypted with AES-256-GCM + AAD', isSignedIn],
    ['HKDF-SHA256 per-user key derivation', isSignedIn],
    ['Authenticator TOTP check verified', totpVerified],
  ] as const;

  const activeCount = protections.filter((p) => p[1]).length;
  const safeguardsSpeech = `Security Center status: ${activeCount} of ${protections.length} protections active. ${protections
    .filter((p) => p[1])
    .map((p) => p[0])
    .join('. ')}.`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="surface-panel rounded-3xl p-6 border-emerald-500/20 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider accent-sec-text">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                {isUr ? 'اکاؤنٹ تحفظ' : 'Account Protection'}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {isUr ? 'سیکیورٹی سینٹر' : 'Security Center'}
            </h1>
          </div>

          {onSpeakText && (
            <button
              type="button"
              onClick={() => onSpeakText('security-summary', safeguardsSpeech)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              {speakingId === 'security-summary' ? (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-rose-500" />
                  <span>{isUr ? 'روکیں' : 'Stop'}</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 accent-sec-text" />
                  <span>{isUr ? 'حالت سنیں' : 'Read Status'}</span>
                </>
              )}
            </button>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: activeCount / protections.length }}
              transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
              className="h-full w-full origin-left bg-emerald-500"
            />
          </div>
          <span className="text-xs font-semibold text-slate-900 dark:text-white font-mono tabular-nums whitespace-nowrap">
            {activeCount}/{protections.length} protections active
          </span>
        </div>

        {cryptoStatus && !cryptoStatus.keyConfigured && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
            <strong>Publish Note:</strong> The server is currently using an in-memory preview key.
            Before publishing, add{' '}
            <code className="font-mono text-slate-900 dark:text-white">AES_MASTER_KEY</code> in AI
            Studio Secrets so encrypted records decrypt consistently across server restarts.
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Encrypted Database Profile */}
        <div className="surface-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Database className="w-4 h-4 accent-sec-text" />
              <span>Encrypted Database Identity</span>
            </h2>
            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              AES-256-GCM
            </span>
          </div>

          {profile ? (
            <>
              <form onSubmit={handleSaveIdentity} className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Stored Username (Encrypted in Firestore)
                  </label>
                  <input
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Stored Email (Encrypted in Firestore)
                  </label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-4 py-2 rounded-xl accent-btn font-semibold transition-colors disabled:opacity-60"
                >
                  {savingProfile ? 'Re-encrypting...' : 'Update & Re-Encrypt Profile'}
                </button>
              </form>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 text-[11px] font-mono space-y-1.5">
                <div className="text-slate-600 dark:text-slate-400">
                  Firestore Document:{' '}
                  <span className="text-slate-900 dark:text-slate-200">/users/{profile.uid}</span>
                </div>
                <div className="text-slate-600 dark:text-slate-400 break-all">
                  usernameCiphertext:{' '}
                  <span className="text-cyan-700 dark:text-cyan-300">
                    {profile.rawEncrypted.usernameCiphertext}
                  </span>
                </div>
                <div className="text-slate-600 dark:text-slate-400 break-all">
                  emailCiphertext:{' '}
                  <span className="text-cyan-700 dark:text-cyan-300">
                    {profile.rawEncrypted.emailCiphertext}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                {isUr
                  ? 'کلاؤڈ فائر اسٹور میں اپنا یوزرنیم، ای میل اور پاس ورڈ AES-256-GCM سے انکرپٹ اور سنک کرنے کے لیے سائن ان کریں۔'
                  : 'Sign in or create an account to encrypt your identity and vault records in Cloud Firestore using per-user HKDF + AES-256-GCM keys.'}
              </p>
              {onRequireAuth && (
                <button
                  type="button"
                  onClick={onRequireAuth}
                  className="px-4 py-2.5 rounded-xl accent-btn text-xs font-semibold"
                >
                  {isUr ? 'سائن ان / نیا اکاؤنٹ' : 'Sign In / Create Account'}
                </button>
              )}
            </div>
          )}
          {/* Account Recovery Through Email Verification */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                <MailCheck className="w-4 h-4 accent-sec-text shrink-0" />
                <span>
                  {isUr
                    ? 'ای میل تصدیق کے ذریعے اکاؤنٹ ریکوری'
                    : 'Account Recovery via Email Verification'}
                </span>
              </div>
              {isSignedIn && (
                <span
                  className={`text-[11px] font-bold ${
                    emailVerified
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {emailVerified
                    ? isUr
                      ? 'ای میل تصدیق شدہ'
                      : 'Verified'
                    : isUr
                      ? 'تصدیق درکار'
                      : 'Verification Pending'}
                </span>
              )}
            </div>

            {isSignedIn ? (
              <>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  {emailVerified
                    ? isUr
                      ? `آپ کا ریکوری ای میل (${authEmail}) تصدیق شدہ ہے۔ اگر آپ کبھی پاس ورڈ بھول جائیں تو کسی بھی براؤزر سے اکاؤنٹ بحال کر سکتے ہیں۔`
                      : `Your recovery email (${authEmail}) is verified. You can reset your password and recover your account from any browser.`
                    : isUr
                      ? `اکاؤنٹ ریکوری فعال کرنے کے لیے ${authEmail} پر بھیجے گئے تصدیقی لنک کی توثیق کریں۔`
                      : `Verify ${authEmail} to enable full email-based account recovery across browsers.`}
                </p>
                <div className="flex flex-wrap gap-2">
                  {!emailVerified && onSendVerificationEmail && (
                    <button
                      type="button"
                      disabled={sendingVerify}
                      onClick={async () => {
                        setSendingVerify(true);
                        try {
                          await onSendVerificationEmail();
                        } catch {
                          onNotify('Please wait a moment before requesting another link.', 'error');
                        } finally {
                          setSendingVerify(false);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg accent-btn text-xs font-semibold disabled:opacity-60"
                    >
                      {sendingVerify
                        ? isUr
                          ? 'بھیجا جا رہا ہے...'
                          : 'Sending...'
                        : isUr
                          ? 'تصدیقی ای میل بھیجیں'
                          : 'Send Verification Email'}
                    </button>
                  )}
                  {!emailVerified && onRefreshVerification && (
                    <button
                      type="button"
                      disabled={refreshingVerify}
                      onClick={async () => {
                        setRefreshingVerify(true);
                        try {
                          await onRefreshVerification();
                        } finally {
                          setRefreshingVerify(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 disabled:opacity-60"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>{isUr ? 'حالت چیک کریں' : 'Refresh Status'}</span>
                    </button>
                  )}
                  {onSendRecoveryEmail && (
                    <button
                      type="button"
                      disabled={sendingRecovery}
                      onClick={async () => {
                        setSendingRecovery(true);
                        try {
                          await onSendRecoveryEmail();
                          onNotify(
                            isUr
                              ? `پاس ورڈ ریکوری لنک ${authEmail} پر بھیج دیا گیا۔`
                              : `Password recovery verification link sent to ${authEmail}.`
                          );
                        } catch {
                          onNotify(
                            'Enable Email/Password sign-in in Firebase Console to send password recovery links.',
                            'error'
                          );
                        } finally {
                          setSendingRecovery(false);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 disabled:opacity-60"
                    >
                      {sendingRecovery
                        ? isUr
                          ? 'بھیجا جا رہا ہے...'
                          : 'Sending...'
                        : isUr
                          ? 'ریکوری لنک ٹیسٹ کریں'
                          : 'Send Recovery Email'}
                    </button>
                  )}
                </div>
              </>
            ) : (
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                {isUr
                  ? 'لاگ ان اسکرین پر "Forgot password?" سے آپ اپنے ای میل یا @username کے ذریعے اکاؤنٹ بحال کر سکتے ہیں۔'
                  : 'Use "Forgot password?" in Sign In to verify your email and recover your account from any browser.'}
              </p>
            )}
          </div>
        </div>

        {/* Authenticator App (TOTP) */}
        <div className="surface-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Smartphone className="w-4 h-4 accent-text" />
              <span>Authenticator App (RFC 6238 TOTP)</span>
            </h2>
            <span
              className={`text-[11px] font-semibold ${
                totpVerified
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {totpVerified ? 'Verified' : 'Optional Setup'}
            </span>
          </div>

          {!totpSecret ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Generate a time-based 2FA secret key and test scanning it with Google
                Authenticator, Microsoft Authenticator, or Authy.
              </p>
              <button
                type="button"
                onClick={() => {
                  setTotpSecret(generateTotpSecret());
                  setTotpVerified(false);
                  setTotpCode('');
                }}
                className="px-4 py-2.5 rounded-xl accent-btn text-xs font-semibold transition-colors"
              >
                Generate Authenticator QR
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-4 items-center">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="TOTP Authenticator QR code"
                    className="w-40 h-40 rounded-xl bg-white border border-slate-200 p-2 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-40 h-40 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
                    QR Ready
                  </div>
                )}
                <div className="min-w-0 space-y-2 text-xs">
                  <div className="text-slate-600 dark:text-slate-400">Manual Setup Key</div>
                  <code className="block break-all text-cyan-700 dark:text-cyan-300 font-mono p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    {totpSecret.replace(/(.{4})/g, '$1 ').trim()}
                  </code>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  maxLength={6}
                  inputMode="numeric"
                  placeholder="Enter 6-digit code"
                  className="flex-1 min-w-[10rem] p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={handleVerifyTotp}
                  className="px-4 py-2 rounded-xl accent-btn text-xs font-semibold"
                >
                  Verify Code
                </button>
                <button
                  type="button"
                  onClick={() => setTotpSecret(null)}
                  className="px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-300 text-xs font-semibold"
                >
                  Reset
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Protection Checklist */}
        <div className="surface-panel rounded-2xl p-6 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Active Safeguards</span>
          </h2>
          <ul className="space-y-2.5">
            {protections.map(([label, active]) => (
              <li
                key={label}
                className={`flex items-center gap-2.5 text-xs ${
                  active
                    ? 'text-slate-800 dark:text-slate-200'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    active
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-300 dark:text-slate-600'
                  }`}
                />
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Recent Security Events */}
        <div className="surface-panel rounded-2xl p-6 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Recent Database &amp; Auth Events
          </h2>
          {securityEvents.length === 0 ? (
            <p className="text-xs text-slate-500">No security events recorded yet.</p>
          ) : (
            <ul className="space-y-2">
              {securityEvents.slice(0, 7).map((ev) => (
                <li
                  key={ev.id}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-[11px]"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {EVENT_LABELS[ev.eventType] || ev.eventType}
                    </span>
                    {ev.detail && (
                      <span className="text-slate-500 ms-1.5">({ev.detail})</span>
                    )}
                  </div>
                  <span className="text-slate-500 font-mono tabular-nums shrink-0">
                    {new Date(ev.createdAtMs).toLocaleTimeString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Appearance, Language & Effects */}
      <div className="surface-panel rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Palette className="w-4 h-4 text-pink-500 dark:text-pink-400" />
            <span>
              {isUr
                ? 'ظاہری شکل، زبان اور موشن ترجیحات'
                : 'Appearance, Language & Motion Preferences'}
            </span>
          </h2>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleColorMode}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              {colorMode === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span>{isUr ? 'لائٹ موڈ' : 'Light Mode'}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{isUr ? 'ڈارک موڈ' : 'Dark Mode'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleLanguage}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              <Languages className="w-3.5 h-3.5 accent-sec-text" />
              <span>{language === 'en' ? 'Switch to اردو' : 'Switch to English'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {Object.values(THEMES).map((theme) => {
            const active = themeKey === theme.key;
            return (
              <motion.button
                key={theme.key}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onThemeChange(theme.key)}
                className={`p-3 rounded-xl border text-start transition-colors ${
                  active
                    ? 'border-cyan-500 dark:border-cyan-400 bg-blue-50 dark:bg-slate-800 shadow-md'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <span
                  className="block h-6 rounded-lg mb-2"
                  style={{
                    background: `linear-gradient(90deg, ${theme.swatchStart}, ${theme.swatchEnd})`,
                  }}
                />
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {theme.name}
                </span>
              </motion.button>
            );
          })}
        </div>

        <div className="grid sm:grid-cols-3 gap-4 pt-3 border-t border-slate-200 dark:border-slate-800/80">
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {isUr ? 'پارٹیکل بیک گراؤنڈ' : 'Particle background'}
            </span>
            <button
              type="button"
              role="switch"
              aria-label={isUr ? 'پارٹیکل بیک گراؤنڈ' : 'Particle background'}
              aria-checked={particlesEnabled}
              onClick={onToggleParticles}
              className={`w-10 h-6 rounded-full relative transition-colors shrink-0 ${
                particlesEnabled ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
                  particlesEnabled ? 'left-[1.15rem]' : 'left-0.5'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {isUr ? 'کسٹم کرسر اینیمیشن' : 'Custom cursor'}
            </span>
            <button
              type="button"
              role="switch"
              aria-label={isUr ? 'کسٹم کرسر اینیمیشن' : 'Custom cursor'}
              aria-checked={cursorFxEnabled}
              onClick={onToggleCursorFx}
              className={`w-10 h-6 rounded-full relative transition-colors shrink-0 ${
                cursorFxEnabled ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
                  cursorFxEnabled ? 'left-[1.15rem]' : 'left-0.5'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {isUr ? 'اینیمیشنز اور حرکت' : 'Animations & motion'}
            </span>
            <button
              type="button"
              role="switch"
              aria-label={isUr ? 'اینیمیشنز اور حرکت' : 'Animations & motion'}
              aria-checked={animationsEnabled}
              onClick={onToggleAnimations}
              className={`w-10 h-6 rounded-full relative transition-colors shrink-0 ${
                animationsEnabled ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
                  animationsEnabled ? 'left-[1.15rem]' : 'left-0.5'
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
