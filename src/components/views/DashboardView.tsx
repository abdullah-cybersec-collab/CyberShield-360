import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Bug,
  Cpu,
  Database,
  KeyRound,
  Link2,
  MailCheck,
  Shield,
  UserCheck,
  Zap,
} from 'lucide-react';
import { ThreatGlobe } from '../ThreatGlobe';
import { AnimatedNumber, EASE_OUT_EXPO, SpotlightCard } from '../MotionPrimitives';
import { UI_TEXT } from '../../lib/i18n';
import type {
  ColorMode,
  Language,
  ScanLogItem,
  ThemeKey,
  VaultEntryDecrypted,
  WorkspaceView,
} from '../../types';

interface DashboardViewProps {
  vaultEntries: VaultEntryDecrypted[];
  scanLogs: ScanLogItem[];
  onNavigate: (view: WorkspaceView) => void;
  themeKey: ThemeKey;
  colorMode: ColorMode;
  language: Language;
  animate: boolean;
}

export function DashboardView({
  vaultEntries,
  scanLogs,
  onNavigate,
  themeKey,
  colorMode,
  language,
  animate,
}: DashboardViewProps) {
  const t = UI_TEXT[language].dashboard;
  const breachChecksCount = scanLogs.filter((l) => l.module === 'Breach Checker').length;
  const filesScannedCount = scanLogs.filter((l) => l.module === 'MalwareScan').length;
  const threatFlagsCount = scanLogs.filter((l) => l.risk === 'High' || l.risk === 'Medium').length;

  const quickLaunchCards: Array<{
    view: WorkspaceView;
    title: string;
    desc: string;
    cta: string;
    icon: typeof KeyRound;
    colorClass: string;
    iconBoxClass: string;
    cardBorderClass: string;
  }> = [
    {
      view: 'passwords',
      title: UI_TEXT[language].views.passwords,
      desc:
        language === 'ur'
          ? 'پاس ورڈز اور یوزرنیم/ای میلز کے لیے AES-256-GCM انکرپٹڈ والٹ اور مضبوط پاس ورڈ جنریٹر۔'
          : 'AES-256-GCM encrypted vault for passwords and usernames/emails, with strength audits and password generation.',
      cta: language === 'ur' ? 'والٹ کھولیں' : 'Access Vault',
      icon: KeyRound,
      colorClass: 'text-cyan-600 dark:text-cyan-400',
      iconBoxClass:
        'bg-cyan-500/10 border-cyan-500/20 text-cyan-600 dark:text-cyan-400 group-hover:bg-cyan-500 group-hover:text-white',
      cardBorderClass: 'border-cyan-500/20',
    },
    {
      view: 'breach',
      title: UI_TEXT[language].views.breach,
      desc:
        language === 'ur'
          ? 'چیک کریں کہ آیا کوئی ای میل یا اکاؤنٹ تاریخی ڈیٹا لیک ریکارڈز میں شامل ہے۔'
          : 'Check if an email address or handle appears in historical leak compilations and exposure records.',
      cta: language === 'ur' ? 'بریچ چیک کریں' : 'Check Email Breaches',
      icon: UserCheck,
      colorClass: 'text-rose-600 dark:text-rose-400',
      iconBoxClass:
        'bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400 group-hover:bg-rose-500 group-hover:text-white',
      cardBorderClass: 'border-rose-500/20',
    },
    {
      view: 'malware',
      title: UI_TEXT[language].views.malware,
      desc:
        language === 'ur'
          ? 'براؤزر کے اندر مقامی فائل اسکینر SHA-256 ہیش اور اینٹروپی تجزیہ کے ساتھ۔'
          : 'On-device static file inspection with SHA-256 fingerprinting, Shannon byte entropy, and heuristic rules.',
      cta: language === 'ur' ? 'فائل اسکین کریں' : 'Scan File',
      icon: Bug,
      colorClass: 'text-purple-600 dark:text-purple-400',
      iconBoxClass:
        'bg-purple-500/10 border-purple-500/20 text-purple-600 dark:text-purple-400 group-hover:bg-purple-500 group-hover:text-white',
      cardBorderClass: '',
    },
    {
      view: 'mail',
      title: UI_TEXT[language].views.mail,
      desc:
        language === 'ur'
          ? 'ای میل ہیڈرز، SPF/DKIM/DMARC ناکامیوں اور فشنگ علامات کا فوری معائنہ کریں۔'
          : 'Analyze email headers, evaluate SPF/DKIM/DMARC failures, and spot phishing indicators.',
      cta: language === 'ur' ? 'ای میل دیکھیں' : 'Inspect Email',
      icon: MailCheck,
      colorClass: 'text-emerald-600 dark:text-emerald-400',
      iconBoxClass:
        'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white',
      cardBorderClass: '',
    },
    {
      view: 'links',
      title: UI_TEXT[language].views.links,
      desc:
        language === 'ur'
          ? 'مشکوک لنکس کو کھولے بغیر جعلی ڈومینز اور ری ڈائریکٹ خطرات چیک کریں۔'
          : 'Evaluate suspicious URLs without visiting them, uncovering punycode lookalikes and risky redirects.',
      cta: language === 'ur' ? 'لنک اسکین کریں' : 'Analyze Link',
      icon: Link2,
      colorClass: 'text-amber-600 dark:text-amber-400',
      iconBoxClass:
        'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400 group-hover:bg-amber-500 group-hover:text-white',
      cardBorderClass: '',
    },
  ];

  const kpis = [
    {
      label: t.kpiVault,
      value: vaultEntries.length,
      sub: t.kpiVaultSub,
      icon: KeyRound,
      colorClass: 'text-cyan-600 dark:text-cyan-400',
      badgeClass: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400',
    },
    {
      label: t.kpiBreach,
      value: breachChecksCount,
      sub: t.kpiBreachSub,
      icon: Database,
      colorClass: 'text-rose-600 dark:text-rose-400',
      badgeClass: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
    },
    {
      label: t.kpiMalware,
      value: filesScannedCount,
      sub: t.kpiMalwareSub,
      icon: Cpu,
      colorClass: 'text-purple-600 dark:text-purple-400',
      badgeClass: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
    },
    {
      label: t.kpiFlags,
      value: threatFlagsCount,
      sub: t.kpiFlagsSub,
      icon: AlertTriangle,
      colorClass: 'text-amber-600 dark:text-amber-400',
      badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <SpotlightCard
        className={`rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row items-center justify-between gap-8 border-blue-500/20 bg-gradient-to-r from-blue-50/90 via-white to-cyan-50/70 dark:from-blue-950/35 dark:via-slate-900/85 dark:to-slate-900/95 ${
          animate ? 'hero-scanline' : ''
        }`}
      >
        <div className="space-y-4 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider accent-text">
            <Zap className="w-3.5 h-3.5" />
            <span>{t.eyebrow}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
            {t.titleBefore} <br className="hidden sm:inline" />
            <span className="accent-gradient-text">{t.titleAccent}</span>
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {t.subtitle}
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onNavigate('passwords')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl accent-btn text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <KeyRound className="w-3.5 h-3.5" /> {t.openVaultBtn}
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onNavigate('breach')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <UserCheck className="w-3.5 h-3.5" /> {t.runBreachBtn}
            </motion.button>
          </div>
        </div>

        <div className={`hidden md:flex shrink-0 pe-2 ${animate ? 'animate-float-gentle' : ''}`}>
          <ThreatGlobe size={228} themeKey={themeKey} colorMode={colorMode} animate={animate} showRadar />
        </div>
      </SpotlightCard>

      {/* 4-Column Animated KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.05, ease: EASE_OUT_EXPO }}
            >
              <SpotlightCard className="rounded-2xl p-5 surface-panel-interactive h-full">
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-semibold mb-3">
                  <span>{kpi.label}</span>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${kpi.badgeClass}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono">
                  <AnimatedNumber value={kpi.value} />
                </div>
                <div className="text-[11px] text-slate-500 mt-1">{kpi.sub}</div>
              </SpotlightCard>
            </motion.div>
          );
        })}
      </div>

      {/* Security Suite Quick Launch */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Shield className="w-4 h-4 accent-text" />
            <span>{t.quickLaunchTitle}</span>
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('phisaware')}
            className="text-xs font-semibold text-pink-600 dark:text-pink-400 hover:underline whitespace-nowrap"
          >
            {UI_TEXT[language].views.phisaware} &rarr;
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {quickLaunchCards.map((card) => {
            const Icon = card.icon;
            return (
              <SpotlightCard
                key={card.view}
                asButton
                onClick={() => onNavigate(card.view)}
                className={`rounded-2xl p-6 text-start flex flex-col justify-between gap-4 group ${card.cardBorderClass}`}
              >
                <div className="space-y-3">
                  <div
                    className={`w-12 h-12 rounded-xl border flex items-center justify-center transition-all duration-200 group-hover:scale-105 ${card.iconBoxClass}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center justify-between">
                    <span>{card.title}</span>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white ltr:group-hover:translate-x-1 rtl:group-hover:-translate-x-1 rtl:rotate-180 transition-all" />
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {card.desc}
                  </p>
                </div>
                <span className={`text-xs font-bold ${card.colorClass}`}>{card.cta} &rarr;</span>
              </SpotlightCard>
            );
          })}
        </div>
      </div>

      {/* Recent Activity Stream */}
      <SpotlightCard className="rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Shield className="w-4 h-4 accent-text" />
            <span>{t.recentActivityTitle}</span>
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('activity')}
            className="text-xs font-semibold accent-text hover:underline"
          >
            {t.viewAllActivity} &rarr;
          </button>
        </div>

        {scanLogs.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500">{t.emptyActivity}</div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
            {scanLogs.slice(0, 5).map((log, idx) => (
              <motion.div
                key={log.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25, delay: idx * 0.04, ease: EASE_OUT_EXPO }}
                className="py-3 flex items-center justify-between gap-4 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Shield className="w-4 h-4 accent-text shrink-0" />
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 dark:text-white truncate">
                      {log.module} ·{' '}
                      <span className="font-mono text-slate-600 dark:text-slate-300">
                        {log.target}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {new Date(log.createdAtMs).toLocaleString()}
                    </div>
                  </div>
                </div>
                <span
                  className={`font-semibold shrink-0 ${
                    log.risk === 'High'
                      ? 'text-rose-600 dark:text-rose-400'
                      : log.risk === 'Medium'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {log.risk} Risk
                </span>
              </motion.div>
            ))}
          </div>
        )}
      </SpotlightCard>
    </div>
  );
}
