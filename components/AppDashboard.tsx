import Link from "next/link";
import { Shell } from "@/components/Shell";
import { AiRiskNudge } from "@/components/AiRiskNudge";
import {
  IconActivity,
  IconArrowRight,
  IconChevronRight,
  IconCoins,
  IconCreditCard,
  IconLink,
  IconLock,
  IconRefresh,
  IconShieldCheck,
  IconVault,
} from "@/components/Icons";
import { AddressChip, NetworkNode } from "@/components/Web3Elements";
import { PollarWalletCard } from "@/components/PollarWalletCard";

const PROGRAM_ID =
  process.env.NEXT_PUBLIC_PROGRAM_ID ||
  "9eFuz8LMR8ED84Bm5ri4mxNrCfpjuWTrY9r9xpkHnDfJ";

const members = [
  { initial: "A", name: "Amara", slot: "01", color: "bg-forest text-cream" },
  { initial: "T", name: "Tunde", slot: "02", color: "bg-gold text-forest" },
  { initial: "M", name: "Maya", slot: "03", color: "bg-moss text-cream" },
  { initial: "J", name: "Jide", slot: "04", color: "bg-coral text-white" },
  { initial: "S", name: "Sofia", slot: "05", color: "bg-sage text-forest" },
];

const steps = [
  {
    n: "01",
    title: "Initialize Escrow Circle",
    body: "Set the USDC contribution, slot count, and round cadence. Share one on-chain invite link.",
    icon: IconVault,
  },
  {
    n: "02",
    title: "Lock Refundable Collateral",
    body: "Every member locks contribution × (members − 1) in a PDA vault to backstop missed rounds.",
    icon: IconLock,
  },
  {
    n: "03",
    title: "Permissionless Round Payouts",
    body: "Once contributions settle, anyone can trigger the contract payout to the active rotation slot.",
    icon: IconCoins,
  },
];

export function AppDashboard() {
  return (
    <Shell>
      {/* Hero */}
      <section className="pt-5 sm:pt-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <NetworkNode label="Solana Devnet · Live Program" />
          <AddressChip address={PROGRAM_ID} label="ID" />
        </div>

        <h1 className="mt-4 text-[2rem] font-bold leading-[1.05] tracking-[-0.04em] sm:mt-5 sm:text-[3.25rem]">
          Your savings circle,
          <span className="block text-moss">enforced by code.</span>
        </h1>
        <p className="mt-3.5 max-w-[38ch] text-[15px] leading-relaxed text-ink/70">
          Ajo, chama, tanda, susu — plus capped recurring subscriptions. One
          non-custodial Solana vault holds the pot and settles every turn.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <Link href="/create" className="btn-primary flex-1">
            <span>Start a Circle</span>
            <IconArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/circles" className="btn-ghost flex-1">
            <IconLink className="h-4 w-4 text-moss" />
            <span>Explore or Join</span>
          </Link>
        </div>

        <PollarWalletCard />
      </section>

      {/* Interactive Orbital Escrow Ring */}
      <section className="relative mx-auto mt-8 w-full max-w-[276px] sm:mt-9 sm:max-w-[348px]">
        <div className="relative aspect-square [--orbit-r:114px] sm:[--orbit-r:146px]">
          <div className="absolute inset-0 rounded-full border border-forest/12" />
          <div className="absolute inset-5 rounded-full border border-dashed border-moss/25" />
          <div className="absolute inset-11 rounded-full border border-forest/8 sm:inset-12" />

          <div className="vault-card absolute left-1/2 top-1/2 flex h-28 w-28 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full !p-0 text-center sm:h-36 sm:w-36">
            <span className="text-[8px] font-semibold uppercase tracking-[0.18em] text-gold sm:text-[9px] sm:tracking-[0.2em]">
              PDA Escrow Pot
            </span>
            <span className="num mt-0.5 text-2xl font-bold tracking-tight text-cream sm:text-3xl">
              $100
            </span>
            <span className="mono mt-0.5 text-[9px] text-cream/60 sm:text-[10px]">
              5 × $20 USDC
            </span>
          </div>

          <div className="absolute inset-0 animate-orbit">
            {members.map((member, i) => {
              const angle = (i * 360) / members.length;
              return (
                <div
                  key={member.name}
                  className="absolute left-1/2 top-1/2"
                  style={{
                    transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(calc(-1 * var(--orbit-r))) rotate(-${angle}deg)`,
                  }}
                >
                  <div className="animate-counter-orbit flex flex-col items-center gap-0.5 sm:gap-1">
                    <div
                      className={`relative flex h-9 w-9 items-center justify-center rounded-full text-[11px] font-bold shadow-lift ring-2 ring-cream sm:h-11 sm:w-11 sm:text-xs sm:ring-4 ${member.color}`}
                    >
                      {member.initial}
                      <span className="mono absolute -bottom-1 -right-1 rounded-full bg-cream px-1 text-[8px] font-bold text-forest ring-1 ring-forest/15">
                        {member.slot}
                      </span>
                    </div>
                    <span className="rounded-full bg-cream/90 px-1.5 text-[9px] font-semibold text-ink/70 sm:text-[10px]">
                      {member.name}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Protocol Metrics */}
      <section className="mt-4 grid grid-cols-3 gap-2.5">
        {[
          { value: "$100", label: "Pot / Round", sub: "USDC SPL" },
          { value: "$80", label: "Collateral", sub: "Refundable" },
          { value: "0.0%", label: "Protocol Cut", sub: "100% to pot" },
        ].map((stat) => (
          <div key={stat.label} className="card-flat text-center">
            <div className="num text-lg font-bold tracking-tight text-ink">
              {stat.value}
            </div>
            <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-ink/55">
              {stat.label}
            </div>
            <div className="mono text-[9px] text-moss">{stat.sub}</div>
          </div>
        ))}
      </section>

      {/* Vault Guard Telemetry */}
      <section className="mt-6">
        <AiRiskNudge />
      </section>

      {/* On-Chain Recurring Rails */}
      <section className="card mt-6 border-forest/12 bg-white/90 p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="pill bg-forest/6 text-forest">
            <IconRefresh className="h-3 w-3 text-moss" />
            <span>SPL Delegations</span>
          </span>
          <span className="mono text-[10px] font-semibold text-moss">
            12-Period Cap
          </span>
        </div>

        <h2 className="mt-3 text-lg font-bold tracking-tight text-ink">
          Autonomous Recurring Rails
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-ink/65">
          Approve one capped SPL delegation for Spotify, Netflix, or ChatGPT
          Plus. Revoke anytime on-chain in a single tap.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <Link
            href="/subscriptions"
            className="group flex items-center justify-between rounded-2xl border border-forest/10 bg-cream/60 p-3 transition hover:border-forest/30 hover:bg-white sm:flex-col sm:items-start"
          >
            <div className="flex items-center gap-2.5 sm:w-full sm:justify-between">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-forest text-cream">
                <IconRefresh className="h-4 w-4" />
              </span>
              <IconChevronRight className="h-4 w-4 text-ink/35 transition group-hover:translate-x-0.5 group-hover:text-forest" />
            </div>
            <div className="sm:mt-2.5">
              <p className="text-xs font-bold text-ink">Subscriptions</p>
              <p className="text-[10px] text-ink/55">Delegated auto-pull</p>
            </div>
          </Link>

          <Link
            href="/card"
            className="group flex items-center justify-between rounded-2xl border border-forest/10 bg-cream/60 p-3 transition hover:border-forest/30 hover:bg-white sm:flex-col sm:items-start"
          >
            <div className="flex items-center gap-2.5 sm:w-full sm:justify-between">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gold/25 text-forest">
                <IconCreditCard className="h-4 w-4" />
              </span>
              <IconChevronRight className="h-4 w-4 text-ink/35 transition group-hover:translate-x-0.5 group-hover:text-forest" />
            </div>
            <div className="sm:mt-2.5">
              <p className="text-xs font-bold text-ink">Hobita Card</p>
              <p className="text-[10px] text-ink/55">USDC spend controls</p>
            </div>
          </Link>

          <Link
            href="/insights"
            className="group flex items-center justify-between rounded-2xl border border-forest/10 bg-cream/60 p-3 transition hover:border-forest/30 hover:bg-white sm:flex-col sm:items-start"
          >
            <div className="flex items-center gap-2.5 sm:w-full sm:justify-between">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-moss/15 text-moss">
                <IconActivity className="h-4 w-4" />
              </span>
              <IconChevronRight className="h-4 w-4 text-ink/35 transition group-hover:translate-x-0.5 group-hover:text-forest" />
            </div>
            <div className="sm:mt-2.5">
              <p className="text-xs font-bold text-ink">Price Guard</p>
              <p className="text-[10px] text-ink/55">Live Firecrawl index</p>
            </div>
          </Link>
        </div>
      </section>

      {/* Protocol Flow */}
      <section className="mt-9">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight text-ink">
            How the protocol works
          </h2>
          <span className="mono text-[10px] font-semibold uppercase tracking-wider text-ink/45">
            Anchor 1.2.2
          </span>
        </div>

        <div className="mt-3.5 space-y-2.5">
          {steps.map((step) => {
            const StepIcon = step.icon;
            return (
              <div
                key={step.n}
                className="card flex items-start gap-3.5 p-4 hover:border-forest/20"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest/6 text-forest">
                  <StepIcon className="h-4 w-4 text-moss" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="mono text-[10px] font-bold text-gold">
                      {step.n}
                    </span>
                    <h3 className="text-sm font-bold text-ink">{step.title}</h3>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-ink/60">
                    {step.body}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Dark Web3 Trust Guarantee Card */}
      <section className="vault-card mt-8 p-6">
        <div className="relative flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-gold">
          <IconShieldCheck className="h-4 w-4" />
          <span>Non-Custodial Escrow Architecture</span>
        </div>
        <h2 className="relative mt-2 text-xl font-bold tracking-tight text-cream">
          The deposit is the trust layer.
        </h2>
        <p className="relative mt-2 text-xs leading-relaxed text-cream/75">
          Everyone locks the same refundable collateral:{" "}
          <span className="mono font-semibold text-cream">
            contribution × (members − 1)
          </span>
          . If a member misses a round, the contract covers it from their
          deposit so payouts never stall. Unspent collateral returns at the end.
        </p>
        <div className="relative mt-4 flex flex-wrap items-center gap-3 border-t border-cream/10 pt-3 text-[11px] font-medium text-cream/65">
          <span>No central collector</span>
          <span className="text-cream/25">·</span>
          <span>Deterministic PDA custody</span>
          <span className="text-cream/25">·</span>
          <span>On-chain audit trail</span>
        </div>
      </section>

      <footer className="mt-8 pb-2 text-center text-[11px] text-ink/45">
        Solana Devnet Deployment · Test USDC Only · Hobita Protocol
      </footer>
    </Shell>
  );
}
