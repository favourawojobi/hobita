"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { Logo } from "@/components/Logo";
import { VoiceConcierge } from "@/components/VoiceConcierge";
import {
  IconClose,
  IconShieldCheck,
  IconSolana,
  IconWallet,
} from "@/components/Icons";
import { usePollar } from "@/lib/pollar";
import { shortKey } from "@/lib/format";

const tabs = [
  {
    href: "/home",
    label: "Home",
    icon: (
      <path
        d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    ),
  },
  {
    href: "/circles",
    label: "Circles",
    icon: (
      <>
        <circle cx="9.5" cy="12" r="5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="14.5" cy="12" r="5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      </>
    ),
  },
  {
    href: "/subscriptions",
    label: "Subs",
    icon: (
      <>
        <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M7.5 9h9M7.5 12.5h9M7.5 16h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </>
    ),
  },
  {
    href: "/card",
    label: "Card",
    icon: (
      <>
        <rect x="2.5" y="5.5" width="19" height="13" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M2.5 10h19M6.5 15h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </>
    ),
  },
  {
    href: "/insights",
    label: "Insights",
    icon: (
      <path
        d="M4 19.5h16M7 16v-4.5M12 16V7.5M17 16v-6.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    ),
  },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    isLoggedIn,
    provisioning,
    walletAddress,
    openSignInModal,
    logout,
  } = usePollar();

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[540px] flex-col overflow-x-hidden px-3.5 pb-36 pt-2.5 sm:px-6 sm:pt-3">
      {/* Top Web3 Header */}
      <header className="sticky top-2 z-20 flex flex-col gap-2 rounded-3xl border border-forest/10 bg-cream/90 px-3 py-2 shadow-soft backdrop-blur-md sm:px-3.5 sm:py-2.5">
        <div className="flex items-center justify-between gap-1.5 sm:gap-2">
          <Link href="/home" className="group flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Logo className="h-7 w-7 transition-transform duration-200 group-hover:scale-105 sm:h-8 sm:w-8" />
            <div className="leading-none">
              <span className="text-sm font-bold tracking-tight text-ink sm:text-base">
                Hobita
              </span>
              <span className="hidden text-[9px] font-semibold uppercase tracking-[0.16em] text-moss sm:block">
                Solana Vaults
              </span>
            </div>
          </Link>

          <div className="flex min-w-0 items-center gap-1.5">
            {isLoggedIn ? (
              <div className="flex h-8 items-center gap-1 rounded-full border border-forest/15 bg-white px-2 text-[10px] font-semibold text-forest sm:h-9 sm:gap-1.5 sm:px-2.5 sm:text-[11px]">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-moss opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-moss" />
                </span>
                <span className="mono truncate tabular-nums">
                  {provisioning
                    ? "Setting up…"
                    : walletAddress
                      ? shortKey(walletAddress)
                      : "Signed in"}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="ml-0.5 rounded-full p-0.5 text-ink/45 transition hover:bg-coral/10 hover:text-coral"
                  title="Disconnect Pollar session"
                  aria-label="Disconnect Pollar session"
                >
                  <IconClose className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openSignInModal()}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-forest/15 bg-white px-2.5 text-[11px] font-semibold text-forest transition hover:border-forest/30 hover:bg-sand/40 sm:h-9 sm:gap-1.5 sm:px-3"
              >
                <IconWallet className="h-3.5 w-3.5 text-moss" />
                <span className="sm:hidden">Sign In</span>
                <span className="hidden sm:inline">Pollar Sign-In</span>
              </button>
            )}

            <WalletMultiButton />
          </div>
        </div>

        {/* Protocol Status Bar */}
        <div className="flex items-center justify-between border-t border-forest/8 pt-2 text-[10px] font-medium text-ink/60">
          <div className="flex items-center gap-1.5">
            <IconShieldCheck className="h-3.5 w-3.5 text-moss" />
            <span>Sponsored Gas Relayer</span>
            <span className="text-ink/30">·</span>
            <span className="mono font-semibold text-forest">0 SOL</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-full bg-forest/5 px-2 py-0.5 font-semibold text-forest">
            <IconSolana className="h-2.5 w-2.5 text-moss" />
            <span>Devnet</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 animate-fade-slide">{children}</main>

      {/* Bottom Floating Navigation */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-4 left-1/2 z-30 flex w-[calc(100%-2rem)] max-w-[500px] -translate-x-1/2 items-center justify-between rounded-full border border-forest/12 bg-white/95 p-1.5 shadow-lift backdrop-blur-md"
      >
        {tabs.map((tab) => {
          const active =
            tab.href === "/home"
              ? pathname === "/home"
              : tab.href === "/circles"
                ? pathname.startsWith("/circles") ||
                  pathname.startsWith("/circle/") ||
                  pathname.startsWith("/join/") ||
                  pathname.startsWith("/create")
                : pathname.startsWith(tab.href);

          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[10px] font-semibold transition duration-150 ${
                active
                  ? "bg-forest text-cream shadow-sm"
                  : "text-ink/55 hover:text-forest"
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true">
                {tab.icon}
              </svg>
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>

      <VoiceConcierge />
    </div>
  );
}
