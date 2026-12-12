import { AnimatePresence, motion } from 'motion/react';
import {
  Bug,
  GraduationCap,
  History,
  Link2,
  MailCheck,
  PieChart,
  Send,
  Shield,
  UserCheck,
  UserLock,
  Vault,
} from 'lucide-react';
import { UI_TEXT } from '../lib/i18n';
import type { Language, WorkspaceView } from '../types';

export interface SidebarNavItem {
  view: WorkspaceView;
  section: 'core' | 'system';
  icon: typeof PieChart;
  colorClass: string;
  badgeText?: string;
  badgeTone?: 'cyan' | 'rose';
}

export const SIDEBAR_NAV_ITEMS: SidebarNavItem[] = [
  {
    view: 'dashboard',
    section: 'core',
    icon: PieChart,
    colorClass: 'text-blue-500 dark:text-blue-400',
  },
  {
    view: 'passwords',
    section: 'core',
    icon: Vault,
    colorClass: 'text-cyan-600 dark:text-cyan-400',
    badgeText: 'NEW',
    badgeTone: 'cyan',
  },
  {
    view: 'breach',
    section: 'core',
    icon: UserCheck,
    colorClass: 'text-rose-500 dark:text-rose-400',
    badgeText: 'NEW',
    badgeTone: 'rose',
  },
  {
    view: 'malware',
    section: 'core',
    icon: Bug,
    colorClass: 'text-purple-500 dark:text-purple-400',
  },
  {
    view: 'mail',
    section: 'core',
    icon: MailCheck,
    colorClass: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    view: 'links',
    section: 'core',
    icon: Link2,
    colorClass: 'text-amber-500 dark:text-amber-400',
  },
  {
    view: 'phisaware',
    section: 'core',
    icon: GraduationCap,
    colorClass: 'text-pink-500 dark:text-pink-400',
  },
  {
    view: 'activity',
    section: 'system',
    icon: History,
    colorClass: 'text-slate-500 dark:text-slate-400',
  },
  {
    view: 'security',
    section: 'system',
    icon: UserLock,
    colorClass: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    view: 'contact',
    section: 'system',
    icon: Send,
    colorClass: 'text-sky-600 dark:text-sky-400',
  },
];

interface WorkspaceSidebarProps {
  activeView: WorkspaceView;
  language: Language;
  collapsed: boolean;
  mobileOpen: boolean;
  layoutIdPrefix?: string;
  onSelectView: (view: WorkspaceView) => void;
  onCloseMobile: () => void;
}

export function WorkspaceSidebar({
  activeView,
  language,
  collapsed,
  mobileOpen,
  layoutIdPrefix = 'cs360',
  onSelectView,
  onCloseMobile,
}: WorkspaceSidebarProps) {
  const t = UI_TEXT[language];
  const coreItems = SIDEBAR_NAV_ITEMS.filter((i) => i.section === 'core');
  const systemItems = SIDEBAR_NAV_ITEMS.filter((i) => i.section === 'system');

  const renderNavButton = (item: SidebarNavItem) => {
    const Icon = item.icon;
    const active = activeView === item.view;
    const label = t.views[item.view];

    return (
      <button
        key={item.view}
        type="button"
        title={collapsed ? label : undefined}
        onClick={() => onSelectView(item.view)}
        className={`group relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-colors whitespace-nowrap ${
          collapsed ? 'lg:justify-center lg:px-0' : ''
        } ${
          active
            ? 'text-slate-950 dark:text-white font-semibold'
            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/55 hover:text-slate-950 dark:hover:text-white'
        }`}
      >
        {active && (
          <motion.span
            layoutId={`${layoutIdPrefix}-sidebar-active-bg`}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="absolute inset-0 rounded-xl bg-blue-50/90 dark:bg-[#1e2636] border border-blue-500/25 dark:border-slate-700/70 shadow-sm -z-0"
            aria-hidden="true"
          />
        )}

        <Icon
          className={`w-[17px] h-[17px] shrink-0 relative z-10 transition-transform duration-200 group-hover:scale-110 ${item.colorClass}`}
        />

        {!collapsed && <span className="truncate relative z-10">{label}</span>}

        {!collapsed && item.badgeText && (
          <span
            className={`ms-auto relative z-10 text-[10px] font-bold tracking-wide px-2 py-0.5 rounded-md border ${
              item.badgeTone === 'cyan'
                ? 'bg-cyan-500/15 dark:bg-[#0e3446] text-cyan-700 dark:text-cyan-300 border-cyan-500/20'
                : 'bg-rose-500/15 dark:bg-[#3e1625] text-rose-700 dark:text-rose-300 border-rose-500/20'
            }`}
          >
            {item.badgeText}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-black/60 z-30 lg:hidden"
            onClick={onCloseMobile}
          />
        )}
      </AnimatePresence>

      <aside
        aria-label={t.sidebar.coreModules}
        data-mobile-open={mobileOpen ? 'true' : 'false'}
        className={`cs-sidebar fixed inset-y-0 ltr:left-0 rtl:right-0 z-40 bg-white/95 dark:bg-[#0b1220]/95 ltr:border-r rtl:border-l border-slate-200 dark:border-slate-800/80 backdrop-blur-xl flex flex-col transition-all duration-200 w-64 ${
          collapsed ? 'lg:w-20' : 'lg:w-64'
        }`}
      >
        {/* Brand Header */}
        <div
          className={`h-16 px-4 flex items-center gap-3 border-b border-slate-200 dark:border-slate-800/80 ${
            collapsed ? 'lg:justify-center lg:px-0' : ''
          }`}
        >
          <div className="relative shrink-0">
            <span
              aria-hidden="true"
              className="absolute -inset-1 rounded-2xl bg-blue-500/20 blur-md pointer-events-none"
            />
            <div className="relative w-10 h-10 rounded-xl accent-btn flex items-center justify-center shadow-lg shadow-blue-500/25">
              <Shield className="w-5 h-5 fill-white/95 text-white" />
            </div>
          </div>

          {!collapsed && (
            <div className="min-w-0">
              <div className="font-extrabold text-[15px] leading-tight text-slate-900 dark:text-white truncate">
                {language === 'en' ? (
                  <>
                    CyberShield <span className="text-blue-600 dark:text-blue-400">360</span>
                  </>
                ) : (
                  t.brand
                )}
              </div>
              <div className="text-[9.5px] font-bold tracking-[0.16em] uppercase text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {t.sidebar.subtitle}
              </div>
            </div>
          )}
        </div>

        {/* Navigation Sections */}
        <div className="flex-1 overflow-y-auto px-3 py-5 custom-scrollbar space-y-6">
          <div>
            {!collapsed && (
              <div className="px-3 mb-2 text-[11px] font-bold tracking-[0.08em] uppercase text-slate-500 dark:text-slate-400">
                {t.sidebar.coreModules}
              </div>
            )}
            <nav className="space-y-1">{coreItems.map(renderNavButton)}</nav>
          </div>

          <div>
            {!collapsed && (
              <div className="px-3 mb-2 text-[11px] font-bold tracking-[0.08em] uppercase text-slate-500 dark:text-slate-400">
                {t.sidebar.systemLogs}
              </div>
            )}
            <nav className="space-y-1">{systemItems.map(renderNavButton)}</nav>
          </div>
        </div>

        {/* Bottom AES Vault Protection Card */}
        {!collapsed && (
          <div className="p-3.5 m-3 rounded-xl bg-slate-50 dark:bg-[#080d18] border border-slate-200 dark:border-slate-800/80 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
            <strong className="text-slate-900 dark:text-slate-200 flex items-center gap-1.5 mb-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 shadow-[0_0_8px_rgba(52,211,153,0.75)]" />
              <span className="truncate">{t.sidebar.vaultBadgeTitle}</span>
            </strong>
            {t.sidebar.vaultBadgeDesc}
          </div>
        )}
      </aside>
    </>
  );
}
