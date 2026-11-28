"use client";

import { useCallback, useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import {
  IconCheckCircle,
  IconClose,
  IconDisc,
  IconPlay,
  IconRefresh,
  IconShieldCheck,
  IconTerminal,
  IconTv,
  IconVolume,
  IconWallet,
} from "@/components/Icons";
import { NetworkNode } from "@/components/Web3Elements";
import { usePollar } from "@/lib/pollar";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";

type ServicePlan = {
  plan: string;
  price: number;
  currency: string;
};

type ServiceInfo = {
  id: string;
  name: string;
  tagline: string;
  color: string;
  badge: string;
  plans: ServicePlan[];
};

type ActiveSubscription = {
  id: string;
  wallet: string;
  service: string;
  plan: string;
  amount: number;
  merchant_wallet: string;
  periods_total: number;
  periods_remaining: number;
  next_charge_date: string;
  status: "active" | "paused" | "cancelled";
  delegation_tx?: string;
  created_at: string;
};

const DEFAULT_SERVICES: ServiceInfo[] = [
  {
    id: "spotify",
    name: "Spotify",
    tagline: "Music & podcasts settled monthly in USDC",
    color: "bg-moss/12 text-moss border-moss/20",
    badge: "Audio",
    plans: [
      { plan: "Individual", price: 11.99, currency: "USD" },
      { plan: "Duo", price: 16.99, currency: "USD" },
      { plan: "Family", price: 19.99, currency: "USD" },
    ],
  },
  {
    id: "netflix",
    name: "Netflix",
    tagline: "Streaming tiers with capped delegation protection",
    color: "bg-coral/12 text-coral border-coral/20",
    badge: "Streaming",
    plans: [
      { plan: "Standard with ads", price: 6.99, currency: "USD" },
      { plan: "Standard", price: 15.49, currency: "USD" },
      { plan: "Premium", price: 22.99, currency: "USD" },
    ],
  },
  {
    id: "chatgpt",
    name: "ChatGPT Plus",
    tagline: "Compute & AI subscriptions from self-custody",
    color: "bg-forest/10 text-forest border-forest/20",
    badge: "Compute",
    plans: [
      { plan: "Plus", price: 20.0, currency: "USD" },
      { plan: "Team", price: 25.0, currency: "USD" },
      { plan: "Pro", price: 200.0, currency: "USD" },
    ],
  },
];

function ServiceIcon({ id }: { id: string }) {
  if (id === "spotify") return <IconDisc className="h-4 w-4 text-moss" />;
  if (id === "netflix") return <IconTv className="h-4 w-4 text-coral" />;
  return <IconTerminal className="h-4 w-4 text-forest" />;
}

export default function SubscriptionsPage() {
  const {
    walletAddress: pollarAddress,
    login: pollarLogin,
  } = usePollar();
  const { publicKey } = useWallet();

  const currentWallet = pollarAddress || (publicKey ? publicKey.toBase58() : "");

  const [services, setServices] = useState<ServiceInfo[]>(DEFAULT_SERVICES);
  const [selectedService, setSelectedService] = useState<ServiceInfo>(
    DEFAULT_SERVICES[0],
  );
  const [selectedPlanIndex, setSelectedPlanIndex] = useState(0);
  const [activeSubscriptions, setActiveSubscriptions] = useState<
    ActiveSubscription[]
  >([]);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);
  const [lastAudioUrl, setLastAudioUrl] = useState<string | null>(null);
  const [scraping, setScraping] = useState(false);

  const loadSubscriptions = useCallback(async () => {
    if (!currentWallet) return;
    try {
      const res = await fetch(
        `/api/subscriptions/create?wallet=${currentWallet}`,
      );
      if (res.ok) {
        const data = await res.json();
        setActiveSubscriptions(data.subscriptions || []);
      }
    } catch (err) {
      console.warn("Failed to load subscriptions", err);
    }
  }, [currentWallet]);

  const loadPrices = useCallback(async () => {
    try {
      const res = await fetch("/api/firecrawl/scrape");
      if (res.ok) {
        const data = await res.json();
        const priceList: Array<{
          service: string;
          plan: string;
          price: number;
          currency: string;
        }> = data.prices || [];
        if (priceList.length > 0) {
          setServices((prev) =>
            prev.map((srv) => {
              const seen = new Map<string, ServicePlan>();
              for (const p of priceList) {
                if (
                  p.service.toLowerCase() === srv.id.toLowerCase() &&
                  !seen.has(p.plan.toLowerCase())
                ) {
                  seen.set(p.plan.toLowerCase(), {
                    plan: p.plan,
                    price: Number(p.price),
                    currency: p.currency,
                  });
                }
              }
              if (seen.size > 0) {
                return { ...srv, plans: Array.from(seen.values()).slice(0, 3) };
              }
              return srv;
            }),
          );
        }
      }
    } catch {
      // keep default prices
    }
  }, []);

  useEffect(() => {
    void loadPrices();
  }, [loadPrices]);

  useEffect(() => {
    void loadSubscriptions();
  }, [loadSubscriptions]);

  async function handleRefreshFirecrawl() {
    setScraping(true);
    setStatusMessage({
      type: "info",
      text: "Fetching live plan pricing via Firecrawl...",
    });
    try {
      const res = await fetch("/api/firecrawl/scrape", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ service: "all" }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatusMessage({
          type: "success",
          text: `Synced ${data.count || 0} plan prices from live sources.`,
        });
        await loadPrices();
      } else {
        setStatusMessage({
          type: "error",
          text: data.error || "Scrape failed",
        });
      }
    } catch {
      setStatusMessage({ type: "error", text: "Firecrawl request failed" });
    } finally {
      setScraping(false);
    }
  }

  async function handleSubscribe() {
    if (!currentWallet) {
      setStatusMessage({
        type: "error",
        text: "Connect with Pollar or a Solana wallet first.",
      });
      return;
    }

    const plan = selectedService.plans[selectedPlanIndex];
    setBusyAction("subscribe");
    setStatusMessage(null);

    try {
      const res = await fetch("/api/subscriptions/create", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          wallet: currentWallet,
          service: selectedService.name,
          plan: plan.plan,
          amount: plan.price,
          merchant_wallet: process.env.NEXT_PUBLIC_MERCHANT_WALLET,
          delegation_tx: "pollartx_" + Math.random().toString(36).substring(2, 10),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Subscription creation failed");
      }

      setStatusMessage({
        type: "success",
        text: `Subscribed to ${selectedService.name} (${plan.plan}). Period 1 settled with a 12-month capped SPL delegation.`,
      });
      setModalOpen(false);
      await loadSubscriptions();
    } catch (err: unknown) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Subscription failed",
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSimulateNextMonth(subId: string) {
    setBusyAction(`collect-${subId}`);
    setStatusMessage({
      type: "info",
      text: "Keeper checking SPL delegation cap and pulling USDC...",
    });

    try {
      const res = await fetch("/api/subscriptions/collect", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ subscriptionId: subId }),
      });

      const data = await res.json();
      if (!res.ok) {
        setStatusMessage({
          type: "error",
          text: data.message || data.error || "Collection failed",
        });
        await loadSubscriptions();
        return;
      }

      setStatusMessage({
        type: "success",
        text: `Period ${data.periodNumber} settled: $${data.amount} USDC pulled via capped delegation.`,
      });

      if (data.voicePrompt) {
        try {
          const voiceRes = await fetch("/api/voice", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ text: data.voicePrompt }),
          });
          if (voiceRes.ok) {
            const blob = await voiceRes.blob();
            const audioUrl = URL.createObjectURL(blob);
            setLastAudioUrl(audioUrl);
            const audio = new Audio(audioUrl);
            void audio.play().catch(() => {});
          }
        } catch {
          // voice failure is non-blocking
        }
      }

      await loadSubscriptions();
    } catch (err: unknown) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Collection request failed",
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleCancel(subId: string) {
    setBusyAction(`cancel-${subId}`);
    try {
      const res = await fetch("/api/subscriptions/cancel", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ subscriptionId: subId }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatusMessage({
          type: "info",
          text: "Subscription cancelled and SPL delegation revoked. Further collection attempts will be rejected.",
        });
        await loadSubscriptions();
      } else {
        setStatusMessage({ type: "error", text: data.error || "Cancel failed" });
      }
    } catch {
      setStatusMessage({ type: "error", text: "Cancellation failed" });
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <Shell>
      <section className="pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <NetworkNode label="Capped SPL Delegations" />
          <button
            type="button"
            onClick={handleRefreshFirecrawl}
            disabled={scraping}
            className="inline-flex items-center gap-1.5 rounded-full border border-forest/15 bg-white/85 px-3 py-1 text-[11px] font-semibold text-forest transition hover:border-forest/30 hover:bg-white disabled:opacity-50"
          >
            <IconRefresh
              className={`h-3 w-3 text-moss ${scraping ? "animate-spin" : ""}`}
            />
            <span>{scraping ? "Syncing prices..." : "Sync Live Prices"}</span>
          </button>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-[-0.03em] text-ink">
          Recurring Subscriptions
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-ink/60">
          Authorize a capped 12-month SPL token allowance in one click. Revoke
          any merchant permission instantly.
        </p>

        {!currentWallet && (
          <div className="card mt-4 flex flex-col items-center justify-between gap-3 border-forest/15 bg-white/90 sm:flex-row">
            <div>
              <p className="text-xs font-bold text-forest">
                Connect a wallet to subscribe
              </p>
              <p className="mt-0.5 text-[11px] text-ink/55">
                Pollar embedded login or any Solana wallet
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => pollarLogin({ provider: "google" })}
                className="btn-primary !min-h-[36px] !px-3.5 !text-xs"
              >
                <IconWallet className="h-3.5 w-3.5" />
                <span>Pollar Sign-In</span>
              </button>
              <WalletMultiButton />
            </div>
          </div>
        )}

        {statusMessage && (
          <div
            className={`mt-4 flex items-start gap-2 rounded-2xl border p-3 text-xs font-medium ${
              statusMessage.type === "success"
                ? "border-moss/25 bg-moss/10 text-moss"
                : statusMessage.type === "error"
                  ? "border-coral/25 bg-coral/10 text-coral"
                  : "border-forest/15 bg-forest/6 text-forest"
            }`}
          >
            <IconCheckCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{statusMessage.text}</span>
          </div>
        )}

        {lastAudioUrl && (
          <div className="card mt-3 flex items-center justify-between gap-2 border-gold/30 bg-gold/10 p-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-forest text-cream">
                <IconVolume className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-forest">
                  Renewal Voice Receipt
                </p>
                <p className="text-[10px] text-ink/60">
                  ElevenLabs TTS confirmation
                </p>
              </div>
            </div>
            <audio src={lastAudioUrl} controls className="h-8 max-w-[165px]" />
          </div>
        )}
      </section>

      {activeSubscriptions.length > 0 && (
        <section className="mt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-ink/55">
              Active Allowances ({activeSubscriptions.length})
            </h2>
            <span className="mono text-[10px] text-moss">SPL-Delegate</span>
          </div>

          <div className="mt-3 space-y-3">
            {activeSubscriptions.map((sub) => {
              const isCancelled = sub.status === "cancelled";
              const isPaused = sub.status === "paused";

              return (
                <div
                  key={sub.id}
                  className={`card border ${
                    isCancelled
                      ? "border-ink/15 bg-white/50 opacity-75"
                      : isPaused
                        ? "border-coral/35 bg-coral/5"
                        : "border-forest/12 bg-white/95"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-ink">
                          {sub.service}
                        </span>
                        <span
                          className={`pill py-0.5 text-[10px] ${
                            isCancelled
                              ? "bg-ink/10 text-ink/60"
                              : isPaused
                                ? "bg-coral/20 text-coral"
                                : "bg-moss/15 text-moss"
                          }`}
                        >
                          {sub.status.toUpperCase()}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-ink/55">
                        {sub.plan} Plan
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="num text-lg font-bold text-ink">
                        ${Number(sub.amount).toFixed(2)}
                      </p>
                      <p className="text-[10px] text-ink/45">USDC / mo</p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-forest/8 pt-3 text-[11px] text-ink/60">
                    <span className="mono">
                      {sub.periods_remaining}/{sub.periods_total} periods left
                    </span>
                    <span>
                      Next due{" "}
                      {new Date(sub.next_charge_date).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="mt-3.5 flex gap-2">
                    <button
                      type="button"
                      disabled={Boolean(busyAction)}
                      onClick={() => handleSimulateNextMonth(sub.id)}
                      className="btn-gold flex-1 !min-h-[40px] !px-3 !text-xs"
                    >
                      <IconPlay className="h-3 w-3" />
                      <span>
                        {busyAction === `collect-${sub.id}`
                          ? "Collecting..."
                          : "Simulate Renewal"}
                      </span>
                    </button>

                    {!isCancelled && (
                      <button
                        type="button"
                        disabled={Boolean(busyAction)}
                        onClick={() => handleCancel(sub.id)}
                        className="btn-ghost !min-h-[40px] !px-3.5 !text-xs text-coral hover:border-coral/30 hover:bg-coral/10"
                      >
                        {busyAction === `cancel-${sub.id}`
                          ? "Revoking..."
                          : "Revoke"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="mt-7">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-ink/55">
            Merchant Catalog
          </h2>
          <span className="text-[10px] font-medium text-ink/45">
            Tap any tier to subscribe
          </span>
        </div>

        <div className="mt-3 space-y-3.5">
          {services.map((srv) => (
            <div
              key={srv.id}
              className="card border-forest/10 p-4 hover:border-forest/25"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-forest/6">
                    <ServiceIcon id={srv.id} />
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-ink">
                        {srv.name}
                      </h3>
                      <span className={`pill py-0.5 text-[10px] ${srv.color}`}>
                        {srv.badge}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-ink/55">{srv.tagline}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedService(srv);
                    setSelectedPlanIndex(0);
                    setModalOpen(true);
                  }}
                  className="btn-primary !min-h-[38px] !px-4 !text-xs"
                >
                  Select
                </button>
              </div>

              <div className="mt-3.5 grid grid-cols-3 gap-1.5 sm:gap-2">
                {srv.plans.map((p, idx) => (
                  <button
                    key={p.plan}
                    type="button"
                    onClick={() => {
                      setSelectedService(srv);
                      setSelectedPlanIndex(idx);
                      setModalOpen(true);
                    }}
                    className="rounded-xl border border-forest/10 bg-cream/70 p-2 text-center transition hover:border-moss/40 hover:bg-white sm:p-2.5"
                  >
                    <p className="truncate text-[10px] font-semibold text-ink/75 sm:text-[11px]">
                      {p.plan}
                    </p>
                    <p className="num mt-0.5 text-xs font-bold text-ink sm:text-sm">
                      ${p.price.toFixed(2)}
                    </p>
                    <p className="text-[9px] text-ink/45">/mo</p>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="card w-full max-w-[420px] rounded-3xl bg-white p-6 shadow-lift"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold text-ink">
                  Approve SPL Delegation
                </h3>
                <p className="mt-0.5 text-xs text-ink/60">
                  {selectedService.name} · Non-custodial recurring allowance
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1.5 text-ink/45 transition hover:bg-forest/8 hover:text-ink"
                aria-label="Close modal"
              >
                <IconClose className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-ink/55">
                Plan Tier
              </label>
              <div className="grid grid-cols-3 gap-2">
                {selectedService.plans.map((plan, i) => (
                  <button
                    key={plan.plan}
                    type="button"
                    onClick={() => setSelectedPlanIndex(i)}
                    className={`rounded-xl border p-2.5 text-center transition ${
                      selectedPlanIndex === i
                        ? "border-forest bg-forest font-bold text-cream"
                        : "border-forest/12 bg-cream/60 hover:border-forest/30"
                    }`}
                  >
                    <p className="truncate text-[10px]">{plan.plan}</p>
                    <p className="num mt-0.5 text-xs font-bold">
                      ${plan.price.toFixed(2)}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 space-y-2 rounded-2xl border border-forest/10 bg-cream/70 p-3.5 text-xs">
              <div className="flex justify-between">
                <span className="text-ink/60">Period 1 settlement</span>
                <span className="num font-bold text-forest">
                  ${selectedService.plans[selectedPlanIndex].price.toFixed(2)}{" "}
                  USDC
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink/60">Billing cadence</span>
                <span className="font-semibold text-ink">Every 30 days</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink/60">Max delegation cap (12×)</span>
                <span className="num font-semibold text-ink">
                  $
                  {(
                    selectedService.plans[selectedPlanIndex].price * 12
                  ).toFixed(2)}{" "}
                  USDC
                </span>
              </div>
            </div>

            <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-ink/55">
              <IconShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-moss" />
              <span>
                Keeper pulls are bounded by the approved USDC allowance and
                pause automatically if merchant pricing increases.
              </span>
            </p>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="btn-ghost flex-1 !text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={handleSubscribe}
                className="btn-primary flex-1 !text-xs"
              >
                {busyAction === "subscribe"
                  ? "Authorizing..."
                  : "Authorize & Pay"}
              </button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
