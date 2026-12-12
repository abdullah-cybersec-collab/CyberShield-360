import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Bot,
  GraduationCap,
  KeyRound,
  Link2,
  Mic,
  MicOff,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { UI_TEXT } from '../lib/i18n';
import { useSpeechToText } from '../lib/voice';
import { EASE_OUT_EXPO } from './MotionPrimitives';
import type { AssistantPageContext, Language, WorkspaceView } from '../types';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isError?: boolean;
}

interface ShieldAssistantProps {
  language: Language;
  isSignedIn: boolean;
  pageContext: AssistantPageContext;
  speakingId: string | null;
  onSpeakText: (id: string, text: string) => void;
  onStopSpeaking: () => void;
  onNavigateView: (view: WorkspaceView) => void;
  onRequireSignIn: () => Promise<void>;
}

export function ShieldAssistant({
  language,
  isSignedIn,
  pageContext,
  speakingId,
  onSpeakText,
  onStopSpeaking,
  onNavigateView,
  onRequireSignIn,
}: ShieldAssistantProps) {
  const t = UI_TEXT[language].assistant;
  const isRtl = language === 'ur';

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [autoSpeakReplies, setAutoSpeakReplies] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: UI_TEXT[language].assistant.welcome,
    },
  ]);

  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].id === 'welcome'
        ? [{ id: 'welcome', role: 'assistant', text: UI_TEXT[language].assistant.welcome }]
        : prev
    );
  }, [language]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const {
    supported: micSupported,
    listening,
    error: micError,
    startListening,
    stopListening,
  } = useSpeechToText(language, (transcript) => {
    setInput(transcript);
  });

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;

    if (listening) stopListening();

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          language,
          pageContext,
          history: nextHistory
            .filter((m) => m.id !== 'welcome' && !m.isError)
            .slice(-6)
            .map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };

      if (!res.ok || !data.reply) {
        const errText = data.error || 'Shield Assistant could not respond right now.';
        setMessages((prev) => [
          ...prev,
          { id: `e-${Date.now()}`, role: 'assistant', text: errText, isError: true },
        ]);
        return;
      }

      const aiMsgId = `a-${Date.now()}`;
      const replyText = data.reply;
      setMessages((prev) => [
        ...prev,
        { id: aiMsgId, role: 'assistant', text: replyText },
      ]);

      if (autoSpeakReplies) {
        onSpeakText(aiMsgId, replyText);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text:
            language === 'ur'
              ? 'نیٹ ورک کنکشن کی خرابی۔ دوبارہ کوشش کریں۔'
              : 'Network error reaching Shield Assistant. Please try again.',
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAction = async (target: WorkspaceView | 'incident') => {
    if (target === 'incident') {
      onNavigateView('mail');
      await sendMessage(
        language === 'ur'
          ? 'میں ایک مشکوک واقعہ رپورٹ کرنا چاہتا ہوں۔ غلط لنک یا فشنگ ای میل کے بعد مجھے فوری طور پر کیا کرنا چاہیے؟'
          : 'I want to report a suspicious security incident. What immediate triage steps should I take after clicking a suspicious link or receiving a phishing message?'
      );
      return;
    }

    onNavigateView(target);
  };

  const explainCurrentContext = () => {
    const prompt =
      language === 'ur'
        ? `موجودہ اسکرین (${pageContext.viewTitle}) اور اس کے نتائج کی آسان الفاظ میں وضاحت کریں اور اگلا محفوظ قدم بتائیں۔`
        : `Explain the current ${pageContext.viewTitle} screen and its latest results in plain terms, and recommend my safest next step.`;
    void sendMessage(prompt);
  };

  return (
    <div
      className={`fixed bottom-5 z-40 ${isRtl ? 'left-5' : 'right-5'}`}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 18, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.95 }}
            transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
            aria-label={t.name}
            className="mb-3 w-[calc(100vw-2.5rem)] sm:w-[25rem] max-h-[76vh] flex flex-col surface-panel rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/90 dark:bg-slate-900/90">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl accent-btn flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {t.name}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {t.contextPrefix}: {pageContext.viewTitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (autoSpeakReplies) onStopSpeaking();
                    setAutoSpeakReplies((v) => !v);
                  }}
                  title={t.autoRead}
                  aria-label={t.autoRead}
                  className={`p-1.5 rounded-lg text-xs transition-colors ${
                    autoSpeakReplies
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {autoSpeakReplies ? (
                    <Volume2 className="w-3.5 h-3.5" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onStopSpeaking();
                    setMessages([{ id: 'welcome', role: 'assistant', text: t.welcome }]);
                  }}
                  title={t.clearChat}
                  aria-label={t.clearChat}
                  className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close assistant"
                  className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Context-Aware Help Bar */}
            {pageContext.contextSummary && (
              <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-blue-50/70 dark:bg-blue-950/25 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-700 dark:text-slate-300 truncate">
                  {pageContext.viewTitle}
                </span>
                <button
                  type="button"
                  onClick={explainCurrentContext}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg accent-btn text-[11px] font-semibold whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{t.explainPageResult}</span>
                </button>
              </div>
            )}

            {/* Quick-Action Buttons */}
            <div className="px-3.5 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-950/50">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleQuickAction('links')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
                >
                  <Link2 className="w-3 h-3 text-amber-500" />
                  <span>{t.quickScanUrl}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleQuickAction('phisaware')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
                >
                  <GraduationCap className="w-3 h-3 text-pink-500" />
                  <span>{t.quickStartQuiz}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleQuickAction('passwords')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
                >
                  <KeyRound className="w-3 h-3 text-cyan-500" />
                  <span>{t.quickOpenVault}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleQuickAction('incident')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-rose-500 text-[11px] font-medium text-rose-600 dark:text-rose-300 transition-colors whitespace-nowrap"
                >
                  <AlertTriangle className="w-3 h-3" />
                  <span>{t.quickReportIncident}</span>
                </button>
              </div>
            </div>

            {/* Conversation History */}
            <div
              ref={listRef}
              className="flex-1 overflow-y-auto custom-scrollbar p-3.5 space-y-3 min-h-[14rem] max-h-[22rem]"
            >
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                const isSpeakingThis = speakingId === msg.id;
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        isUser
                          ? 'accent-btn text-white'
                          : msg.isError
                          ? 'bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300'
                          : 'bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{msg.text}</p>

                      {!isUser && !msg.isError && (
                        <div className="mt-2 pt-1.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              isSpeakingThis ? onStopSpeaking() : onSpeakText(msg.id, msg.text)
                            }
                            className="inline-flex items-center gap-1 text-[10px] font-semibold accent-text hover:underline"
                          >
                            {isSpeakingThis ? (
                              <>
                                <VolumeX className="w-3 h-3" />
                                <span>{t.stopSpeaking}</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3 h-3" />
                                <span>{t.speakAnswer}</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}

              {messages.length === 1 && !loading && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {t.sampleQuestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendMessage(q)}
                      className="text-[11px] px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 transition-colors text-left"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 px-1">
                  <ShieldAlert className="w-3.5 h-3.5 accent-sec-text" />
                  <span>{language === 'ur' ? 'جواب تیار ہو رہا ہے...' : 'Analyzing...'}</span>
                </div>
              )}
            </div>

            {/* Speech Recognition Notice */}
            {(listening || micError) && (
              <div className="px-3.5 py-1.5 text-[11px] border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70">
                {listening ? (
                  <span className="font-medium accent-sec-text">{t.listening}</span>
                ) : (
                  <span className="text-rose-600 dark:text-rose-400">{micError}</span>
                )}
              </div>
            )}

            {/* Input Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(input);
              }}
              className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/90 flex items-center gap-2"
            >
              <button
                type="button"
                onClick={() => {
                  if (!micSupported) {
                    setMessages((prev) => [
                      ...prev,
                      {
                        id: `mic-${Date.now()}`,
                        role: 'assistant',
                        text: t.micUnsupported,
                        isError: true,
                      },
                    ]);
                    return;
                  }
                  if (listening) stopListening();
                  else startListening();
                }}
                title={listening ? t.micStop : t.micStart}
                aria-label={listening ? t.micStop : t.micStart}
                className={`p-2 rounded-xl border transition-colors shrink-0 ${
                  listening
                    ? 'bg-rose-600 border-rose-500 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t.placeholder}
                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />

              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label={t.send}
                className="p-2 rounded-xl accent-btn disabled:opacity-50 shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button */}
      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        whileHover={{ y: -2, scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        aria-label={t.name}
        className="inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl accent-btn text-xs font-bold shadow-2xl"
      >
        <Bot className="w-4 h-4" />
        <span>{t.name}</span>
      </motion.button>
    </div>
  );
}
