import { useCallback, useEffect, useRef, useState } from 'react';
import type { Language } from '../types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: Event & { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking(): void {
  if (!isSpeechSynthesisSupported()) return;
  window.speechSynthesis.cancel();
}

export function speakText(
  text: string,
  language: Language,
  callbacks?: { onStart?: () => void; onEnd?: () => void }
): boolean {
  if (!isSpeechSynthesisSupported()) return false;
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return false;

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(cleaned);
  utterance.lang = language === 'ur' ? 'ur-PK' : 'en-US';
  utterance.rate = 1;

  const voices = window.speechSynthesis.getVoices();
  const prefix = language === 'ur' ? 'ur' : 'en';
  const matchedVoice = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
  if (matchedVoice) {
    utterance.voice = matchedVoice;
  }

  utterance.onstart = () => callbacks?.onStart?.();
  utterance.onend = () => callbacks?.onEnd?.();
  utterance.onerror = () => callbacks?.onEnd?.();

  window.speechSynthesis.speak(utterance);
  return true;
}

export function usePageSpeechReader(language: Language) {
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const stop = useCallback(() => {
    stopSpeaking();
    setSpeakingId(null);
  }, []);

  const speak = useCallback(
    (id: string, text: string) => {
      if (speakingId === id) {
        stop();
        return;
      }
      const ok = speakText(text, language, {
        onStart: () => setSpeakingId(id),
        onEnd: () => setSpeakingId((curr) => (curr === id ? null : curr)),
      });
      if (!ok) {
        setSpeakingId(null);
      }
    },
    [language, speakingId, stop]
  );

  const readCurrentPage = useCallback(() => {
    if (speakingId === 'page') {
      stop();
      return;
    }
    const mainEl = document.querySelector('main');
    const raw = (mainEl?.textContent || document.body.innerText || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 3500);
    if (!raw) return;
    speak('page', raw);
  }, [speakingId, speak, stop]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  return {
    speakingId,
    isReadingPage: speakingId === 'page',
    speak,
    stop,
    readCurrentPage,
    ttsSupported: isSpeechSynthesisSupported(),
  };
}

export function useSpeechToText(
  language: Language,
  onTranscript: (text: string, isFinal: boolean) => void
) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const callbackRef = useRef(onTranscript);
  callbackRef.current = onTranscript;

  const supported = isSpeechRecognitionSupported();

  const stopListening = useCallback(() => {
    if (recRef.current) {
      try {
        recRef.current.stop();
      } catch {
        // Ignore stop errors if already ended
      }
      recRef.current = null;
    }
    setListening(false);
  }, []);

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setError(
        language === 'ur'
          ? 'وائس ان پٹ کروم یا ایج براؤزر میں دستیاب ہے۔'
          : 'Speech recognition is available in Chrome and Edge.'
      );
      return;
    }

    stopListening();
    setError('');

    const rec = new Ctor();
    rec.lang = language === 'ur' ? 'ur-PK' : 'en-US';
    rec.interimResults = true;
    rec.continuous = false;

    rec.onresult = (event) => {
      let full = '';
      let isFinal = false;
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        full += res[0]?.transcript || '';
        if (res.isFinal) isFinal = true;
      }
      callbackRef.current(full.trim(), isFinal);
    };

    rec.onerror = (event) => {
      if (event.error === 'not-allowed') {
        setError(
          language === 'ur'
            ? 'مائیکروفون کی اجازت مسترد کر دی گئی۔'
            : 'Microphone permission denied.'
        );
      } else if (event.error && event.error !== 'no-speech' && event.error !== 'aborted') {
        setError(`Speech input error: ${event.error}`);
      }
      setListening(false);
    };

    rec.onend = () => {
      setListening(false);
      recRef.current = null;
    };

    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      setError('Unable to start microphone capture.');
    }
  }, [language, stopListening]);

  useEffect(() => {
    return () => stopListening();
  }, [stopListening]);

  return {
    supported,
    listening,
    error,
    startListening,
    stopListening,
  };
}
