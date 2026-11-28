"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import {
  IconArrowRight,
  IconCreditCard,
  IconLock,
  IconShieldCheck,
  IconSnowflake,
  IconSolana,
  IconUnlock,
} from "@/components/Icons";
import { NetworkNode } from "@/components/Web3Elements";
import { usePollar } from "@/lib/pollar";
import { useWallet } from "@solana/wallet-adapter-react";
import { shortKey } from "@/lib/format";

type SubSummary = {
  id: string;
  service: string;
  plan: string;
  amount: number;
  status: string;
  created_at: string;
};

const SPEND_CAPS = [50, 100, 250];

export default function CardPage() {
  const { walletAddress: pollarAddress } = usePollar();
  const { publicKey } = useWallet();
  const currentWallet = pollarAddress || (publicKey ? publicKey.toBase58() : "");

  const [frozen, setFrozen] = useState(false);
  const [spendCap, setSpendCap] = useState(100);
  const [liveSubs, setLiveSubs] = useState<SubSummary[]>([]);

  useEffect(() => {
    if (!currentWallet) return;
    void (async () => {
      try {
        const res = await fetch(
          `/api/subscriptions/create?wallet=${currentWallet}`,
        );
        if (res.ok) {
          const data = await res.json();
          setLiveSubs(data.subscriptions || []);
        }
      } catch {
        // fallback to preview transactions
      }
    })();
  }, [currentWallet]);

  const activeSpend = liveSubs
    .filter((s) => s.status === "active")
    .reduce((sum, s) => sum + Number(s.amount), 0);

  const transactions =
    liveSubs.length > 0
      ? liveSubs.slice(0, 4).map((s) => ({
          service: `${s.service} (${s.plan})`,
          amount: `$${Number(s.amount).toFixed(2)}`,
          date: new Date(s.created_at).toLocaleDateString(),
          status:
            s.status === "cancelled"
              ? "Delegation Revoked"
              : "Settled via USDC",
        }))
      : [
          {
            service: "Spotify (Individual)",
            amount: "$11.99",
            date: "Preview",
            status: "Simulated USDC Rail",
          },
          {
            service: "Netflix (Standard)",
            amount: "$15.49",
            date: "Preview",
            status: "Simulated USDC Rail",
          },
          {
            service: "ChatGPT Plus",
            amount: "$20.00",
            date: "Preview",
            status: "Simulated USDC Rail",
          },
        ];

  const capUtilization = Math.min(
    100,
    Math.round(((activeSpend || 47.48) / spendCap) * 100),
  );

  return (
    <Shell>
      <section className="pt-4">
        <div className="flex items-center justify-between gap-2">
          <NetworkNode label="Simulated Card Rails" tone="gold" />
          <span className="mono text-[10px] font-semibold uppercase tracking-wider text-ink/45">
            USDC Debit Prop
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-[-0.03em] text-ink">
          Hobita Card
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-ink/60">
          Virtual merchant card backed by your Solana USDC balance and capped
          SPL token allowances.
        </p>

        {/* Web3 Virtual Debit Card */}
        <div
          className={`vault-card relative mx-auto mt-6 flex aspect-[1.586/1] w-full max-w-[385px] flex-col justify-between p-4 transition duration-300 sm:p-6 ${
            frozen ? "opacity-85 saturate-50" : ""
          }`}
        >
          <div className="absolute -right-10 -top-10 h-44 w-44 rounded-full bg-gold/15 blur-2xl" />
          <div className="absolute -bottom-10 -left-10 h-44 w-44 rounded-full bg-moss/25 blur-2xl" />

          {frozen && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#0B221A]/75 backdrop-blur-[2px]">
              <IconSnowflake className="h-7 w-7 text-gold" />
              <span className="mono mt-2 text-xs font-bold uppercase tracking-[0.2em] text-cream">
                Card Frozen
              </span>
              <span className="mt-0.5 text-[10px] text-cream/65">
                Merchant pulls paused
              </span>
            </div>
          )}

          {/* Top row */}
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold tracking-tight text-cream">
                Hobita
              </span>
              <span className="rounded-full border border-cream/15 bg-white/10 px-2 py-0.5 text-[9px] font-semibold tracking-wider text-cream/80">
                USDC DEBIT
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-gold">
              <IconSolana className="h-3.5 w-3.5" />
              <span className="mono text-[11px] font-bold tracking-widest">
                SOLANA
              </span>
            </div>
          </div>

          {/* Chip & Contactless */}
          <div className="relative flex items-center gap-3">
            <div className="h-8 w-11 rounded-lg border border-gold/45 bg-gradient-to-tr from-gold/65 to-gold/95 shadow-inner" />
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5 text-cream/55"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path
                d="M8.5 16.5a5 5 0 0 1 0-9M12 19a8.5 8.5 0 0 0 0-14M15.5 21.5a12 12 0 0 0 0-19"
                strokeLinecap="round"
              />
            </svg>
          </div>

          {/* Card Number & Holder */}
          <div className="relative">
            <p className="mono whitespace-nowrap text-base font-medium tracking-[0.14em] text-cream/95 sm:text-xl sm:tracking-[0.22em]">
              4532 •••• •••• 4242
            </p>
            <div className="mt-3 flex items-center justify-between text-xs text-cream/80">
              <div>
                <p className="text-[9px] uppercase tracking-wider text-cream/45">
                  Signer
                </p>
                <p className="mono font-semibold tracking-wide">
                  {currentWallet ? shortKey(currentWallet) : "NO WALLET LINKED"}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[9px] uppercase tracking-wider text-cream/45">
                  Cap / Mo
                </p>
                <p className="mono font-semibold">${spendCap} USDC</p>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Card Controls */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setFrozen((prev) => !prev)}
            className={`card flex flex-col items-start p-4 text-left transition ${
              frozen
                ? "border-coral/40 bg-coral/5"
                : "border-forest/10 hover:border-forest/30"
            }`}
          >
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                frozen
                  ? "bg-coral/15 text-coral"
                  : "bg-forest/8 text-forest"
              }`}
            >
              {frozen ? (
                <IconUnlock className="h-4 w-4" />
              ) : (
                <IconLock className="h-4 w-4" />
              )}
            </span>
            <p className="mt-2.5 text-xs font-bold text-ink">
              {frozen ? "Unfreeze Card" : "Freeze Card"}
            </p>
            <p className="mt-0.5 text-[10px] text-ink/55">
              {frozen
                ? "Charges paused locally"
                : "Pause merchant authorizations"}
            </p>
          </button>

          <div className="card p-4">
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-moss/12 text-moss">
                <IconShieldCheck className="h-4 w-4" />
              </span>
              <span className="mono text-[10px] font-semibold text-moss">
                {capUtilization}% used
              </span>
            </div>
            <p className="mt-2.5 text-xs font-bold text-ink">
              Monthly Spend Cap
            </p>
            <div className="mt-2 flex gap-1">
              {SPEND_CAPS.map((cap) => (
                <button
                  key={cap}
                  type="button"
                  onClick={() => setSpendCap(cap)}
                  className={`mono flex-1 rounded-full py-1 text-[10px] font-semibold transition ${
                    spendCap === cap
                      ? "bg-forest text-cream"
                      : "bg-forest/6 text-ink/60 hover:bg-forest/12"
                  }`}
                >
                  ${cap}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Delegation Bridge Explainer */}
        <div className="card mt-5 border-forest/10 bg-white/85 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <IconCreditCard className="h-4 w-4 text-moss" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-forest">
                Self-Custodial Card Rail
              </h3>
            </div>
            <Link
              href="/subscriptions"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-moss hover:underline"
            >
              <span>Manage delegations</span>
              <IconArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-ink/65">
            Merchant authorizations map to capped SPL token delegations on
            Solana. Card network clearing is simulated in this demo; on-chain
            delegation accounting and revocations run live.
          </p>
        </div>

        {/* Recent Card Charges */}
        <div className="mt-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-ink/55">
              Recent Card Activity
            </h3>
            <span className="text-[10px] text-ink/45">
              {liveSubs.length > 0 ? "Synced from wallet" : "Preview ledger"}
            </span>
          </div>
          <div className="mt-2.5 divide-y divide-forest/8 overflow-hidden rounded-2xl border border-forest/10 bg-white/90">
            {transactions.map((tx, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3.5"
              >
                <div>
                  <p className="text-xs font-bold text-ink">{tx.service}</p>
                  <p className="mt-0.5 text-[10px] text-ink/50">
                    {tx.date} · {tx.status}
                  </p>
                </div>
                <span className="num text-xs font-bold text-forest">
                  {tx.amount}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </Shell>
  );
}
