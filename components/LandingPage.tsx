"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { Logo } from "@/components/Logo";
import { VoiceConcierge } from "@/components/VoiceConcierge";
import {
  IconActivity,
  IconArrowRight,
  IconCheck,
  IconCheckCircle,
  IconDisc,
  IconLock,
  IconRefresh,
  IconShieldCheck,
  IconSolana,
  IconUsers,
  IconVault,
} from "@/components/Icons";
import { shortKey } from "@/lib/format";

const PROGRAM_ID =
  process.env.NEXT_PUBLIC_PROGRAM_ID ||
  "9eFuz8LMR8ED84Bm5ri4mxNrCfpjuWTrY9r9xpkHnDfJ";

export function LandingPage() {
  const { connected, publicKey } = useWallet();
  const router = useRouter();
  const initialMountConnectedRef = useRef<boolean | null>(null);

  // When a visitor connects their wallet on the landing page, route straight into /home
  useEffect(() => {
    if (initialMountConnectedRef.current === null) {
      initialMountConnectedRef.current = connected;
      return;
    }
    if (!initialMountConnectedRef.current && connected && publicKey) {
      router.push("/home");
    }
  }, [connected, publicKey, router]);

  return (
    <div
      className="min-h-dvh overflow-x-hidden bg-[#071812] text-[#F7F1E7]"
      style={{
        backgroundImage:
          "radial-gradient(circle at 15% 0%, rgba(224, 168, 76, 0.14), transparent 36rem), radial-gradient(circle at 85% 15%, rgba(46, 107, 82, 0.22), transparent 32rem), linear-gradient(to right, rgba(247, 241, 231, 0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(247, 241, 231, 0.03) 1px, transparent 1px)",
        backgroundSize: "auto, auto, 40px 40px, 40px 40px",
      }}
    >
      {/* Top Web3 Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#F7F1E7]/10 bg-[#071812]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-3.5 py-3 sm:px-6 sm:py-3.5">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <Logo className="h-8 w-8" />
            <div className="leading-none">
              <span className="font-[family-name:var(--font-sora),sans-serif] text-base font-bold tracking-tight text-[#F7F1E7] sm:text-lg">
                Hobita
              </span>
              <span className="mono hidden text-[9px] font-semibold uppercase tracking-[0.18em] text-[#E0A84C] sm:block">
                Solana Protocol
              </span>
            </div>
          </Link>

          <nav
            aria-label="Landing navigation"
            className="hidden items-center gap-7 text-sm font-medium text-[#F7F1E7]/70 md:flex"
          >
            <Link href="/circles" className="transition hover:text-[#F7F1E7]">
              Circles
            </Link>
            <Link
              href="/subscriptions"
              className="transition hover:text-[#F7F1E7]"
            >
              Subscriptions
            </Link>
            <a
              href="#how-it-works"
              className="transition hover:text-[#F7F1E7]"
            >
              How it works
            </a>
            <Link href="/insights" className="transition hover:text-[#F7F1E7]">
              Insights
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            {connected && (
              <Link
                href="/home"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#E0A84C] px-4 text-xs font-bold text-[#071812] shadow-sm transition hover:brightness-105 sm:text-sm"
              >
                <span>Open app</span>
                <IconArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
            <WalletMultiButton />
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-14 pt-8 sm:px-6 sm:pb-20 sm:pt-14">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Hero Copy */}
            <div className="lg:col-span-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#F7F1E7]/15 bg-[#0D2920] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#E0A84C]">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#14F195] opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#14F195]" />
                  </span>
                  <IconSolana className="h-3 w-3" />
                  <span>SAVINGS CIRCLES + SUBSCRIPTIONS, ON SOLANA</span>
                </span>
                <span className="mono rounded-full border border-[#F7F1E7]/10 bg-white/5 px-2.5 py-1 text-[10px] text-[#F7F1E7]/65">
                  PDA {shortKey(PROGRAM_ID)}
                </span>
              </div>

              <h1 className="mt-5 font-[family-name:var(--font-sora),sans-serif] text-[2.1rem] font-bold leading-[1.06] tracking-[-0.03em] text-[#F7F1E7] sm:text-5xl">
                Save together. Subscribe without card wahala.
              </h1>

              <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-[#F7F1E7]/70 sm:text-base">
                Hobita turns your ajo, esusu, chama or tanda into a savings
                circle a smart contract protects — and pays your Spotify,
                Netflix and ChatGPT subscriptions from one wallet you control.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                {connected ? (
                  <Link
                    href="/home"
                    className="inline-flex h-12 items-center gap-2 rounded-full bg-[#E0A84C] px-7 text-sm font-bold text-[#071812] shadow-sm transition hover:brightness-105"
                  >
                    <span>Open app</span>
                    <IconArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <div className="inline-flex items-center rounded-full border border-[#E0A84C]/40 bg-[#0D2920] p-1">
                    <WalletMultiButton />
                  </div>
                )}

                <a
                  href="#how-it-works"
                  className="inline-flex h-12 items-center gap-1.5 px-2 text-sm font-semibold text-[#F7F1E7]/85 transition hover:text-[#E0A84C]"
                >
                  <span>See how it works</span>
                  <IconArrowRight className="h-4 w-4 rotate-90" />
                </a>
              </div>

              <p className="mt-4 text-xs font-medium text-[#F7F1E7]/55">
                Smart-contract escrow · Non-custodial SPL vaults · Every charge
                capped by you
              </p>
            </div>

            {/* Hero Web3 On-Chain Preview Mockup */}
            <div className="lg:col-span-6">
              <div className="relative mx-auto max-w-[460px] rounded-[24px] border border-[#F7F1E7]/15 bg-[#0B221A]/90 p-5 shadow-[0_28px_70px_-24px_rgba(0,0,0,0.8)] backdrop-blur-md sm:p-6">
                {/* Payout Settlement Toast */}
                <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-[#14F195]/25 bg-[#071812] px-4 py-2.5 text-[#F7F1E7]">
                  <div className="flex items-center gap-2">
                    <IconCheckCircle className="h-4 w-4 text-[#14F195]" />
                    <span className="text-xs font-semibold">
                      +$100 pot received
                    </span>
                  </div>
                  <span className="mono text-[10px] text-[#E0A84C]">
                    Slot 3 settled
                  </span>
                </div>

                {/* Live Escrow Circle Card */}
                <div className="rounded-2xl border border-[#F7F1E7]/12 bg-[#103025] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="mono inline-flex items-center gap-1.5 rounded-full bg-[#E0A84C]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#E0A84C]">
                        Round 3 of 5
                      </span>
                      <h2 className="mt-2 font-[family-name:var(--font-sora),sans-serif] text-base font-bold text-[#F7F1E7]">
                        Diaspora Savings Circle
                      </h2>
                      <p className="mt-0.5 text-xs text-[#F7F1E7]/65">
                        5 members · $20/round · $100 pot
                      </p>
                    </div>

                    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
                      <svg
                        viewBox="0 0 64 64"
                        className="h-16 w-16 -rotate-90"
                        aria-hidden="true"
                      >
                        <circle
                          cx="32"
                          cy="32"
                          r="26"
                          fill="none"
                          stroke="#F7F1E7"
                          strokeOpacity="0.12"
                          strokeWidth="6"
                        />
                        <circle
                          cx="32"
                          cy="32"
                          r="26"
                          fill="none"
                          stroke="#E0A84C"
                          strokeWidth="6"
                          strokeLinecap="round"
                          strokeDasharray="163.36"
                          strokeDashoffset="65.34"
                        />
                      </svg>
                      <span className="mono absolute text-xs font-bold text-[#F7F1E7]">
                        3/5
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#F7F1E7]/10 pt-2.5 text-[11px] text-[#F7F1E7]/65">
                    <span className="inline-flex items-center gap-1">
                      <IconUsers className="h-3.5 w-3.5 text-[#E0A84C]" />
                      <span>5/5 collateral locked</span>
                    </span>
                    <span className="mono font-semibold text-[#F7F1E7]">
                      $80 deposit
                    </span>
                  </div>
                </div>

                {/* Capped SPL Subscription Card */}
                <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-[#F7F1E7]/12 bg-[#071812]/80 p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2E6B52]/30 text-[#14F195]">
                      <IconDisc className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[#F7F1E7]">
                        Spotify Premium — $11.99/mo — Active
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#F7F1E7]/55">
                        Capped SPL allowance · 1-tap revoke
                      </p>
                    </div>
                  </div>
                  <span className="mono rounded-full bg-[#14F195]/15 px-2.5 py-1 text-[10px] font-bold text-[#14F195]">
                    Active
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Powered-by strip */}
        <section className="border-y border-[#F7F1E7]/10 bg-[#0B221A]/70 py-5">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-8 gap-y-2 px-4 text-xs font-semibold text-[#F7F1E7]/55 sm:px-6">
            <span className="mono uppercase tracking-[0.14em] text-[#E0A84C]">
              Powered by
            </span>
            <span>Solana</span>
            <span>Pollar</span>
            <span>Supabase</span>
            <span>Firecrawl</span>
            <span>ElevenLabs</span>
          </div>
        </section>

        {/* Two Products */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Card 1: Savings circles */}
            <div className="rounded-[24px] border border-[#F7F1E7]/12 bg-[#0B221A]/85 p-6 shadow-vault sm:p-8">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E0A84C] text-[#071812]">
                <IconVault className="h-5 w-5" />
              </div>
              <h2 className="mt-5 font-[family-name:var(--font-sora),sans-serif] text-2xl font-bold tracking-tight text-[#F7F1E7]">
                Savings circles
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#F7F1E7]/75">
                Your group saves in rotation; the contract holds the pot.
              </p>
              <ul className="mt-5 space-y-3 text-sm text-[#F7F1E7]/80">
                <li className="flex items-start gap-2.5">
                  <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#E0A84C]" />
                  <span>Everyone locks the same collateral — no free rides</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#E0A84C]" />
                  <span>One member takes the pot each round, in order</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#E0A84C]" />
                  <span>Deposits refunded when the circle completes</span>
                </li>
              </ul>
            </div>

            {/* Card 2: Subscriptions */}
            <div className="rounded-[24px] border border-[#F7F1E7]/12 bg-[#0B221A]/85 p-6 shadow-vault sm:p-8">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2E6B52] text-[#F7F1E7]">
                <IconRefresh className="h-5 w-5" />
              </div>
              <h2 className="mt-5 font-[family-name:var(--font-sora),sans-serif] text-2xl font-bold tracking-tight text-[#F7F1E7]">
                Subscriptions
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#F7F1E7]/75">
                Spotify, Netflix, ChatGPT Plus — paid from your wallet, on your
                terms.
              </p>
              <ul className="mt-5 space-y-3 text-sm text-[#F7F1E7]/80">
                <li className="flex items-start gap-2.5">
                  <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#14F195]" />
                  <span>Approve once, with a hard cap</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#14F195]" />
                  <span>Collected monthly — no card, no declines</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#14F195]" />
                  <span>
                    Cancel really cancels: your permission is revoked on-chain
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16"
        >
          <h2 className="font-[family-name:var(--font-sora),sans-serif] text-2xl font-bold tracking-tight text-[#F7F1E7] sm:text-3xl">
            How it works
          </h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {[
              {
                n: "01",
                text: "Connect your Solana wallet — Phantom, Solflare, or an instant devnet demo wallet.",
              },
              {
                n: "02",
                text: "Join a circle or pick a subscription — one approval sets the rules and the cap.",
              },
              {
                n: "03",
                text: "Hobita does the rest — collects, pays out, reminds you by voice, and shows you every movement.",
              },
            ].map((step) => (
              <div
                key={step.n}
                className="rounded-2xl border border-[#F7F1E7]/12 bg-[#0B221A]/75 p-6"
              >
                <span className="mono text-xs font-bold text-[#E0A84C]">
                  {step.n}
                </span>
                <p className="mt-3 text-sm leading-relaxed text-[#F7F1E7]/80">
                  {step.text}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Trust Section */}
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="rounded-[24px] border border-[#E0A84C]/25 bg-gradient-to-br from-[#0E2F24] to-[#071812] p-7 text-[#F7F1E7] shadow-vault sm:p-10">
            <div className="mono flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#E0A84C]">
              <IconShieldCheck className="h-4 w-4" />
              <span>Protocol Rules</span>
            </div>
            <h2 className="mt-2 font-[family-name:var(--font-sora),sans-serif] text-2xl font-bold tracking-tight sm:text-3xl">
              Your money answers to rules, not people
            </h2>

            <div className="mt-7 grid gap-5 md:grid-cols-3">
              <div className="rounded-2xl border border-[#F7F1E7]/12 bg-white/5 p-5">
                <IconLock className="h-5 w-5 text-[#E0A84C]" />
                <p className="mt-3 text-sm leading-relaxed text-[#F7F1E7]/85">
                  The pot lives in a smart contract — no admin can move it.
                </p>
              </div>
              <div className="rounded-2xl border border-[#F7F1E7]/12 bg-white/5 p-5">
                <IconUsers className="h-5 w-5 text-[#E0A84C]" />
                <p className="mt-3 text-sm leading-relaxed text-[#F7F1E7]/85">
                  Collateral is equal for every member — the last person is
                  protected like the first.
                </p>
              </div>
              <div className="rounded-2xl border border-[#F7F1E7]/12 bg-white/5 p-5">
                <IconShieldCheck className="h-5 w-5 text-[#E0A84C]" />
                <p className="mt-3 text-sm leading-relaxed text-[#F7F1E7]/85">
                  A price increase can never charge you more — you approve the
                  new amount first, or it pauses.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Insights Strip */}
        <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="rounded-[24px] border border-[#F7F1E7]/12 bg-[#0B221A]/85 p-6 shadow-vault sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E0A84C]/15 text-[#E0A84C]">
                  <IconActivity className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-[family-name:var(--font-sora),sans-serif] text-base font-bold text-[#F7F1E7]">
                    &ldquo;You spend $47.97/month across 3 subscriptions.&rdquo;
                  </p>
                  <p className="mt-1 inline-flex items-center rounded-full bg-[#E0A84C]/15 px-3 py-1 text-xs font-semibold text-[#E0A84C]">
                    &ldquo;Netflix Premium went up $2 — approve the new
                    price?&rdquo;
                  </p>
                </div>
              </div>
            </div>
            <p className="mt-4 border-t border-[#F7F1E7]/10 pt-3 text-xs font-medium text-[#F7F1E7]/60">
              Live prices and spending insights, powered by Firecrawl. Voice
              reminders by ElevenLabs.
            </p>
          </div>
        </section>

        {/* Audience Line */}
        <section className="mx-auto max-w-3xl px-4 py-6 text-center sm:px-6">
          <p className="text-sm font-medium leading-relaxed text-[#F7F1E7]/70 sm:text-base">
            Built for ajo groups in Lagos, chamas in Nairobi, tandas in Mexico
            City, chit funds in Mumbai — and the diaspora who save with them.
          </p>
        </section>

        {/* Final CTA Band */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pb-20">
          <div className="flex flex-col items-center justify-between gap-6 rounded-[24px] border border-[#F7F1E7]/15 bg-[#0B221A]/90 px-6 py-10 text-center shadow-vault sm:flex-row sm:px-10 sm:text-left">
            <h2 className="font-[family-name:var(--font-sora),sans-serif] text-2xl font-bold tracking-tight text-[#F7F1E7] sm:text-3xl">
              Your circle is waiting.
            </h2>
            {connected ? (
              <Link
                href="/home"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#E0A84C] px-8 text-sm font-bold text-[#071812] shadow-sm transition hover:brightness-105"
              >
                <span>Open app</span>
                <IconArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <WalletMultiButton />
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#F7F1E7]/10 bg-[#071812] pb-24 pt-8 text-center sm:pb-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="font-[family-name:var(--font-sora),sans-serif] text-sm font-bold text-[#F7F1E7]">
            Hobita — save together, subscribe freely.
          </p>
          <p className="mt-2 text-[11px] text-[#F7F1E7]/50">
            Demo build for the Dev3pack Global Hackathon 2026 · Runs on Solana
            devnet / test mode · Not financial advice.
          </p>
        </div>
      </footer>

      <VoiceConcierge positionClass="bottom-6 right-5 sm:bottom-8 sm:right-8" />
    </div>
  );
}
