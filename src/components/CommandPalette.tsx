import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bug,
  Clock,
  GraduationCap,
  KeyRound,
  Link2,
  LogOut,
  MailCheck,
  Palette,
  PieChart,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import type { ThemeKey, WorkspaceView } from '../types';
import { THEMES } from '../lib/themes';
import { EASE_OUT_EXPO } from './MotionPrimitives';

interface CommandItem {
  id: string;
  group: string;
  label: string;
  keywords: string;
  icon: typeof PieChart;
  action: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  isSignedIn?: boolean;
  onClose: () => void;
  onNavigate: (view: WorkspaceView) => void;
  onThemeChange: (theme: ThemeKey) => void;
  onGenerateAndCopyPassword: () => void;
  onRequireAuth?: () => void;
  onSignOut: () => void;
}

export function CommandPalette({
  open,
  isSignedIn = true,
  onClose,
  onNavigate,
  onThemeChange,
  onGenerateAndCopyPassword,
  onRequireAuth,
  onSignOut,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const items = useMemo<CommandItem[]>(() => {
    const base: CommandItem[] = [
      { id: 'v-dash', group: 'Workspace', label: 'Go to Dashboard', keywords: 'home overview', icon: PieChart, action: () => onNavigate('dashboard') },
      { id: 'v-pass', group: 'Workspace', label: 'Open Password Manager', keywords: 'vault credentials aes', icon: KeyRound, action: () => onNavigate('passwords') },
      { id: 'v-breach', group: 'Workspace', label: 'Open Breach Checker', keywords: 'leaks email', icon: UserCheck, action: () => onNavigate('breach') },
      { id: 'v-mal', group: 'Workspace', label: 'Open MalwareScan', keywords: 'files sha256 entropy', icon: Bug, action: () => onNavigate('malware') },
      { id: 'v-mail', group: 'Workspace', label: 'Open MailGuard', keywords: 'email headers spf dkim', icon: MailCheck, action: () => onNavigate('mail') },
      { id: 'v-links', group: 'Workspace', label: 'Open LinkLens', keywords: 'url analyzer phishing', icon: Link2, action: () => onNavigate('links') },
      { id: 'v-phis', group: 'Workspace', label: 'Open PhisAware Lab', keywords: 'quiz training', icon: GraduationCap, action: () => onNavigate('phisaware') },
      { id: 'v-hist', group: 'Workspace', label: 'View Scan History', keywords: 'logs audit', icon: Clock, action: () => onNavigate('activity') },
      { id: 'v-sec', group: 'Workspace', label: 'Open Security Center', keywords: '2fa totp encryption database', icon: ShieldCheck, action: () => onNavigate('security') },
      { id: 'v-contact', group: 'Workspace', label: 'Open Contact Information', keywords: 'contact developer email github abdullah support', icon: Send, action: () => onNavigate('contact') },
      { id: 'a-gen', group: 'Actions', label: 'Generate & Copy Strong Password', keywords: 'random password', icon: Sparkles, action: onGenerateAndCopyPassword },
      ...Object.values(THEMES).map((t) => ({
        id: `t-${t.key}`,
        group: 'Themes',
        label: `Switch Theme: ${t.name}`,
        keywords: 'color appearance palette',
        icon: Palette,
        action: () => onThemeChange(t.key),
      })),
      isSignedIn
        ? { id: 'a-out', group: 'Account', label: 'Sign Out', keywords: 'logout lock', icon: LogOut, action: onSignOut }
        : { id: 'a-in', group: 'Account', label: 'Sign In / Create Account', keywords: 'login signup auth', icon: ShieldCheck, action: () => onRequireAuth?.() },
    ];
    return base;
  }, [isSignedIn, onNavigate, onThemeChange, onGenerateAndCopyPassword, onRequireAuth, onSignOut]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault();
        filtered[selectedIndex].action();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, selectedIndex, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
            className="surface-panel w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 border-b border-slate-200 dark:border-slate-800">
              <Search className="w-4 h-4 text-slate-500 shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                placeholder="Search workspace modules, actions, or themes..."
                className="flex-1 bg-transparent py-3.5 text-sm text-slate-900 dark:text-slate-100 outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
              <kbd className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-[10px] text-slate-500 dark:text-slate-400">
                Esc
              </kbd>
            </div>

            <div className="max-h-[50vh] overflow-y-auto custom-scrollbar p-2 space-y-1">
              {filtered.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">No matching commands</div>
              ) : (
                filtered.map((item, idx) => {
                  const Icon = item.icon;
                  const active = idx === selectedIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => {
                        item.action();
                        onClose();
                      }}
                      className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-sm text-left transition-colors ${
                        active
                          ? 'bg-slate-200/80 dark:bg-slate-800 text-slate-950 dark:text-white'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center accent-sec-text shrink-0">
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span className="flex-1 truncate">{item.label}</span>
                      <span className="text-[11px] text-slate-500">{item.group}</span>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
