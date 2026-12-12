import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import {
  applyActionCode,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  verifyPasswordResetCode,
  type User,
} from 'firebase/auth';
import {
  ChevronDown,
  ChevronRight,
  Languages,
  LogOut,
  MailCheck,
  Menu,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sun,
  UserLock,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { auth, googleProvider, testFirestoreConnection } from './lib/firebase';
import {
  evaluatePasswordStrength,
  fetchCryptoStatus,
  generateSecurePassword,
} from './lib/cryptoClient';
import { UI_TEXT } from './lib/i18n';
import { applyThemePalette, THEMES } from './lib/themes';
import { usePageSpeechReader } from './lib/voice';
import {
  checkUsernameAvailable,
  clearAllScanLogs,
  createScanLog,
  deleteVaultEntry,
  ensureEncryptedUserProfile,
  fetchDecryptedVaultEntries,
  fetchScanLogs,
  fetchSecurityEvents,
  logSecurityEvent,
  normalizeUsername,
  requestAccountRecoveryByUsername,
  reserveEncryptedUsername,
  resolveEmailForUsernameLogin,
  saveEncryptedVaultEntry,
  updateEncryptedProfileIdentity,
  updateProfilePhisStats,
  updateProfileTheme,
} from './lib/vaultService';
import type {
  AssistantPageContext,
  CategoryType,
  ColorMode,
  CryptoStatus,
  Language,
  ModuleName,
  RiskLevel,
  ScanLogItem,
  SecurityEventItem,
  ThemeKey,
  UserProfileDecrypted,
  VaultEntryDecrypted,
  WorkspaceView,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CursorFX } from './components/CursorFX';
import { ParticleCanvas } from './components/ParticleCanvas';
import { WorkspaceSidebar } from './components/WorkspaceSidebar';
import { AuthPortalModal, type AuthModalMode } from './components/AuthPortalModal';
import { CommandPalette } from './components/CommandPalette';
import { EASE_OUT_EXPO } from './components/MotionPrimitives';
import { ShieldAssistant } from './components/ShieldAssistant';
import { DashboardView } from './components/views/DashboardView';
import { PasswordManagerView } from './components/views/PasswordManagerView';
import { BreachCheckerView } from './components/views/BreachCheckerView';
import { MalwareScanView } from './components/views/MalwareScanView';
import { MailGuardView } from './components/views/MailGuardView';
import { LinkLensView } from './components/views/LinkLensView';
import { PhisAwareView } from './components/views/PhisAwareView';
import { ScanHistoryView } from './components/views/ScanHistoryView';
import { SecurityCenterView } from './components/views/SecurityCenterView';
import { ContactView } from './components/views/ContactView';

interface ToastState {
  id: number;
  message: string;
  tone: 'info' | 'error';
}

function getInitialColorMode(): ColorMode {
  if (typeof window === 'undefined') return 'dark';
  return window.localStorage.getItem('cs360_color_mode') === 'light' ? 'light' : 'dark';
}

function getInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  return window.localStorage.getItem('cs360_lang') === 'ur' ? 'ur' : 'en';
}

function getInitialCursorFx(): boolean {
  if (typeof window === 'undefined') return true;
  return window.localStorage.getItem('cs360_cursor_fx') !== 'false';
}

function CyberShieldApp() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('login');
  const [verifyBannerDismissed, setVerifyBannerDismissed] = useState(false);
  const [emailVerifiedTick, setEmailVerifiedTick] = useState(0);
  const [recoveryResetCode, setRecoveryResetCode] = useState<string | null>(null);
  const [recoveryResetEmail, setRecoveryResetEmail] = useState('');
  const [recoveryNewPassword, setRecoveryNewPassword] = useState('');
  const [recoveryConfirming, setRecoveryConfirming] = useState(false);
  const [recoveryError, setRecoveryError] = useState('');
  const signupInProgressRef = useRef(false);

  const [profile, setProfile] = useState<UserProfileDecrypted | null>(null);
  const [guestPhisStats, setGuestPhisStats] = useState({ bestScore: 0, attempts: 0 });
  const [vaultEntries, setVaultEntries] = useState<VaultEntryDecrypted[]>([]);
  const [vaultLoading, setVaultLoading] = useState(false);
  const [scanLogs, setScanLogs] = useState<ScanLogItem[]>([]);
  const [securityEvents, setSecurityEvents] = useState<SecurityEventItem[]>([]);
  const [cryptoStatus, setCryptoStatus] = useState<CryptoStatus | null>(null);

  const [activeView, setActiveView] = useState<WorkspaceView>('dashboard');
  const [routeBarPhase, setRouteBarPhase] = useState<'idle' | 'sweeping' | 'fading'>('idle');
  const [moduleContextSummary, setModuleContextSummary] = useState('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const [themeKey, setThemeKey] = useState<ThemeKey>('cyber');
  const [colorMode, setColorMode] = useState<ColorMode>(getInitialColorMode);
  const [language, setLanguage] = useState<Language>(getInitialLanguage);
  const [particlesEnabled, setParticlesEnabled] = useState(true);
  const [cursorFxEnabled, setCursorFxEnabled] = useState<boolean>(getInitialCursorFx);
  const [animationsEnabled, setAnimationsEnabled] = useState(true);
  const [toast, setToast] = useState<ToastState | null>(null);

  const t = UI_TEXT[language];
  const { speakingId, isReadingPage, speak, stop, readCurrentPage, ttsSupported } =
    usePageSpeechReader(language);

  const showToast = useCallback((message: string, tone: 'info' | 'error' = 'info') => {
    const id = Date.now();
    setToast({ id, message, tone });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3000);
  }, []);

  useEffect(() => {
    applyThemePalette(themeKey);
  }, [themeKey]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', colorMode === 'dark');
    window.localStorage.setItem('cs360_color_mode', colorMode);
  }, [colorMode]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ur' ? 'rtl' : 'ltr';
    window.localStorage.setItem('cs360_lang', language);
    stop();
  }, [language, stop]);

  useEffect(() => {
    void testFirestoreConnection();
  }, []);

  // Handle Firebase email verification / password reset links (?mode=...&oobCode=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const mode = params.get('mode');
    const oobCode = params.get('oobCode');
    if (!mode || !oobCode) return;

    const cleanUrl = `${window.location.pathname}${window.location.hash}`;

    if (mode === 'verifyEmail') {
      void applyActionCode(auth, oobCode)
        .then(async () => {
          if (auth.currentUser) {
            await auth.currentUser.reload().catch(() => {});
            await auth.currentUser.getIdToken(true).catch(() => {});
            setEmailVerifiedTick((n) => n + 1);
            await logSecurityEvent(
              auth.currentUser.uid,
              'security_audit',
              'Email address verified for account recovery'
            ).catch(() => {});
          }
          window.history.replaceState({}, '', cleanUrl);
          showToast('Email verified! Account recovery is now active.');
        })
        .catch(() => {
          window.history.replaceState({}, '', cleanUrl);
          showToast('Verification link expired or already used. Request a fresh link.', 'error');
        });
    } else if (mode === 'resetPassword') {
      void verifyPasswordResetCode(auth, oobCode)
        .then((verifiedEmail) => {
          setRecoveryResetEmail(verifiedEmail);
          setRecoveryResetCode(oobCode);
          setRecoveryError('');
          window.history.replaceState({}, '', cleanUrl);
        })
        .catch(() => {
          window.history.replaceState({}, '', cleanUrl);
          showToast('Recovery link expired or invalid. Please request a new reset link.', 'error');
        });
    }
  }, [showToast]);

  const toggleColorMode = useCallback(() => {
    setColorMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguage((prev) => (prev === 'en' ? 'ur' : 'en'));
  }, []);

  const toggleCursorFx = useCallback(() => {
    setCursorFxEnabled((prev) => {
      const next = !prev;
      window.localStorage.setItem('cs360_cursor_fx', String(next));
      return next;
    });
  }, []);

  const loadWorkspaceData = useCallback(
    async (user: User) => {
      setVaultLoading(true);
      try {
        const userProfile = await ensureEncryptedUserProfile({
          uid: user.uid,
          displayName: user.displayName || user.email?.split('@')[0] || 'User',
          email: user.email || '',
        });
        const [entries, logs, events, cStatus] = await Promise.all([
          fetchDecryptedVaultEntries(user.uid),
          fetchScanLogs(user.uid),
          fetchSecurityEvents(user.uid),
          fetchCryptoStatus(),
        ]);
        setProfile(userProfile);
        setThemeKey(userProfile.theme || 'cyber');
        setVaultEntries(entries);
        setScanLogs(logs);
        setSecurityEvents(events);
        setCryptoStatus(cStatus);
      } catch (err) {
        const msg =
          err instanceof Error && !err.message.startsWith('{')
            ? err.message
            : 'Unable to load encrypted workspace from database.';
        showToast(msg, 'error');
      } finally {
        setVaultLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (user) {
        if (!signupInProgressRef.current) {
          void loadWorkspaceData(user);
        }
      } else {
        setProfile(null);
        setVaultEntries([]);
        setScanLogs([]);
        setSecurityEvents([]);
        setCryptoStatus(null);
        setModuleContextSummary('');
        setVerifyBannerDismissed(false);
      }
    });
    return unsubscribe;
  }, [loadWorkspaceData]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      } else if ((e.ctrlKey || e.metaKey) && key === 'b') {
        e.preventDefault();
        setSidebarCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const openAuthModal = useCallback((mode: AuthModalMode = 'login') => {
    setAuthError('');
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const handleSignIn = useCallback(async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      setAuthModalOpen(false);
      if (cred.user) {
        await ensureEncryptedUserProfile({
          uid: cred.user.uid,
          displayName: cred.user.displayName || cred.user.email?.split('@')[0] || 'User',
          email: cred.user.email || '',
        }).catch(() => {});
        await logSecurityEvent(cred.user.uid, 'sign_in', 'Google authentication').catch(() => {});
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : '';
      if (raw.includes('popup-closed-by-user') || raw.includes('cancelled-popup-request')) {
        return;
      }
      if (raw.includes('configuration-not-found')) {
        setAuthError(
          'Firebase Authentication is not enabled yet in Firebase Console. Click Authentication -> Get started, then enable Google & Email/Password.'
        );
      } else if (raw.includes('popup-blocked')) {
        setAuthError('Browser blocked the Google popup. Please allow popups for this site and try again.');
      } else if (raw.includes('unauthorized-domain')) {
        setAuthError(
          'This preview domain is not yet authorized in Firebase Authentication -> Settings -> Authorized domains.'
        );
      } else if (raw.includes('network-request-failed')) {
        setAuthError('Network error connecting to Google Sign-In. Check your internet connection.');
      } else {
        setAuthError('Google sign-in could not be completed. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  }, []);

  const handleEmailOrUsernameLogin = useCallback(async (identifier: string, password: string) => {
    setAuthError('');
    const trimmed = identifier.trim();
    const emailToUse = trimmed.includes('@')
      ? trimmed.toLowerCase()
      : await resolveEmailForUsernameLogin(trimmed, password);

    const cred = await signInWithEmailAndPassword(auth, emailToUse, password);
    if (cred.user) {
      await logSecurityEvent(
        cred.user.uid,
        'sign_in',
        trimmed.includes('@') ? 'Email & password sign-in' : 'Username & password sign-in'
      ).catch(() => {});
    }
    setAuthModalOpen(false);
  }, []);

  const handleEmailSignUp = useCallback(
    async (payload: { email: string; fullName: string; username: string; password: string }) => {
      setAuthError('');
      const cleanHandle = normalizeUsername(payload.username);
      const isAvailable = await checkUsernameAvailable(cleanHandle);
      if (!isAvailable) {
        throw new Error('This username is already taken. Try another handle.');
      }
      signupInProgressRef.current = true;
      try {
        const cred = await createUserWithEmailAndPassword(auth, payload.email, payload.password);
        await updateProfile(cred.user, {
          displayName: cleanHandle || payload.fullName,
        }).catch(() => {});

        try {
          await reserveEncryptedUsername({
            uid: cred.user.uid,
            username: cleanHandle,
            email: payload.email,
          });
        } catch (reserveErr) {
          await cred.user.delete().catch(() => {});
          throw reserveErr;
        }

        await ensureEncryptedUserProfile({
          uid: cred.user.uid,
          displayName: cleanHandle || payload.fullName,
          email: payload.email,
        });

        await logSecurityEvent(
          cred.user.uid,
          'sign_in',
          `Created encrypted account (@${cleanHandle})`
        ).catch(() => {});

        void sendEmailVerification(cred.user).catch(() => {});
        await loadWorkspaceData(cred.user);
        setAuthModalOpen(false);
        showToast(
          language === 'ur'
            ? `خوش آمدید @${cleanHandle}! اکاؤنٹ AES-256-GCM سے محفوظ ہو گیا۔`
            : `Welcome @${cleanHandle}! Your profile is encrypted with AES-256-GCM.`
        );
      } finally {
        signupInProgressRef.current = false;
      }
    },
    [language, loadWorkspaceData, showToast]
  );

  const handleSendPasswordReset = useCallback(async (identifier: string) => {
    const trimmed = identifier.trim();
    if (trimmed.includes('@') && !trimmed.startsWith('@')) {
      await sendPasswordResetEmail(auth, trimmed.toLowerCase());
      return;
    }
    await requestAccountRecoveryByUsername(trimmed);
  }, []);

  const handleSendVerificationEmail = useCallback(async () => {
    if (!firebaseUser) return;
    await sendEmailVerification(firebaseUser);
    showToast(
      language === 'ur'
        ? 'تصدیقی ای میل آپ کے ان باکس میں بھیج دی گئی ہے۔'
        : 'Verification email sent. Open the link in your inbox to verify your account.'
    );
  }, [firebaseUser, language, showToast]);

  const handleRefreshEmailVerification = useCallback(async () => {
    if (!firebaseUser) return false;
    await firebaseUser.reload();
    await firebaseUser.getIdToken(true);
    setEmailVerifiedTick((n) => n + 1);
    if (firebaseUser.emailVerified) {
      await logSecurityEvent(
        firebaseUser.uid,
        'security_audit',
        'Verified email for account recovery'
      ).catch(() => {});
      await loadWorkspaceData(firebaseUser);
      showToast(
        language === 'ur'
          ? 'ای میل کامیابی سے تصدیق ہو گئی!'
          : 'Email verified! Account recovery is active.'
      );
      return true;
    }
    showToast(
      language === 'ur'
        ? 'ابھی تصدیق نہیں ہوئی — پہلے اپنے ان باکس میں موجود لنک پر کلک کریں۔'
        : 'Not verified yet — click the link in your inbox first.',
      'info'
    );
    return false;
  }, [firebaseUser, language, loadWorkspaceData, showToast]);

  const handleConfirmRecoveryPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryResetCode || recoveryNewPassword.length < 6) {
      setRecoveryError('Password must be at least 6 characters long.');
      return;
    }
    setRecoveryConfirming(true);
    setRecoveryError('');
    try {
      await confirmPasswordReset(auth, recoveryResetCode, recoveryNewPassword);
      setRecoveryResetCode(null);
      setRecoveryNewPassword('');
      showToast('Password updated! You can now log in across any browser with your new password.');
      openAuthModal('login');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setRecoveryError(
        msg.includes('weak-password')
          ? 'Password must be at least 6 characters long.'
          : 'Recovery link expired or invalid. Please request a new reset email.'
      );
    } finally {
      setRecoveryConfirming(false);
    }
  };

  const handleSignOut = async () => {
    setUserMenuOpen(false);
    stop();
    await signOut(auth);
    showToast('Signed out securely.');
  };

  const handleNavigate = useCallback(
    (view: WorkspaceView) => {
      stop();
      setActiveView(view);
      setModuleContextSummary('');
      setMobileMenuOpen(false);
      if (animationsEnabled) {
        setRouteBarPhase('sweeping');
        window.setTimeout(() => setRouteBarPhase('fading'), 240);
        window.setTimeout(() => setRouteBarPhase('idle'), 520);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [stop, animationsEnabled]
  );

  const handleThemeChange = useCallback(
    async (nextTheme: ThemeKey) => {
      setThemeKey(nextTheme);
      setThemeMenuOpen(false);
      if (firebaseUser) {
        await updateProfileTheme(firebaseUser.uid, nextTheme);
      }
      showToast(`Theme switched to ${THEMES[nextTheme].name}`);
    },
    [firebaseUser, showToast]
  );

  const handleLogScan = useCallback(
    async (module: ModuleName, target: string, risk: RiskLevel, signalsCount: number) => {
      if (!firebaseUser) {
        const localItem: ScanLogItem = {
          id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ownerId: 'guest',
          module,
          target,
          risk,
          signalsCount,
          createdAtMs: Date.now(),
        };
        setScanLogs((prev) => [localItem, ...prev].slice(0, 50));
        return;
      }
      await createScanLog({ uid: firebaseUser.uid, module, target, risk, signalsCount });
      const updated = await fetchScanLogs(firebaseUser.uid);
      setScanLogs(updated);
    },
    [firebaseUser]
  );

  const handleSaveVaultEntry = async (payload: {
    entryId?: string;
    serviceName: string;
    domain: string;
    category: CategoryType;
    username: string;
    password: string;
  }) => {
    if (!firebaseUser) {
      const now = Date.now();
      const entryId = payload.entryId || `session-${now}`;
      const strengthScore = evaluatePasswordStrength(payload.password);
      const previewCipher = btoa(
        unescape(encodeURIComponent(`${payload.username}::${payload.password}`))
      ).slice(0, 32);
      const nextItem: VaultEntryDecrypted = {
        id: entryId,
        serviceName: payload.serviceName,
        domain: payload.domain,
        category: payload.category,
        username: payload.username,
        password: payload.password,
        strengthScore,
        rawEncrypted: {
          id: entryId,
          ownerId: 'guest',
          serviceName: payload.serviceName,
          domain: payload.domain,
          category: payload.category,
          usernameCiphertext: previewCipher,
          usernameIv: 'session-local-preview',
          usernameTag: 'session',
          passwordCiphertext: previewCipher,
          passwordIv: 'session-local-preview',
          passwordTag: 'session',
          encryptionAlgorithm: 'AES-256-GCM',
          strengthScore,
          updatedAt: now,
        },
      };
      setVaultEntries((prev) =>
        payload.entryId
          ? prev.map((e) => (e.id === payload.entryId ? nextItem : e))
          : [nextItem, ...prev]
      );
      await handleLogScan('Password Manager', payload.serviceName, 'Low', 0);
      showToast('Saved in local session. Sign in to sync encrypted records to Cloud Firestore.');
      return;
    }

    await saveEncryptedVaultEntry({
      uid: firebaseUser.uid,
      ...payload,
    });
    await createScanLog({
      uid: firebaseUser.uid,
      module: 'Password Manager',
      target: payload.serviceName,
      risk: 'Low',
      signalsCount: 0,
    });
    await logSecurityEvent(
      firebaseUser.uid,
      'vault_write',
      `${payload.entryId ? 'Updated' : 'Created'} ${payload.serviceName} (AES-256-GCM)`
    );
    const [entries, logs, events] = await Promise.all([
      fetchDecryptedVaultEntries(firebaseUser.uid),
      fetchScanLogs(firebaseUser.uid),
      fetchSecurityEvents(firebaseUser.uid),
    ]);
    setVaultEntries(entries);
    setScanLogs(logs);
    setSecurityEvents(events);
    showToast('Credential encrypted with AES-256-GCM and saved to database.');
  };

  const handleDeleteVaultEntry = async (entryId: string) => {
    if (!firebaseUser) {
      setVaultEntries((prev) => prev.filter((e) => e.id !== entryId));
      showToast('Credential removed from session.');
      return;
    }
    await deleteVaultEntry(firebaseUser.uid, entryId);
    await logSecurityEvent(firebaseUser.uid, 'vault_write', 'Deleted encrypted vault entry');
    const [entries, events] = await Promise.all([
      fetchDecryptedVaultEntries(firebaseUser.uid),
      fetchSecurityEvents(firebaseUser.uid),
    ]);
    setVaultEntries(entries);
    setSecurityEvents(events);
    showToast('Credential deleted from database.');
  };

  const handleClearScanLogs = async () => {
    if (!firebaseUser) {
      setScanLogs([]);
      showToast('Session scan history cleared.');
      return;
    }
    await clearAllScanLogs(firebaseUser.uid);
    setScanLogs([]);
    showToast('Scan history cleared.');
  };

  const handleSavePhisStats = async (bestScore: number, attempts: number) => {
    if (!firebaseUser || !profile) {
      setGuestPhisStats({ bestScore, attempts });
      return;
    }
    await updateProfilePhisStats(firebaseUser.uid, bestScore, attempts);
    setProfile({ ...profile, phisBestScore: bestScore, phisAttempts: attempts });
  };

  const handleUpdateIdentity = async (username: string, email: string) => {
    if (!firebaseUser || !profile) return;
    await updateEncryptedProfileIdentity(firebaseUser.uid, username, email);
    await logSecurityEvent(
      firebaseUser.uid,
      'profile_update',
      'Re-encrypted profile username/email'
    );
    const refreshed = await ensureEncryptedUserProfile({
      uid: firebaseUser.uid,
      displayName: username,
      email,
    });
    const events = await fetchSecurityEvents(firebaseUser.uid);
    setProfile(refreshed);
    setSecurityEvents(events);
    showToast('Username and email encrypted with AES-256-GCM and updated.');
  };

  const handleGenerateAndCopyPassword = useCallback(() => {
    const pw = generateSecurePassword({
      length: 18,
      upper: true,
      lower: true,
      numbers: true,
      symbols: true,
    });
    navigator.clipboard
      .writeText(pw)
      .then(() => showToast('Strong 18-character password copied to clipboard.'))
      .catch(() => showToast('Clipboard unavailable.', 'error'));
  }, [showToast]);

  const pageContext = useMemo<AssistantPageContext>(() => {
    const defaultSummary =
      activeView === 'dashboard'
        ? `Dashboard: ${vaultEntries.length} vault records, ${scanLogs.length} logged scans.`
        : activeView === 'activity'
        ? `Viewing Scan History with ${scanLogs.length} recorded security events.`
        : activeView === 'security'
        ? `Viewing Security Center. AES_MASTER_KEY configured: ${Boolean(cryptoStatus?.keyConfigured)}.`
        : activeView === 'contact'
        ? 'Viewing Contact Information for developer Abdullah Ansar (abdullahansar483@gmail.com, Islamabad).'
        : '';

    return {
      activeView,
      viewTitle: t.views[activeView],
      contextSummary: moduleContextSummary || defaultSummary,
    };
  }, [
    activeView,
    t.views,
    moduleContextSummary,
    vaultEntries.length,
    scanLogs.length,
    cryptoStatus?.keyConfigured,
  ]);

  const displayName = profile?.username || firebaseUser?.displayName || 'Guest';
  const displayEmail = profile?.email || firebaseUser?.email || '';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <MotionConfig reducedMotion={animationsEnabled ? 'user' : 'always'}>
      <div className="min-h-screen flex relative z-10 text-slate-900 dark:text-slate-200">
        {/* Route navigation progress sweep bar */}
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 h-[2px] z-[70] pointer-events-none transition-all duration-300"
          style={{
            width: routeBarPhase === 'idle' ? '0%' : '100%',
            opacity: routeBarPhase === 'sweeping' ? 1 : 0,
            background:
              'linear-gradient(90deg, rgb(var(--cs-accent-500)), rgb(var(--cs-accent-sec-400)))',
            boxShadow: '0 0 10px rgb(var(--cs-accent-sec-400) / 0.8)',
          }}
        />
        <ParticleCanvas enabled={particlesEnabled} themeKey={themeKey} colorMode={colorMode} />
        <CursorFX enabled={animationsEnabled && cursorFxEnabled} themeKey={themeKey} colorMode={colorMode} />

        <WorkspaceSidebar
          activeView={activeView}
          language={language}
          collapsed={sidebarCollapsed}
          mobileOpen={mobileMenuOpen}
          layoutIdPrefix="workspace"
          onSelectView={handleNavigate}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        {/* Main Content Area */}
        <div
          className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
            sidebarCollapsed ? 'lg:ps-20' : 'lg:ps-64'
          }`}
        >
          {/* Top Bar */}
          <header className="h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800/80 bg-white/85 dark:bg-slate-900/70 backdrop-blur-xl sticky top-0 z-20 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="lg:hidden w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
                aria-label="Open navigation menu"
              >
                <Menu className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setSidebarCollapsed((v) => !v)}
                className="hidden lg:flex w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 items-center justify-center text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
                aria-label="Toggle sidebar"
                title="Toggle sidebar (Ctrl+B)"
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen className="w-4 h-4" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" />
                )}
              </button>

              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                <span>{t.controls.workspace}</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600 shrink-0 rtl:rotate-180" />
                <span className="font-semibold accent-text truncate">{t.views[activeView]}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 transition-colors"
                aria-label="Search tools"
              >
                <Search className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                <span className="hidden md:inline">{t.controls.searchTools}</span>
                <kbd className="hidden md:inline px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-[10px] text-slate-500 dark:text-slate-400">
                  Ctrl K
                </kbd>
              </button>

              {/* Accessibility Read Page TTS */}
              {ttsSupported && (
                <button
                  type="button"
                  onClick={readCurrentPage}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                    isReadingPage
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-rose-300'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                  title={isReadingPage ? t.controls.stopReading : t.controls.readPage}
                  aria-label={isReadingPage ? t.controls.stopReading : t.controls.readPage}
                >
                  {isReadingPage ? (
                    <VolumeX className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 accent-sec-text" />
                  )}
                  <span className="hidden xl:inline">
                    {isReadingPage ? t.controls.stopReading : t.controls.readPage}
                  </span>
                </button>
              )}

              {/* Language Toggle EN / Urdu */}
              <button
                type="button"
                onClick={toggleLanguage}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                aria-label="Switch language between English and Urdu"
                title={language === 'en' ? 'Switch to Urdu' : 'Switch to English'}
              >
                <Languages className="w-3.5 h-3.5 accent-sec-text" />
                <span>{language === 'en' ? t.controls.switchToUrdu : t.controls.switchToEnglish}</span>
              </button>

              {/* Dark / Light Mode Toggle */}
              <button
                type="button"
                onClick={toggleColorMode}
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 flex items-center justify-center transition-colors"
                aria-label={colorMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                title={colorMode === 'dark' ? t.controls.lightMode : t.controls.darkMode}
              >
                {colorMode === 'dark' ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-indigo-600" />
                )}
              </button>

              {/* Theme Picker */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setThemeMenuOpen((v) => !v);
                    setUserMenuOpen(false);
                  }}
                  className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 flex items-center justify-center accent-sec-text"
                  aria-label="Change color theme"
                >
                  <Palette className="w-4 h-4" />
                </button>

                <AnimatePresence>
                  {themeMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                      className="absolute ltr:right-0 rtl:left-0 mt-2 w-48 rounded-2xl surface-panel border border-slate-200 dark:border-slate-700 p-2 shadow-2xl z-40 ltr:origin-top-right rtl:origin-top-left"
                    >
                      <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Color Theme
                      </div>
                      {Object.values(THEMES).map((themeItem) => (
                        <button
                          key={themeItem.key}
                          type="button"
                          onClick={() => void handleThemeChange(themeItem.key)}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <span
                            className="w-4 h-4 rounded-full shrink-0"
                            style={{
                              background: `linear-gradient(135deg, ${themeItem.swatchStart}, ${themeItem.swatchEnd})`,
                            }}
                          />
                          <span>{themeItem.name}</span>
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* User Profile Popover or Sign In / Create Account */}
              {firebaseUser ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen((v) => !v);
                      setThemeMenuOpen(false);
                    }}
                    className="flex items-center gap-2 ps-2 pe-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors"
                  >
                    <div className="w-7 h-7 rounded-full accent-btn flex items-center justify-center text-xs font-bold">
                      {initials || 'U'}
                    </div>
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 hidden sm:inline max-w-[110px] truncate">
                      {displayName.split(' ')[0]}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                  </button>

                  <AnimatePresence>
                    {userMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.96 }}
                        transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                        className="absolute ltr:right-0 rtl:left-0 mt-2 w-60 rounded-2xl surface-panel border border-slate-200 dark:border-slate-700 p-2 shadow-2xl z-40 ltr:origin-top-right rtl:origin-top-left"
                      >
                        <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 mb-1">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {displayName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {displayEmail}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setUserMenuOpen(false);
                            handleNavigate('security');
                          }}
                          className="w-full text-start px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors flex items-center gap-2"
                        >
                          <UserLock className="w-3.5 h-3.5 accent-sec-text" /> {t.views.security}
                        </button>
                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="w-full text-start px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors flex items-center gap-2"
                        >
                          <LogOut className="w-3.5 h-3.5" /> {t.controls.signOut}
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className="px-3 py-1.5 rounded-xl accent-btn text-xs font-semibold whitespace-nowrap"
                  >
                    {t.nav.signIn}
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthModal('signup')}
                    className="hidden sm:inline-flex px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap transition-colors"
                  >
                    {language === 'ur' ? 'نیا اکاؤنٹ' : 'Sign up'}
                  </button>
                </div>
              )}
            </div>
          </header>

          {/* Active View with Smooth Transition */}
          <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
            {firebaseUser && !firebaseUser.emailVerified && !verifyBannerDismissed && emailVerifiedTick >= 0 && (
              <div className="mb-6 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-200">
                  <MailCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>
                    {language === 'ur'
                      ? `اپنا ای میل (${firebaseUser.email || ''}) تصدیق کریں تاکہ اکاؤنٹ ریکوری مکمل ہو۔`
                      : `Confirm your email (${firebaseUser.email || ''}) via the link sent to your inbox.`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void sendEmailVerification(firebaseUser)
                        .then(() =>
                          showToast(
                            language === 'ur'
                              ? 'تصدیقی ای میل دوبارہ بھیج دی گئی۔'
                              : 'Verification email sent to your inbox.'
                          )
                        )
                        .catch(() =>
                          showToast('Please wait a moment before requesting another email.', 'error')
                        );
                    }}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold transition-colors"
                  >
                    {language === 'ur' ? 'دوبارہ بھیجیں' : 'Resend Link'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void firebaseUser
                        .reload()
                        .then(async () => {
                          await firebaseUser.getIdToken(true);
                          setEmailVerifiedTick((n) => n + 1);
                          if (firebaseUser.emailVerified) {
                            showToast('Email verified successfully!');
                          } else {
                            showToast('Not verified yet — check your inbox link first.', 'info');
                          }
                        })
                        .catch(() => {});
                    }}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-semibold transition-colors"
                  >
                    {language === 'ur' ? 'تصدیق ہو گئی' : "I've Verified"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setVerifyBannerDismissed(true)}
                    aria-label="Dismiss email verification reminder"
                    className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={activeView}
                initial={{ opacity: 0, y: 12, scale: 0.994 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.996 }}
                transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                className={animationsEnabled ? 'view-cascade' : undefined}
              >
                {activeView === 'dashboard' && (
                  <DashboardView
                    vaultEntries={vaultEntries}
                    scanLogs={scanLogs}
                    onNavigate={handleNavigate}
                    themeKey={themeKey}
                    colorMode={colorMode}
                    language={language}
                    animate={animationsEnabled}
                  />
                )}

                {activeView === 'passwords' && (
                  <PasswordManagerView
                    entries={vaultEntries}
                    loading={vaultLoading}
                    isSignedIn={Boolean(firebaseUser)}
                    onRequireAuth={() => openAuthModal('login')}
                    onSyncVault={
                      firebaseUser ? () => loadWorkspaceData(firebaseUser) : undefined
                    }
                    onSaveEntry={handleSaveVaultEntry}
                    onDeleteEntry={handleDeleteVaultEntry}
                    onNotify={showToast}
                    onContextUpdate={setModuleContextSummary}
                    language={language}
                  />
                )}

                {activeView === 'breach' && (
                  <BreachCheckerView
                    onLogScan={handleLogScan}
                    onContextUpdate={setModuleContextSummary}
                    onSpeakText={speak}
                    speakingId={speakingId}
                    language={language}
                  />
                )}

                {activeView === 'malware' && (
                  <MalwareScanView
                    onLogScan={handleLogScan}
                    onContextUpdate={setModuleContextSummary}
                    onSpeakText={speak}
                    speakingId={speakingId}
                    language={language}
                  />
                )}

                {activeView === 'mail' && (
                  <MailGuardView
                    onLogScan={handleLogScan}
                    onContextUpdate={setModuleContextSummary}
                    onSpeakText={speak}
                    speakingId={speakingId}
                    language={language}
                  />
                )}

                {activeView === 'links' && (
                  <LinkLensView
                    onLogScan={handleLogScan}
                    onContextUpdate={setModuleContextSummary}
                    onSpeakText={speak}
                    speakingId={speakingId}
                    language={language}
                  />
                )}

                {activeView === 'phisaware' && (
                  <PhisAwareView
                    bestScore={profile?.phisBestScore ?? guestPhisStats.bestScore}
                    attempts={profile?.phisAttempts ?? guestPhisStats.attempts}
                    onSaveStats={handleSavePhisStats}
                    onLogScan={handleLogScan}
                    onContextUpdate={setModuleContextSummary}
                    onSpeakText={speak}
                    speakingId={speakingId}
                    language={language}
                  />
                )}

                {activeView === 'activity' && (
                  <ScanHistoryView
                    logs={scanLogs}
                    onClearLogs={handleClearScanLogs}
                    language={language}
                  />
                )}

                {activeView === 'security' && (
                  <SecurityCenterView
                    profile={profile}
                    isSignedIn={Boolean(firebaseUser)}
                    emailVerified={Boolean(firebaseUser?.emailVerified) && emailVerifiedTick >= 0}
                    authEmail={firebaseUser?.email || ''}
                    onRequireAuth={() => openAuthModal('login')}
                    onSendVerificationEmail={handleSendVerificationEmail}
                    onRefreshVerification={handleRefreshEmailVerification}
                    onSendRecoveryEmail={
                      firebaseUser?.email
                        ? () => handleSendPasswordReset(firebaseUser.email || '')
                        : undefined
                    }
                    cryptoStatus={cryptoStatus}
                    securityEvents={securityEvents}
                    themeKey={themeKey}
                    colorMode={colorMode}
                    language={language}
                    particlesEnabled={particlesEnabled}
                    cursorFxEnabled={cursorFxEnabled}
                    animationsEnabled={animationsEnabled}
                    onThemeChange={handleThemeChange}
                    onToggleColorMode={toggleColorMode}
                    onToggleLanguage={toggleLanguage}
                    onToggleParticles={() => setParticlesEnabled((v) => !v)}
                    onToggleCursorFx={toggleCursorFx}
                    onToggleAnimations={() => setAnimationsEnabled((v) => !v)}
                    onUpdateIdentity={handleUpdateIdentity}
                    onNotify={showToast}
                    onSpeakText={speak}
                    speakingId={speakingId}
                  />
                )}

                {activeView === 'contact' && (
                  <ContactView
                    defaultName={profile?.username || firebaseUser?.displayName || ''}
                    defaultEmail={profile?.email || firebaseUser?.email || ''}
                    senderUid={firebaseUser?.uid || 'guest'}
                    isVerifiedAdmin={
                      Boolean(firebaseUser?.emailVerified) &&
                      firebaseUser?.email?.toLowerCase() === 'abdullahansar483@gmail.com'
                    }
                    onNotify={showToast}
                    onContextUpdate={setModuleContextSummary}
                    language={language}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        <AuthPortalModal
          open={authModalOpen}
          initialMode={authModalMode}
          language={language}
          signingInGoogle={signingIn}
          externalError={authError}
          onClose={() => setAuthModalOpen(false)}
          onGoogleSignIn={handleSignIn}
          onEmailOrUsernameLogin={handleEmailOrUsernameLogin}
          onEmailSignUp={handleEmailSignUp}
          onSendPasswordReset={handleSendPasswordReset}
        />

        {/* In-App Email Recovery Password Reset Modal (opened from ?mode=resetPassword&oobCode=...) */}
        <AnimatePresence>
          {recoveryResetCode && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Complete Account Recovery"
            >
              <motion.form
                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.97 }}
                onSubmit={handleConfirmRecoveryPassword}
                className="surface-panel rounded-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md p-6 space-y-4 shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Complete Account Recovery
                  </h2>
                  <button
                    type="button"
                    onClick={() => setRecoveryResetCode(null)}
                    aria-label="Close recovery dialog"
                    className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Email verified for{' '}
                  <strong className="text-slate-900 dark:text-white">{recoveryResetEmail}</strong>.
                  Enter a new password to restore access to your account.
                </p>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={recoveryNewPassword}
                  onChange={(e) => setRecoveryNewPassword(e.target.value)}
                  placeholder="New password (min 6 characters)"
                  aria-label="New password"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
                {recoveryError && (
                  <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                    {recoveryError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={recoveryConfirming || recoveryNewPassword.length < 6}
                  className="w-full py-2.5 rounded-xl accent-btn text-xs font-bold disabled:opacity-50"
                >
                  {recoveryConfirming ? 'Updating Password...' : 'Save New Password'}
                </button>
              </motion.form>
            </motion.div>
          )}
        </AnimatePresence>

        <CommandPalette
          open={paletteOpen}
          isSignedIn={Boolean(firebaseUser)}
          onClose={() => setPaletteOpen(false)}
          onNavigate={handleNavigate}
          onThemeChange={(nextT) => void handleThemeChange(nextT)}
          onGenerateAndCopyPassword={handleGenerateAndCopyPassword}
          onRequireAuth={() => openAuthModal('login')}
          onSignOut={() => void handleSignOut()}
        />

        <ShieldAssistant
          language={language}
          isSignedIn={Boolean(firebaseUser)}
          pageContext={pageContext}
          speakingId={speakingId}
          onSpeakText={speak}
          onStopSpeaking={stop}
          onNavigateView={handleNavigate}
          onRequireSignIn={async () => openAuthModal('login')}
        />

        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              role="status"
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
              className={`fixed bottom-24 ltr:right-6 rtl:left-6 z-50 px-4 py-2.5 rounded-xl text-white font-semibold text-xs shadow-xl ${
                toast.tone === 'error' ? 'bg-rose-600' : 'bg-cyan-600'
              }`}
            >
              {toast.message}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CyberShieldApp />
    </ErrorBoundary>
  );
}
