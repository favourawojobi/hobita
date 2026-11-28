"use client";

import { useState } from "react";
import {
  IconLock,
  IconPlay,
  IconShieldCheck,
  IconVolume,
} from "@/components/Icons";

export type RiskInsight = {
  level: "low" | "medium" | "high";
  score: number;
  title: string;
  explanation: string;
  nudge: string;
};

export function AiRiskNudge({
  userName = "Member",
  amountDue = 20,
  daysLeft = 2,
  collateralLocked = 80,
  autoPayActive = true,
}: {
  userName?: string;
  amountDue?: number;
  daysLeft?: number;
  collateralLocked?: number;
  autoPayActive?: boolean;
}) {
  const [playing, setPlaying] = useState(false);

  const score = autoPayActive ? 96 : daysLeft > 1 ? 82 : 64;
  const level: "low" | "medium" | "high" =
    score >= 85 ? "low" : score >= 70 ? "medium" : "high";

  const insight: RiskInsight = {
    level,
    score,
    title:
      level === "low"
        ? "Collateral & Auto-Pay Armed"
        : level === "medium"
          ? "Round Window Open"
          : "Contribution Required",
    explanation: autoPayActive
      ? `$${collateralLocked} USDC escrow deposit locked. Delegated pull keeps your slot protected.`
      : `Current round closes in ${daysLeft} days. Connect auto-delegation to avoid deposit draw.`,
    nudge: autoPayActive
      ? `Hi ${userName}, your seat is covered. Your $${amountDue} USDC round contribution is queued on schedule.`
      : `Hi ${userName}, reminder: your circle contribution of $${amountDue} USDC is due in ${daysLeft} days.`,
  };

  async function speakNudge() {
    setPlaying(true);
    try {
      const res = await fetch("/api/voice", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: insight.nudge }),
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.onended = () => {
          URL.revokeObjectURL(url);
          setPlaying(false);
        };
        await audio.play();
      } else {
        fallbackSpeak(insight.nudge);
      }
    } catch {
      fallbackSpeak(insight.nudge);
    }
  }

  function fallbackSpeak(text: string) {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.onend = () => setPlaying(false);
      utterance.onerror = () => setPlaying(false);
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    } else {
      setPlaying(false);
    }
  }

  return (
    <div className="card border-forest/12 bg-white/90 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-forest/8 text-forest">
            <IconShieldCheck className="h-4 w-4 text-moss" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-ink">
                Vault Guard Telemetry
              </span>
              <span
                className={`pill py-0.5 text-[10px] ${
                  insight.level === "low"
                    ? "bg-moss/12 text-moss"
                    : insight.level === "medium"
                      ? "bg-gold/20 text-forest"
                      : "bg-coral/15 text-coral"
                }`}
              >
                {insight.score}% Health
              </span>
            </div>
            <p className="text-[10px] text-ink/50">{insight.title}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={speakNudge}
          disabled={playing}
          className="inline-flex items-center gap-1.5 rounded-full border border-forest/15 bg-sand/50 px-3 py-1.5 text-[11px] font-semibold text-forest transition hover:border-forest/30 hover:bg-sand disabled:opacity-60"
        >
          {playing ? (
            <>
              <IconVolume className="h-3.5 w-3.5 text-moss animate-pulse" />
              <span>Speaking</span>
            </>
          ) : (
            <>
              <IconPlay className="h-3 w-3 text-forest" />
              <span>Voice Alert</span>
            </>
          )}
        </button>
      </div>

      <p className="mt-3 rounded-2xl border border-forest/8 bg-cream/70 p-3 text-xs font-medium leading-relaxed text-ink/80">
        &ldquo;{insight.nudge}&rdquo;
      </p>

      <div className="mt-2.5 flex items-center justify-between gap-2 text-[10px] text-ink/50">
        <span className="flex items-center gap-1">
          <IconLock className="h-3 w-3 text-moss" />
          <span>{insight.explanation}</span>
        </span>
      </div>
    </div>
  );
}
