import { useState } from 'react';
import { Clock, Trash2 } from 'lucide-react';
import type { Language, ScanLogItem } from '../../types';

interface ScanHistoryViewProps {
  logs: ScanLogItem[];
  onClearLogs: () => Promise<void>;
  language?: Language;
}

export function ScanHistoryView({ logs, onClearLogs, language = 'en' }: ScanHistoryViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  const isUr = language === 'ur';

  const handleClear = async () => {
    setClearing(true);
    try {
      await onClearLogs();
      setConfirmClear(false);
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="surface-panel rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Clock className="w-3.5 h-3.5" />
            <span>{isUr ? 'ڈیٹا بیس آڈٹ لاگ' : 'Database Audit Log'}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {isUr ? 'سیکیورٹی ہسٹری آڈٹ' : 'Security History Audit'}
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {isUr
              ? 'آپ کے اکاؤنٹ میں محفوظ کردہ والٹ، بریچ اور خطرات کے اسکین کا مستقل ریکارڈ۔'
              : 'Persistent log of vault operations, breach lookups, and threat scans saved to your account.'}
          </p>
        </div>

        {logs.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            {confirmClear ? (
              <>
                <button
                  type="button"
                  disabled={clearing}
                  onClick={handleClear}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors disabled:opacity-60"
                >
                  {clearing ? 'Clearing...' : 'Confirm Clear'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600/15 hover:bg-rose-600/25 text-rose-700 dark:text-rose-300 border border-rose-500/30 text-xs font-semibold transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear Logs
              </button>
            )}
          </div>
        )}
      </div>

      <div className="surface-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100/90 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-semibold">
                <th className="p-3.5">Module</th>
                <th className="p-3.5">Target / Detail</th>
                <th className="p-3.5">Risk Rating</th>
                <th className="p-3.5 text-end">Signals</th>
                <th className="p-3.5 text-end">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70 text-slate-700 dark:text-slate-300">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    No scan logs recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-slate-100/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="p-3.5 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                      {log.module}
                    </td>
                    <td className="p-3.5 font-mono text-slate-700 dark:text-slate-300 max-w-xs truncate">
                      {log.target}
                    </td>
                    <td className="p-3.5 whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          log.risk === 'High'
                            ? 'text-rose-600 dark:text-rose-400'
                            : log.risk === 'Medium'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {log.risk}
                      </span>
                    </td>
                    <td className="p-3.5 text-end font-mono tabular-nums">
                      {log.signalsCount}
                    </td>
                    <td className="p-3.5 text-end text-slate-500 dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
                      {new Date(log.createdAtMs).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
