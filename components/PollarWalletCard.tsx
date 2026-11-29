"use client";

import { useCallback, useEffect, useState } from "react";
import { LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import { useConnection } from "@solana/wallet-adapter-react";
import { usePollar } from "@/lib/pollar";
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
  const {
    isLoggedIn,
    provisioning,
    walletAddress,
    wallet,
    user,
    openSignInModal,
  } = usePollar();

  const [solBalance, setSolBalance] = useState<number | null>(null);
  const [usdcBalance, setUsdcBalance] = useState<number | null>(null);
  const [loadingBalances, setLoadingBalances] = useState(false);

  const loadBalances = useCallback(async () => {
    if (!wallet) return;
    setLoadingBalances(true);
    try {
      const lamports = await connection.getBalance(wallet);
      setSolBalance(lamports / LAMPORTS_PER_SOL);

      if (USDC_MINT) {
        try {
          const ata = getAssociatedTokenAddressSync(USDC_MINT, wallet);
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
  }, [connection, wallet]);

  useEffect(() => {
    if (!wallet) {
      setSolBalance(null);
      setUsdcBalance(null);
      return;
    }
    void loadBalances();
  }, [wallet, loadBalances]);

  if (!isLoggedIn) {
    return (
      <section className="card mt-5 border-forest/15 bg-white/90 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest text-cream">
              <IconWallet className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-bold text-ink">
                Automatic Solana Wallet via Pollar
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink/60">
                Users sign in with Google or email — no wallet setup, no seed
                phrase. Pollar automatically creates a Solana wallet for every
                user at sign-in, with transaction fees sponsored, so anyone can
                join a savings circle or pay a subscription in under a minute,
                even if they&apos;ve never touched crypto.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openSignInModal()}
            className="btn-primary shrink-0 !min-h-[40px] !px-4 !text-xs"
          >
            Sign in with Google or email
          </button>
        </div>
      </section>
    );
  }

  if (provisioning) {
    return (
      <section className="card mt-5 border-gold/40 bg-gold/10 p-4">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 animate-ping rounded-full bg-moss" />
          <div>
            <p className="text-xs font-bold text-forest">
              Setting up your wallet…
            </p>
            <p className="text-[11px] text-ink/60">
              Pollar is provisioning your automatic Solana wallet.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="card mt-5 border-forest/15 bg-white/95 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-forest text-gold">
            <IconSolana className="h-4 w-4" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <p className="text-xs font-bold text-ink">Your Pollar Wallet</p>
              <span className="pill bg-moss/12 py-0.5 text-[10px] text-moss">
                Auto-created
              </span>
            </div>
            <p className="text-[10px] text-ink/55">
              {user?.email || "Signed in"} · Fees sponsored (0 SOL required)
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
            className="rounded-full border border-forest/15 bg-white p-1.5 text-forest transition hover:border-forest/30 disabled:opacity-50"
            aria-label="Refresh wallet balances"
            title="Refresh balances"
          >
            <IconRefresh
              className={`h-3.5 w-3.5 ${loadingBalances ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-forest/10 bg-cream/70 p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-ink/45">
            Devnet USDC
          </div>
          <div className="num mt-0.5 text-base font-bold text-ink">
            ${usdcBalance !== null ? usdcBalance.toFixed(2) : "—"}
          </div>
        </div>
        <div className="rounded-2xl border border-forest/10 bg-cream/70 p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-ink/45">
            Devnet SOL
          </div>
          <div className="num mt-0.5 text-base font-bold text-ink">
            {solBalance !== null ? solBalance.toFixed(4) : "—"} SOL
          </div>
        </div>
      </div>

      <p className="mt-2.5 flex items-start gap-1.5 text-[10px] leading-relaxed text-ink/55">
        <IconShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-moss" />
        <span>
          Users sign in with Google or email — no wallet setup, no seed phrase.
          Pollar automatically creates a Solana wallet for every user at
          sign-in, with transaction fees sponsored.
        </span>
      </p>
    </section>
  );
}
