import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  GraduationCap,
  Paperclip,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { EASE_OUT_EXPO, SpotlightCard } from '../MotionPrimitives';
import { PHIS_SCENARIOS, PHIS_TIPS, type PhishScenario } from '../../lib/securityAnalyzers';
import type { Language, ModuleName, RiskLevel } from '../../types';

interface PhisAwareViewProps {
  bestScore: number;
  attempts: number;
  onSaveStats: (bestScore: number, attempts: number) => Promise<void>;
  onLogScan: (module: ModuleName, target: string, risk: RiskLevel, signals: number) => void;
  onContextUpdate?: (summary: string) => void;
  onSpeakText?: (id: string, text: string) => void;
  speakingId?: string | null;
  language?: Language;
}

interface AnswerRecord {
  subj: string;
  ok: boolean;
  phish: boolean;
  tip: string;
}

export function PhisAwareView({
  bestScore,
  attempts,
  onSaveStats,
  onLogScan,
  onContextUpdate,
  onSpeakText,
  speakingId,
  language = 'en',
}: PhisAwareViewProps) {
  const [phase, setPhase] = useState<'intro' | 'quiz' | 'result'>('intro');
  const [order, setOrder] = useState<number[]>([]);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState<boolean | null>(null);
  const [history, setHistory] = useState<AnswerRecord[]>([]);
  const [linkStatus, setLinkStatus] = useState('Hover over a link to inspect its true destination');

  const startQuiz = () => {
    const indices = PHIS_SCENARIOS.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = indices[i];
      indices[i] = indices[j];
      indices[j] = tmp;
    }
    setOrder(indices);
    setIndex(0);
    setScore(0);
    setAnswered(null);
    setHistory([]);
    setLinkStatus('Hover over a link to inspect its true destination');
    setPhase('quiz');
    onContextUpdate?.('PhisAware Lab quiz started: Scenario 1 of 8.');
  };

  const currentScenario: PhishScenario | undefined = PHIS_SCENARIOS[order[index]];

  const handleAnswer = (guessPhish: boolean) => {
    if (!currentScenario || answered !== null) return;
    const isCorrect = guessPhish === currentScenario.phish;
    const nextScore = isCorrect ? score + 1 : score;
    setScore(nextScore);
    setAnswered(guessPhish);
    setHistory((prev) => [
      ...prev,
      {
        subj: currentScenario.subj,
        ok: isCorrect,
        phish: currentScenario.phish,
        tip: currentScenario.tip,
      },
    ]);
    onContextUpdate?.(
      `PhisAware Scenario "${currentScenario.subj}" (${currentScenario.phish ? 'Phishing' : 'Legitimate'}): ${currentScenario.why}`
    );
  };

  const handleNext = async () => {
    if (index === PHIS_SCENARIOS.length - 1) {
      const nextBest = Math.max(bestScore, score);
      const nextAttempts = attempts + 1;
      setPhase('result');
      const pct = Math.round((score / PHIS_SCENARIOS.length) * 100);
      onLogScan(
        'PhisAware',
        `Quiz ${score}/${PHIS_SCENARIOS.length}`,
        pct >= 70 ? 'Low' : 'Medium',
        PHIS_SCENARIOS.length - score
      );
      await onSaveStats(nextBest, nextAttempts);
    } else {
      setIndex((i) => i + 1);
      setAnswered(null);
      setLinkStatus('Hover over a link to inspect its true destination');
    }
  };

  const explanationSpeech = currentScenario
    ? `${answered === currentScenario.phish ? 'Correct.' : 'Not quite.'} This email is ${
        currentScenario.phish ? 'Phishing' : 'Legitimate'
      }. ${currentScenario.why} Tip: ${currentScenario.tip}`
    : '';

  return (
    <div className="space-y-6">
      <div className="surface-panel rounded-3xl p-6 border-pink-500/20 space-y-1">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-pink-600 dark:text-pink-400">
          <GraduationCap className="w-3.5 h-3.5" />
          <span>Awareness Lab / 05</span>
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          {language === 'ur' ? 'فش اویئر تربیتی سمیلیٹر' : 'PhisAware Training Simulator'}
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Practice spotting realistic phishing lures and social engineering patterns in a safe
          sandbox.
        </p>
      </div>

      <div className="max-w-3xl mx-auto">
        {phase === 'intro' && (
          <SpotlightCard className="rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Can you spot the phish?
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Inspect {PHIS_SCENARIOS.length} realistic emails and decide whether each message is
                phishing or legitimate.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center text-xs tabular-nums">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
                <div className="text-xl font-bold text-slate-900 dark:text-white">
                  {PHIS_SCENARIOS.length}
                </div>
                <div className="text-slate-500 dark:text-slate-400 mt-0.5">Emails</div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
                <div className="text-xl font-bold text-slate-900 dark:text-white">
                  {bestScore}/{PHIS_SCENARIOS.length}
                </div>
                <div className="text-slate-500 dark:text-slate-400 mt-0.5">Best Score</div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
                <div className="text-xl font-bold text-slate-900 dark:text-white">{attempts}</div>
                <div className="text-slate-500 dark:text-slate-400 mt-0.5">Attempts</div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold text-pink-600 dark:text-pink-300">
                Quick Awareness Tips
              </h3>
              <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-1 list-disc pl-5">
                {PHIS_TIPS.slice(0, 4).map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </div>

            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              onClick={startQuiz}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-rose-500 hover:brightness-110 text-white text-xs font-bold shadow-lg shadow-pink-500/20 transition-all"
            >
              Start Quiz
            </motion.button>
          </SpotlightCard>
        )}

        {phase === 'quiz' && currentScenario && (
          <div className="space-y-4">
            <div className="surface-panel rounded-2xl p-4 space-y-2">
              <div className="flex justify-between text-xs tabular-nums">
                <strong className="text-slate-900 dark:text-white">
                  Email {index + 1} of {PHIS_SCENARIOS.length}
                </strong>
                <span className="text-pink-600 dark:text-pink-300 font-semibold">
                  Score: {score}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-pink-500 transition-all duration-300"
                  style={{
                    width: `${((index + (answered !== null ? 1 : 0)) / PHIS_SCENARIOS.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            {currentScenario.ctx && (
              <p className="text-xs text-slate-600 dark:text-slate-400 px-1">
                Context: {currentScenario.ctx}
              </p>
            )}

            {/* Simulated Email Client Frame */}
            <AnimatePresence mode="wait">
              <motion.div
                key={index}
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                className="rounded-2xl overflow-hidden bg-white text-slate-800 border border-slate-300 shadow-lg"
              >
                <div className="p-4 border-b border-slate-200 space-y-2">
                  <h3 className="font-bold text-base text-slate-900">{currentScenario.subj}</h3>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="w-9 h-9 rounded-full bg-slate-200 text-slate-700 font-bold flex items-center justify-center shrink-0">
                      {currentScenario.from[0]}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900">
                        {currentScenario.from}{' '}
                        <span className="font-normal text-slate-500 break-all">
                          &lt;{currentScenario.addr}&gt;
                        </span>
                      </div>
                      <div className="text-slate-500">to me · {currentScenario.time}</div>
                    </div>
                  </div>
                </div>

                <div className="p-4 text-sm space-y-3 leading-relaxed">
                  {currentScenario.body.map((para, pIdx) => {
                    if (para === '[QR]') {
                      return (
                        <div
                          key={pIdx}
                          className="w-24 h-24 my-2 grid grid-cols-6 gap-px p-1 bg-white border border-slate-300"
                          aria-label="Simulated QR code"
                        >
                          {Array.from({ length: 36 }, (_, k) => (
                            <span
                              key={k}
                              className={(k * 7 + 3) % 5 < 2 ? 'bg-slate-900' : 'bg-white'}
                            />
                          ))}
                        </div>
                      );
                    }
                    const match = para.match(/^(.*)\{(\d)\}(.*)$/);
                    if (match) {
                      const linkTuple = currentScenario.links[Number(match[2])];
                      return (
                        <p key={pIdx}>
                          {match[1]}
                          <button
                            type="button"
                            onMouseEnter={() => setLinkStatus(`Link target: ${linkTuple[1]}`)}
                            onFocus={() => setLinkStatus(`Link target: ${linkTuple[1]}`)}
                            onClick={() =>
                              setLinkStatus(
                                `Link target: ${linkTuple[1]} (blocked in training mode)`
                              )
                            }
                            className="text-blue-600 underline font-medium cursor-pointer"
                          >
                            {linkTuple[0]}
                          </button>
                          {match[3]}
                        </p>
                      );
                    }
                    return <p key={pIdx}>{para}</p>;
                  })}

                  {currentScenario.attach && (
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-300 text-xs text-slate-700">
                      <Paperclip className="w-3.5 h-3.5" />
                      <span>{currentScenario.attach}</span>
                    </div>
                  )}
                </div>

                <div className="px-4 py-2 bg-slate-100 border-t border-slate-200 text-[11px] font-mono text-slate-600 truncate">
                  {linkStatus}
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={answered !== null}
                onClick={() => handleAnswer(true)}
                className="py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold transition-colors disabled:opacity-50"
              >
                Phishing
              </button>
              <button
                type="button"
                disabled={answered !== null}
                onClick={() => handleAnswer(false)}
                className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors disabled:opacity-50"
              >
                Legitimate
              </button>
            </div>

            {answered !== null && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                className={`surface-panel rounded-2xl p-5 space-y-3 text-xs ${
                  answered === currentScenario.phish
                    ? 'border-emerald-500/40'
                    : 'border-rose-500/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    {answered === currentScenario.phish ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        <span className="text-emerald-700 dark:text-emerald-300">
                          Correct — this email is{' '}
                          {currentScenario.phish ? 'Phishing' : 'Legitimate'}.
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4 text-rose-500" />
                        <span className="text-rose-700 dark:text-rose-300">
                          Not quite — this email is{' '}
                          {currentScenario.phish ? 'Phishing' : 'Legitimate'}.
                        </span>
                      </>
                    )}
                  </div>

                  {onSpeakText && (
                    <button
                      type="button"
                      onClick={() => onSpeakText(`phis-exp-${index}`, explanationSpeech)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold accent-text hover:underline shrink-0"
                    >
                      {speakingId === `phis-exp-${index}` ? (
                        <>
                          <VolumeX className="w-3.5 h-3.5" /> Stop
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5" /> Read Explanation
                        </>
                      )}
                    </button>
                  )}
                </div>

                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {currentScenario.why}
                </p>

                <div>
                  <strong className="text-slate-900 dark:text-slate-200 block mb-1">
                    {currentScenario.phish ? 'Red Flags' : 'Verification Signals'}
                  </strong>
                  <ul className="list-disc pl-5 text-slate-700 dark:text-slate-300 space-y-0.5">
                    {currentScenario.flags.map((flag) => (
                      <li key={flag}>{flag}</li>
                    ))}
                  </ul>
                </div>

                <p className="text-pink-600 dark:text-pink-300">Tip: {currentScenario.tip}</p>

                <button
                  type="button"
                  onClick={handleNext}
                  className="px-5 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-semibold transition-colors"
                >
                  {index === PHIS_SCENARIOS.length - 1 ? 'See Results' : 'Next Email →'}
                </button>
              </motion.div>
            )}
          </div>
        )}

        {phase === 'result' && (
          <div className="surface-panel rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="text-center space-y-1 tabular-nums">
              <div className="text-4xl font-extrabold text-slate-900 dark:text-white">
                {score}/{PHIS_SCENARIOS.length}
              </div>
              <div className="text-sm font-bold text-pink-600 dark:text-pink-300">
                {Math.round((score / PHIS_SCENARIOS.length) * 100)}% Accuracy
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400">
                Personal Best: {Math.max(bestScore, score)}/{PHIS_SCENARIOS.length} · Total
                Attempts: {attempts}
              </div>
            </div>

            <div className="space-y-1.5">
              {history.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800"
                >
                  {item.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  )}
                  <span className="text-slate-800 dark:text-slate-200 flex-1 truncate">
                    {item.subj}
                  </span>
                  <span className="text-slate-500 shrink-0">
                    {item.phish ? 'Phishing' : 'Legitimate'}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={startQuiz}
                className="px-5 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-xs font-semibold transition-colors"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={() => setPhase('intro')}
                className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors"
              >
                Back to Overview
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
