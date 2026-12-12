import { useState } from 'react';
import { motion } from 'motion/react';
import { MailCheck, Search, Volume2, VolumeX } from 'lucide-react';
import { EASE_OUT_EXPO, SpotlightCard } from '../MotionPrimitives';
import {
  analyzeEmailContent,
  SAMPLE_PHISHING_EMAIL,
  type EmailAnalysisReport,
} from '../../lib/securityAnalyzers';
import type { Language, ModuleName, RiskLevel } from '../../types';

interface MailGuardViewProps {
  onLogScan: (module: ModuleName, target: string, risk: RiskLevel, signals: number) => void;
  onContextUpdate?: (summary: string) => void;
  onSpeakText?: (id: string, text: string) => void;
  speakingId?: string | null;
  language?: Language;
}

export function MailGuardView({
  onLogScan,
  onContextUpdate,
  onSpeakText,
  speakingId,
  language = 'en',
}: MailGuardViewProps) {
  const [rawEmail, setRawEmail] = useState('');
  const [report, setReport] = useState<EmailAnalysisReport | null>(null);
  const [error, setError] = useState('');

  const runAnalysis = (inputText: string) => {
    const trimmed = inputText.trim();
    if (trimmed.length < 20) {
      setError('Paste an email header or message body (at least 20 characters).');
      setReport(null);
      return;
    }
    setError('');
    const result = analyzeEmailContent(trimmed);
    setReport(result);
    onLogScan(
      'MailGuard',
      (result.subject || result.from || 'Pasted email').slice(0, 70),
      result.risk,
      result.findings.length
    );
    if (onContextUpdate) {
      const top = result.findings.map((f) => f.msg).join('; ');
      onContextUpdate(
        `MailGuard Report: Subject="${result.subject || 'none'}", From="${result.from || 'none'}", Risk=${result.risk} (${result.score}/100). Signals: ${top || 'None'}`
      );
    }
  };

  const reportSpeechText = report
    ? `MailGuard email inspection complete. Verdict: ${report.risk} risk, score ${report.score} out of 100. From ${report.from || 'unknown'}. ${
        report.findings.length
          ? `Found ${report.findings.length} indicators: ${report.findings.map((f) => f.msg).join('. ')}`
          : 'No suspicious indicators detected.'
      }`
    : '';

  return (
    <div className="space-y-6">
      <div className="surface-panel rounded-3xl p-6 border-emerald-500/20 space-y-1">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
          <MailCheck className="w-3.5 h-3.5" />
          <span>Message Intelligence / 02</span>
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          {language === 'ur' ? 'میل گارڈ فشنگ انسپکٹر' : 'MailGuard Spoof & Phishing Inspector'}
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Inspect email headers, verify Reply-To mismatches, and detect SPF, DKIM, or DMARC
          authentication failures.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SpotlightCard className="rounded-2xl p-6 space-y-4">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
            Raw Email Header &amp; Body
          </label>
          <textarea
            rows={11}
            value={rawEmail}
            onChange={(e) => setRawEmail(e.target.value)}
            placeholder={'From: billing@paypal-update.com\nReply-To: verify@different-domain.xyz\nSubject: Urgent account verification...'}
            className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-emerald-500 custom-scrollbar"
          />
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => runAnalysis(rawEmail)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors"
            >
              <Search className="w-3.5 h-3.5" /> Analyze Email
            </button>
            <button
              type="button"
              onClick={() => {
                setRawEmail(SAMPLE_PHISHING_EMAIL);
                runAnalysis(SAMPLE_PHISHING_EMAIL);
              }}
              className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors"
            >
              Load Phishing Sample
            </button>
          </div>
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}
        </SpotlightCard>

        <SpotlightCard className="rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Email Inspection Report
            </h2>
            {report && onSpeakText && (
              <button
                type="button"
                onClick={() => onSpeakText('mailguard-report', reportSpeechText)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold accent-text hover:underline"
              >
                {speakingId === 'mailguard-report' ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5" /> Stop
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" /> Read Report
                  </>
                )}
              </button>
            )}
          </div>

          {!report ? (
            <div className="py-16 text-center text-xs text-slate-500">
              Paste email headers or message content on the left to review threat signals.
            </div>
          ) : (
            <motion.div
              key={`${report.score}-${report.from}-${report.subject}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
              className="space-y-4"
            >
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <strong
                    className={
                      report.risk === 'High'
                        ? 'text-rose-600 dark:text-rose-400'
                        : report.risk === 'Medium'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }
                  >
                    {report.risk === 'High'
                      ? 'Likely Phishing'
                      : report.risk === 'Medium'
                      ? 'Suspicious Signals'
                      : 'Low Risk'}
                  </strong>
                  <span className="font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                    Risk Score {report.score}/100
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: report.score / 100 }}
                    transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
                    className={`h-full w-full origin-left ${
                      report.risk === 'High'
                        ? 'bg-rose-500'
                        : report.risk === 'Medium'
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-[11px] space-y-1.5 font-mono">
                <div className="flex gap-2">
                  <span className="text-slate-500 w-24 shrink-0">From</span>
                  <span className="text-slate-800 dark:text-slate-200 break-all">
                    {report.from || '—'}
                  </span>
                </div>
                <div className="flex gap-2">
                  <span className="text-slate-500 w-24 shrink-0">Reply-To</span>
                  <span className="text-slate-800 dark:text-slate-200 break-all">
                    {report.replyTo || '—'}
                  </span>
                </div>
                <div className="flex gap-2">
                  <span className="text-slate-500 w-24 shrink-0">Return-Path</span>
                  <span className="text-slate-800 dark:text-slate-200 break-all">
                    {report.returnPath || '—'}
                  </span>
                </div>
                <div className="flex gap-2">
                  <span className="text-slate-500 w-24 shrink-0">Subject</span>
                  <span className="text-slate-800 dark:text-slate-200 break-all">
                    {report.subject || '—'}
                  </span>
                </div>
              </div>

              {report.findings.length === 0 ? (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  No suspicious indicators detected.
                </p>
              ) : (
                <ul className="space-y-2">
                  {report.findings.map((f, idx) => (
                    <li
                      key={idx}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-xs flex gap-2.5"
                    >
                      <span
                        className={`font-mono font-bold shrink-0 ${
                          f.pts >= 25
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        +{f.pts}
                      </span>
                      <span className="text-slate-700 dark:text-slate-300">{f.msg}</span>
                    </li>
                  ))}
                </ul>
              )}

              {report.links.length > 0 && (
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Embedded Links
                  </h3>
                  {report.links.map((link) => (
                    <div
                      key={link.url}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-[11px]"
                    >
                      <code className="text-slate-700 dark:text-slate-300 break-all">{link.url}</code>
                      <span
                        className={`font-mono font-bold shrink-0 tabular-nums ${
                          link.score >= 60
                            ? 'text-rose-600 dark:text-rose-400'
                            : link.score >= 30
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {link.score}/100
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </SpotlightCard>
      </div>
    </div>
  );
}
