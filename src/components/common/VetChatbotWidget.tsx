import React, { useEffect, useRef, useState } from 'react';
import {
  Stethoscope,
  MessageCircle,
  X,
  Send,
  Mic,
  Square,
  Loader2,
  RotateCcw,
  ShieldAlert,
  AlertCircle,
  Volume2,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { LANGUAGES, LanguageCode } from '../../data/translations';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isVoice?: boolean;
}

const SPEECH_LOCALE_MAP: Record<LanguageCode, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  ur: 'ur-IN',
  pa: 'pa-IN',
  kn: 'kn-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  ml: 'ml-IN',
  mr: 'mr-IN',
  bn: 'bn-IN',
  gu: 'gu-IN',
  or: 'or-IN',
  as: 'as-IN',
  bho: 'hi-IN',
};

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function formatLatexSegment(expr: string): string {
  return expr
    .replace(/\\times/g, '×')
    .replace(/\\div/g, '÷')
    .replace(/\\pm/g, '±')
    .replace(/\\approx/g, '≈')
    .replace(/\\leq/g, '≤')
    .replace(/\\geq/g, '≥')
    .replace(/\\neq/g, '≠')
    .replace(/\\rightarrow|\\to/g, '→')
    .replace(/\\circ/g, '°')
    .replace(/\\degree/g, '°')
    .replace(/\^\\circ/g, '°')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
    .replace(/\\text\{([^}]+)\}/g, '$1')
    .replace(/\\mathrm\{([^}]+)\}/g, '$1')
    .replace(/[{}]/g, '')
    .trim();
}

function renderInlineFormatted(text: string): React.ReactNode[] {
  const tokenRegex = /(\$\$[^$]+\$\$|\$[^$\n]+\$|\\\([^)]+\\\)|\\\[[^\]]+\\\]|\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('$$') && part.endsWith('$$')) {
      return (
        <span key={idx} className="block my-1.5 px-2.5 py-1.5 rounded-lg bg-plum-950/80 border border-mauve-500/20 font-mono text-emerald-300 text-[11px]">
          {formatLatexSegment(part.slice(2, -2))}
        </span>
      );
    }
    if ((part.startsWith('$') && part.endsWith('$')) || (part.startsWith('\\(') && part.endsWith('\\)')) || (part.startsWith('\\[') && part.endsWith('\\]'))) {
      const inner = part.slice(part.startsWith('$') ? 1 : 2, part.endsWith('$') ? -1 : -2);
      return (
        <span key={idx} className="font-mono text-emerald-300 bg-plum-950/60 px-1 rounded">
          {formatLatexSegment(inner)}
        </span>
      );
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx} className="font-bold text-white">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={idx} className="italic text-mauve-200">{part.slice(1, -1)}</em>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={idx} className="font-mono text-[11px] bg-plum-950/80 text-emerald-300 px-1 py-0.5 rounded">{part.slice(1, -1)}</code>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderFormattedMessage(text: string): React.ReactNode {
  const lines = text.split(/\r?\n/);
  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;

        const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
        if (headingMatch) {
          return (
            <h4 key={i} className="font-heading font-bold text-emerald-300 text-xs pt-1">
              {renderInlineFormatted(headingMatch[2])}
            </h4>
          );
        }

        const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
        if (bulletMatch) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="text-emerald-400 mt-0.5">•</span>
              <span className="flex-1">{renderInlineFormatted(bulletMatch[1])}</span>
            </div>
          );
        }

        const numberedMatch = trimmed.match(/^(\d+\.)\s+(.+)$/);
        if (numberedMatch) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="text-emerald-400 font-bold shrink-0">{numberedMatch[1]}</span>
              <span className="flex-1">{renderInlineFormatted(numberedMatch[2])}</span>
            </div>
          );
        }

        return <p key={i}>{renderInlineFormatted(line)}</p>;
      })}
    </div>
  );
}

function stripMarkdownAndLatex(text: string): string {
  return text
    .replace(/#{1,6}\s*/g, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\$\$([^$]+)\$\$/g, (_, expr) => formatLatexSegment(expr))
    .replace(/\$([^$\n]+)\$/g, (_, expr) => formatLatexSegment(expr))
    .replace(/\\\(([^)]+)\\\)/g, (_, expr) => formatLatexSegment(expr))
    .replace(/\\\[([^\]]+)\\\]/g, (_, expr) => formatLatexSegment(expr))
    .replace(/^[-*•]\s+/gm, '')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

function detectSpeechLocale(text: string, fallbackCode: LanguageCode): string {
  if (/[\u0B00-\u0B7F]/.test(text)) return 'or-IN';
  if (/[\u0980-\u09FF]/.test(text)) return /[\u09F0\u09F1]/.test(text) ? 'as-IN' : 'bn-IN';
  if (/[\u0A00-\u0A7F]/.test(text)) return 'pa-IN';
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu-IN';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta-IN';
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te-IN';
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn-IN';
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml-IN';
  if (/[\u0600-\u06FF\u0750-\u077F]/.test(text)) return 'ur-IN';
  if (/[\u0900-\u097F]/.test(text)) {
    return fallbackCode === 'mr' ? 'mr-IN' : fallbackCode === 'bho' ? 'bho-IN' : 'hi-IN';
  }
  return SPEECH_LOCALE_MAP[fallbackCode] || 'en-IN';
}

export const VetChatbotWidget: React.FC = () => {
  const { t, language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [voiceState, setVoiceState] = useState<'idle' | 'listening' | 'recording'>('idle');
  const [playingMsgId, setPlayingMsgId] = useState<string | null>(null);
  const [loadingTtsId, setLoadingTtsId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const speechBaseTextRef = useRef<string>('');
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Record<string, string>>({});
  const ttsActiveRef = useRef<boolean>(false);

  const activeLangMeta = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending, isOpen]);

  const stopAudioPlayback = () => {
    ttsActiveRef.current = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current.src = '';
      audioPlayerRef.current = null;
    }
    setPlayingMsgId(null);
    setLoadingTtsId(null);
  };

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      stopAudioPlayback();
    };
  }, []);

  const speakWithBrowserFallback = (msgId: string, spokenText: string, targetLocale: string): boolean => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return false;
    }

    const shortLang = targetLocale.split('-')[0].toLowerCase();
    const voices = window.speechSynthesis.getVoices();
    const fallbackShort = shortLang === 'bho' ? 'hi' : shortLang === 'as' || shortLang === 'or' ? 'bn' : shortLang;
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase() === targetLocale.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(`${shortLang}-`) || v.lang.toLowerCase() === shortLang) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(`${fallbackShort}-`) || v.lang.toLowerCase() === fallbackShort);

    const chunks = spokenText
      .split(/(?<=[.!?।॥\n])\s+/)
      .map((c) => c.trim())
      .filter(Boolean);
    const queue = chunks.length > 0 ? chunks : [spokenText];

    ttsActiveRef.current = true;
    setPlayingMsgId(msgId);

    const speakNext = (index: number) => {
      if (!ttsActiveRef.current || index >= queue.length) {
        ttsActiveRef.current = false;
        setPlayingMsgId(null);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(queue[index]);
      if (matchedVoice) {
        utterance.voice = matchedVoice;
        utterance.lang = matchedVoice.lang;
      } else {
        utterance.lang = shortLang === 'bho' ? 'hi-IN' : targetLocale;
      }
      utterance.rate = 1.0;
      utterance.onend = () => speakNext(index + 1);
      utterance.onerror = () => {
        ttsActiveRef.current = false;
        setPlayingMsgId(null);
      };
      window.speechSynthesis.speak(utterance);
    };

    speakNext(0);
    return true;
  };

  const handleToggleSpeak = async (msgId: string, rawText: string) => {
    if (playingMsgId === msgId || loadingTtsId === msgId) {
      stopAudioPlayback();
      return;
    }

    stopAudioPlayback();
    setErrorMsg(null);
    const spokenText = stripMarkdownAndLatex(rawText);
    if (!spokenText) return;

    const targetLocale = detectSpeechLocale(spokenText, language);
    const shortLang = targetLocale.split('-')[0].toLowerCase();

    // 1. Primary: Gemini 3.8 Flash-Lite TTS (/api/tts with backend model fallbacks)
    try {
      let audioDataUri = audioCacheRef.current[msgId];
      if (!audioDataUri) {
        setLoadingTtsId(msgId);
        const response = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: spokenText, language: shortLang }),
        });

        const rawResp = await response.text();
        let parsed: any = {};
        try {
          parsed = rawResp ? JSON.parse(rawResp) : {};
        } catch {
          throw new Error(rawResp || `HTTP ${response.status}`);
        }

        if (!response.ok || parsed.error || !parsed?.data?.audioData) {
          throw new Error(typeof parsed.error === 'string' ? t(parsed.error) : t('Audio playback failed.'));
        }

        const mimeType = parsed.data.mimeType || 'audio/wav';
        audioDataUri = `data:${mimeType};base64,${parsed.data.audioData}`;
        audioCacheRef.current[msgId] = audioDataUri;
      }

      setLoadingTtsId(null);
      const audio = new Audio(audioDataUri);
      audioPlayerRef.current = audio;
      audio.onended = () => {
        if (audioPlayerRef.current === audio) {
          audioPlayerRef.current = null;
        }
        setPlayingMsgId(null);
      };
      audio.onerror = () => {
        if (audioPlayerRef.current === audio) {
          audioPlayerRef.current = null;
        }
        setPlayingMsgId(null);
        if (!speakWithBrowserFallback(msgId, spokenText, targetLocale)) {
          setErrorMsg(t('Audio playback failed.'));
        }
      };
      setPlayingMsgId(msgId);
      await audio.play();
    } catch (err: unknown) {
      setLoadingTtsId(null);
      setPlayingMsgId(null);
      // 2. Fallback: browser-native Web Speech Synthesis
      if (!speakWithBrowserFallback(msgId, spokenText, targetLocale)) {
        setErrorMsg(err instanceof Error ? err.message : t('Audio playback failed.'));
      }
    }
  };

  const stopAllVoice = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore stop errors
    }
    recognitionRef.current = null;

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setVoiceState('idle');
  };

  const sendToAssistant = async (payload: { message?: string; audioData?: string; audioMimeType?: string }) => {
    const trimmed = (payload.message || '').trim();
    if (!trimmed && !payload.audioData) return;

    setErrorMsg(null);
    setIsSending(true);

    const historyForApi = messages.slice(-8).map((m) => ({
      role: m.role,
      text: m.text,
    }));

    const pendingUserId = `u-${Date.now()}`;
    if (trimmed) {
      setMessages((prev) => [...prev, { id: pendingUserId, role: 'user', text: trimmed }]);
      setInputText('');
    } else {
      setMessages((prev) => [
        ...prev,
        { id: pendingUserId, role: 'user', text: t('Voice message sent...'), isVoice: true },
      ]);
    }

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          audioData: payload.audioData,
          audioMimeType: payload.audioMimeType,
          language,
          history: historyForApi,
        }),
      });

      const rawText = await response.text();
      let parsed: any = {};
      try {
        parsed = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error(rawText || `HTTP ${response.status}`);
      }

      if (!response.ok || parsed.error) {
        throw new Error(typeof parsed.error === 'string' ? t(parsed.error) : t('Veterinary assistant is temporarily unavailable.'));
      }

      const replyText = parsed?.data?.reply || '';
      const transcript = parsed?.data?.transcript;

      if (!trimmed && transcript) {
        setMessages((prev) =>
          prev.map((m) => (m.id === pendingUserId ? { ...m, text: transcript } : m))
        );
      }

      if (replyText) {
        setMessages((prev) => [
          ...prev,
          { id: `a-${Date.now()}`, role: 'assistant', text: replyText },
        ]);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('Veterinary assistant is temporarily unavailable.');
      setErrorMsg(msg);
      if (!trimmed) {
        setMessages((prev) => prev.filter((m) => m.id !== pendingUserId));
      }
    } finally {
      setIsSending(false);
    }
  };

  const startMediaRecorderVoice = async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMsg(t('Voice recording is not supported in this browser.'));
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      const mimeCandidate = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find((m) =>
        MediaRecorder.isTypeSupported(m)
      );
      const recorder = mimeCandidate ? new MediaRecorder(stream, { mimeType: mimeCandidate }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        setVoiceState('idle');

        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        audioChunksRef.current = [];
        if (blob.size < 400) return;

        const base64 = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => {
            const dataUrl = String(reader.result || '');
            resolve(dataUrl.split(',')[1] || '');
          };
          reader.readAsDataURL(blob);
        });

        if (base64) {
          await sendToAssistant({
            audioData: base64,
            audioMimeType: blob.type || 'audio/webm',
          });
        }
      };

      recorder.start();
      setVoiceState('recording');
      setErrorMsg(null);
    } catch {
      setErrorMsg(t('Microphone access was denied. Please allow mic permission or type your question.'));
      setVoiceState('idle');
    }
  };

  const handleToggleMic = async () => {
    if (voiceState !== 'idle') {
      stopAllVoice();
      return;
    }

    setErrorMsg(null);
    const SpeechCtor = getSpeechRecognitionCtor();

    // Use MediaRecorder directly for languages Web Speech commonly lacks, or if SpeechRecognition is absent
    const preferAudioFallback = !SpeechCtor || ['bho', 'or', 'as'].includes(language);
    if (preferAudioFallback) {
      await startMediaRecorderVoice();
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.lang = SPEECH_LOCALE_MAP[language] || 'en-IN';
      recognition.continuous = false;
      recognition.interimResults = true;
      speechBaseTextRef.current = inputText ? `${inputText.trim()} ` : '';

      let gotTranscript = false;
      recognition.onresult = (event: any) => {
        let spoken = '';
        for (let i = 0; i < event.results.length; i++) {
          spoken += event.results[i][0]?.transcript || '';
        }
        if (spoken.trim()) {
          gotTranscript = true;
          setInputText(`${speechBaseTextRef.current}${spoken}`.trimStart());
        }
      };

      recognition.onerror = async (event: any) => {
        recognitionRef.current = null;
        setVoiceState('idle');
        if (event?.error === 'not-allowed' || event?.error === 'service-not-allowed') {
          setErrorMsg(t('Microphone access was denied. Please allow mic permission or type your question.'));
          return;
        }
        // Fallback to MediaRecorder -> Gemini voice transcription for unsupported browsers/languages
        if (!gotTranscript) {
          await startMediaRecorderVoice();
        }
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setVoiceState('idle');
      };

      recognitionRef.current = recognition;
      setVoiceState('listening');
      recognition.start();
    } catch {
      setVoiceState('idle');
      await startMediaRecorderVoice();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isSending) return;
    if (voiceState === 'listening') {
      stopAllVoice();
    }
    await sendToAssistant({ message: inputText });
  };

  const greetingText = t(
    'Hello! Describe your animal’s symptoms by typing or tapping the mic. I can help outline probable causes and general care or treatment steps to discuss—always confirm with a licensed veterinarian before taking medical action.'
  );

  return (
    <>
      {/* Always-visible Floating Bottom-Right Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        id="floating-vet-chatbot-btn"
        aria-label={t('Veterinary Consultant')}
        className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-plum-950 font-black text-xs uppercase tracking-wider shadow-[0_8px_30px_rgba(16,185,129,0.45)] border border-emerald-300/60 transition-all hover:scale-105 active:scale-95"
      >
        {isOpen ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5" />}
        <span className="hidden sm:inline">{t('Vet Consultant')}</span>
      </button>

      {/* Floating Chat Window */}
      {isOpen && (
        <div
          id="floating-vet-chatbot-window"
          className="fixed bottom-20 right-4 sm:right-5 z-50 w-[calc(100vw-2rem)] sm:w-[390px] h-[520px] max-h-[78vh] flex flex-col rounded-3xl bg-[#16111D] border border-emerald-500/30 shadow-[0_20px_60px_rgba(0,0,0,0.75)] overflow-hidden animate-fadeIn"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-plum-950/90 border-b border-mauve-500/20 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-heading font-extrabold text-sm text-white truncate">
                  {t('Veterinary Consultant')}
                </h3>
                <span className="text-[10px] font-mono text-emerald-400">
                  {activeLangMeta.nativeLabel}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  stopAudioPlayback();
                  audioCacheRef.current = {};
                  setMessages([]);
                  setErrorMsg(null);
                }}
                title={t('Clear chat')}
                className="p-2 rounded-xl text-mauve-400 hover:text-white hover:bg-plum-800 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title={t('Close')}
                className="p-2 rounded-xl text-mauve-400 hover:text-white hover:bg-plum-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Safety Guidance Banner */}
          <div className="px-3.5 py-2 bg-amber-500/10 border-b border-amber-500/20 flex items-center gap-2 text-[11px] text-amber-200">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="leading-snug">
              {t('Guidance only — always confirm any diagnosis or treatment with a veterinarian.')}
            </span>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            <div className="p-3.5 rounded-2xl rounded-tl-sm bg-plum-900/80 border border-mauve-500/20 text-xs text-mauve-100 leading-relaxed max-w-[90%] space-y-2">
              <p>{greetingText}</p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => handleToggleSpeak('greeting', greetingText)}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300 hover:text-emerald-200 px-2 py-0.5 rounded-lg bg-plum-950/60 border border-mauve-500/20 transition-colors"
                  title={playingMsgId === 'greeting' ? t('Stop audio') : t('Listen')}
                >
                  {loadingTtsId === 'greeting' ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>{t('Loading audio...')}</span>
                    </>
                  ) : playingMsgId === 'greeting' ? (
                    <>
                      <Square className="w-3 h-3 fill-current" />
                      <span>{t('Stop audio')}</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3 h-3" />
                      <span>{t('Listen')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`p-3.5 rounded-2xl text-xs leading-relaxed max-w-[88%] ${
                    msg.role === 'user'
                      ? 'bg-emerald-500 text-plum-950 font-semibold rounded-tr-sm whitespace-pre-wrap'
                      : 'bg-plum-900/80 border border-mauve-500/20 text-mauve-100 rounded-tl-sm space-y-2'
                  }`}
                >
                  {msg.role === 'assistant' ? (
                    <>
                      {renderFormattedMessage(msg.text)}
                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => handleToggleSpeak(msg.id, msg.text)}
                          className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300 hover:text-emerald-200 px-2 py-0.5 rounded-lg bg-plum-950/60 border border-mauve-500/20 transition-colors"
                          title={playingMsgId === msg.id ? t('Stop audio') : t('Listen')}
                        >
                          {loadingTtsId === msg.id ? (
                            <>
                              <Loader2 className="w-3 h-3 animate-spin" />
                              <span>{t('Loading audio...')}</span>
                            </>
                          ) : playingMsgId === msg.id ? (
                            <>
                              <Square className="w-3 h-3 fill-current" />
                              <span>{t('Stop audio')}</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3 h-3" />
                              <span>{t('Listen')}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </>
                  ) : (
                    msg.text
                  )}
                </div>
              </div>
            ))}

            {isSending && (
              <div className="flex justify-start">
                <div className="px-3.5 py-2.5 rounded-2xl rounded-tl-sm bg-plum-900/80 border border-mauve-500/20 text-xs text-emerald-300 flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{t('Consulting veterinary guidance...')}</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Error Notice */}
          {errorMsg && (
            <div className="mx-3 mb-2 p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-[11px] flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              <button type="button" onClick={() => setErrorMsg(null)} className="text-rose-300 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Voice Listening Status */}
          {voiceState !== 'idle' && (
            <div className="mx-3 mb-2 px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-[11px] font-semibold flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping" />
                {voiceState === 'recording'
                  ? t('Recording voice... tap mic to send')
                  : t('Listening... speak in your selected language')}
              </span>
            </div>
          )}

          {/* Bottom Input + Mic + Send Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-plum-950/90 border-t border-mauve-500/20 flex items-center gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={t('Ask about symptoms or care...')}
              disabled={isSending}
              className="flex-1 min-w-0 bg-plum-900 border border-mauve-500/30 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-mauve-400 focus:outline-none focus:border-emerald-400"
            />

            <button
              type="button"
              onClick={handleToggleMic}
              disabled={isSending}
              title={voiceState !== 'idle' ? t('Stop voice input') : t('Speak your question')}
              aria-label={voiceState !== 'idle' ? t('Stop voice input') : t('Speak your question')}
              className={`p-2.5 rounded-xl border transition-all shrink-0 ${
                voiceState !== 'idle'
                  ? 'bg-rose-500 text-white border-rose-400 animate-pulse'
                  : 'bg-plum-900 text-emerald-400 border-mauve-500/30 hover:border-emerald-400/60 hover:bg-plum-800'
              } disabled:opacity-50`}
            >
              {voiceState !== 'idle' ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <button
              type="submit"
              disabled={isSending || !inputText.trim()}
              title={t('Send message')}
              aria-label={t('Send message')}
              className="p-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-plum-950 font-bold transition-all shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
