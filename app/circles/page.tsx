"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PublicKey } from "@solana/web3.js";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { Shell } from "@/components/Shell";
import {
  IconArrowRight,
  IconLink,
  IconPlus,
  IconUsers,
} from "@/components/Icons";
import { NetworkNode } from "@/components/Web3Elements";
import {
  fetchAllCircles,
  getReadOnlyProgram,
  statusOf,
  type CircleAccount,
} from "@/lib/hobita";
import { allCircleNames } from "@/lib/metadata";
import { shortKey, usd } from "@/lib/format";
import { fetchCircleNames } from "@/lib/activity";

type Loaded = { address: PublicKey; account: CircleAccount };

const FILTERS = ["All", "Open", "Active", "Mine"] as const;
type Filter = (typeof FILTERS)[number];

export default function CirclesPage() {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const router = useRouter();
  const [circles, setCircles] = useState<Loaded[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("All");
  const [invite, setInvite] = useState("");
  const [inviteError, setInviteError] = useState<string | null>(null);

  const readProgram = useMemo(
    () => getReadOnlyProgram(connection),
    [connection],
  );

  const load = useCallback(async () => {
    try {
      const all = await fetchAllCircles(readProgram);
      const loaded: Loaded[] = all.map((item) => ({
        address: item.publicKey,
        account: item.account,
      }));
      setCircles(
        loaded.sort((a, b) => {
          const order = { open: 0, active: 1, completed: 2, cancelled: 3 };
          const aStatus = statusOf(a.account);
          const bStatus = statusOf(b.account);
          return (order[aStatus] ?? 9) - (order[bStatus] ?? 9);
        }),
      );
    } catch {
      setCircles([]);
    } finally {
      setLoading(false);
    }
  }, [readProgram]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setNames(allCircleNames());
    void fetchCircleNames().then((remote) => {
      setNames((previous) => ({ ...previous, ...remote }));
    });
  }, []);

  const visible = circles.filter((circle) => {
    const status = statusOf(circle.account);
    if (filter === "Open") return status === "open";
    if (filter === "Active") return status === "active";
    if (filter === "Mine")
      return Boolean(publicKey && circle.account.creator.equals(publicKey));
    return true;
  });

  function openInvite() {
    const value = invite.trim();
    if (!value) return;
    const address = value.includes("/join/")
      ? value.split("/join/")[1].split(/[?#]/)[0]
      : value;
    try {
      const key = new PublicKey(address);
      router.push(`/join/${key.toBase58()}`);
    } catch {
      setInviteError("Enter a valid Solana circle address or invite URL.");
    }
  }

  return (
    <Shell>
      <section className="pt-4">
        <div className="flex items-center justify-between gap-2">
          <NetworkNode label="On-Chain Directory" />
          <Link
            href="/create"
            className="inline-flex items-center gap-1 rounded-full bg-forest px-3 py-1.5 text-[11px] font-semibold text-cream shadow-sm transition hover:bg-moss"
          >
            <IconPlus className="h-3.5 w-3.5" />
            <span>New Circle</span>
          </Link>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-[-0.03em] text-ink">
          Savings Circles
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-ink/60">
          Inspect live escrow vaults on Solana devnet, claim an open slot, or
          manage your active turns.
        </p>
      </section>

      <section className="card mt-5 p-4">
        <label className="label flex items-center gap-1.5" htmlFor="invite">
          <IconLink className="h-3.5 w-3.5 text-moss" />
          <span>Join via invite address</span>
        </label>
        <div className="flex gap-2">
          <input
            id="invite"
            className="input mono text-xs"
            placeholder="Paste /join/ link or PDA address"
            value={invite}
            onChange={(event) => {
              setInvite(event.target.value);
              setInviteError(null);
            }}
          />
          <button
            type="button"
            className="btn-primary !min-h-[46px] !px-4"
            onClick={openInvite}
            aria-label="Open invite"
          >
            <IconArrowRight className="h-4 w-4" />
          </button>
        </div>
        {inviteError && (
          <p className="mt-2 text-[11px] font-medium text-coral">
            {inviteError}
          </p>
        )}
      </section>

      <div className="mt-5 flex items-center justify-between gap-2">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {FILTERS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setFilter(option)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === option
                  ? "bg-forest text-cream shadow-sm"
                  : "border border-forest/10 bg-white/75 text-ink/60 hover:text-forest"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
        <span className="mono text-[10px] font-semibold text-ink/45">
          {visible.length} found
        </span>
      </div>

      <section className="mt-3 space-y-2.5">
        {loading && (
          <div className="card animate-pulse">
            <div className="h-4 w-28 rounded bg-forest/10" />
            <div className="mt-3 h-8 w-40 rounded bg-forest/10" />
            <div className="mt-4 h-2 w-full rounded bg-forest/5" />
          </div>
        )}

        {!loading && visible.length === 0 && (
          <div className="card text-center">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-forest/8 text-forest">
              <IconUsers className="h-5 w-5 text-moss" />
            </div>
            <p className="mt-3 text-sm font-bold text-ink">
              No circles match this filter
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink/55">
              {filter === "All"
                ? "Deploy the first on-chain circle in under a minute."
                : "Switch filters or deploy a new circle vault."}
            </p>
            <Link href="/create" className="btn-primary mt-4">
              <IconPlus className="h-4 w-4" />
              <span>Start a Circle</span>
            </Link>
          </div>
        )}

        {visible.map(({ address, account }) => {
          const status = statusOf(account);
          const name = names[address.toBase58()] ?? "";
          const pot = account.contribution.muln(account.maxMembers);
          const isMine = Boolean(
            publicKey && account.creator.equals(publicKey),
          );
          const fillPct = Math.min(
            100,
            Math.round((account.memberCount / Math.max(account.maxMembers, 1)) * 100),
          );

          return (
            <Link
              key={address.toBase58()}
              href={
                status === "open"
                  ? `/join/${address.toBase58()}`
                  : `/circle/${address.toBase58()}`
              }
              className="card group block transition hover:-translate-y-0.5 hover:border-forest/25 hover:shadow-lift"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate text-sm font-bold text-ink">
                      {name || `Circle ${shortKey(address)}`}
                    </h2>
                    {isMine && (
                      <span className="pill bg-gold/20 text-[10px] text-forest">
                        Creator
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-ink/50">
                    <span className="mono">{shortKey(address)}</span> ·{" "}
                    {usd(account.contribution)}/round ·{" "}
                    {account.periodSeconds.toNumber() < 120
                      ? `${account.periodSeconds.toNumber()}s`
                      : `${Math.round(account.periodSeconds.toNumber() / 86_400)}d`}
                  </p>
                </div>
                <span
                  className={`pill shrink-0 ${
                    status === "open"
                      ? "bg-moss/12 text-moss"
                      : status === "active"
                        ? "bg-gold/20 text-forest"
                        : "bg-forest/5 text-ink/50"
                  }`}
                >
                  {status === "open"
                    ? "Open"
                    : status === "active"
                      ? `Round ${account.currentRound}`
                      : status}
                </span>
              </div>

              <div className="mt-3">
                <div className="flex items-center justify-between text-[10px] font-semibold text-ink/45">
                  <span>
                    {account.memberCount}/{account.maxMembers} slots filled
                  </span>
                  <span className="mono">{fillPct}%</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-forest/8">
                  <div
                    className="h-full rounded-full bg-moss transition-all"
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
              </div>

              <div className="mt-3.5 flex items-end justify-between border-t border-forest/8 pt-3">
                <div>
                  <div className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink/40">
                    Round Pot
                  </div>
                  <div className="num text-xl font-bold tracking-tight text-ink">
                    {usd(pot)}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-moss transition group-hover:translate-x-0.5">
                  <span>{status === "open" ? "Claim Slot" : "Open Vault"}</span>
                  <IconArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </section>

      <p className="mt-5 text-center text-[11px] leading-relaxed text-ink/40">
        All circles are read directly from Solana devnet program accounts.
      </p>
    </Shell>
  );
}
