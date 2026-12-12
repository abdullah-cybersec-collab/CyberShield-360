import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  Search,
  ShieldAlert,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { EASE_OUT_EXPO, SpotlightCard } from '../MotionPrimitives';
import { checkDataBreach, type BreachRecord } from '../../lib/securityAnalyzers';
import type { Language, ModuleName, RiskLevel } from '../../types';

interface BreachCheckerViewProps {
  onLogScan: (module: ModuleName, target: string, risk: RiskLevel, signals: number) => void;
  onContextUpdate?: (summary: string) => void;
  onSpeakText?: (id: string, text: string) => void;
  speakingId?: string | null;
  language?: Language;
}

export function BreachCheckerView({
  onLogScan,
  onContextUpdate,
  onSpeakText,
  speakingId,
  language = 'en',
}: BreachCheckerViewProps) {
  const [query, setQuery] = useState('');
  const [checkedQuery, setCheckedQuery] = useState<string | null>(null);
  const [results, setResults] = useState<BreachRecord[]>([]);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const handleCheck = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      setError('Please enter an email address or account handle.');
      return;
    }
    setError('');
    setChecking(true);

    setTimeout(() => {
      const found = checkDataBreach(trimmed);
      setResults(found);
      setCheckedQuery(trimmed);
      setChecking(false);
      onLogScan('Breach Checker', trimmed, found.length > 0 ? 'High' : 'Low', found.length);
      if (onContextUpdate) {
        onContextUpdate(
          `Breach check for ${trimmed}: ${found.length} historical breach records matched (${found.map((b) => b.name).join(', ') || 'clean'}).`
        );
      }
    }, 450);
  };

  const breachSpeech =
    checkedQuery === null
      ? ''
      : results.length === 0
      ? `No public leaks matched for ${checkedQuery} in the sample breach dataset.`
      : `Exposure detected for ${checkedQuery}. Matched ${results.length} historical breach records: ${results
          .map((b) => `${b.name}, severity ${b.severity}, compromised ${b.dataTypes.join(' and ')}`)
          .join('. ')}`;

  return (
    <div className="space-y-6">
      <div className="surface-panel rounded-3xl p-6 sm:p-8 border-rose-500/20 bg-gradient-to-r from-rose-50/70 via-white to-white dark:from-rose-950/20 dark:via-slate-900 dark:to-slate-900 space-y-5">
        <div className="max-w-2xl space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
            <UserCheck className="w-3.5 h-3.5" />
            <span>Threat Intelligence Search</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {language === 'ur' ? 'ڈیٹا بریچ انٹیلی جنس چیکر' : 'Data Breach Intelligence Checker'}
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Check whether an email address or account handle appears in historical leak
            compilations. Try{' '}
            <code className="text-slate-900 dark:text-slate-200 font-semibold">
              breached@example.com
            </code>{' '}
            to preview a sample breach report.
          </p>
        </div>

        <form onSubmit={handleCheck} className="flex flex-col sm:flex-row gap-3 max-w-2xl">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter email address (e.g., name@example.com)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-200 focus:outline-none focus:border-rose-500"
            />
          </div>
          <button
            type="submit"
            disabled={checking}
            className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {checking ? 'Checking...' : 'Check Exposure'}
          </button>
        </form>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-medium max-w-2xl">
            {error}
          </div>
        )}
      </div>

      {/* Results */}
      <AnimatePresence mode="wait">
        {checking ? (
          <motion.div
            key="checking"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="surface-panel rounded-2xl p-10 text-center space-y-3"
          >
            <div className="text-xs font-semibold text-rose-600 dark:text-rose-300">
              Querying historical breach intelligence records...
            </div>
            <div className="h-1 w-48 mx-auto rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden scan-loader-bar" />
          </motion.div>
        ) : checkedQuery === null ? (
          <motion.div
            key="idle"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
          >
            <SpotlightCard className="rounded-2xl p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Ready for Breach Lookup
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                Enter an email address above to inspect known breach exposure records.
              </p>
            </SpotlightCard>
          </motion.div>
        ) : results.length === 0 ? (
          <motion.div
            key="clean"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
            className="surface-panel rounded-2xl p-8 border-emerald-500/30 text-center space-y-3"
          >
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              No Public Leaks Matched
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              The query{' '}
              <code className="text-emerald-700 dark:text-emerald-300 font-semibold">
                {checkedQuery}
              </code>{' '}
              did not match any entries in the built-in sample breach dataset.
            </p>
            {onSpeakText && (
              <button
                type="button"
                onClick={() => onSpeakText('breach-report', breachSpeech)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold accent-text hover:underline"
              >
                {speakingId === 'breach-report' ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5" /> Stop
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" /> Read Result
                  </>
                )}
              </button>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="breached"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
            className="space-y-4"
          >
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold flex flex-wrap items-center justify-between gap-4">
              <span>
                Exposure detected: {checkedQuery} matched {results.length} historical breach records.
              </span>
              <div className="flex items-center gap-3">
                {onSpeakText && (
                  <button
                    type="button"
                    onClick={() => onSpeakText('breach-report', breachSpeech)}
                    className="inline-flex items-center gap-1 text-xs font-semibold underline"
                  >
                    {speakingId === 'breach-report' ? (
                      <>
                        <VolumeX className="w-3.5 h-3.5" /> Stop
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" /> Read Result
                      </>
                    )}
                  </button>
                )}
                <span className="uppercase tracking-wider font-bold">Action Recommended</span>
              </div>
            </div>

            <div className="space-y-4">
              {results.map((b, idx) => (
                <motion.div
                  key={b.name}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, delay: idx * 0.06, ease: EASE_OUT_EXPO }}
                  className="surface-panel rounded-2xl p-5 border-rose-500/25 space-y-3"
                >
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                      <span>{b.name}</span>
                    </h3>
                    <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                      {b.severity} Severity
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 dark:bg-slate-950/70 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                    <div>
                      <span className="text-slate-500 block text-[11px]">Breach Date</span>
                      <strong className="text-slate-900 dark:text-slate-200">{b.date}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Exposed Accounts</span>
                      <strong className="text-slate-900 dark:text-slate-200 font-mono tabular-nums">
                        {b.entries}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Data Compromised</span>
                      <strong className="text-rose-700 dark:text-rose-300">
                        {b.dataTypes.join(', ')}
                      </strong>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
