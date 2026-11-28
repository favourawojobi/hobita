"use client";

import { useEffect, useRef, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { usePollar } from "@/lib/pollar";
import {
  IconArrowRight,
  IconClose,
  IconMic,
  IconShieldCheck,
  IconVolume,
} from "@/components/Icons";

type Message = {
  role: "user" | "assistant";
  text: string;
  sources?: string[];
};

const QUICK_PROMPTS = [
  "How does Hobita work?",
  "When is my next circle turn?",
  "How does the safety deposit protect me?",
  "Compare Spotify, Netflix & ChatGPT prices",
];

type SpeechRecognitionResultEvent = {
  results: ArrayLike<
    ArrayLike<{ transcript: string }> & { isFinal?: boolean }
  >;
};

type SpeechRecognitionInstance = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export function VoiceConcierge({
  positionClass = "bottom-[84px] right-3.5 sm:bottom-24 sm:right-[max(1.5rem,calc(50%-255px))]",
}: {
  positionClass?: string;
} = {}) {
  const { walletAddress: pollarAddress } = usePollar();
  const { publicKey } = useWallet();
  const currentWallet = pollarAddress || (publicKey ? publicKey.toBase58() : "");

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [lastTopic, setLastTopic] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: "New to Hobita? Ask me how savings circles, safety deposits, or subscriptions work — or check your next payout turn and live prices.",
      sources: ["Hobita Guide", "Firecrawl Index"],
    },
  ]);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const speechTranscriptRef = useRef<string>("");
  const speechHandledRef = useRef<boolean>(false);

  useEffect(() => {
    return () => {
      cleanupAudioCapture();
    };
  }, []);

  function cleanupAudioCapture() {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setMicLevel(0);
  }

  async function speakText(text: string) {
    setSpeaking(true);
    try {
      audioRef.current?.pause();
      const res = await fetch("/api/voice", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) {
        fallbackSpeak(text);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        URL.revokeObjectURL(url);
        setSpeaking(false);
      };
      audio.onerror = () => setSpeaking(false);
      await audio.play();
    } catch {
      fallbackSpeak(text);
    }
  }

  function fallbackSpeak(text: string) {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.02;
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    } else {
      setSpeaking(false);
    }
  }

  async function submitQuestion(rawQuestion: string) {
    const question = rawQuestion.trim();
    if (!question || busy) return;

    setInput("");
    setMicError(null);
    setMessages((prev) => [...prev, { role: "user", text: question }]);
    setBusy(true);

    try {
      const res = await fetch("/api/concierge", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          question,
          wallet: currentWallet || undefined,
          lastTopic,
        }),
      });
      const data = (await res.json()) as {
        answer?: string;
        voiceText?: string;
        sources?: string[];
        topicId?: string;
        error?: string;
      };

      if (data.topicId) setLastTopic(data.topicId);
      const reply =
        data.answer || data.error || "Could not process that enquiry.";
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: reply, sources: data.sources },
      ]);
      void speakText(data.voiceText || reply);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Network error reaching Hobita Concierge. Please try again.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  async function transcribeBlob(blob: Blob) {
    setTranscribing(true);
    try {
      const form = new FormData();
      form.append("audio", blob, "voice.webm");
      const res = await fetch("/api/transcribe", {
        method: "POST",
        body: form,
      });
      const data = (await res.json()) as { text?: string; message?: string };
      if (!res.ok || !data.text) {
        setMicError(
          data.message || "Could not hear speech clearly. Try speaking closer to the mic.",
        );
        return;
      }
      await submitQuestion(data.text);
    } catch {
      setMicError("Voice transcription failed. Please try typing your question.");
    } finally {
      setTranscribing(false);
    }
  }

  function stopListening() {
    setListening(false);
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    } else {
      cleanupAudioCapture();
    }
  }

  async function toggleMic() {
    if (listening) {
      stopListening();
      return;
    }

    setMicError(null);
    speechTranscriptRef.current = "";
    speechHandledRef.current = false;

    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError("Microphone access is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Live Web Audio volume meter so user sees mic input reacting immediately
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
          const avg = sum / dataArray.length;
          setMicLevel(Math.min(100, Math.round((avg / 64) * 100)));
          rafRef.current = requestAnimationFrame(tick);
        };
        tick();
      }

      // Start MediaRecorder as universal capture (works even when Web Speech API is blocked)
      chunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "";
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        cleanupAudioCapture();
        const liveText = speechTranscriptRef.current.trim();
        if (speechHandledRef.current && liveText) {
          void submitQuestion(liveText);
          return;
        }
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        if (blob.size > 0) {
          void transcribeBlob(blob);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setListening(true);

      // Optional live browser SpeechRecognition for instant interim text preview
      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionInstance;
        webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
      };
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (SpeechRec) {
        try {
          const rec = new SpeechRec();
          rec.lang = "en-US";
          rec.interimResults = true;
          rec.continuous = true;
          rec.maxAlternatives = 1;
          rec.onresult = (event) => {
            let combined = "";
            let hasFinal = false;
            for (let i = 0; i < event.results.length; i++) {
              const res = event.results[i];
              combined += res[0]?.transcript || "";
              if (res.isFinal) hasFinal = true;
            }
            const clean = combined.trim();
            if (clean) {
              speechTranscriptRef.current = clean;
              setInput(clean);
              if (hasFinal) speechHandledRef.current = true;
            }
          };
          rec.onerror = () => {
            // Browser speech failed (common in embedded browsers); MediaRecorder + ElevenLabs Scribe handles it!
          };
          recognitionRef.current = rec;
          rec.start();
        } catch {
          // Fallback to MediaRecorder + ElevenLabs Scribe
        }
      }
    } catch {
      cleanupAudioCapture();
      setListening(false);
      setMicError(
        "Microphone permission was denied or no mic was found. Allow mic access or type below.",
      );
    }
  }

  return (
    <>
      {/* Strategic Floating Voice Concierge Trigger */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Hobita Voice Concierge"
        className={`fixed z-40 flex items-center gap-2 rounded-full border border-gold/55 bg-gradient-to-br from-forest via-[#113529] to-[#0B221A] px-3.5 py-2.5 text-cream shadow-vault transition duration-200 hover:-translate-y-0.5 hover:border-gold active:scale-95 sm:gap-2.5 sm:px-4 sm:py-3 ${positionClass}`}
      >
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-gold" />
        </span>
        <IconMic className="h-4 w-4 text-gold" />
        <span className="text-xs font-bold tracking-tight">Ask Hobita</span>
      </button>

      {/* Voice Concierge Drawer */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => {
            if (listening) stopListening();
            setOpen(false);
          }}
        >
          <div
            className="card flex max-h-[84dvh] w-full max-w-[460px] flex-col rounded-3xl bg-cream p-5 shadow-vault"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-forest/10 pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-forest text-gold shadow-sm">
                  {speaking ? (
                    <IconVolume className="h-4 w-4 animate-pulse" />
                  ) : (
                    <IconMic className="h-4 w-4" />
                  )}
                </span>
                <div>
                  <h2 className="text-sm font-bold text-ink">
                    Hobita Voice Concierge
                  </h2>
                  <p className="text-[10px] font-medium text-ink/55">
                    ElevenLabs Voice · Firecrawl Live Pricing · Hobita Guide
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (listening) stopListening();
                  audioRef.current?.pause();
                  setSpeaking(false);
                  setOpen(false);
                }}
                className="rounded-full p-1.5 text-ink/45 transition hover:bg-forest/10 hover:text-ink"
                aria-label="Close voice concierge"
              >
                <IconClose className="h-4 w-4" />
              </button>
            </div>

            {/* Conversation Feed */}
            <div className="mt-3 flex-1 space-y-2.5 overflow-y-auto pr-1">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.role === "user"
                        ? "bg-forest text-cream"
                        : "border border-forest/10 bg-white text-ink"
                    }`}
                  >
                    <p>{msg.text}</p>
                    {msg.role === "assistant" && (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-forest/8 pt-1.5">
                        <div className="flex flex-wrap gap-1">
                          {(msg.sources || []).map((src) => (
                            <span
                              key={src}
                              className="mono rounded-full bg-forest/6 px-2 py-0.5 text-[9px] font-semibold text-moss"
                            >
                              {src}
                            </span>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => speakText(msg.text)}
                          className="inline-flex items-center gap-1 text-[10px] font-semibold text-forest hover:text-moss"
                        >
                          <IconVolume className="h-3 w-3" />
                          <span>Listen</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {(busy || transcribing) && (
                <div className="inline-flex items-center gap-2 rounded-2xl border border-forest/10 bg-white px-3.5 py-2 text-xs text-ink/60">
                  <IconShieldCheck className="h-3.5 w-3.5 animate-pulse text-moss" />
                  <span>
                    {transcribing
                      ? "Transcribing your voice..."
                      : "Checking Hobita guide & live data..."}
                  </span>
                </div>
              )}
            </div>

            {/* Live Mic Hearing Indicator */}
            {listening && (
              <div className="mt-2.5 flex items-center justify-between gap-3 rounded-2xl border border-coral/30 bg-coral/10 px-3.5 py-2">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 animate-ping rounded-full bg-coral" />
                  <span className="text-[11px] font-semibold text-coral">
                    Listening — tap mic to send
                  </span>
                </div>
                <div className="h-2 w-24 overflow-hidden rounded-full bg-coral/20">
                  <div
                    className="h-full rounded-full bg-coral transition-all duration-75"
                    style={{ width: `${Math.max(12, micLevel)}%` }}
                  />
                </div>
              </div>
            )}

            {micError && (
              <p className="mt-2 rounded-xl bg-coral/10 px-3 py-2 text-[11px] font-medium text-coral">
                {micError}
              </p>
            )}

            {/* Quick Enquiry Chips */}
            <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={busy || listening}
                  onClick={() => submitQuestion(prompt)}
                  className="shrink-0 rounded-full border border-forest/12 bg-white px-3 py-1.5 text-[11px] font-semibold text-forest transition hover:border-moss/40 hover:bg-sand/40 disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Input & Voice Mic Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submitQuestion(input);
              }}
              className="mt-2.5 flex items-center gap-2"
            >
              <button
                type="button"
                disabled={busy || transcribing}
                onClick={toggleMic}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition ${
                  listening
                    ? "border-coral bg-coral text-white"
                    : "border-forest/15 bg-white text-forest hover:border-forest/35"
                }`}
                aria-label={listening ? "Stop and send voice" : "Speak your question"}
                title={listening ? "Tap to stop and send" : "Speak your question"}
              >
                <IconMic className="h-4 w-4" />
              </button>
              <input
                className="input !py-2.5 text-xs"
                placeholder={
                  listening
                    ? "Listening... speak now"
                    : "Ask about your turn, prices, or Hobita..."
                }
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <button
                type="submit"
                disabled={busy || transcribing || !input.trim()}
                className="btn-primary !min-h-[42px] !px-4"
                aria-label="Send question"
              >
                <IconArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
