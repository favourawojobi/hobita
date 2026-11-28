"use client";

import { useState } from "react";
import {
  IconArrowUpRight,
  IconCheck,
  IconCopy,
  IconShieldCheck,
  IconSolana,
} from "@/components/Icons";
import { explorerAddress, explorerTx, shortKey } from "@/lib/format";

export function NetworkNode({
  label = "Solana Devnet",
  tone = "moss",
}: {
  label?: string;
  tone?: "moss" | "gold" | "coral";
}) {
  const dot =
    tone === "gold"
      ? "bg-gold"
      : tone === "coral"
        ? "bg-coral"
        : "bg-moss";

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-forest/10 bg-white/75 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-forest backdrop-blur-sm">
      <span className="relative flex h-2 w-2">
        <span
          className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-55 ${dot}`}
        />
        <span className={`relative inline-flex h-2 w-2 rounded-full ${dot}`} />
      </span>
      <IconSolana className="h-3 w-3 text-forest/75" />
      <span>{label}</span>
    </span>
  );
}

export function AddressChip({
  address,
  label,
  type = "address",
  dark = false,
}: {
  address: string;
  label?: string;
  type?: "address" | "tx";
  dark?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }

  const href =
    type === "tx" ? explorerTx(address) : explorerAddress(address);

  return (
    <div
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
        dark
          ? "border-cream/15 bg-white/10 text-cream/85 hover:bg-white/15"
          : "border-forest/12 bg-white/80 text-forest hover:border-forest/25"
      }`}
    >
      {label && (
        <span
          className={`text-[10px] uppercase tracking-wider ${
            dark ? "text-cream/50" : "text-ink/45"
          }`}
        >
          {label}
        </span>
      )}
      <span className="mono font-semibold tabular-nums">
        {shortKey(address)}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        className={`ml-0.5 rounded-full p-0.5 transition ${
          dark ? "hover:bg-white/15" : "hover:bg-forest/10"
        }`}
        aria-label={`Copy ${label || "address"}`}
        title="Copy"
      >
        {copied ? (
          <IconCheck className="h-3 w-3 text-moss" />
        ) : (
          <IconCopy className="h-3 w-3 opacity-60" />
        )}
      </button>
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className={`rounded-full p-0.5 transition ${
          dark ? "hover:bg-white/15" : "hover:bg-forest/10"
        }`}
        aria-label="View on Solana Explorer"
        title="View on Solana Explorer"
      >
        <IconArrowUpRight className="h-3 w-3 opacity-70" />
      </a>
    </div>
  );
}

export function ProtocolStrip({
  programId,
  items,
}: {
  programId?: string;
  items?: { label: string; value: string }[];
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-forest/10 bg-white/75 px-3.5 py-2.5 text-[11px] backdrop-blur-sm">
      <div className="flex items-center gap-2 text-forest">
        <IconShieldCheck className="h-3.5 w-3.5 text-moss" />
        <span className="font-semibold">Escrow PDA Verified</span>
        {programId && (
          <span className="mono hidden text-[10px] text-ink/50 sm:inline">
            {shortKey(programId)}
          </span>
        )}
      </div>
      {items && items.length > 0 && (
        <div className="flex items-center gap-3 text-[10px] font-semibold text-ink/55">
          {items.map((item) => (
            <span key={item.label} className="flex items-center gap-1">
              <span className="text-ink/40">{item.label}</span>
              <span className="mono text-forest">{item.value}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
