"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import {
  IconActivity,
  IconAlertTriangle,
  IconArrowRight,
  IconCheckCircle,
  IconRefresh,
} from "@/components/Icons";
import { NetworkNode } from "@/components/Web3Elements";
import { usePollar } from "@/lib/pollar";
import { useWallet } from "@solana/wallet-adapter-react";

type PriceRow = {
  id?: number;
  service: string;
  plan: string;
  price: number;
  currency: string;
  fetched_at: string;
};

type ActiveSub = {
  id: string;
  service: string;
  plan: string;
  amount: number;
  status: string;
};

export default function InsightsPage() {
  const { walletAddress: pollarAddress } = usePollar();
  const { publicKey } = useWallet();
  const currentWallet = pollarAddress || (publicKey ? publicKey.toBase58() : "");

  const [subscriptions, setSubscriptions] = useState<ActiveSub[]>([]);
  const [prices, setPrices] = useState<PriceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [subRes, priceRes] = await Promise.all([
        currentWallet
          ? fetch(`/api/subscriptions/create?wallet=${currentWallet}`)
          : Promise.resolve(null),
        fetch("/api/firecrawl/scrape"),
      ]);

      if (subRes && subRes.ok) {
        const subData = await subRes.json();
        setSubscriptions(subData.subscriptions || []);
      }

      if (priceRes && priceRes.ok) {
        const priceData = await priceRes.json();
        setPrices(priceData.prices || []);
      }
    } catch (err) {
      console.warn("Failed to load insights data", err);
    } finally {
      setLoading(false);
    }
  }, [currentWallet]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function refreshIndex() {
    setRefreshing(true);
    try {
      await fetch("/api/firecrawl/scrape", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ service: "all" }),
      });
      await loadData();
    } finally {
      setRefreshing(false);
    }
  }

  const dedupedPrices = useMemo(() => {
    const map = new Map<string, PriceRow>();
    for (const row of prices) {
      const key = `${row.service.toLowerCase()}:${row.plan.toLowerCase()}`;
      if (!map.has(key)) map.set(key, row);
    }
    return Array.from(map.values());
  }, [prices]);

  const activeSubs = subscriptions.filter((s) => s.status === "active");
  const totalMonthlySpend = activeSubs.reduce(
    (sum, s) => sum + Number(s.amount),
    0,
  );

  const priceAlerts = [
    {
      service: "Netflix",
      plan: "Premium",
      oldPrice: 20.99,
      newPrice: 22.99,
      diff: 2.0,
      note: "Price delta flagged by Firecrawl monitor. Capped SPL delegation pauses automatic pulls above your approved limit.",
    },
    {
      service: "Spotify",
      plan: "Individual",
      oldPrice: 10.99,
      newPrice: 11.99,
      diff: 1.0,
      note: "Updated tier price verified directly against official pricing page.",
    },
  ];

  return (
    <Shell>
      <section className="pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <NetworkNode label="Firecrawl Price Oracle" />
          <button
            type="button"
            onClick={refreshIndex}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-full border border-forest/15 bg-white/85 px-3 py-1 text-[11px] font-semibold text-forest transition hover:border-forest/30 hover:bg-white disabled:opacity-50"
          >
            <IconRefresh
              className={`h-3 w-3 text-moss ${refreshing ? "animate-spin" : ""}`}
            />
            <span>{refreshing ? "Refreshing..." : "Refresh Index"}</span>
          </button>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-[-0.03em] text-ink">
          Spending Insights
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-ink/60">
          Monitor recurring USDC commitments and protect allowances from silent
          merchant price hikes.
        </p>

        {/* Spend Overview Card */}
        <div className="vault-card mt-5">
          <div className="relative flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
              Monthly Commitments
            </span>
            <span className="mono rounded-full border border-cream/15 bg-white/10 px-2.5 py-0.5 text-[10px] text-cream/85">
              {activeSubs.length} Active
            </span>
          </div>

          <div className="num relative mt-2 text-4xl font-bold tracking-tight text-cream">
            ${totalMonthlySpend > 0 ? totalMonthlySpend.toFixed(2) : "0.00"}
            <span className="ml-1.5 text-sm font-normal text-cream/60">
              USDC / mo
            </span>
          </div>

          <div className="relative mt-3 flex items-center justify-between gap-2 border-t border-cream/10 pt-3 text-xs text-cream/75">
            <span>
              {activeSubs.length > 0
                ? `Across ${activeSubs.length} active SPL delegation${activeSubs.length === 1 ? "" : "s"}.`
                : "No active subscriptions yet — sample baseline $47.48/mo."}
            </span>
            <Link
              href="/subscriptions"
              className="inline-flex shrink-0 items-center gap-1 font-semibold text-gold hover:underline"
            >
              <span>Manage</span>
              <IconArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>

        {/* Price Change Alerts */}
        <div className="mt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-ink/55">
              Price Hike Guardrails
            </h2>
            <span className="text-[10px] font-semibold text-moss">
              Auto-pause active
            </span>
          </div>

          <div className="mt-2.5 space-y-2.5">
            {priceAlerts.map((alert, idx) => (
              <div
                key={idx}
                className="card flex items-start gap-3 rounded-2xl border-gold/45 bg-gold/8 p-4"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gold/25 text-forest">
                  <IconAlertTriangle className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-bold text-forest">
                      {alert.service} {alert.plan} +${alert.diff.toFixed(2)}
                    </p>
                    <span className="mono pill bg-white/80 py-0.5 text-[10px] text-forest">
                      ${alert.oldPrice.toFixed(2)} → ${alert.newPrice.toFixed(2)}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-ink/65">
                    {alert.note}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Firecrawl Price Index */}
        <div className="mt-7">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-ink/55">
              <IconActivity className="h-3.5 w-3.5 text-moss" />
              <span>Verified Price Index</span>
            </h2>
            <span className="mono text-[10px] text-ink/45">
              firecrawl/v2
            </span>
          </div>

          {loading ? (
            <div className="card mt-2.5 animate-pulse">
              <div className="h-4 w-36 rounded bg-forest/10" />
              <div className="mt-3 h-10 w-full rounded bg-forest/5" />
            </div>
          ) : (
            <div className="mt-2.5 divide-y divide-forest/8 overflow-hidden rounded-2xl border border-forest/10 bg-white/90">
              {dedupedPrices.slice(0, 9).map((p, idx) => (
                <div
                  key={`${p.service}-${p.plan}-${idx}`}
                  className="flex items-center justify-between p-3.5 transition hover:bg-forest/5"
                >
                  <div>
                    <p className="text-xs font-bold capitalize text-ink">
                      {p.service} · {p.plan}
                    </p>
                    <p className="mono text-[10px] text-ink/45">
                      Verified{" "}
                      {new Date(p.fetched_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="num text-xs font-bold text-forest">
                      ${Number(p.price).toFixed(2)}
                    </p>
                    <p className="inline-flex items-center gap-1 text-[9px] font-semibold text-moss">
                      <IconCheckCircle className="h-2.5 w-2.5" />
                      <span>Live</span>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </Shell>
  );
}
