"use client";

import { useCallback, useEffect, useState } from "react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { CopyButton } from "@/components/CopyButton";
import {
  IconRefresh,
  IconShieldCheck,
  IconSolana,
  IconWallet,
} from "@/components/Icons";
import { shortKey } from "@/lib/format";
import { USDC_MINT } from "@/lib/hobita";

export function PollarWalletCard() {
  const { connection } = useConnection();
  const { publicKey, connected, wallet: adapterWallet } = useWallet();

  const [solBalance, setSolBalance] = useState<number | null>(null);
  const [usdcBalance, setUsdcBalance] = useState<number | null>(null);
  const [loadingBalances, setLoadingBalances] = useState(false);

  const loadBalances = useCallback(async () => {
    if (!publicKey) return;
    setLoadingBalances(true);
    try {
      const lamports = await connection.getBalance(publicKey);
      setSolBalance(lamports / LAMPORTS_PER_SOL);

      if (USDC_MINT) {
        try {
          const ata = getAssociatedTokenAddressSync(USDC_MINT, publicKey);
          const tokenBal = await connection.getTokenAccountBalance(ata);
          setUsdcBalance(Number(tokenBal.value.uiAmount || 0));
        } catch {
          setUsdcBalance(0);
        }
      }
    } catch {
      // keep previous balance state
    } finally {
      setLoadingBalances(false);
    }
  }, [connection, publicKey]);

  useEffect(() => {
    if (!publicKey) {
      setSolBalance(null);
      setUsdcBalance(null);
      return;
    }
    void loadBalances();
  }, [publicKey, loadBalances]);

  if (!connected || !publicKey) {
    return (
      <section className="card mt-5 border-forest/15 bg-white/90 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest text-cream">
              <IconWallet className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-bold text-ink">
                Connect Solana Wallet
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink/60">
                Connect Phantom, Solflare, or a Demo wallet to load your live
                circles, SPL subscriptions, and on-chain balances.
              </p>
            </div>
          </div>
          <WalletMultiButton />
        </div>
      </section>
    );
  }

  const walletAddress = publicKey.toBase58();

  return (
    <section className="vault-card mt-5 p-4">
      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-gold">
            <IconSolana className="h-4 w-4" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <p className="text-xs font-bold text-cream">Connected Wallet</p>
              <span className="pill bg-gold/20 py-0.5 text-[10px] text-gold">
                {adapterWallet?.adapter?.name || "Solana"}
              </span>
            </div>
            <p className="mono text-[10px] text-cream/60">
              Solana Devnet · Non-custodial
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <CopyButton
            value={walletAddress}
            label={shortKey(walletAddress)}
          />
          <button
            type="button"
            onClick={loadBalances}
            disabled={loadingBalances}
            className="rounded-full border border-cream/20 bg-white/10 p-1.5 text-cream transition hover:bg-white/20 disabled:opacity-50"
            aria-label="Refresh wallet balances"
            title="Refresh balances"
          >
            <IconRefresh
              className={`h-3.5 w-3.5 ${loadingBalances ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </div>

      <div className="relative mt-3 grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-cream/10 bg-white/5 p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-cream/55">
            Devnet USDC
          </div>
          <div className="num mt-0.5 text-base font-bold text-cream">
            ${usdcBalance !== null ? usdcBalance.toFixed(2) : "—"}
          </div>
        </div>
        <div className="rounded-2xl border border-cream/10 bg-white/5 p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-cream/55">
            Devnet SOL
          </div>
          <div className="num mt-0.5 text-base font-bold text-cream">
            {solBalance !== null ? solBalance.toFixed(4) : "—"} SOL
          </div>
        </div>
      </div>

      <p className="relative mt-2.5 flex items-start gap-1.5 text-[10px] leading-relaxed text-cream/65">
        <IconShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
        <span>
          Your wallet signs Anchor escrow instructions and capped SPL
          delegations directly on Solana devnet.
        </span>
      </p>
    </section>
  );
}
