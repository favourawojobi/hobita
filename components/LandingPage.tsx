"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  IconUsers,
} from "@/components/Icons";
import { usePollar } from "@/lib/pollar";

export function LandingPage() {
  const { isLoggedIn, login } = usePollar();
  const router = useRouter();
  const [signingIn, setSigningIn] = useState(false);

  async function handlePollarAuth() {
    if (isLoggedIn) {
      router.push("/home");
      return;
    }
    setSigningIn(true);
    try {
      await login({ provider: "google" });
      router.push("/home");
    } finally {
      setSigningIn(false);
    }
  }

  return (
    <div className="min-h-dvh overflow-x-hidden bg-[#FFF9EF] text-[#12211F]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#0B3B39]/10 bg-[#FFF9EF]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3.5 py-3 sm:gap-4 sm:px-6 sm:py-3.5">
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <Logo className="h-7 w-7 sm:h-8 sm:w-8" />
            <span className="font-[family-name:var(--font-sora),sans-serif] text-base font-bold tracking-tight text-[#0B3B39] sm:text-lg">
              Hobita
            </span>
          </Link>

          <nav
            aria-label="Landing navigation"
            className="hidden items-center gap-7 text-sm font-medium text-[#12211F]/75 md:flex"
          >
            <Link href="/circles" className="transition hover:text-[#0B3B39]">
              Circles
            </Link>
            <Link
              href="/subscriptions"
              className="transition hover:text-[#0B3B39]"
            >
              Subscriptions
            </Link>
            <a
              href="#how-it-works"
              className="transition hover:text-[#0B3B39]"
            >
              How it works
            </a>
            <Link href="/insights" className="transition hover:text-[#0B3B39]">
              Insights
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            {isLoggedIn ? (
              <Link
                href="/home"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#FF8A3D] px-5 text-xs font-bold text-[#12211F] shadow-sm transition hover:brightness-105 sm:text-sm"
              >
                <span>Open app</span>
                <IconArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={handlePollarAuth}
                  className="inline-flex h-9 items-center justify-center rounded-full border border-[#0B3B39]/20 bg-white/75 px-3 text-xs font-semibold text-[#0B3B39] transition hover:border-[#0B3B39]/40 hover:bg-white disabled:opacity-50 sm:h-10 sm:px-4 sm:text-sm"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={handlePollarAuth}
                  className="inline-flex h-9 items-center justify-center rounded-full bg-[#FF8A3D] px-3.5 text-xs font-bold text-[#12211F] shadow-sm transition hover:brightness-105 disabled:opacity-50 sm:h-10 sm:px-5 sm:text-sm"
                >
                  {signingIn ? "Connecting..." : "Get started"}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-14">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Hero Copy */}
            <div className="lg:col-span-6">
              <p className="inline-flex items-center gap-2 rounded-full border border-[#0B3B39]/15 bg-white/80 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B3B39]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF8A3D]" />
                SAVINGS CIRCLES + SUBSCRIPTIONS, ON SOLANA
              </p>

              <h1 className="mt-4 font-[family-name:var(--font-sora),sans-serif] text-[2.1rem] font-bold leading-[1.08] tracking-[-0.03em] text-[#0B3B39] sm:text-5xl">
                Save together. Subscribe without card wahala.
              </h1>

              <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-[#12211F]/75 sm:text-base">
                Hobita turns your ajo, esusu, chama or tanda into a savings
                circle a smart contract protects — and pays your Spotify,
                Netflix and ChatGPT subscriptions from one wallet you control.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-4">
                {isLoggedIn ? (
                  <Link
                    href="/home"
                    className="inline-flex h-12 items-center gap-2 rounded-full bg-[#FF8A3D] px-7 text-sm font-bold text-[#12211F] shadow-sm transition hover:brightness-105"
                  >
                    <span>Open app</span>
                    <IconArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={handlePollarAuth}
                    className="inline-flex h-12 items-center gap-2 rounded-full bg-[#FF8A3D] px-7 text-sm font-bold text-[#12211F] shadow-sm transition hover:brightness-105 disabled:opacity-50"
                  >
                    <span>{signingIn ? "Connecting..." : "Get started"}</span>
                    <IconArrowRight className="h-4 w-4" />
                  </button>
                )}

                <a
                  href="#how-it-works"
                  className="inline-flex h-12 items-center gap-1.5 px-2 text-sm font-semibold text-[#0B3B39] transition hover:opacity-75"
                >
                  <span>See how it works</span>
                  <IconArrowRight className="h-4 w-4 rotate-90" />
                </a>
              </div>

              <p className="mt-4 text-xs font-medium text-[#12211F]/60">
                Smart-contract escrow · No seed phrases · Every charge capped by
                you
              </p>
            </div>

            {/* Hero Product Preview Mockup */}
            <div className="lg:col-span-6">
              <div className="relative mx-auto max-w-[460px] rounded-[24px] border border-[#0B3B39]/12 bg-white/85 p-5 shadow-[0_24px_60px_-24px_rgba(11,59,57,0.28)] sm:p-6">
                {/* Payout Toast */}
                <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-[#0B3B39]/10 bg-[#0B3B39] px-4 py-2.5 text-[#FFF9EF] shadow-sm">
                  <div className="flex items-center gap-2">
                    <IconCheckCircle className="h-4 w-4 text-[#FF8A3D]" />
                    <span className="text-xs font-semibold">
                      +$100 pot received
                    </span>
                  </div>
                  <span className="mono text-[10px] text-[#FFF9EF]/65">
                    Slot 3 settled
                  </span>
                </div>

                {/* Real Circle Card Preview */}
                <div className="rounded-2xl border border-[#0B3B39]/12 bg-[#FFF9EF] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B3B39]/8 px-2.5 py-0.5 text-[11px] font-semibold text-[#0B3B39]">
                        Round 3 of 5
                      </span>
                      <h2 className="mt-2 font-[family-name:var(--font-sora),sans-serif] text-base font-bold text-[#12211F]">
                        Diaspora Savings Circle
                      </h2>
                      <p className="mt-0.5 text-xs text-[#12211F]/65">
                        5 members · $20/round · $100 pot
                      </p>
                    </div>

                    {/* Progress Ring with subtle rotation */}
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
                          stroke="#0B3B39"
                          strokeOpacity="0.12"
                          strokeWidth="6"
                        />
                        <circle
                          cx="32"
                          cy="32"
                          r="26"
                          fill="none"
                          stroke="#FF8A3D"
                          strokeWidth="6"
                          strokeLinecap="round"
                          strokeDasharray="163.36"
                          strokeDashoffset="65.34"
                        />
                      </svg>
                      <span className="mono absolute text-xs font-bold text-[#0B3B39]">
                        3/5
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#0B3B39]/10 pt-2.5 text-[11px] text-[#12211F]/65">
                    <span className="inline-flex items-center gap-1">
                      <IconUsers className="h-3.5 w-3.5 text-[#0B3B39]" />
                      <span>5/5 collateral locked</span>
                    </span>
                    <span className="mono font-semibold text-[#0B3B39]">
                      $80 deposit
                    </span>
                  </div>
                </div>

                {/* Real Subscription Card Preview */}
                <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-[#0B3B39]/12 bg-white p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B3B39]/8 text-[#0B3B39]">
                      <IconDisc className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[#12211F]">
                        Spotify Premium — $11.99/mo — Active
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#12211F]/55">
                        Capped SPL allowance · 1-tap revoke
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#0B3B39]/8 px-2.5 py-1 text-[10px] font-bold text-[#0B3B39]">
                    Active
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Powered-by strip */}
        <section className="border-y border-[#0B3B39]/10 bg-white/50 py-5">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-8 gap-y-2 px-4 text-xs font-semibold text-[#12211F]/50 sm:px-6">
            <span className="uppercase tracking-[0.14em] text-[#12211F]/40">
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
            <div className="rounded-[24px] border border-[#0B3B39]/12 bg-white p-6 shadow-[0_18px_50px_-24px_rgba(11,59,57,0.22)] sm:p-8">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0B3B39] text-[#FFF9EF]">
                <IconUsers className="h-5 w-5" />
              </div>
              <h2 className="mt-5 font-[family-name:var(--font-sora),sans-serif] text-2xl font-bold tracking-tight text-[#0B3B39]">
                Savings circles
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#12211F]/75">
                Your group saves in rotation; the contract holds the pot.
              </p>
              <ul className="mt-5 space-y-3 text-sm text-[#12211F]/80">
                <li className="flex items-start gap-2.5">
                  <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8A3D]" />
                  <span>Everyone locks the same collateral — no free rides</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8A3D]" />
                  <span>One member takes the pot each round, in order</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8A3D]" />
                  <span>Deposits refunded when the circle completes</span>
                </li>
              </ul>
            </div>

            {/* Card 2: Subscriptions */}
            <div className="rounded-[24px] border border-[#0B3B39]/12 bg-white p-6 shadow-[0_18px_50px_-24px_rgba(11,59,57,0.22)] sm:p-8">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FF8A3D]/20 text-[#0B3B39]">
                <IconRefresh className="h-5 w-5" />
              </div>
              <h2 className="mt-5 font-[family-name:var(--font-sora),sans-serif] text-2xl font-bold tracking-tight text-[#0B3B39]">
                Subscriptions
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#12211F]/75">
                Spotify, Netflix, ChatGPT Plus — paid from your wallet, on your
                terms.
              </p>
              <ul className="mt-5 space-y-3 text-sm text-[#12211F]/80">
                <li className="flex items-start gap-2.5">
                  <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8A3D]" />
                  <span>Approve once, with a hard cap</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8A3D]" />
                  <span>Collected monthly — no card, no declines</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8A3D]" />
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
          <h2 className="font-[family-name:var(--font-sora),sans-serif] text-2xl font-bold tracking-tight text-[#0B3B39] sm:text-3xl">
            How it works
          </h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {[
              {
                n: "01",
                text: "Sign in with Google — your wallet is created for you. No seed phrase, no SOL needed for fees.",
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
                className="rounded-2xl border border-[#0B3B39]/12 bg-white/85 p-6"
              >
                <span className="mono text-xs font-bold text-[#FF8A3D]">
                  {step.n}
                </span>
                <p className="mt-3 text-sm leading-relaxed text-[#12211F]/80">
                  {step.text}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Trust Section */}
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="rounded-[24px] bg-[#0B3B39] p-7 text-[#FFF9EF] shadow-[0_24px_60px_-24px_rgba(11,59,57,0.45)] sm:p-10">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#FF8A3D]">
              <IconShieldCheck className="h-4 w-4" />
              <span>Protocol Rules</span>
            </div>
            <h2 className="mt-2 font-[family-name:var(--font-sora),sans-serif] text-2xl font-bold tracking-tight sm:text-3xl">
              Your money answers to rules, not people
            </h2>

            <div className="mt-7 grid gap-5 md:grid-cols-3">
              <div className="rounded-2xl border border-[#FFF9EF]/12 bg-white/5 p-5">
                <IconLock className="h-5 w-5 text-[#FF8A3D]" />
                <p className="mt-3 text-sm leading-relaxed text-[#FFF9EF]/85">
                  The pot lives in a smart contract — no admin can move it.
                </p>
              </div>
              <div className="rounded-2xl border border-[#FFF9EF]/12 bg-white/5 p-5">
                <IconUsers className="h-5 w-5 text-[#FF8A3D]" />
                <p className="mt-3 text-sm leading-relaxed text-[#FFF9EF]/85">
                  Collateral is equal for every member — the last person is
                  protected like the first.
                </p>
              </div>
              <div className="rounded-2xl border border-[#FFF9EF]/12 bg-white/5 p-5">
                <IconShieldCheck className="h-5 w-5 text-[#FF8A3D]" />
                <p className="mt-3 text-sm leading-relaxed text-[#FFF9EF]/85">
                  A price increase can never charge you more — you approve the
                  new amount first, or it pauses.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Insights Strip */}
        <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="rounded-[24px] border border-[#0B3B39]/12 bg-white p-6 shadow-[0_18px_50px_-24px_rgba(11,59,57,0.2)] sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B3B39]/8 text-[#0B3B39]">
                  <IconActivity className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-[family-name:var(--font-sora),sans-serif] text-base font-bold text-[#12211F]">
                    &ldquo;You spend $47.97/month across 3 subscriptions.&rdquo;
                  </p>
                  <p className="mt-1 inline-flex items-center rounded-full bg-[#FF8A3D]/15 px-3 py-1 text-xs font-semibold text-[#0B3B39]">
                    &ldquo;Netflix Premium went up $2 — approve the new
                    price?&rdquo;
                  </p>
                </div>
              </div>
            </div>
            <p className="mt-4 border-t border-[#0B3B39]/10 pt-3 text-xs font-medium text-[#12211F]/60">
              Live prices and spending insights, powered by Firecrawl. Voice
              reminders by ElevenLabs.
            </p>
          </div>
        </section>

        {/* Audience Line */}
        <section className="mx-auto max-w-3xl px-4 py-6 text-center sm:px-6">
          <p className="text-sm font-medium leading-relaxed text-[#12211F]/75 sm:text-base">
            Built for ajo groups in Lagos, chamas in Nairobi, tandas in Mexico
            City, chit funds in Mumbai — and the diaspora who save with them.
          </p>
        </section>

        {/* Final CTA Band */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pb-20">
          <div className="flex flex-col items-center justify-between gap-6 rounded-[24px] border border-[#0B3B39]/15 bg-white px-6 py-10 text-center shadow-[0_18px_50px_-24px_rgba(11,59,57,0.22)] sm:flex-row sm:px-10 sm:text-left">
            <h2 className="font-[family-name:var(--font-sora),sans-serif] text-2xl font-bold tracking-tight text-[#0B3B39] sm:text-3xl">
              Your circle is waiting.
            </h2>
            {isLoggedIn ? (
              <Link
                href="/home"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#FF8A3D] px-8 text-sm font-bold text-[#12211F] shadow-sm transition hover:brightness-105"
              >
                <span>Open app</span>
                <IconArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <button
                type="button"
                disabled={signingIn}
                onClick={handlePollarAuth}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#FF8A3D] px-8 text-sm font-bold text-[#12211F] shadow-sm transition hover:brightness-105 disabled:opacity-50"
              >
                <span>{signingIn ? "Connecting..." : "Get started"}</span>
                <IconArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#0B3B39]/10 bg-white/40 pb-24 pt-8 text-center sm:pb-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="font-[family-name:var(--font-sora),sans-serif] text-sm font-bold text-[#0B3B39]">
            Hobita — save together, subscribe freely.
          </p>
          <p className="mt-2 text-[11px] text-[#12211F]/55">
            Demo build for the Dev3pack Global Hackathon 2026 · Runs on Solana
            devnet / test mode · Not financial advice.
          </p>
        </div>
      </footer>

      <VoiceConcierge positionClass="bottom-6 right-5 sm:bottom-8 sm:right-8" />
    </div>
  );
}
