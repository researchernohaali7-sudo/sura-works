import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export interface UseVoiceToolsOptions {
  speechLocale: string;
  coreLang: 'ar' | 'en';
  onTranscriptChunk: (text: string) => void;
  onMessage: (message: string, kind?: 'success' | 'error') => void;
}

export function useVoiceTools({
  speechLocale,
  coreLang,
  onTranscriptChunk,
  onMessage,
}: UseVoiceToolsOptions) {
  const isRtl = coreLang === 'ar';

  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [voiceEngine, setVoiceEngine] = useState<'none' | 'live' | 'recorder'>('none');
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const stoppingRef = useRef(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setElapsedSec(0);
  }, []);

  const startTimer = useCallback(() => {
    clearTimer();
    timerRef.current = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
  }, [clearTimer]);

  const transcribeBlob = useCallback(
    async (blob: Blob) => {
      setTranscribing(true);
      try {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const result = String(reader.result || '');
            resolve(result.split(',')[1] || '');
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });

        const rawMime = blob.type.split(';')[0] || 'audio/webm';
        const allowedMimes = [
          'audio/webm',
          'audio/mp4',
          'audio/mpeg',
          'audio/mp3',
          'audio/wav',
          'audio/ogg',
        ];
        const mimeType = allowedMimes.includes(rawMime) ? rawMime : 'audio/webm';

        const response = await fetch('/api/ai/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ audioBase64: base64, mimeType, language: coreLang }),
        });
        const data = (await response.json()) as { transcript?: string; message?: string };
        if (!response.ok) {
          throw new Error(data.message || 'Voice transcription failed.');
        }
        if (data.transcript && data.transcript.trim()) {
          onTranscriptChunk(data.transcript.trim());
          onMessage(isRtl ? 'تم تحويل الصوت إلى نص بنجاح.' : 'Voice recording transcribed.');
        } else {
          onMessage(
            isRtl ? 'لم يتم التقاط كلام واضح في التسجيل.' : 'No clear speech detected.',
            'error',
          );
        }
      } catch (err) {
        onMessage(
          err instanceof Error
            ? err.message
            : isRtl
              ? 'تعذر تحويل التسجيل الصوتي.'
              : 'Unable to transcribe audio.',
          'error',
        );
      } finally {
        setTranscribing(false);
      }
    },
    [coreLang, isRtl, onMessage, onTranscriptChunk],
  );

  const startRecorderFallback = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      onMessage(
        isRtl
          ? 'التسجيل الصوتي غير مدعوم في هذا المتصفح. جرّب فتح المنصة في Chrome أو Safari.'
          : 'Audio recording is not supported in this browser. Try Chrome or Safari.',
        'error',
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        clearTimer();
        setVoiceEngine('none');
        setListening(false);
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size > 500) {
          await transcribeBlob(blob);
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setVoiceEngine('recorder');
      setListening(true);
      startTimer();
      onMessage(
        isRtl
          ? 'بدأ التسجيل الصوتي — تحدث الآن ثم اضغط «إيقاف وتحويل لنص».'
          : 'Recording started — speak now, then tap Stop & Transcribe.',
      );
    } catch {
      onMessage(
        isRtl
          ? 'تعذر الوصول للميكروفون. يرجى السماح بصلاحية الميكروفون من إعدادات المتصفح.'
          : 'Microphone access denied. Please allow microphone permission in your browser.',
        'error',
      );
    }
  }, [clearTimer, isRtl, onMessage, startTimer, transcribeBlob]);

  const startListening = useCallback(async () => {
    if (listening || transcribing) return;
    stoppingRef.current = false;
    setInterimText('');

    const Ctor = getSpeechRecognitionCtor();
    if (Ctor) {
      try {
        const recognition = new Ctor();
        recognition.lang = speechLocale;
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onresult = (ev) => {
          let interim = '';
          let finalChunk = '';
          for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
            const piece = ev.results[i][0]?.transcript || '';
            if (ev.results[i].isFinal) {
              finalChunk += `${piece} `;
            } else {
              interim += piece;
            }
          }
          setInterimText(interim.trim());
          if (finalChunk.trim()) {
            onTranscriptChunk(finalChunk.trim());
          }
        };

        recognition.onerror = (ev) => {
          if (ev.error === 'aborted' || stoppingRef.current) return;
          recognition.stop();
          recognitionRef.current = null;
          clearTimer();
          setListening(false);
          setInterimText('');
          setVoiceEngine('none');
          if (ev.error === 'not-allowed' || ev.error === 'permission-denied') {
            onMessage(
              isRtl
                ? 'تم رفض صلاحية الميكروفون. يرجى تفعيلها في المتصفح ثم المحاولة مجدداً.'
                : 'Microphone permission was denied. Please enable it in your browser.',
              'error',
            );
            return;
          }
          // Fall back automatically to server Gemini audio transcription
          void startRecorderFallback();
        };

        recognition.onend = () => {
          clearTimer();
          setListening(false);
          setInterimText('');
          setVoiceEngine('none');
          recognitionRef.current = null;
        };

        recognitionRef.current = recognition;
        recognition.start();
        setVoiceEngine('live');
        setListening(true);
        startTimer();
        return;
      } catch {
        // Fallback smoothly to MediaRecorder
      }
    }

    await startRecorderFallback();
  }, [clearTimer, isRtl, listening, onMessage, onTranscriptChunk, speechLocale, startRecorderFallback, startTimer, transcribing]);

  const stopListening = useCallback(() => {
    stoppingRef.current = true;
    if (voiceEngine === 'live' && recognitionRef.current) {
      recognitionRef.current.stop();
      setInterimText('');
      return;
    }
    if (voiceEngine === 'recorder' && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      return;
    }
    clearTimer();
    setListening(false);
    setVoiceEngine('none');
  }, [clearTimer, voiceEngine]);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  }, []);

  const speakText = useCallback(
    (id: string, text: string, overrideLocale?: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        onMessage(
          isRtl
            ? 'خاصية القراءة الصوتية غير مدعومة في هذا المتصفح.'
            : 'Read-aloud speech is not supported in this browser.',
          'error',
        );
        return;
      }
      if (speakingId === id) {
        stopSpeaking();
        return;
      }
      const clean = text.trim();
      if (!clean) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = overrideLocale || speechLocale;
      utterance.rate = 0.95;
      utterance.onend = () => setSpeakingId(null);
      utterance.onerror = () => setSpeakingId(null);
      setSpeakingId(id);
      window.speechSynthesis.speak(utterance);
    },
    [isRtl, onMessage, speakingId, speechLocale, stopSpeaking],
  );

  useEffect(() => {
    return () => {
      clearTimer();
      recognitionRef.current?.stop();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [clearTimer]);

  const formattedTime = `${Math.floor(elapsedSec / 60)}:${String(elapsedSec % 60).padStart(2, '0')}`;

  return {
    listening,
    transcribing,
    interimText,
    elapsedSec,
    formattedTime,
    voiceEngine,
    speakingId,
    startListening,
    stopListening,
    speakText,
    stopSpeaking,
  };
}
