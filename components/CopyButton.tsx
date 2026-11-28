"use client";

import { useState } from "react";
import { IconCheck, IconCopy } from "@/components/Icons";

export function CopyButton({
  value,
  label = "Copy",
  className = "",
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={`inline-flex items-center gap-1.5 rounded-full border border-forest/15 bg-white/80 px-3 py-1.5 text-[11px] font-semibold text-forest transition hover:border-forest/30 hover:bg-white ${className}`}
    >
      {copied ? (
        <>
          <IconCheck className="h-3.5 w-3.5 text-moss" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <IconCopy className="h-3.5 w-3.5 text-forest/65" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
