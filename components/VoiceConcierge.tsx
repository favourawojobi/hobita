"use client";

import { useRef, useState } from "react";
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

type SpeechRecognitionInstance = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export function VoiceConcierge({
  positionClass = "bottom-24 right-4 sm:right-[max(1.5rem,calc(50%-255px))]",
}: {
  positionClass?: string;
} = {}) {
  const { walletAddress: pollarAddress } = usePollar();
  const { publicKey } = useWallet();
  const currentWallet = pollarAddress || (publicKey ? publicKey.toBase58() : "");

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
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

  function toggleMic() {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Browser speech input is unavailable here — type your question below and I will reply with ElevenLabs voice.",
        },
      ]);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        void submitQuestion(transcript);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  }

  return (
    <>
      {/* Strategic Floating Voice Concierge Trigger */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Hobita Voice Concierge"
        className={`fixed z-40 flex items-center gap-2.5 rounded-full border border-gold/55 bg-gradient-to-br from-forest via-[#113529] to-[#0B221A] px-4 py-3 text-cream shadow-vault transition duration-200 hover:-translate-y-0.5 hover:border-gold active:scale-95 ${positionClass}`}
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
          onClick={() => setOpen(false)}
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
                    ElevenLabs TTS · Firecrawl Live Pricing · Solana Circles
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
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
              {busy && (
                <div className="inline-flex items-center gap-2 rounded-2xl border border-forest/10 bg-white px-3.5 py-2 text-xs text-ink/60">
                  <IconShieldCheck className="h-3.5 w-3.5 animate-pulse text-moss" />
                  <span>Querying Firecrawl & Solana state...</span>
                </div>
              )}
            </div>

            {/* Quick Enquiry Chips */}
            <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={busy}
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
                onClick={toggleMic}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition ${
                  listening
                    ? "border-coral bg-coral text-white animate-pulse"
                    : "border-forest/15 bg-white text-forest hover:border-forest/35"
                }`}
                aria-label={listening ? "Stop listening" : "Speak your question"}
                title={listening ? "Listening..." : "Speak your question"}
              >
                <IconMic className="h-4 w-4" />
              </button>
              <input
                className="input !py-2.5 text-xs"
                placeholder="Ask about your turn, prices, or Hobita..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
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
