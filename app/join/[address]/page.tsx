"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PublicKey } from "@solana/web3.js";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { Shell } from "@/components/Shell";
import { CopyButton } from "@/components/CopyButton";
import { FaucetButton } from "@/components/FaucetButton";
import {
  IconArrowRight,
  IconCheckCircle,
  IconLock,
  IconShieldCheck,
} from "@/components/Icons";
import { AddressChip, NetworkNode } from "@/components/Web3Elements";
import {
  fetchCircle,
  fetchMembers,
  getReadOnlyProgram,
  joinCircle,
  statusOf,
  USDC_MINT,
  type CircleAccount,
  type MemberWithKey,
} from "@/lib/hobita";
import { useProgram } from "@/lib/useProgram";
import { getCircleName } from "@/lib/metadata";
import { readableError, shortKey, usd, usdc } from "@/lib/format";

export default function JoinPage() {
  const params = useParams<{ address: string }>();
  const { connection } = useConnection();
  const { publicKey, connected } = useWallet();
  const program = useProgram();

  const [circle, setCircle] = useState<CircleAccount | null>(null);
  const [members, setMembers] = useState<MemberWithKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signature, setSignature] = useState<string | null>(null);

  const circleKey = useMemo(() => {
    try {
      return new PublicKey(params.address);
    } catch {
      return null;
    }
  }, [params.address]);

  const readProgram = useMemo(
    () => getReadOnlyProgram(connection),
    [connection],
  );

  const load = useCallback(async () => {
    if (!circleKey) return;
    try {
      const [nextCircle, nextMembers] = await Promise.all([
        fetchCircle(readProgram, circleKey),
        fetchMembers(readProgram, circleKey),
      ]);
      setCircle(nextCircle);
      setMembers(nextMembers);
      setError(null);
    } catch {
      setError("We could not find this circle on devnet.");
    } finally {
      setLoading(false);
    }
  }, [circleKey, readProgram]);

  useEffect(() => {
    void load();
  }, [load]);

  const isMember = Boolean(
    publicKey &&
      members.some((member) => member.account.wallet.equals(publicKey)),
  );

  async function onJoin() {
    if (!program || !publicKey || !circleKey || !circle) return;
    setBusy(true);
    setError(null);
    try {
      const tx = await joinCircle(
        program,
        { publicKey },
        circleKey,
        circle.tokenMint,
      );
      setSignature(tx);
      await load();
    } catch (caught) {
      setError(readableError(caught));
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <Shell>
        <div className="card mt-8 animate-pulse">
          <div className="h-5 w-32 rounded bg-forest/10" />
          <div className="mt-3 h-9 w-48 rounded bg-forest/10" />
          <div className="mt-6 h-24 rounded-2xl bg-forest/5" />
        </div>
      </Shell>
    );
  }

  if (!circle || !circleKey) {
    return (
      <Shell>
        <div className="card mt-8 text-center">
          <p className="text-sm font-bold">Circle not found</p>
          <p className="mt-1 text-xs text-ink/55">{error}</p>
          <Link href="/circles" className="btn-ghost mt-4">
            Browse circles
          </Link>
        </div>
      </Shell>
    );
  }

  const status = statusOf(circle);
  const deposit = circle.contribution.muln(Math.max(circle.maxMembers - 1, 0));
  const name = getCircleName(circleKey.toBase58());
  const feeLabel =
    circle.feeBps === 0
      ? "0% payout fee"
      : `${(circle.feeBps / 100).toFixed(1)}% payout fee`;

  return (
    <Shell>
      <section className="pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <NetworkNode
            label={status === "open" ? "Open Escrow Invite" : `Status: ${status}`}
            tone={status === "open" ? "moss" : "gold"}
          />
          <AddressChip address={circleKey.toBase58()} label="PDA" />
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-[-0.03em] text-ink">
          {name || "Savings Circle"}
        </h1>
        <p className="mt-1 text-sm text-ink/60">
          Claim an available slot. The pot settles to one member per round.
        </p>
      </section>

      <section className="vault-card mt-5">
        <div className="relative flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold">
            Pot per round
          </span>
          <span className="mono text-[10px] text-cream/60">
            {circle.memberCount}/{circle.maxMembers} joined
          </span>
        </div>
        <div className="num relative mt-1 text-4xl font-bold tracking-tight text-cream">
          {usd(circle.contribution.muln(circle.maxMembers))}
        </div>
        <div className="relative mt-4 grid grid-cols-3 gap-3 border-t border-cream/10 pt-4">
          <div>
            <div className="text-[10px] text-cream/50">Contribution</div>
            <div className="num mt-0.5 text-sm font-bold text-cream">
              {usd(circle.contribution)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-cream/50">Safety deposit</div>
            <div className="num mt-0.5 text-sm font-bold text-cream">
              {usd(deposit)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-cream/50">Members</div>
            <div className="num mt-0.5 text-sm font-bold text-cream">
              {circle.maxMembers}
            </div>
          </div>
        </div>
      </section>

      <section className="card mt-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink/45">
              Your Position
            </p>
            <p className="mt-0.5 text-sm font-bold text-ink">
              {isMember
                ? `Slot ${members.find((m) => m.account.wallet.equals(publicKey!))?.account.slot} Confirmed`
                : "Ready to join"}
            </p>
          </div>
          <CopyButton value={circleKey.toBase58()} label="Copy address" />
        </div>

        <p className="mt-3 flex items-start gap-2 rounded-2xl border border-forest/8 bg-cream/70 p-3 text-[12px] leading-relaxed text-ink/65">
          <IconLock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-moss" />
          <span>
            Joining locks {usd(deposit)} USDC in the contract vault as
            refundable collateral. Unspent collateral returns after round{" "}
            {circle.maxMembers}.
          </span>
        </p>

        {!connected ? (
          <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-forest/10 bg-forest/5 p-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs font-semibold text-forest">
              Connect wallet to lock slot
            </span>
            <WalletMultiButton />
          </div>
        ) : status !== "open" ? (
          <Link
            href={`/circle/${circleKey.toBase58()}`}
            className="btn-primary mt-4 w-full"
          >
            <span>Open Circle Vault</span>
            <IconArrowRight className="h-4 w-4" />
          </Link>
        ) : isMember ? (
          <Link
            href={`/circle/${circleKey.toBase58()}`}
            className="btn-primary mt-4 w-full"
          >
            <span>Open Circle Room</span>
            <IconArrowRight className="h-4 w-4" />
          </Link>
        ) : circle.memberCount >= circle.maxMembers ? (
          <p className="mt-4 rounded-2xl bg-gold/15 px-4 py-3 text-xs font-semibold text-forest">
            All slots are filled. Waiting for the creator to start round 1.
          </p>
        ) : (
          <>
            <button
              type="button"
              className="btn-primary mt-4 w-full"
              disabled={busy || !USDC_MINT}
              onClick={onJoin}
            >
              <IconShieldCheck className="h-4 w-4" />
              <span>
                {busy ? "Locking deposit..." : `Join & Lock ${usd(deposit)}`}
              </span>
            </button>
            <div className="mt-2">
              <FaucetButton amount={500} />
            </div>
          </>
        )}

        {error && (
          <p className="mt-3 rounded-2xl bg-coral/10 px-4 py-3 text-xs font-medium text-coral">
            {error}
          </p>
        )}

        {signature && (
          <div className="mt-3 flex items-center justify-between rounded-2xl border border-moss/20 bg-moss/8 px-3.5 py-2.5 text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-moss">
              <IconCheckCircle className="h-4 w-4" />
              <span>Slot locked on devnet</span>
            </span>
            <AddressChip address={signature} type="tx" />
          </div>
        )}
      </section>

      <section className="mt-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-ink">Member Roster</h2>
          <span className="mono text-[11px] font-semibold text-ink/45">
            {circle.memberCount}/{circle.maxMembers}
          </span>
        </div>
        <div className="mt-2 space-y-2">
          {Array.from({ length: circle.maxMembers }).map((_, index) => {
            const member = members.find((m) => m.account.slot === index + 1);
            const isMe =
              member && publicKey && member.account.wallet.equals(publicKey);
            return (
              <div
                key={index}
                className={`flex items-center justify-between rounded-2xl border px-4 py-3 ${
                  member
                    ? "border-forest/10 bg-white/80"
                    : "border-dashed border-forest/15 bg-transparent"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`mono flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold ${
                      member
                        ? "bg-forest text-cream"
                        : "bg-forest/6 text-ink/35"
                    }`}
                  >
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-xs font-bold text-ink">
                      {member
                        ? isMe
                          ? "You"
                          : shortKey(member.account.wallet)
                        : "Open slot"}
                    </p>
                    <p className="text-[10px] text-ink/45">
                      {member
                        ? "Collateral locked in PDA"
                        : "Available for invitee"}
                    </p>
                  </div>
                </div>
                {member && (
                  <span className="pill bg-moss/12 text-moss">Joined</span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <p className="mt-5 text-center text-[11px] leading-relaxed text-ink/45">
        {usdc(circle.contribution)} USDC per round · {circle.maxMembers} rounds
        · {feeLabel}
      </p>
    </Shell>
  );
}
