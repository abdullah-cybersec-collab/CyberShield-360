import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Copy,
  Database,
  Eye,
  EyeOff,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { evaluatePasswordStrength, generateSecurePassword } from '../../lib/cryptoClient';
import { CipherText, EASE_OUT_EXPO, SpotlightCard } from '../MotionPrimitives';
import type { CategoryType, Language, VaultEntryDecrypted } from '../../types';

interface PasswordManagerViewProps {
  entries: VaultEntryDecrypted[];
  loading: boolean;
  isSignedIn?: boolean;
  onRequireAuth?: () => void;
  onSyncVault?: () => Promise<void>;
  onSaveEntry: (payload: {
    entryId?: string;
    serviceName: string;
    domain: string;
    category: CategoryType;
    username: string;
    password: string;
  }) => Promise<void>;
  onDeleteEntry: (entryId: string) => Promise<void>;
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
  onContextUpdate?: (summary: string) => void;
  language?: Language;
}

const CATEGORIES: Array<'ALL' | CategoryType> = [
  'ALL',
  'Social Media',
  'Developer',
  'Financial',
  'Personal',
];

export function PasswordManagerView({
  entries,
  loading,
  isSignedIn = true,
  onRequireAuth,
  onSyncVault,
  onSaveEntry,
  onDeleteEntry,
  onNotify,
  onContextUpdate,
  language = 'en',
}: PasswordManagerViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | CategoryType>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [revealPassword, setRevealPassword] = useState(false);
  const [showCiphertext, setShowCiphertext] = useState(false);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [serviceName, setServiceName] = useState('');
  const [domain, setDomain] = useState('');
  const [category, setCategory] = useState<CategoryType>('Developer');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Generator state
  const [genLength, setGenLength] = useState(16);
  const [genUpper, setGenUpper] = useState(true);
  const [genLower, setGenLower] = useState(true);
  const [genNumbers, setGenNumbers] = useState(true);
  const [genSymbols, setGenSymbols] = useState(true);
  const [generatedPassword, setGeneratedPassword] = useState(() =>
    generateSecurePassword({ length: 16, upper: true, lower: true, numbers: true, symbols: true })
  );

  const regeneratePassword = (
    opts?: Partial<{
      length: number;
      upper: boolean;
      lower: boolean;
      numbers: boolean;
      symbols: boolean;
    }>
  ) => {
    const next = generateSecurePassword({
      length: opts?.length ?? genLength,
      upper: opts?.upper ?? genUpper,
      lower: opts?.lower ?? genLower,
      numbers: opts?.numbers ?? genNumbers,
      symbols: opts?.symbols ?? genSymbols,
    });
    setGeneratedPassword(next);
    return next;
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((item) => {
      const matchesQuery =
        !q ||
        item.serviceName.toLowerCase().includes(q) ||
        item.username.toLowerCase().includes(q) ||
        item.domain.toLowerCase().includes(q);
      const matchesCategory = categoryFilter === 'ALL' || item.category === categoryFilter;
      return matchesQuery && matchesCategory;
    });
  }, [entries, search, categoryFilter]);

  useEffect(() => {
    if (entries.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !entries.some((e) => e.id === selectedId)) {
      setSelectedId(entries[0].id);
      setRevealPassword(false);
    }
  }, [entries, selectedId]);

  const selected = useMemo(
    () => entries.find((e) => e.id === selectedId) || null,
    [entries, selectedId]
  );

  const strongCount = entries.filter((e) => e.strengthScore >= 80).length;
  const mediumCount = entries.filter((e) => e.strengthScore >= 60 && e.strengthScore < 80).length;
  const weakCount = entries.filter((e) => e.strengthScore < 60).length;

  useEffect(() => {
    if (!onContextUpdate) return;
    if (entries.length === 0) {
      onContextUpdate('Vault currently has 0 stored credentials.');
      return;
    }
    const selMeta = selected
      ? `Selected service: ${selected.serviceName} (${selected.category}, password health ${selected.strengthScore}/100).`
      : '';
    onContextUpdate(
      `AES-256-GCM vault has ${entries.length} credentials (${strongCount} strong, ${mediumCount} medium, ${weakCount} weak). ${selMeta}`
    );
  }, [entries.length, strongCount, mediumCount, weakCount, selected, onContextUpdate]);

  const copyValue = async (val: string, label: string) => {
    if (!val) return;
    try {
      await navigator.clipboard.writeText(val);
      onNotify(`${label} copied to clipboard`);
    } catch {
      onNotify('Copy failed — select text manually', 'error');
    }
  };

  const openAddModal = () => {
    setEditingId(undefined);
    setServiceName('');
    setDomain('');
    setCategory('Developer');
    setUsername('');
    setPassword('');
    setModalOpen(true);
  };

  const openEditModal = (entry: VaultEntryDecrypted) => {
    setEditingId(entry.id);
    setServiceName(entry.serviceName);
    setDomain(entry.domain);
    setCategory(entry.category);
    setUsername(entry.decryptionError ? '' : entry.username);
    setPassword(entry.decryptionError ? '' : entry.password);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceName.trim() || !username.trim() || !password) {
      onNotify('Service name, username/email, and password are required.', 'error');
      return;
    }
    setSaving(true);
    try {
      await onSaveEntry({
        entryId: editingId,
        serviceName: serviceName.trim(),
        domain: domain.trim(),
        category,
        username: username.trim(),
        password,
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const strengthLabel = (score: number) =>
    score >= 80 ? 'Strong' : score >= 60 ? 'Medium' : 'Weak';

  const strengthTextColor = (score: number) =>
    score >= 80
      ? 'text-emerald-600 dark:text-emerald-400'
      : score >= 60
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-rose-600 dark:text-rose-400';

  const strengthBarColor = (score: number) =>
    score >= 80 ? 'bg-emerald-500' : score >= 60 ? 'bg-amber-500' : 'bg-rose-500';

  const isUr = language === 'ur';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="surface-panel rounded-3xl p-6 border-cyan-500/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider accent-sec-text">
            <Lock className="w-3.5 h-3.5" />
            <span>
              {isUr
                ? 'ماسٹر والٹ · AES-256-GCM'
                : 'Master Vault · AES-256-GCM'}
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {isUr ? 'پاس ورڈ مینیجر' : 'Password Manager'}
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {isUr
              ? 'یوزرنیم، ای میلز اور پاس ورڈز کلاؤڈ فائر اسٹور میں محفوظ کرنے سے پہلے سرور پر AES-256-GCM سے انکرپٹ کیے جاتے ہیں۔'
              : 'Usernames, emails, and passwords are encrypted on the server via AES-256-GCM before saving to Cloud Firestore.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {isSignedIn ? (
            <>
              <div className="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{isUr ? 'کلاؤڈ ڈیٹا بیس سنک فعال' : 'Cloud DB Synced'}</span>
              </div>
              {onSyncVault && (
                <button
                  type="button"
                  onClick={() => void onSyncVault()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isUr ? 'ڈیٹا بیس سنک' : 'Sync'}</span>
                </button>
              )}
            </>
          ) : (
            onRequireAuth && (
              <button
                type="button"
                onClick={onRequireAuth}
                className="px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>
                  {isUr
                    ? 'تمام براؤزرز میں محفوظ کرنے کے لیے لاگ ان کریں'
                    : 'Sign In to Save Across Browsers'}
                </span>
              </button>
            )
          )}
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl accent-btn text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" /> {isUr ? 'نیا پاس ورڈ شامل کریں' : 'Add New Credential'}
          </button>
        </div>
      </div>

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column: Search, Filter & List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute ltr:left-3.5 rtl:right-3.5 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  isUr
                    ? 'سروس، یوزرنیم یا ڈومین تلاش کریں...'
                    : 'Search by service name, username, or domain...'
                }
                className="w-full ltr:pl-10 ltr:pr-4 rtl:pr-10 rtl:pl-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | CategoryType)}
              aria-label="Filter by category"
              className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'ALL' ? (isUr ? 'تمام اقسام' : 'All Categories') : cat}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="surface-panel rounded-2xl p-8 text-center text-xs text-slate-600 dark:text-slate-400">
              {isUr
                ? 'ڈیٹا بیس سے والٹ انکرپشن کھولی جا رہی ہے...'
                : 'Decrypting vault entries from database...'}
            </div>
          ) : filtered.length === 0 ? (
            <div className="surface-panel rounded-2xl p-10 text-center space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {entries.length === 0
                  ? 'Your encrypted vault is empty. Add your first credential to store it safely with AES-256-GCM.'
                  : 'No credentials match your current search or category filter.'}
              </p>
              {entries.length === 0 && (
                <button
                  type="button"
                  onClick={openAddModal}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl accent-btn text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Add First Credential
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filtered.map((item, idx) => {
                const active = item.id === selected?.id;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.22,
                      delay: Math.min(idx * 0.03, 0.2),
                      ease: EASE_OUT_EXPO,
                    }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => {
                      setSelectedId(item.id);
                      setRevealPassword(false);
                      setConfirmDeleteId(null);
                    }}
                    className={`w-full text-start p-4 rounded-2xl border transition-all flex items-center justify-between gap-4 ${
                      active
                        ? 'bg-blue-50/90 dark:bg-slate-800/85 border-blue-500/60 shadow-lg'
                        : 'bg-white/90 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-white dark:hover:bg-slate-900/90'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-bold text-sm accent-sec-text shrink-0">
                        {item.serviceName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {item.serviceName}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400 font-mono truncate">
                          {item.username}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-xs shrink-0">
                      <span className="text-slate-500 hidden sm:inline">{item.category}</span>
                      <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">·</span>
                      <span className={`font-semibold ${strengthTextColor(item.strengthScore)}`}>
                        {strengthLabel(item.strengthScore)}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}

          {/* Summary Bar */}
          <div className="p-3.5 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            <span>{entries.length} credentials stored</span>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Strong: <b className="text-slate-900 dark:text-slate-200">{strongCount}</b>
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                Medium: <b className="text-slate-900 dark:text-slate-200">{mediumCount}</b>
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                Weak: <b className="text-slate-900 dark:text-slate-200">{weakCount}</b>
              </span>
            </div>
          </div>
        </div>

        {/* Right column: Detail Inspector & Generator */}
        <div className="lg:col-span-5 space-y-6">
          <SpotlightCard className="surface-panel rounded-2xl p-6 space-y-5">
            {!selected ? (
              <div className="py-10 text-center text-xs text-slate-500">
                Select a credential from the vault list to inspect or manage it.
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-bold text-base accent-sec-text shrink-0">
                      {selected.serviceName.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
                        {selected.serviceName}
                      </h2>
                      {/^https?:\/\//i.test(selected.domain) ? (
                        <a
                          href={selected.domain}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs accent-sec-text hover:underline truncate block"
                        >
                          {selected.domain}
                        </a>
                      ) : (
                        <span className="text-xs text-slate-500">—</span>
                      )}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-semibold shrink-0 ${strengthTextColor(
                      selected.strengthScore
                    )}`}
                  >
                    {strengthLabel(selected.strengthScore)}
                  </span>
                </div>

                {/* Username / Email */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                    Username / Email (AES-256-GCM Encrypted in DB)
                  </label>
                  <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <span className="text-xs font-mono text-slate-900 dark:text-slate-200 truncate">
                      {selected.username}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyValue(selected.username, 'Username/Email')}
                      className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white p-1 shrink-0"
                      title="Copy username"
                      aria-label="Copy username or email"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                    Password (AES-256-GCM Encrypted in DB)
                  </label>
                  <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <input
                      type={revealPassword ? 'text' : 'password'}
                      readOnly
                      value={selected.password}
                      aria-label="Credential password"
                      className="bg-transparent font-mono text-xs text-slate-900 dark:text-slate-200 focus:outline-none w-full"
                    />
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setRevealPassword((v) => !v)}
                        className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white p-1"
                        title={revealPassword ? 'Hide password' : 'Show password'}
                        aria-label={revealPassword ? 'Hide password' : 'Show password'}
                      >
                        {revealPassword ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => copyValue(selected.password, 'Password')}
                        className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white p-1"
                        title="Copy password"
                        aria-label="Copy password"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Health Score */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-300">
                      Password Health Score
                    </span>
                    <span
                      className={`font-bold font-mono tabular-nums ${strengthTextColor(
                        selected.strengthScore
                      )}`}
                    >
                      {selected.strengthScore}/100
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: selected.strengthScore / 100 }}
                      transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
                      className={`h-full w-full origin-left ${strengthBarColor(selected.strengthScore)}`}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-600 dark:text-slate-400 pt-1">
                    <div className="flex items-center gap-1.5">
                      <Check
                        className={`w-3 h-3 ${
                          selected.password.length >= 12
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-400 dark:text-slate-600'
                        }`}
                      />
                      <span>12+ characters</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Check
                        className={`w-3 h-3 ${
                          /[A-Z]/.test(selected.password)
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-400 dark:text-slate-600'
                        }`}
                      />
                      <span>Uppercase</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Check
                        className={`w-3 h-3 ${
                          /[0-9]/.test(selected.password)
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-400 dark:text-slate-600'
                        }`}
                      />
                      <span>Numbers</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Check
                        className={`w-3 h-3 ${
                          /[^A-Za-z0-9]/.test(selected.password)
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-400 dark:text-slate-600'
                        }`}
                      />
                      <span>Symbols</span>
                    </div>
                  </div>
                </div>

                {/* Encrypted DB Record Verification Toggle */}
                <div>
                  <button
                    type="button"
                    onClick={() => setShowCiphertext((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold accent-sec-text hover:underline"
                  >
                    <Database className="w-3.5 h-3.5" />
                    <span>
                      {showCiphertext
                        ? 'Hide AES-256-GCM Database Ciphertext'
                        : 'Inspect AES-256-GCM Database Ciphertext'}
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {showCiphertext && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                        className="overflow-hidden"
                      >
                        <div className="mt-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-[11px] font-mono">
                          <div className="text-slate-600 dark:text-slate-400">
                            Algorithm:{' '}
                            <span className="text-emerald-600 dark:text-emerald-400">
                              AES-256-GCM
                            </span>
                          </div>
                          <div className="text-slate-600 dark:text-slate-400 break-all">
                            usernameCiphertext:{' '}
                            <span className="text-cyan-700 dark:text-cyan-300">
                              <CipherText text={selected.rawEncrypted.usernameCiphertext} />
                            </span>
                          </div>
                          <div className="text-slate-600 dark:text-slate-400 break-all">
                            usernameIv:{' '}
                            <span className="text-slate-800 dark:text-slate-300">
                              {selected.rawEncrypted.usernameIv}
                            </span>
                          </div>
                          <div className="text-slate-600 dark:text-slate-400 break-all">
                            passwordCiphertext:{' '}
                            <span className="text-cyan-700 dark:text-cyan-300">
                              <CipherText text={selected.rawEncrypted.passwordCiphertext} />
                            </span>
                          </div>
                          <div className="text-slate-600 dark:text-slate-400 break-all">
                            passwordIv:{' '}
                            <span className="text-slate-800 dark:text-slate-300">
                              {selected.rawEncrypted.passwordIv}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openEditModal(selected)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-blue-600/15 hover:bg-blue-600/25 text-blue-700 dark:text-blue-300 border border-blue-500/30 text-xs font-semibold transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>

                  {confirmDeleteId === selected.id ? (
                    <div className="flex-1 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteEntry(selected.id);
                          setConfirmDeleteId(null);
                        }}
                        className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-300 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(selected.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-rose-600/15 hover:bg-rose-600/25 text-rose-700 dark:text-rose-300 border border-rose-500/30 text-xs font-semibold transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  )}
                </div>
              </>
            )}
          </SpotlightCard>

          {/* Password Generator */}
          <SpotlightCard className="surface-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 accent-sec-text" />
                <span>Password Generator</span>
              </h3>
              <button
                type="button"
                onClick={() => regeneratePassword()}
                className="text-xs font-semibold accent-sec-text hover:underline"
              >
                Generate New
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <span className="font-mono text-sm font-semibold accent-sec-text truncate">
                <CipherText text={generatedPassword} />
              </span>
              <button
                type="button"
                onClick={() => copyValue(generatedPassword, 'Generated password')}
                className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 shrink-0"
                aria-label="Copy generated password"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-1 tabular-nums">
                  <span>Length</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{genLength}</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={32}
                  value={genLength}
                  onChange={(e) => {
                    const len = Number(e.target.value);
                    setGenLength(len);
                    regeneratePassword({ length: len });
                  }}
                  aria-label="Generated password length"
                  className="w-full accent-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-slate-700 dark:text-slate-300">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={genUpper}
                    onChange={(e) => {
                      setGenUpper(e.target.checked);
                      regeneratePassword({ upper: e.target.checked });
                    }}
                    className="accent-cyan-500"
                  />
                  <span>Uppercase</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={genLower}
                    onChange={(e) => {
                      setGenLower(e.target.checked);
                      regeneratePassword({ lower: e.target.checked });
                    }}
                    className="accent-cyan-500"
                  />
                  <span>Lowercase</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={genNumbers}
                    onChange={(e) => {
                      setGenNumbers(e.target.checked);
                      regeneratePassword({ numbers: e.target.checked });
                    }}
                    className="accent-cyan-500"
                  />
                  <span>Numbers</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={genSymbols}
                    onChange={(e) => {
                      setGenSymbols(e.target.checked);
                      regeneratePassword({ symbols: e.target.checked });
                    }}
                    className="accent-cyan-500"
                  />
                  <span>Symbols</span>
                </label>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </div>

      {/* Add / Edit Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={editingId ? 'Edit Credential' : 'Add New Credential'}
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setModalOpen(false);
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
              className="surface-panel rounded-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 accent-sec-text" />
                  <span>
                    {editingId ? 'Edit Encrypted Credential' : 'Add Encrypted Credential'}
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white p-1"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Service Name
                  </label>
                  <input
                    required
                    value={serviceName}
                    onChange={(e) => setServiceName(e.target.value)}
                    placeholder="e.g. GitHub"
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Domain URL
                  </label>
                  <input
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    placeholder="https://github.com"
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as CategoryType)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                  >
                    <option value="Developer">Developer</option>
                    <option value="Social Media">Social Media</option>
                    <option value="Financial">Financial</option>
                    <option value="Personal">Personal</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Login ID (Username / Email){' '}
                    <span className="text-slate-500">(encrypted with AES-256)</span>
                  </label>
                  <input
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="login ID, username, or email@example.com"
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Password <span className="text-slate-500">(encrypted with AES-256)</span>
                  </label>
                  <div className="relative">
                    <input
                      required
                      type="text"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter or generate password"
                      className="w-full p-2.5 ltr:pr-20 rtl:pl-20 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200 font-mono focus:outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setPassword(regeneratePassword())}
                      className="absolute ltr:right-2 rtl:left-2 top-1.5 px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 accent-sec-text text-[11px] font-semibold"
                    >
                      Auto-Fill
                    </button>
                  </div>
                  {password && (
                    <div className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                      Strength:{' '}
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {evaluatePasswordStrength(password)}/100
                      </span>
                    </div>
                  )}
                </div>

                <div className="pt-3 flex gap-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 py-2.5 rounded-xl accent-btn font-semibold transition-colors disabled:opacity-60"
                  >
                    {saving ? 'Encrypting & Saving...' : 'Encrypt & Save'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-300 font-semibold transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
