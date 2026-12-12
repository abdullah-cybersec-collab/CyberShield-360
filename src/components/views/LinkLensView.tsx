import { useState } from 'react';
import { motion } from 'motion/react';
import { Link2, Volume2, VolumeX } from 'lucide-react';
import { EASE_OUT_EXPO, SpotlightCard } from '../MotionPrimitives';
import { analyzeUrlRisk, type UrlAnalysisReport } from '../../lib/securityAnalyzers';
import type { Language, ModuleName, RiskLevel } from '../../types';

interface LinkLensViewProps {
  onLogScan: (module: ModuleName, target: string, risk: RiskLevel, signals: number) => void;
  onContextUpdate?: (summary: string) => void;
  onSpeakText?: (id: string, text: string) => void;
  speakingId?: string | null;
  language?: Language;
}

const SAMPLE_URL =
  'http://secure-login.paypal-verify.example.xyz:8080/account/verify?redirect=http://185.23.4.9/login';

export function LinkLensView({
  onLogScan,
  onContextUpdate,
  onSpeakText,
  speakingId,
  language = 'en',
}: LinkLensViewProps) {
  const [urlInput, setUrlInput] = useState('');
  const [report, setReport] = useState<UrlAnalysisReport | null>(null);
  const [error, setError] = useState('');

  const runAnalysis = (input: string) => {
    const trimmed = input.trim();
    if (!trimmed) {
      setError('Please enter a URL to analyze.');
      setReport(null);
      return;
    }
    const res = analyzeUrlRisk(trimmed);
    if (!res) {
      setError('That does not appear to be a valid web address.');
      setReport(null);
      return;
    }
    setError('');
    setReport(res);
    onLogScan('LinkLens', trimmed.slice(0, 80), res.risk, res.findings.length);
    if (onContextUpdate) {
      const topFindings = res.findings.map((f) => `${f.msg} (+${f.pts})`).join('; ');
      onContextUpdate(
        `Scanned URL: ${trimmed.slice(0, 140)} | Risk: ${res.risk} (${res.score}/100) | Findings: ${topFindings || 'None'}`
      );
    }
  };

  const reportSpeechText = report
    ? `LinkLens analysis complete. Risk rating is ${report.risk}, score ${report.score} out of 100. Host is ${report.parts?.host || 'unknown'}. ${
        report.findings.length
          ? `Detected ${report.findings.length} warning signals: ${report.findings.map((f) => f.msg).join('. ')}`
          : 'No suspicious URL indicators detected.'
      }`
    : '';

  return (
    <div className="space-y-6">
      <div className="surface-panel rounded-3xl p-6 border-amber-500/20 space-y-1">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
          <Link2 className="w-3.5 h-3.5" />
          <span>URL Intelligence / 03</span>
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          {language === 'ur' ? 'لنک لینز URL رسک اینالائزر' : 'LinkLens URL Risk Analyzer'}
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Evaluate URL risk indicators locally without triggering HTTP requests or loading remote
          scripts.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SpotlightCard className="rounded-2xl p-6 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAnalysis(urlInput);
            }}
            className="space-y-3"
          >
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">
                Target Web Address (URL)
              </label>
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://secure-login.example.com/verify"
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-900 dark:text-slate-200 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs transition-colors"
              >
                Analyze Link
              </button>
              <button
                type="button"
                onClick={() => {
                  setUrlInput(SAMPLE_URL);
                  runAnalysis(SAMPLE_URL);
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors"
              >
                Try Suspicious Sample
              </button>
            </div>
          </form>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {report && (
            <motion.div
              key={`${report.score}-${report.parts?.host || 'url'}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
              className="space-y-3 pt-2"
            >
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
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
                      ? 'High Risk'
                      : report.risk === 'Medium'
                      ? 'Suspicious'
                      : 'Low Risk'}
                  </strong>
                  <div className="flex items-center gap-3">
                    {onSpeakText && (
                      <button
                        type="button"
                        onClick={() => onSpeakText('linklens-report', reportSpeechText)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold accent-text hover:underline"
                      >
                        {speakingId === 'linklens-report' ? (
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
                    <span className="font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                      Risk Score {report.score}/100
                    </span>
                  </div>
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

              {report.note && <p className="text-[11px] text-slate-500">{report.note}</p>}

              {report.parts && (
                <div className="grid grid-cols-2 gap-2.5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-[11px] font-mono">
                  <div>
                    <span className="text-slate-500 block">Protocol</span>
                    <span className="text-slate-800 dark:text-slate-200">{report.parts.protocol}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Registered Domain</span>
                    <span className="text-slate-800 dark:text-slate-200 break-all">
                      {report.parts.registeredDomain}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-500 block">Full Host</span>
                    <span className="text-slate-800 dark:text-slate-200 break-all">
                      {report.parts.host}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-500 block">Path &amp; Query</span>
                    <span className="text-slate-800 dark:text-slate-200 break-all">
                      {report.parts.path.slice(0, 160)}
                    </span>
                  </div>
                </div>
              )}

              {report.findings.length === 0 ? (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  No suspicious URL indicators detected.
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
            </motion.div>
          )}
        </SpotlightCard>

        <SpotlightCard className="rounded-2xl p-6 space-y-4 h-fit">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Heuristic Scoring Rules
          </h2>
          <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
              <span>Raw IP Address Host</span>
              <span className="text-rose-600 dark:text-rose-400 font-bold font-mono">
                +30 Risk Points
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
              <span>Brand Lookalike in Subdomain</span>
              <span className="text-rose-600 dark:text-rose-400 font-bold font-mono">
                +25 Risk Points
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
              <span>Punycode Homograph (xn--)</span>
              <span className="text-amber-600 dark:text-amber-400 font-bold font-mono">
                +20 Risk Points
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
              <span>URL Shortener / Open Redirect</span>
              <span className="text-amber-600 dark:text-amber-400 font-bold font-mono">
                +15 Risk Points
              </span>
            </div>
          </div>
        </SpotlightCard>
      </div>
    </div>
  );
}
