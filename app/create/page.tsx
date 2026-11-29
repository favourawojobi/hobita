"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useAnchorWallet,
  useConnection,
  useWallet,
} from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { AnchorProvider } from "@anchor-lang/core";
import { Shell } from "@/components/Shell";
import { FaucetButton } from "@/components/FaucetButton";
import {
  IconArrowRight,
  IconMinus,
  IconPlus,
  IconShieldCheck,
  IconVault,
} from "@/components/Icons";
import { NetworkNode } from "@/components/Web3Elements";
import { createCircle, getProgram, USDC_MINT } from "@/lib/hobita";
import { readableError, usd } from "@/lib/format";
import { saveCircleName } from "@/lib/metadata";

const PERIODS = [
  { label: "30 seconds", hint: "demo speed", value: 30, grace: 5 },
  { label: "1 week", hint: "standard", value: 604_800, grace: 3_600 },
  { label: "1 month", hint: "monthly", value: 2_592_000, grace: 86_400 },
];

const CONTRIBUTION_PRESETS = ["10", "20", "50", "100"];

export default function CreatePage() {
  const { connection } = useConnection();
  const wallet = useAnchorWallet();
  const { connected } = useWallet();
  const router = useRouter();

  const [name, setName] = useState("");
  const [contribution, setContribution] = useState("20");
  const [members, setMembers] = useState(5);
  const [periodIndex, setPeriodIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const contributionNumber = Math.max(Number(contribution) || 0, 0);
  const deposit = contributionNumber * Math.max(members - 1, 0);
  const pot = contributionNumber * members;
  const period = PERIODS[periodIndex];

  const canCreate =
    connected &&
    Boolean(wallet) &&
    Boolean(USDC_MINT) &&
    contributionNumber > 0 &&
    members >= 2 &&
    members <= 16 &&
    !busy;

  const summary = useMemo(
    () => [
      ["Pot / round", usd(pot)],
      ["Deposit lock", usd(deposit)],
      ["Protocol fee", "0.0%"],
    ],
    [pot, deposit],
  );

  async function onCreate() {
    if (!wallet || !USDC_MINT) return;
    setBusy(true);
    setError(null);
    try {
      const provider = new AnchorProvider(connection, wallet, {
        commitment: "confirmed",
      });
      const program = getProgram(provider);
      const { circle } = await createCircle(program, wallet, {
        mint: USDC_MINT,
        contribution: Math.round(contributionNumber * 1_000_000),
        members,
        periodSeconds: period.value,
        graceSeconds: period.grace,
        feeBps: 0,
      });
      if (name.trim()) saveCircleName(circle.toBase58(), name.trim());
      router.push(`/circle/${circle.toBase58()}`);
    } catch (caught) {
      setError(readableError(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Shell>
      <section className="pt-4">
        <div className="flex items-center justify-between gap-2">
          <NetworkNode label="Deploy Circle PDA" />
          <Link
            href="/circles"
            className="text-[11px] font-semibold text-moss hover:underline"
          >
            Browse circles
          </Link>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-[-0.03em] text-ink">
          Configure your vault.
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-ink/60">
          Set the USDC contribution, slot count, and round cadence. One member
          claims the full pot each turn.
        </p>
      </section>

      {!connected && (
        <div className="card mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-ink">Connect wallet to deploy</p>
            <p className="mt-0.5 text-xs text-ink/55">
              Solana devnet · Demo wallets available in selector
            </p>
          </div>
          <WalletMultiButton />
        </div>
      )}

      <section className="card mt-5 space-y-5">
        <div>
          <label className="label" htmlFor="circle-name">
            Circle name <span className="normal-case text-ink/35">(optional)</span>
          </label>
          <input
            id="circle-name"
            className="input"
            placeholder="Lagos founders circle"
            value={name}
            maxLength={40}
            onChange={(event) => setName(event.target.value)}
          />
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="label mb-0" htmlFor="contribution">
              Contribution per round
            </label>
            <div className="flex gap-1">
              {CONTRIBUTION_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setContribution(preset)}
                  className={`mono rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                    contribution === preset
                      ? "bg-forest text-cream"
                      : "bg-forest/6 text-ink/60 hover:bg-forest/12"
                  }`}
                >
                  ${preset}
                </button>
              ))}
            </div>
          </div>
          <div className="relative mt-2">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-ink/40">
              $
            </span>
            <input
              id="contribution"
              className="input num pl-8 pr-16"
              inputMode="decimal"
              value={contribution}
              onChange={(event) => setContribution(event.target.value)}
            />
            <span className="mono pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-ink/40">
              USDC
            </span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <span className="label mb-0">Members</span>
            <span className="mono text-xs font-semibold text-ink/50">
              {members} slots · {members} rounds
            </span>
          </div>
          <div className="mt-2 flex items-center gap-3">
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-forest/15 bg-white text-forest transition hover:border-forest/30 disabled:opacity-30"
              disabled={members <= 2}
              onClick={() => setMembers((value) => Math.max(2, value - 1))}
              aria-label="Remove a member"
            >
              <IconMinus className="h-4 w-4" />
            </button>
            <div className="num flex-1 rounded-2xl border border-forest/10 bg-forest/5 py-2.5 text-center text-lg font-bold text-ink">
              {members}
            </div>
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-forest/15 bg-white text-forest transition hover:border-forest/30 disabled:opacity-30"
              disabled={members >= 16}
              onClick={() => setMembers((value) => Math.min(16, value + 1))}
              aria-label="Add a member"
            >
              <IconPlus className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div>
          <span className="label">Round cadence</span>
          <div className="grid grid-cols-3 gap-2">
            {PERIODS.map((option, index) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setPeriodIndex(index)}
                className={`rounded-2xl border px-2 py-3 text-center transition ${
                  index === periodIndex
                    ? "border-forest bg-forest text-cream shadow-sm"
                    : "border-forest/15 bg-white text-ink hover:border-moss/40"
                }`}
              >
                <span className="block text-xs font-bold">{option.label}</span>
                <span
                  className={`mt-0.5 block text-[10px] ${
                    index === periodIndex ? "text-cream/60" : "text-ink/45"
                  }`}
                >
                  {option.hint}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="vault-card mt-4">
        <div className="relative flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.14em] text-gold">
          <span className="flex items-center gap-1.5">
            <IconVault className="h-3.5 w-3.5" />
            <span>Escrow Parameters</span>
          </span>
          <span className="mono text-cream/55">SPL-USDC</span>
        </div>

        <div className="relative mt-4 grid grid-cols-3 gap-3">
          {summary.map(([label, value]) => (
            <div key={label}>
              <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-cream/50">
                {label}
              </div>
              <div className="num mt-1 text-lg font-bold text-cream">
                {value}
              </div>
            </div>
          ))}
        </div>

        <p className="relative mt-4 flex items-start gap-2 border-t border-cream/10 pt-3 text-[11px] leading-relaxed text-cream/65">
          <IconShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
          <span>
            Each member locks the safety deposit on join. Unspent deposits are
            100% refundable after the final round.
          </span>
        </p>
      </section>

      {error && (
        <p className="mt-3 rounded-2xl border border-coral/20 bg-coral/10 px-4 py-3 text-xs font-medium text-coral">
          {error}
        </p>
      )}

      <button
        type="button"
        className="btn-primary mt-4 w-full"
        disabled={!canCreate}
        onClick={onCreate}
      >
        <span>{busy ? "Deploying circle PDA..." : "Deploy Circle On-Chain"}</span>
        {!busy && <IconArrowRight className="h-4 w-4" />}
      </button>

      {connected && (
        <div className="mt-2.5">
          <FaucetButton amount={500} />
        </div>
      )}

      {!USDC_MINT && (
        <p className="mt-3 text-center text-[11px] text-coral">
          Test USDC mint is not configured. Set NEXT_PUBLIC_USDC_MINT in
          .env.local.
        </p>
      )}

      <p className="mt-4 text-center text-[11px] leading-relaxed text-ink/45">
        Deploying creates a live Solana devnet PDA account and associated token
        vault.
      </p>
    </Shell>
  );
}
