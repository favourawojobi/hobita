"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PublicKey } from "@solana/web3.js";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { Shell } from "@/components/Shell";
import { CopyButton } from "@/components/CopyButton";
import { FaucetButton } from "@/components/FaucetButton";
import { DemoPanel } from "@/components/DemoPanel";
import { PayoutVoice } from "@/components/PayoutVoice";
import {
  IconActivity,
  IconCheckCircle,
  IconClock,
  IconCoins,
  IconShieldCheck,
} from "@/components/Icons";
import { AddressChip, NetworkNode } from "@/components/Web3Elements";
import {
  cancelCircle,
  claimPayout,
  contribute,
  coverDefault,
  fetchCircle,
  fetchMembers,
  getReadOnlyProgram,
  joinCircle,
  startCircle,
  statusOf,
  withdrawCollateral,
  type CircleAccount,
  type MemberWithKey,
} from "@/lib/hobita";
import { useProgram } from "@/lib/useProgram";
import { getCircleName, saveCircleName } from "@/lib/metadata";
import {
  fetchActivity,
  fetchCircleName,
  subscribeActivity,
  syncCircle,
  type ActivityRow,
} from "@/lib/activity";
import { readableError, shortKey, usd } from "@/lib/format";

function formatCountdown(seconds: number) {
  const clamped = Math.max(seconds, 0);
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return `${h}h ${m % 60}m`;
  }
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function CirclePage() {
  const params = useParams<{ address: string }>();
  const { connection } = useConnection();
  const { publicKey, connected } = useWallet();
  const program = useProgram();

  const [circle, setCircle] = useState<CircleAccount | null>(null);
  const [members, setMembers] = useState<MemberWithKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [activity, setActivity] = useState<ActivityRow[]>([]);
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  const lastSyncRef = useRef(0);
  const [origin] = useState(() =>
    typeof window !== "undefined" ? window.location.origin : "",
  );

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
      setCircle(null);
      setError("We could not find this circle on devnet.");
    } finally {
      setLoading(false);
    }
  }, [circleKey, readProgram]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(Math.floor(Date.now() / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!circle || statusOf(circle) !== "active") return;
    const id = window.setInterval(() => {
      void load();
    }, 12_000);
    return () => window.clearInterval(id);
  }, [circle, load]);

  useEffect(() => {
    if (!circleKey) return;
    const address = circleKey.toBase58();
    const local = getCircleName(address);
    if (local) setName(local);
    void fetchCircleName(address).then((remote) => {
      if (!remote) return;
      setName((current) => current || remote);
      saveCircleName(address, remote);
    });
  }, [circleKey]);

  useEffect(() => {
    if (!circle || !circleKey) return;
    const moment = Date.now();
    if (moment - lastSyncRef.current < 5_000) return;
    lastSyncRef.current = moment;
    void syncCircle(circleKey.toBase58(), circle, members, name);
  }, [circle, members, circleKey, name]);

  useEffect(() => {
    if (!circleKey) return;
    const address = circleKey.toBase58();
    let active = true;
    void fetchActivity(address).then((rows) => {
      if (active) setActivity(rows);
    });
    const unsubscribe = subscribeActivity(address, (row) => {
      setActivity((previous) =>
        previous.some((item) => item.id === row.id)
          ? previous
          : [row, ...previous].slice(0, 24),
      );
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [circleKey]);

  const me = useMemo(
    () =>
      publicKey
        ? members.find((member) => member.account.wallet.equals(publicKey))
        : undefined,
    [members, publicKey],
  );

  const isCreator = Boolean(
    publicKey && circle && circle.creator.equals(publicKey),
  );

  async function run(label: string, action: () => Promise<string>) {
    setBusy(label);
    setError(null);
    setSignature(null);
    try {
      if (!program) throw new Error("Connect a wallet first.");
      const tx = await action();
      setSignature(tx);
      await load();
      return tx;
    } catch (caught) {
      setError(readableError(caught));
      return null;
    } finally {
      setBusy(null);
    }
  }

  if (loading) {
    return (
      <Shell>
        <div className="card mt-8 animate-pulse">
          <div className="h-5 w-24 rounded bg-forest/10" />
          <div className="mt-3 h-10 w-52 rounded bg-forest/10" />
          <div className="mt-6 h-28 rounded-2xl bg-forest/5" />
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
  const depositPerMember = circle.contribution.muln(
    Math.max(circle.maxMembers - 1, 0),
  );
  const pot = circle.contribution.muln(circle.maxMembers);
  const payout = pot.sub(pot.muln(circle.feeBps).divn(10_000));
  const round = circle.currentRound;
  const roundBit = round > 0 ? 1 << (round - 1) : 0;
  const paidThisRound = members.filter((member) => {
    return (
      (member.account.paidRounds & roundBit) !== 0 ||
      (member.account.coveredRounds & roundBit) !== 0
    );
  }).length;
  const deadline =
    circle.startTs.toNumber() + round * circle.periodSeconds.toNumber();
  const graceEnd = deadline + circle.graceSeconds.toNumber();
  const secondsToDeadline = deadline - now;
  const gracePassed = now > graceEnd;
  const roundComplete =
    paidThisRound >= circle.memberCount && circle.memberCount > 0;
  const nextMember = members.find((member) => member.account.slot === round);
  const nextWithheld =
    nextMember && (nextMember.account.coveredRounds & roundBit) !== 0
      ? circle.contribution
      : null;
  const payoutToNext = nextWithheld ? payout.sub(nextWithheld) : payout;
  const myBit = round > 0 ? 1 << (round - 1) : 0;
  const iPaid =
    me &&
    ((me.account.paidRounds & myBit) !== 0 ||
      (me.account.coveredRounds & myBit) !== 0);
  const unresolved = members.filter((member) => {
    return (
      (member.account.paidRounds & roundBit) === 0 &&
      (member.account.coveredRounds & roundBit) === 0
    );
  });

  const statusLabel: Record<string, string> = {
    open: "Filling slots",
    active: `Round ${round} of ${circle.maxMembers}`,
    completed: "Completed",
    cancelled: "Cancelled",
  };

  return (
    <Shell>
      <section className="pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <NetworkNode
            label={statusLabel[status]}
            tone={status === "active" ? "gold" : "moss"}
          />
          {circleKey && (
            <CopyButton
              value={`${origin}/join/${circleKey.toBase58()}`}
              label="Copy invite link"
            />
          )}
        </div>
        <h1 className="mt-4 text-3xl font-bold tracking-[-0.03em] text-ink">
          {name || "Savings Circle"}
        </h1>
        <p className="mt-1 text-sm text-ink/60">
          {usd(circle.contribution)} USDC · {circle.maxMembers} members ·{" "}
          {usd(depositPerMember)} deposit each
        </p>
      </section>

      <section className="vault-card mt-5">
        <div className="relative flex items-start justify-between">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold">
              {status === "active" ? "Active round pot" : "Pot per round"}
            </div>
            <div className="num mt-1 text-4xl font-bold tracking-tight text-cream">
              {usd(pot)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cream/50">
              {status === "active" ? "Next recipient" : "Payout cadence"}
            </div>
            <div className="mono mt-1 text-sm font-bold text-cream">
              {status === "active"
                ? nextMember
                  ? shortKey(nextMember.account.wallet)
                  : "—"
                : "1 slot / round"}
            </div>
          </div>
        </div>

        {status === "active" && (
          <>
            <div className="relative mt-5 h-2 overflow-hidden rounded-full bg-cream/10">
              <div
                className="h-full rounded-full bg-gold transition-all"
                style={{
                  width: `${(paidThisRound / Math.max(circle.memberCount, 1)) * 100}%`,
                }}
              />
            </div>
            <div className="relative mt-2 flex items-center justify-between text-[11px] font-semibold text-cream/65">
              <span>
                {paidThisRound} of {circle.memberCount} settled
              </span>
              <span className="mono inline-flex items-center gap-1">
                <IconClock className="h-3 w-3 text-gold" />
                {secondsToDeadline > 0
                  ? `due ${formatCountdown(secondsToDeadline)}`
                  : gracePassed
                    ? "grace passed"
                    : `grace ${formatCountdown(graceEnd - now)}`}
              </span>
            </div>
          </>
        )}

        {status === "open" && (
          <p className="relative mt-4 border-t border-cream/10 pt-3 text-[12px] leading-relaxed text-cream/70">
            {circle.memberCount} of {circle.maxMembers} slots filled. The circle
            begins once full; deposits remain refundable until round 1 starts.
          </p>
        )}
      </section>

      {status === "open" && (
        <section className="mt-3.5 space-y-2.5">
          {!connected ? (
            <div className="card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-bold text-ink">Connect to take a slot</p>
              <WalletMultiButton />
            </div>
          ) : me ? (
            <div className="card-flat flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-xs font-bold text-moss">
                <IconCheckCircle className="h-4 w-4" />
                <span>You hold slot {me.account.slot}</span>
              </p>
              <span className="mono text-[11px] text-ink/55">
                {usd(me.account.collateral)} locked
              </span>
            </div>
          ) : (
            <div className="card">
              <p className="text-sm font-bold text-ink">Take the next slot</p>
              <p className="mt-1 text-[12px] leading-relaxed text-ink/60">
                Lock {usd(depositPerMember)} of test USDC as refundable
                collateral. It backs missed rounds and unlocks after completion.
              </p>
              <button
                type="button"
                className="btn-primary mt-3 w-full"
                disabled={Boolean(busy)}
                onClick={() =>
                  run("join", () =>
                    joinCircle(
                      program!,
                      { publicKey: publicKey! },
                      circleKey,
                      circle.tokenMint,
                    ),
                  )
                }
              >
                {busy === "join"
                  ? "Locking deposit..."
                  : `Join & Lock ${usd(depositPerMember)}`}
              </button>
              <div className="mt-2">
                <FaucetButton amount={500} />
              </div>
            </div>
          )}

          {isCreator && (
            <button
              type="button"
              className="btn-gold w-full"
              disabled={circle.memberCount !== circle.maxMembers || Boolean(busy)}
              onClick={() =>
                run("start", () =>
                  startCircle(program!, { publicKey: publicKey! }, circleKey),
                )
              }
            >
              {busy === "start"
                ? "Starting round 1..."
                : circle.memberCount === circle.maxMembers
                  ? "Start Circle (Round 1)"
                  : `Waiting for ${circle.maxMembers - circle.memberCount} more member${circle.maxMembers - circle.memberCount === 1 ? "" : "s"}`}
            </button>
          )}
        </section>
      )}

      {status === "active" && (
        <section className="mt-3.5 space-y-2.5">
          {!connected ? (
            <div className="card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-bold text-ink">Connect to settle round</p>
              <WalletMultiButton />
            </div>
          ) : me && !iPaid ? (
            <button
              type="button"
              className="btn-primary w-full"
              disabled={Boolean(busy)}
              onClick={() =>
                run("contribute", () =>
                  contribute(
                    program!,
                    { publicKey: publicKey! },
                    circleKey,
                    circle.tokenMint,
                  ),
                )
              }
            >
              <IconCoins className="h-4 w-4" />
              <span>
                {busy === "contribute"
                  ? "Submitting payment..."
                  : `Contribute ${usd(circle.contribution)} for Round ${round}`}
              </span>
            </button>
          ) : me && iPaid ? (
            <div className="card-flat flex items-center justify-center gap-1.5 text-xs font-semibold text-moss">
              <IconCheckCircle className="h-4 w-4" />
              <span>Round {round} contribution settled</span>
            </div>
          ) : (
            <div className="card-flat text-center text-xs text-ink/55">
              Connected wallet is viewing as an observer.
            </div>
          )}

          {roundComplete ? (
            <>
              <button
                type="button"
                className="btn-gold w-full"
                disabled={Boolean(busy) || !nextMember}
                onClick={() =>
                  run("payout", () =>
                    claimPayout(
                      program!,
                      { publicKey: publicKey! },
                      circleKey,
                      circle.tokenMint,
                      nextMember!.account,
                      circle.feeAta,
                    ),
                  )
                }
              >
                {busy === "payout"
                  ? "Executing payout..."
                  : `Release ${usd(payoutToNext)} to ${shortKey(
                      nextMember?.account.wallet ?? circle.creator,
                    )}`}
              </button>
              {nextWithheld && (
                <p className="text-center text-[10px] leading-relaxed text-ink/45">
                  {usd(nextWithheld)} withheld because this slot&apos;s earlier
                  round was covered from collateral.
                </p>
              )}
            </>
          ) : gracePassed ? (
            <div className="card space-y-2">
              <p className="text-xs font-bold text-ink">
                {unresolved.length} missed payment
                {unresolved.length === 1 ? "" : "s"} — cover from collateral
              </p>
              <p className="text-[11px] leading-relaxed text-ink/55">
                Any participant can settle overdue slots from the defaulting
                member&apos;s locked deposit.
              </p>
              {unresolved.map((member) => (
                <button
                  key={member.publicKey.toBase58()}
                  type="button"
                  className="btn-ghost w-full"
                  disabled={Boolean(busy)}
                  onClick={() =>
                    run(`cover-${member.account.slot}`, () =>
                      coverDefault(
                        program!,
                        { publicKey: publicKey! },
                        circleKey,
                        member.publicKey,
                      ),
                    )
                  }
                >
                  {busy === `cover-${member.account.slot}`
                    ? "Covering..."
                    : `Cover slot ${member.account.slot} (${shortKey(member.account.wallet)})`}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-center text-[11px] text-ink/45">
              Payout unlocks automatically once all members pay or grace expires.
            </p>
          )}

          <PayoutVoice
            wallet={publicKey?.toBase58() ?? ""}
            round={round}
            mySlot={me?.account.slot ?? null}
            memberCount={circle.memberCount}
            periodSeconds={circle.periodSeconds.toNumber()}
            deadline={deadline}
            amount={usd(payout)}
            contribution={usd(circle.contribution)}
          />
        </section>
      )}

      {status === "completed" && (
        <section className="card mt-3.5 border-gold/40 bg-gold/10">
          <p className="text-sm font-bold text-ink">Circle Completed</p>
          <p className="mt-1 text-[12px] leading-relaxed text-ink/65">
            Every slot has received its payout. Reclaim your remaining locked
            collateral below.
          </p>
          {me && me.account.collateralRemaining.gtn(0) ? (
            <button
              type="button"
              className="btn-primary mt-3 w-full"
              disabled={Boolean(busy)}
              onClick={() =>
                run("withdraw", () =>
                  withdrawCollateral(
                    program!,
                    { publicKey: publicKey! },
                    circleKey,
                    circle.tokenMint,
                  ),
                )
              }
            >
              {busy === "withdraw"
                ? "Withdrawing..."
                : `Withdraw ${usd(me.account.collateralRemaining)} Collateral`}
            </button>
          ) : me ? (
            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-moss">
              <IconCheckCircle className="h-3.5 w-3.5" />
              <span>Collateral already refunded</span>
            </p>
          ) : null}
        </section>
      )}

      {status === "cancelled" && me && me.account.collateralRemaining.gtn(0) && (
        <button
          type="button"
          className="btn-primary mt-3 w-full"
          disabled={Boolean(busy)}
          onClick={() =>
            run("withdraw", () =>
              withdrawCollateral(
                program!,
                { publicKey: publicKey! },
                circleKey,
                circle.tokenMint,
              ),
            )
          }
        >
          Withdraw {usd(me.account.collateralRemaining)} Collateral
        </button>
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
            <span>Confirmed on Solana</span>
          </span>
          <AddressChip address={signature} type="tx" />
        </div>
      )}

      {(status === "active" || status === "open") && (
        <DemoPanel
          circle={circleKey}
          mint={circle.tokenMint}
          members={members}
          currentRound={round}
          onRefresh={load}
        />
      )}

      <section className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-ink">Members & Turn Queue</h2>
          <span className="mono text-[11px] font-semibold text-ink/45">
            {circle.memberCount}/{circle.maxMembers}
          </span>
        </div>
        <div className="mt-2 space-y-2">
          {Array.from({ length: circle.maxMembers }).map((_, index) => {
            const member = members.find((m) => m.account.slot === index + 1);
            const isMe = Boolean(
              member && publicKey && member.account.wallet.equals(publicKey),
            );
            const paid = member && (member.account.paidRounds & roundBit) !== 0;
            const covered =
              member && (member.account.coveredRounds & roundBit) !== 0;
            const isNext =
              status === "active" && member?.account.slot === round;
            return (
              <div
                key={index}
                className={`flex items-center justify-between rounded-2xl border px-4 py-3 ${
                  isNext
                    ? "border-gold bg-gold/10"
                    : member
                      ? "border-forest/10 bg-white/80"
                      : "border-dashed border-forest/15"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`mono flex h-9 w-9 items-center justify-center rounded-full text-[11px] font-bold ${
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
                      {!member
                        ? "Waiting for a member"
                        : status === "open"
                          ? `${usd(member.account.collateral)} collateral locked`
                          : paid
                            ? "Paid this round"
                            : covered
                              ? "Covered from collateral"
                              : round > member.account.slot
                                ? "Payout completed"
                                : "Awaiting contribution"}
                    </p>
                  </div>
                </div>
                {isNext ? (
                  <span className="pill bg-gold text-forest">Up next</span>
                ) : paid ? (
                  <span className="pill bg-moss/12 text-moss">Paid</span>
                ) : covered ? (
                  <span className="pill bg-coral/12 text-coral">Covered</span>
                ) : member ? (
                  <span className="mono pill bg-forest/6 text-ink/55">
                    {usd(member.account.collateralRemaining)} left
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      {activity.length > 0 && (
        <section className="mt-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-ink">
              <IconActivity className="h-4 w-4 text-moss" />
              <span>On-Chain Activity</span>
            </h2>
            <span className="pill bg-moss/12 text-moss">Realtime</span>
          </div>
          <ol className="mt-2.5 space-y-2 rounded-2xl border border-forest/10 bg-white/80 p-3.5">
            {activity.map((row) => (
              <li key={row.id} className="flex gap-3">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-moss" />
                <div>
                  <p className="text-[12px] leading-snug text-ink/75">
                    {row.message}
                  </p>
                  <p className="mono text-[10px] text-ink/40">
                    {new Date(row.created_at).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="mt-6 space-y-2.5 rounded-2xl border border-forest/10 bg-white/70 p-4 text-[11px] text-ink/60">
        <div className="flex flex-wrap items-center gap-2">
          <AddressChip address={circleKey.toBase58()} label="Circle" />
          <AddressChip address={circle.vault.toBase58()} label="Vault" />
        </div>
        <p className="flex items-start gap-1.5 leading-relaxed">
          <IconShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-moss" />
          <span>
            Funds stay inside the Solana PDA vault. Hobita never takes custody.
            Test USDC on devnet only.
          </span>
        </p>
        {isCreator && status === "open" && (
          <button
            type="button"
            className="text-[11px] font-semibold text-coral underline"
            disabled={Boolean(busy)}
            onClick={async () => {
              if (!program || !publicKey) return;
              setBusy("cancel");
              setError(null);
              try {
                const tx = await cancelCircle(program, { publicKey }, circleKey);
                setSignature(tx);
                await load();
              } catch (caught) {
                setError(readableError(caught));
              } finally {
                setBusy(null);
              }
            }}
          >
            Cancel this circle
          </button>
        )}
      </section>
    </Shell>
  );
}
