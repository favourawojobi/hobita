import { NextResponse } from "next/server";
import { getAdmin, formatUsdc } from "@/lib/supabase-admin";
import { matchKnowledge } from "@/lib/hobita-knowledge";

export const runtime = "nodejs";

type PriceEntry = {
  service: string;
  plan: string;
  price: number;
  source: string;
};

const FALLBACK_PRICES: PriceEntry[] = [
  { service: "spotify", plan: "Individual", price: 11.99, source: "cached" },
  { service: "spotify", plan: "Duo", price: 16.99, source: "cached" },
  { service: "spotify", plan: "Family", price: 19.99, source: "cached" },
  { service: "netflix", plan: "Standard with ads", price: 6.99, source: "cached" },
  { service: "netflix", plan: "Standard", price: 15.49, source: "cached" },
  { service: "netflix", plan: "Premium", price: 22.99, source: "cached" },
  { service: "chatgpt", plan: "Plus", price: 20.0, source: "cached" },
  { service: "chatgpt", plan: "Team", price: 25.0, source: "cached" },
  { service: "chatgpt", plan: "Pro", price: 200.0, source: "cached" },
];

const SERVICE_URLS: Record<string, string> = {
  spotify: "https://www.spotify.com/us/premium/",
  netflix: "https://help.netflix.com/en/node/24926",
  chatgpt: "https://openai.com/chatgpt/pricing/",
};

async function fetchLiveFirecrawlPrice(service: string): Promise<PriceEntry[] | null> {
  const apiKey = process.env.FIRECRAWL_API_KEY;
  const url = SERVICE_URLS[service];
  if (!apiKey || !url) return null;

  try {
    const res = await fetch("https://api.firecrawl.dev/v2/scrape", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url,
        formats: ["json"],
        jsonOptions: {
          schema: {
            type: "object",
            properties: {
              plans: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    plan_name: { type: "string" },
                    price: { type: "number" },
                  },
                  required: ["plan_name", "price"],
                },
              },
            },
          },
        },
      }),
      signal: AbortSignal.timeout(4500),
    });

    if (!res.ok) return null;
    const data = await res.json();
    const plans = data?.data?.json?.plans;
    if (!Array.isArray(plans) || plans.length === 0) return null;

    return plans
      .filter((p: { plan_name?: string; price?: number }) => p.plan_name && typeof p.price === "number")
      .map((p: { plan_name: string; price: number }) => ({
        service,
        plan: p.plan_name,
        price: p.price,
        source: "firecrawl_live",
      }));
  } catch {
    return null;
  }
}

function humanWait(seconds: number) {
  if (seconds < 90) return `${Math.max(1, Math.round(seconds))} seconds`;
  const mins = Math.round(seconds / 60);
  if (mins < 90) return `${mins} minutes`;
  const hrs = Math.round(mins / 60);
  if (hrs < 36) return `${hrs} hours`;
  return `${Math.round(hrs / 24)} days`;
}

function fitVoiceLimit(text: string, max = 380): string {
  if (text.length <= max) return text;
  const clipped = text.slice(0, max - 1);
  const lastDot = clipped.lastIndexOf(".");
  if (lastDot > 120) return clipped.slice(0, lastDot + 1);
  return `${clipped.trimEnd()}…`;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      question?: string;
      wallet?: string;
      lastTopic?: string;
    };
    const question = (body.question || "").trim();
    const wallet = (body.wallet || "").trim();
    const lastTopic = (body.lastTopic || "").trim() || undefined;

    if (!question) {
      return NextResponse.json(
        { error: "Please ask a question." },
        { status: 400 },
      );
    }

    const q = question.toLowerCase();
    const admin = getAdmin();
    const sources: string[] = [];

    // 1. Load Firecrawl-indexed prices
    let prices: PriceEntry[] = [...FALLBACK_PRICES];
    if (admin) {
      const { data: dbPrices } = await admin
        .from("service_prices")
        .select("service, plan, price, fetched_at")
        .order("fetched_at", { ascending: false })
        .limit(40);

      if (dbPrices && dbPrices.length > 0) {
        const seen = new Map<string, PriceEntry>();
        for (const row of dbPrices) {
          const key = `${String(row.service).toLowerCase()}:${String(row.plan).toLowerCase()}`;
          if (!seen.has(key)) {
            seen.set(key, {
              service: String(row.service).toLowerCase(),
              plan: String(row.plan),
              price: Number(row.price),
              source: "firecrawl_db",
            });
          }
        }
        if (seen.size > 0) {
          prices = Array.from(seen.values());
          sources.push("Firecrawl Index");
        }
      }
    }

    const mentionedService = ["spotify", "netflix", "chatgpt"].find((s) =>
      q.includes(s),
    );
    if (
      mentionedService &&
      (q.includes("live") || q.includes("latest") || q.includes("current") || q.includes("price"))
    ) {
      const live = await fetchLiveFirecrawlPrice(mentionedService);
      if (live && live.length > 0) {
        prices = [
          ...live,
          ...prices.filter((p) => p.service !== mentionedService),
        ];
        if (!sources.includes("Firecrawl Live")) sources.push("Firecrawl Live");
      }
    }

    // 2. Load wallet's circles & subscriptions if connected
    type CircleMembership = {
      slot: number;
      circles: {
        address: string;
        name: string | null;
        status: string;
        current_round: number;
        max_members: number;
        contribution: number;
        period_seconds: number;
      } | null;
    };

    let memberships: CircleMembership[] = [];
    let subscriptions: Array<{
      service: string;
      plan: string;
      amount: number;
      status: string;
      periods_remaining: number;
      next_charge_date: string;
    }> = [];

    if (admin && wallet) {
      const [memberRes, subRes] = await Promise.all([
        admin
          .from("circle_members")
          .select(
            "slot, circles(address, name, status, current_round, max_members, contribution, period_seconds)",
          )
          .eq("wallet", wallet),
        admin
          .from("subscriptions")
          .select("service, plan, amount, status, periods_remaining, next_charge_date")
          .eq("wallet", wallet)
          .order("created_at", { ascending: false }),
      ]);

      if (memberRes.data) {
        memberships = memberRes.data as unknown as CircleMembership[];
      }
      if (subRes.data) {
        subscriptions = subRes.data;
      }
    }

    // 3. Check personal live queries first (my turn, my subscriptions, live service prices)
    let answer = "";
    let topicId = lastTopic || "overview";

    const asksPersonalTurn =
      /\b(my turn|when.*my.*turn|next turn|my payout|my slot|when do i get paid|when am i paid)\b/.test(
        q,
      );
    const asksPersonalSubs =
      /\b(my sub|my subscriptions|what am i subscribed|what am i paying|active sub)\b/.test(
        q,
      );
    const asksServicePrices =
      Boolean(mentionedService) ||
      /\b(compare|price|pricing|cost|how much)\b.*\b(spotify|netflix|chatgpt|plan|plans|subscription)\b/.test(
        q,
      );

    if (asksPersonalTurn) {
      topicId = "circles_how";
      const active = memberships.find(
        (m) => m.circles && m.circles.status === "active",
      );
      const open = memberships.find(
        (m) => m.circles && m.circles.status === "open",
      );

      if (active && active.circles) {
        const c = active.circles;
        const pot = formatUsdc(c.contribution * c.max_members);
        const roundsAway = active.slot - c.current_round;
        const label = c.name || "your active circle";
        sources.push("Your Circle");
        if (roundsAway === 0) {
          answer = `It is your turn right now in ${label}. You are slot ${active.slot} in round ${c.current_round}. Once everyone pays, the $${pot} pot goes to you.`;
        } else if (roundsAway > 0) {
          const wait = humanWait(roundsAway * c.period_seconds);
          answer = `In ${label}, you are slot ${active.slot} of ${c.max_members} and it is round ${c.current_round}. Your $${pot} payout is ${roundsAway} round${roundsAway === 1 ? "" : "s"} away, in about ${wait}.`;
        } else {
          answer = `You already received your $${pot} payout in round ${active.slot} of ${label}. Your remaining safety deposit returns after round ${c.max_members}.`;
        }
      } else if (open && open.circles) {
        const c = open.circles;
        sources.push("Your Circle");
        answer = `You are in slot ${open.slot} of ${c.name || "an open circle"} (${c.max_members} members). Round 1 begins once all slots fill and the creator starts it.`;
      } else if (wallet) {
        answer = `You are not in an active savings circle yet. Tap Circles at the bottom to join an invite link or start a new circle with your group.`;
      } else {
        answer = `Sign in with Pollar at the top so I can check your exact turn and payout countdown. Each member takes one full pot in slot order.`;
      }
    } else if (asksPersonalSubs) {
      topicId = "subscriptions_how";
      const activeSubs = subscriptions.filter((s) => s.status === "active");
      if (activeSubs.length > 0) {
        sources.push("Your Subscriptions");
        const total = activeSubs.reduce((s, x) => s + Number(x.amount), 0);
        const names = activeSubs
          .map((s) => `${s.service} ($${Number(s.amount).toFixed(2)})`)
          .join(", ");
        answer = `You have ${activeSubs.length} active subscription${activeSubs.length === 1 ? "" : "s"} totaling $${total.toFixed(2)} per month: ${names}.`;
      } else {
        answer = `You do not have any active subscriptions yet. Open the Subs tab to pick Spotify ($11.99+), Netflix ($6.99+), or ChatGPT Plus ($20+) with one approval.`;
      }
    } else if (asksServicePrices) {
      topicId = "subscriptions_how";
      if (mentionedService) {
        const matched = prices
          .filter((p) => p.service === mentionedService)
          .slice(0, 3);
        const list = matched
          .map((p) => `${p.plan} at $${p.price.toFixed(2)}`)
          .join(", ");
        const activeSub = subscriptions.find(
          (s) =>
            s.service.toLowerCase().includes(mentionedService) &&
            s.status === "active",
        );
        const subNote = activeSub
          ? ` You already have ${activeSub.plan} active (${activeSub.periods_remaining} months left).`
          : ` You can subscribe on the Subs tab with a 12-month spending cap.`;
        answer = `Live Firecrawl prices for ${mentionedService}: ${list} per month.${subNote}`;
      } else {
        const spot = prices.find((p) => p.service === "spotify")?.price ?? 11.99;
        const net =
          prices.find(
            (p) => p.service === "netflix" && p.plan.toLowerCase() === "standard",
          )?.price ?? 15.49;
        const gpt = prices.find((p) => p.service === "chatgpt")?.price ?? 20;
        answer = `Firecrawl tracks live monthly prices: Spotify from $${spot.toFixed(2)}, Netflix Standard at $${net.toFixed(2)}, and ChatGPT Plus at $${gpt.toFixed(2)}. You can cancel any plan in one tap on the Subs tab.`;
      }
      if (!sources.includes("Firecrawl Index")) sources.push("Firecrawl Index");
    } else {
      // 4. Query the plain-English Hobita Memory Base (with follow-up context!)
      const matched = matchKnowledge(question, lastTopic);
      if (matched) {
        answer = matched.answer;
        topicId = matched.id;
        sources.push(`Hobita Guide · ${matched.topic}`);
      } else {
        topicId = "overview";
        answer =
          "Hobita helps you save in rotating group circles with refundable safety deposits, and pay monthly subscriptions like Spotify, Netflix, and ChatGPT without a bank card. Ask me about safety deposits, missed payments, cancelling, or your next turn.";
        sources.push("Hobita Guide");
      }
    }

    const voiceText = fitVoiceLimit(answer);

    return NextResponse.json({
      answer,
      voiceText,
      sources,
      topicId,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Concierge request failed",
      },
      { status: 500 },
    );
  }
}
