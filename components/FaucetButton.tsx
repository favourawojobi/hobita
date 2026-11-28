"use client";

import { useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { IconCheckCircle, IconCoins } from "@/components/Icons";

export function FaucetButton({
  amount = 500,
  className = "btn-ghost w-full",
}: {
  amount?: number;
  className?: string;
}) {
  const { publicKey, connected } = useWallet();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  async function claim() {
    if (!publicKey) return;
    setBusy(true);
    setMessage(null);
    setIsError(false);
    try {
      const response = await fetch("/api/faucet", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          wallet: publicKey.toBase58(),
          amount,
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        signature?: string;
      };
      if (!response.ok) throw new Error(data.error || "Faucet failed");
      setMessage(`+${amount} test USDC minted to your devnet ATA`);
    } catch (caught) {
      setIsError(true);
      setMessage(caught instanceof Error ? caught.message : "Faucet failed");
    } finally {
      setBusy(false);
    }
  }

  if (!connected) return null;

  return (
    <div>
      <button
        type="button"
        onClick={claim}
        disabled={busy}
        className={className}
      >
        <IconCoins className="h-4 w-4 text-moss" />
        <span>{busy ? "Minting test USDC..." : `Mint ${amount} devnet USDC`}</span>
      </button>
      {message && (
        <p
          className={`mt-2 flex items-center justify-center gap-1.5 text-[11px] font-medium ${
            isError ? "text-coral" : "text-moss"
          }`}
        >
          {!isError && <IconCheckCircle className="h-3.5 w-3.5" />}
          <span>{message}</span>
        </p>
      )}
    </div>
  );
}
