import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Cake,
  CheckCircle2,
  KeyRound,
  Lock,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';
import { evaluatePasswordStrength } from '../lib/cryptoClient';
import {
  checkUsernameAvailable,
  isValidUsernameFormat,
  normalizeUsername,
} from '../lib/vaultService';
import { EASE_OUT_EXPO } from './MotionPrimitives';
import type { Language } from '../types';

export type AuthModalMode = 'login' | 'signup' | 'forgot';

interface AuthPortalModalProps {
  open: boolean;
  initialMode?: AuthModalMode;
  language: Language;
  signingInGoogle: boolean;
  externalError?: string;
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
  onEmailOrUsernameLogin: (identifier: string, password: string) => Promise<void>;
  onEmailSignUp: (payload: {
    email: string;
    fullName: string;
    username: string;
    password: string;
  }) => Promise<void>;
  onSendPasswordReset: (email: string) => Promise<void>;
}

const MONTHS_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const MONTHS_UR = [
  'جنوری',
  'فروری',
  'مارچ',
  'اپریل',
  'مئی',
  'جون',
  'جولائی',
  'اگست',
  'ستمبر',
  'اکتوبر',
  'نومبر',
  'دسمبر',
];

const AUTH_COPY = {
  en: {
    loginSubtitle: 'Sign in with your username, email, or Google account',
    identifierPlaceholder: 'Username or email',
    passwordPlaceholder: 'Password',
    show: 'Show',
    hide: 'Hide',
    loginBtn: 'Log in',
    loggingIn: 'Logging in...',
    or: 'OR',
    continueGoogle: 'Continue with Google',
    connectingGoogle: 'Connecting Google...',
    forgotPassword: 'Forgot password?',
    noAccount: "Don't have an account?",
    signUpLink: 'Sign up',
    haveAccount: 'Have an account?',
    logInLink: 'Log in',
    signupHeadline:
      'Sign up to store encrypted passwords and inspect links, emails, and breaches.',
    emailPlaceholder: 'Email address',
    fullNamePlaceholder: 'Full name',
    usernamePlaceholder: 'Username (e.g. alex_sec)',
    usernameAvailable: 'Username is available',
    usernameTaken: 'This username is already taken',
    usernameInvalid: 'Use 3–30 letters, numbers, "." or "_"',
    suggestUsername: 'Suggest available username',
    privacyNote:
      'Your username, email, and vault passwords are sealed with AES-256-GCM encryption before reaching the database.',
    nextBtn: 'Next',
    checking: 'Checking...',
    birthdayTitle: 'Add Your Birthday',
    birthdayDesc:
      "This won't be shown on your public profile. Confirm your age to complete account setup.",
    birthdayHint: 'Users must be at least 13 years old to create an encrypted account.',
    completeSignupBtn: 'Sign up',
    creatingAccount: 'Creating encrypted account...',
    goBack: 'Go back',
    forgotTitle: 'Account Recovery via Email',
    forgotDesc:
      'Enter your registered email address or @username. We will send an email verification link to recover your account and reset your password.',
    recoveryPlaceholder: 'Email address or @username',
    sendResetBtn: 'Send recovery verification email',
    sendingReset: 'Sending verification link...',
    resetSentTitle: 'Verification recovery link sent',
    resetSentDesc:
      'Check your email inbox and click the verification link to reset your password and recover your account in any browser.',
    createNewAccount: 'Create new account',
    backToLogin: 'Back to login',
    enableProviderHelp:
      'Email/Password login is disabled in Firebase Console. Enable Email/Password in Firebase Authentication -> Sign-in method, or use Continue with Google.',
    openFirebaseAuth: 'Open Firebase Sign-in Methods',
  },
  ur: {
    loginSubtitle: 'اپنے یوزرنیم، ای میل یا گوگل اکاؤنٹ سے سائن ان کریں',
    identifierPlaceholder: 'یوزرنیم یا ای میل',
    passwordPlaceholder: 'پاس ورڈ',
    show: 'دکھائیں',
    hide: 'چھپائیں',
    loginBtn: 'لاگ ان کریں',
    loggingIn: 'لاگ ان ہو رہا ہے...',
    or: 'یا',
    continueGoogle: 'گوگل کے ساتھ جاری رکھیں',
    connectingGoogle: 'گوگل منسلک ہو رہا ہے...',
    forgotPassword: 'پاس ورڈ بھول گئے؟',
    noAccount: 'کیا آپ کا اکاؤنٹ نہیں ہے؟',
    signUpLink: 'سائن اپ کریں',
    haveAccount: 'پہلے سے اکاؤنٹ موجود ہے؟',
    logInLink: 'لاگ ان کریں',
    signupHeadline:
      'انکرپٹڈ پاس ورڈ محفوظ کرنے اور لنکس، ای میلز و خطرات جانچنے کے لیے سائن اپ کریں۔',
    emailPlaceholder: 'ای میل ایڈریس',
    fullNamePlaceholder: 'پورا نام',
    usernamePlaceholder: 'یوزرنیم (مثلاً alex_sec)',
    usernameAvailable: 'یہ یوزرنیم دستیاب ہے',
    usernameTaken: 'یہ یوزرنیم پہلے سے استعمال میں ہے',
    usernameInvalid: '3 تا 30 حروف، ہندسے، "." یا "_" استعمال کریں',
    suggestUsername: 'نیا یوزرنیم تجویز کریں',
    privacyNote:
      'آپ کا یوزرنیم، ای میل اور والٹ پاس ورڈ ڈیٹا بیس میں محفوظ ہونے سے پہلے AES-256-GCM سے انکرپٹ ہوتے ہیں۔',
    nextBtn: 'اگلا مرحلہ',
    checking: 'جانچ ہو رہی ہے...',
    birthdayTitle: 'اپنی تاریخ پیدائش شامل کریں',
    birthdayDesc:
      'یہ عوامی پروفائل پر ظاہر نہیں ہوگی۔ اکاؤنٹ مکمل کرنے کے لیے عمر کی تصدیق کریں۔',
    birthdayHint: 'انکرپٹڈ اکاؤنٹ بنانے کے لیے عمر کم از کم 13 سال ہونی ضروری ہے۔',
    completeSignupBtn: 'سائن اپ مکمل کریں',
    creatingAccount: 'انکرپٹڈ اکاؤنٹ بنایا جا رہا ہے...',
    goBack: 'واپس جائیں',
    forgotTitle: 'ای میل تصدیق کے ذریعے اکاؤنٹ ریکوری',
    forgotDesc:
      'اپنا رجسٹرڈ ای میل ایڈریس یا @username درج کریں۔ اکاؤنٹ بحال کرنے اور نیا پاس ورڈ سیٹ کرنے کے لیے آپ کی ای میل پر تصدیقی لنک بھیجا جائے گا۔',
    recoveryPlaceholder: 'ای میل ایڈریس یا @username',
    sendResetBtn: 'ریکوری تصدیقی ای میل بھیجیں',
    sendingReset: 'تصدیقی لنک بھیجا جا رہا ہے...',
    resetSentTitle: 'تصدیقی ریکوری لنک بھیج دیا گیا',
    resetSentDesc:
      'اپنا ای میل ان باکس چیک کریں اور تصدیقی لنک پر کلک کر کے کسی بھی براؤزر میں اپنا اکاؤنٹ بحال کریں۔',
    createNewAccount: 'نیا اکاؤنٹ بنائیں',
    backToLogin: 'لاگ ان پر واپس جائیں',
    enableProviderHelp:
      'فائر بیس میں ای میل/پاس ورڈ لاگ ان ابھی فعال نہیں ہے۔ فائر بیس کنسول میں Email/Password آن کریں یا گوگل کے ساتھ لاگ ان کریں۔',
    openFirebaseAuth: 'فائر بیس سائن ان سیٹنگز کھولیں',
  },
} as const;

function parseFriendlyAuthError(err: unknown, enableProviderHelp: string): {
  message: string;
  needsProviderEnable: boolean;
} {
  const raw = err instanceof Error ? err.message : String(err || '');
  if (raw.includes('auth/configuration-not-found') || raw.includes('CONFIGURATION_NOT_FOUND')) {
    return {
      message:
        'Firebase Authentication is not enabled yet in this Firebase project. Open Firebase Console -> Authentication -> Get started, then enable Email/Password and Google.',
      needsProviderEnable: true,
    };
  }
  if (raw.includes('auth/operation-not-allowed') || raw.includes('PASSWORD_LOGIN_DISABLED')) {
    return { message: enableProviderHelp, needsProviderEnable: true };
  }
  if (
    raw.includes('auth/invalid-credential') ||
    raw.includes('auth/wrong-password') ||
    raw.includes('auth/user-not-found')
  ) {
    return {
      message: 'Sorry, your username/email or password was incorrect. Please double-check them.',
      needsProviderEnable: false,
    };
  }
  if (raw.includes('auth/email-already-in-use')) {
    return {
      message: 'An account with this email already exists. Try logging in instead.',
      needsProviderEnable: false,
    };
  }
  if (raw.includes('auth/weak-password')) {
    return {
      message: 'Password must be at least 6 characters long.',
      needsProviderEnable: false,
    };
  }
  if (raw.includes('auth/invalid-email')) {
    return {
      message: 'Please enter a valid email address.',
      needsProviderEnable: false,
    };
  }
  if (raw.includes('auth/popup-blocked')) {
    return {
      message: 'Popup was blocked by your browser. Allow popups for this site and try again.',
      needsProviderEnable: false,
    };
  }
  if (raw.includes('auth/unauthorized-domain')) {
    return {
      message: 'Add this app domain to Firebase Authentication -> Settings -> Authorized domains.',
      needsProviderEnable: true,
    };
  }
  if (raw.includes('auth/network-request-failed')) {
    return {
      message: 'Network error connecting to authentication service. Check your connection.',
      needsProviderEnable: false,
    };
  }
  if (raw.includes('auth/too-many-requests')) {
    return {
      message: 'Too many attempts. Please wait a few minutes before trying again.',
      needsProviderEnable: false,
    };
  }
  return {
    message:
      raw
        .replace(/^auth\/[a-z-]+::/i, '')
        .replace(/^Firebase:\s*/i, '')
        .replace(/\s*\(auth\/[^)]+\)\.?/i, '')
        .trim() || 'Authentication failed. Please try again.',
    needsProviderEnable: false,
  };
}

export function AuthPortalModal({
  open,
  initialMode = 'login',
  language,
  signingInGoogle,
  externalError,
  onClose,
  onGoogleSignIn,
  onEmailOrUsernameLogin,
  onEmailSignUp,
  onSendPasswordReset,
}: AuthPortalModalProps) {
  const t = AUTH_COPY[language];
  const months = language === 'ur' ? MONTHS_UR : MONTHS_EN;
  const currentYear = new Date().getFullYear();

  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [signupStep, setSignupStep] = useState<1 | 2>(1);

  // Login fields
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);

  // Sign up fields
  const [signupEmail, setSignupEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [showSignupPass, setShowSignupPass] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<
    'idle' | 'checking' | 'available' | 'taken' | 'invalid'
  >('idle');

  // Birthday fields (Step 2)
  const [birthMonth, setBirthMonth] = useState(0);
  const [birthDay, setBirthDay] = useState(15);
  const [birthYear, setBirthYear] = useState(2000);

  // Forgot password fields
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  // Submission & Errors
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showProviderSetupLink, setShowProviderSetupLink] = useState(false);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setSignupStep(1);
      setErrorMsg('');
      setShowProviderSetupLink(false);
      setResetSent(false);
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (externalError) {
      setErrorMsg(externalError);
    }
  }, [externalError]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  // Debounced live username availability check
  useEffect(() => {
    if (!open || mode !== 'signup' || signupStep !== 1) return;
    const raw = username.trim();
    if (!raw) {
      setUsernameStatus('idle');
      return;
    }
    if (!isValidUsernameFormat(raw)) {
      setUsernameStatus('invalid');
      return;
    }
    setUsernameStatus('checking');
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const available = await checkUsernameAvailable(raw);
        if (!cancelled) {
          setUsernameStatus(available ? 'available' : 'taken');
        }
      } catch {
        if (!cancelled) setUsernameStatus('idle');
      }
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, mode, signupStep, username]);

  const handleSuggestUsername = async () => {
    const baseSource = fullName.trim() || signupEmail.split('@')[0] || 'shield';
    const base = normalizeUsername(baseSource).slice(0, 18) || 'shield_user';
    for (let i = 0; i < 4; i++) {
      const suffix = Math.floor(100 + Math.random() * 8900);
      const candidate = normalizeUsername(`${base}_${suffix}`);
      if (isValidUsernameFormat(candidate)) {
        try {
          const ok = await checkUsernameAvailable(candidate);
          if (ok) {
            setUsername(candidate);
            setUsernameStatus('available');
            return;
          }
        } catch {
          setUsername(candidate);
          return;
        }
      }
    }
  };

  const switchMode = (next: AuthModalMode) => {
    setMode(next);
    setSignupStep(1);
    setErrorMsg('');
    setShowProviderSetupLink(false);
    setResetSent(false);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginIdentifier.trim() || loginPassword.length < 6) return;
    setErrorMsg('');
    setShowProviderSetupLink(false);
    setSubmitting(true);
    try {
      await onEmailOrUsernameLogin(loginIdentifier.trim(), loginPassword);
      onClose();
    } catch (err) {
      const parsed = parseFriendlyAuthError(err, t.enableProviderHelp);
      setErrorMsg(parsed.message);
      setShowProviderSetupLink(parsed.needsProviderEnable);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignupNextStep = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanEmail = signupEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    const cleanHandle = normalizeUsername(username);
    if (!isValidUsernameFormat(cleanHandle)) {
      setErrorMsg(t.usernameInvalid);
      return;
    }
    if (signupPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      const available = await checkUsernameAvailable(cleanHandle);
      if (!available) {
        setUsernameStatus('taken');
        setErrorMsg(t.usernameTaken);
        return;
      }
      setUsername(cleanHandle);
      setUsernameStatus('available');
      setSignupStep(2);
    } catch {
      setSignupStep(2);
    } finally {
      setSubmitting(false);
    }
  };

  const calculateAge = (year: number, monthIdx: number, day: number): number => {
    const today = new Date();
    let age = today.getFullYear() - year;
    const mDiff = today.getMonth() - monthIdx;
    if (mDiff < 0 || (mDiff === 0 && today.getDate() < day)) {
      age -= 1;
    }
    return age;
  };

  const handleCompleteSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setShowProviderSetupLink(false);

    const age = calculateAge(birthYear, birthMonth, birthDay);
    if (age < 13) {
      setErrorMsg('You must be at least 13 years old to create an account.');
      return;
    }

    setSubmitting(true);
    try {
      await onEmailSignUp({
        email: signupEmail.trim().toLowerCase(),
        fullName: fullName.trim(),
        username: normalizeUsername(username),
        password: signupPassword,
      });
      onClose();
    } catch (err) {
      const parsed = parseFriendlyAuthError(err, t.enableProviderHelp);
      setErrorMsg(parsed.message);
      setShowProviderSetupLink(parsed.needsProviderEnable);
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setShowProviderSetupLink(false);
    const clean = resetEmail.trim();
    const isEmail = clean.includes('@') && !clean.startsWith('@');
    if (isEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setErrorMsg('Please enter a valid email address or @username.');
      return;
    }
    if (!isEmail && !isValidUsernameFormat(normalizeUsername(clean))) {
      setErrorMsg('Please enter a valid email address or username (3–30 characters).');
      return;
    }
    setSubmitting(true);
    try {
      await onSendPasswordReset(clean);
      setResetSent(true);
    } catch (err) {
      const parsed = parseFriendlyAuthError(err, t.enableProviderHelp);
      setErrorMsg(parsed.message);
      setShowProviderSetupLink(parsed.needsProviderEnable);
    } finally {
      setSubmitting(false);
    }
  };

  const signupStrength = evaluatePasswordStrength(signupPassword);
  const strengthBarColor =
    signupStrength >= 80
      ? 'bg-emerald-500'
      : signupStrength >= 60
      ? 'bg-amber-500'
      : 'bg-rose-500';

  const firebaseProvidersUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="CyberShield 360 Sign In & Sign Up"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
            className="relative w-full max-w-4xl flex items-center justify-center gap-8 my-auto"
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close authentication modal"
              className="fixed top-4 ltr:right-4 rtl:left-4 sm:absolute sm:-top-3 sm:ltr:-right-3 sm:rtl:-left-3 w-9 h-9 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white z-20"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Left Instagram-style Phone Showcase Preview (Desktop) */}
            <div className="hidden lg:flex flex-col items-center justify-center w-[340px] shrink-0 select-none">
              <div className="relative w-[300px] rounded-[2.6rem] p-3 bg-gradient-to-b from-slate-200 to-slate-300 dark:from-slate-800 dark:to-slate-900 border border-slate-300 dark:border-slate-700 shadow-2xl">
                <div className="rounded-[2.1rem] bg-white dark:bg-[#080f1d] border border-slate-200 dark:border-slate-800 p-5 space-y-4 overflow-hidden">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg accent-btn flex items-center justify-center">
                        <ShieldCheck className="w-4 h-4" />
                      </span>
                      <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                        CyberShield 360
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                      AES-256
                    </span>
                  </div>

                  {/* Mock handle badge */}
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full p-0.5 bg-gradient-to-tr from-blue-500 via-cyan-400 to-emerald-400 shrink-0">
                      <div className="w-full h-full rounded-full bg-white dark:bg-slate-950 flex items-center justify-center text-xs font-bold text-slate-900 dark:text-white">
                        @
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {mode === 'signup' && username ? `@${username}` : '@alex_sec'}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        Zero-plaintext DB identity
                      </div>
                    </div>
                  </div>

                  {/* Animated status cards */}
                  <div className="space-y-2.5">
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center gap-2.5">
                      <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <div className="text-[11px] text-slate-700 dark:text-slate-200">
                        <span className="font-semibold block">Vault Sealed</span>
                        <span className="text-slate-500 dark:text-slate-400">
                          HKDF + AES-256-GCM active
                        </span>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/25 flex items-center gap-2.5">
                      <KeyRound className="w-4 h-4 accent-text shrink-0" />
                      <div className="text-[11px] text-slate-700 dark:text-slate-200">
                        <span className="font-semibold block">Unique Handle Index</span>
                        <span className="text-slate-500 dark:text-slate-400">
                          Sign in with @username or email
                        </span>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
                      <MailCheck className="w-4 h-4 accent-sec-text shrink-0" />
                      <div className="text-[11px] text-slate-700 dark:text-slate-200">
                        <span className="font-semibold block">One-Click Recovery</span>
                        <span className="text-slate-500 dark:text-slate-400">
                          Email reset & Google OAuth
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Dual Stacked Instagram-Style Cards */}
            <div className="w-full max-w-[390px] space-y-3">
              {/* Primary Auth Card */}
              <div className="surface-panel rounded-2xl border border-slate-200 dark:border-slate-800 px-7 py-7 shadow-2xl">
                {/* Brand Wordmark */}
                <div className="text-center mb-6">
                  <div className="w-11 h-11 rounded-2xl accent-btn flex items-center justify-center mx-auto mb-3 shadow-lg">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                    CyberShield 360
                  </h2>
                </div>

                <AnimatePresence mode="wait">
                  {/* LOGIN MODE */}
                  {mode === 'login' && (
                    <motion.div
                      key="mode-login"
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 12 }}
                      transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                      className="space-y-4"
                    >
                      <p className="text-xs text-center text-slate-600 dark:text-slate-400">
                        {t.loginSubtitle}
                      </p>

                      <form onSubmit={handleLoginSubmit} className="space-y-2.5">
                        <input
                          type="text"
                          required
                          autoComplete="username"
                          value={loginIdentifier}
                          onChange={(e) => setLoginIdentifier(e.target.value)}
                          placeholder={t.identifierPlaceholder}
                          aria-label={t.identifierPlaceholder}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                        />

                        <div className="relative">
                          <input
                            type={showLoginPass ? 'text' : 'password'}
                            required
                            autoComplete="current-password"
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            placeholder={t.passwordPlaceholder}
                            aria-label={t.passwordPlaceholder}
                            className="w-full ltr:pl-3.5 ltr:pr-14 rtl:pr-3.5 rtl:pl-14 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                          />
                          {loginPassword.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setShowLoginPass((v) => !v)}
                              className="absolute top-1/2 -translate-y-1/2 ltr:right-3 rtl:left-3 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-cyan-300"
                            >
                              {showLoginPass ? t.hide : t.show}
                            </button>
                          )}
                        </div>

                        <button
                          type="submit"
                          disabled={
                            submitting || !loginIdentifier.trim() || loginPassword.length < 6
                          }
                          className="w-full py-2.5 mt-1 rounded-xl accent-btn text-xs font-bold disabled:opacity-50"
                        >
                          {submitting ? t.loggingIn : t.loginBtn}
                        </button>
                      </form>

                      {/* OR Divider */}
                      <div className="flex items-center gap-3 my-3">
                        <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                        <span className="text-[11px] font-bold text-slate-400">{t.or}</span>
                        <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                      </div>

                      <button
                        type="button"
                        disabled={signingInGoogle || submitting}
                        onClick={() => void onGoogleSignIn()}
                        className="w-full py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                      >
                        <GoogleIcon />
                        <span>{signingInGoogle ? t.connectingGoogle : t.continueGoogle}</span>
                      </button>

                      {errorMsg && (
                        <AuthErrorBox
                          message={errorMsg}
                          showProviderSetupLink={showProviderSetupLink}
                          firebaseProvidersUrl={firebaseProvidersUrl}
                          linkLabel={t.openFirebaseAuth}
                        />
                      )}

                      <div className="text-center pt-1">
                        <button
                          type="button"
                          onClick={() => switchMode('forgot')}
                          className="text-xs font-medium text-blue-600 dark:text-cyan-300 hover:underline"
                        >
                          {t.forgotPassword}
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {/* SIGNUP MODE — STEP 1: DETAILS */}
                  {mode === 'signup' && signupStep === 1 && (
                    <motion.div
                      key="mode-signup-1"
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -12 }}
                      transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                      className="space-y-3.5"
                    >
                      <p className="text-xs text-center font-medium text-slate-600 dark:text-slate-400 leading-relaxed">
                        {t.signupHeadline}
                      </p>

                      <button
                        type="button"
                        disabled={signingInGoogle || submitting}
                        onClick={() => void onGoogleSignIn()}
                        className="w-full py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                      >
                        <GoogleIcon />
                        <span>{signingInGoogle ? t.connectingGoogle : t.continueGoogle}</span>
                      </button>

                      <div className="flex items-center gap-3">
                        <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                        <span className="text-[11px] font-bold text-slate-400">{t.or}</span>
                        <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                      </div>

                      <form onSubmit={handleSignupNextStep} className="space-y-2.5">
                        <input
                          type="email"
                          required
                          autoComplete="email"
                          value={signupEmail}
                          onChange={(e) => setSignupEmail(e.target.value)}
                          placeholder={t.emailPlaceholder}
                          aria-label={t.emailPlaceholder}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                        />

                        <input
                          type="text"
                          required
                          autoComplete="name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder={t.fullNamePlaceholder}
                          aria-label={t.fullNamePlaceholder}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                        />

                        {/* Username input with Instagram availability indicator & suggest refresh */}
                        <div className="space-y-1">
                          <div className="relative">
                            <input
                              type="text"
                              required
                              autoComplete="username"
                              value={username}
                              onChange={(e) => setUsername(normalizeUsername(e.target.value))}
                              placeholder={t.usernamePlaceholder}
                              aria-label={t.usernamePlaceholder}
                              className="w-full ltr:pl-3.5 ltr:pr-16 rtl:pr-3.5 rtl:pl-16 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 placeholder:font-sans focus:outline-none focus:border-blue-500"
                            />
                            <div className="absolute top-1/2 -translate-y-1/2 ltr:right-2.5 rtl:left-2.5 flex items-center gap-1.5">
                              {usernameStatus === 'available' && (
                                <CheckCircle2
                                  className="w-4 h-4 text-emerald-500"
                                  aria-label={t.usernameAvailable}
                                />
                              )}
                              {(usernameStatus === 'taken' || usernameStatus === 'invalid') && (
                                <XCircle
                                  className="w-4 h-4 text-rose-500"
                                  aria-label={
                                    usernameStatus === 'taken' ? t.usernameTaken : t.usernameInvalid
                                  }
                                />
                              )}
                              <button
                                type="button"
                                onClick={() => void handleSuggestUsername()}
                                title={t.suggestUsername}
                                aria-label={t.suggestUsername}
                                className="p-1 rounded-md text-slate-500 hover:text-blue-600 dark:hover:text-cyan-300"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          {usernameStatus === 'available' && (
                            <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                              {t.usernameAvailable}
                            </p>
                          )}
                          {usernameStatus === 'taken' && (
                            <p className="text-[11px] text-rose-600 dark:text-rose-400">
                              {t.usernameTaken}
                            </p>
                          )}
                          {usernameStatus === 'invalid' && (
                            <p className="text-[11px] text-rose-600 dark:text-rose-400">
                              {t.usernameInvalid}
                            </p>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <div className="relative">
                            <input
                              type={showSignupPass ? 'text' : 'password'}
                              required
                              minLength={6}
                              autoComplete="new-password"
                              value={signupPassword}
                              onChange={(e) => setSignupPassword(e.target.value)}
                              placeholder={t.passwordPlaceholder}
                              aria-label={t.passwordPlaceholder}
                              className="w-full ltr:pl-3.5 ltr:pr-14 rtl:pr-3.5 rtl:pl-14 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                            />
                            {signupPassword.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setShowSignupPass((v) => !v)}
                                className="absolute top-1/2 -translate-y-1/2 ltr:right-3 rtl:left-3 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-cyan-300"
                              >
                                {showSignupPass ? t.hide : t.show}
                              </button>
                            )}
                          </div>
                          {signupPassword.length > 0 && (
                            <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full transition-all duration-200 ${strengthBarColor}`}
                                style={{ width: `${signupStrength}%` }}
                              />
                            </div>
                          )}
                        </div>

                        <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 leading-relaxed pt-0.5">
                          {t.privacyNote}
                        </p>

                        {errorMsg && (
                          <AuthErrorBox
                            message={errorMsg}
                            showProviderSetupLink={showProviderSetupLink}
                            firebaseProvidersUrl={firebaseProvidersUrl}
                            linkLabel={t.openFirebaseAuth}
                          />
                        )}

                        <button
                          type="submit"
                          disabled={
                            submitting ||
                            !signupEmail.trim() ||
                            !fullName.trim() ||
                            !username.trim() ||
                            signupPassword.length < 6 ||
                            usernameStatus === 'taken' ||
                            usernameStatus === 'invalid'
                          }
                          className="w-full py-2.5 rounded-xl accent-btn text-xs font-bold disabled:opacity-50"
                        >
                          {submitting ? t.checking : t.nextBtn}
                        </button>
                      </form>
                    </motion.div>
                  )}

                  {/* SIGNUP MODE — STEP 2: BIRTHDAY CONFIRMATION (Instagram Procedure) */}
                  {mode === 'signup' && signupStep === 2 && (
                    <motion.form
                      key="mode-signup-2"
                      onSubmit={handleCompleteSignup}
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -12 }}
                      transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                      className="space-y-4 text-center"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-center mx-auto text-pink-500 dark:text-pink-400">
                        <Cake className="w-6 h-6" />
                      </div>

                      <div className="space-y-1">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {t.birthdayTitle}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {t.birthdayDesc}
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <select
                          aria-label="Birth month"
                          value={birthMonth}
                          onChange={(e) => setBirthMonth(Number(e.target.value))}
                          className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                        >
                          {months.map((m, idx) => (
                            <option key={m} value={idx}>
                              {m}
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label="Birth day"
                          value={birthDay}
                          onChange={(e) => setBirthDay(Number(e.target.value))}
                          className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                        >
                          {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                            <option key={day} value={day}>
                              {day}
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label="Birth year"
                          value={birthYear}
                          onChange={(e) => setBirthYear(Number(e.target.value))}
                          className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                        >
                          {Array.from({ length: 90 }, (_, i) => currentYear - i).map((yr) => (
                            <option key={yr} value={yr}>
                              {yr}
                            </option>
                          ))}
                        </select>
                      </div>

                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {t.birthdayHint}
                      </p>

                      {errorMsg && (
                        <AuthErrorBox
                          message={errorMsg}
                          showProviderSetupLink={showProviderSetupLink}
                          firebaseProvidersUrl={firebaseProvidersUrl}
                          linkLabel={t.openFirebaseAuth}
                        />
                      )}

                      <div className="space-y-2">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="w-full py-2.5 rounded-xl accent-btn text-xs font-bold disabled:opacity-50"
                        >
                          {submitting ? t.creatingAccount : t.completeSignupBtn}
                        </button>

                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => {
                            setErrorMsg('');
                            setSignupStep(1);
                          }}
                          className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-cyan-300 hover:underline pt-1"
                        >
                          <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                          <span>{t.goBack}</span>
                        </button>
                      </div>
                    </motion.form>
                  )}

                  {/* FORGOT PASSWORD MODE */}
                  {mode === 'forgot' && (
                    <motion.div
                      key="mode-forgot"
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -12 }}
                      transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                      className="space-y-4 text-center"
                    >
                      <div className="w-12 h-12 rounded-full border-2 border-slate-300 dark:border-slate-700 flex items-center justify-center mx-auto text-slate-700 dark:text-slate-200">
                        <Lock className="w-5 h-5" />
                      </div>

                      <div className="space-y-1">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {t.forgotTitle}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {t.forgotDesc}
                        </p>
                      </div>

                      {resetSent ? (
                        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-1.5">
                          <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto" />
                          <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                            {t.resetSentTitle}
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300">
                            {t.resetSentDesc}
                          </p>
                        </div>
                      ) : (
                        <form onSubmit={handleForgotSubmit} className="space-y-2.5 text-start">
                          <input
                            type="text"
                            required
                            value={resetEmail}
                            onChange={(e) => setResetEmail(e.target.value)}
                            placeholder={t.recoveryPlaceholder}
                            aria-label={t.recoveryPlaceholder}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                          />
                          {errorMsg && (
                            <AuthErrorBox
                              message={errorMsg}
                              showProviderSetupLink={showProviderSetupLink}
                              firebaseProvidersUrl={firebaseProvidersUrl}
                              linkLabel={t.openFirebaseAuth}
                            />
                          )}
                          <button
                            type="submit"
                            disabled={submitting || !resetEmail.trim()}
                            className="w-full py-2.5 rounded-xl accent-btn text-xs font-bold disabled:opacity-50"
                          >
                            {submitting ? t.sendingReset : t.sendResetBtn}
                          </button>
                        </form>
                      )}

                      <div className="flex items-center gap-3">
                        <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                        <span className="text-[11px] font-bold text-slate-400">{t.or}</span>
                        <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                      </div>

                      <button
                        type="button"
                        onClick={() => switchMode('signup')}
                        className="text-xs font-bold text-slate-800 dark:text-slate-200 hover:underline"
                      >
                        {t.createNewAccount}
                      </button>

                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => switchMode('login')}
                          className="text-xs font-semibold text-blue-600 dark:text-cyan-300 hover:underline"
                        >
                          {t.backToLogin}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Secondary Switch Footer Card (Signature Instagram Bottom Card) */}
              <div className="surface-panel rounded-2xl border border-slate-200 dark:border-slate-800 py-4 px-6 text-center text-xs text-slate-600 dark:text-slate-400">
                {mode === 'signup' ? (
                  <>
                    {t.haveAccount}{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="font-bold text-blue-600 dark:text-cyan-300 hover:underline"
                    >
                      {t.logInLink}
                    </button>
                  </>
                ) : (
                  <>
                    {t.noAccount}{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      className="font-bold text-blue-600 dark:text-cyan-300 hover:underline"
                    >
                      {t.signUpLink}
                    </button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AuthErrorBox({
  message,
  showProviderSetupLink,
  firebaseProvidersUrl,
  linkLabel,
}: {
  message: string;
  showProviderSetupLink: boolean;
  firebaseProvidersUrl: string;
  linkLabel: string;
}) {
  return (
    <div
      role="alert"
      className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-600 dark:text-rose-300 text-start space-y-1.5 leading-relaxed"
    >
      <p>{message}</p>
      {showProviderSetupLink && (
        <a
          href={firebaseProvidersUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block font-bold underline text-rose-700 dark:text-rose-200"
        >
          {linkLabel} ↗
        </a>
      )}
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}
