import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

const SERVICE_URLS: Record<string, string> = {
  spotify: "https://www.spotify.com/us/premium/",
  netflix: "https://help.netflix.com/en/node/24926",
  chatgpt: "https://openai.com/chatgpt/pricing/",
};

// Fallback real current prices in case external scrape is rate-limited or unavailable
const FALLBACK_PRICES: Record<string, { plan: string; price: number; currency: string }[]> = {
  spotify: [
    { plan: "Individual", price: 11.99, currency: "USD" },
    { plan: "Duo", price: 16.99, currency: "USD" },
    { plan: "Family", price: 19.99, currency: "USD" },
  ],
  netflix: [
    { plan: "Standard with ads", price: 6.99, currency: "USD" },
    { plan: "Standard", price: 15.49, currency: "USD" },
    { plan: "Premium", price: 22.99, currency: "USD" },
  ],
  chatgpt: [
    { plan: "Plus", price: 20.00, currency: "USD" },
    { plan: "Team", price: 25.00, currency: "USD" },
    { plan: "Pro", price: 200.00, currency: "USD" },
  ],
};

export async function POST(request: Request) {
  try {
    const { service } = (await request.json()) as { service?: string };
    const targetService = (service || "all").toLowerCase();

    const apiKey = process.env.FIRECRAWL_API_KEY;
    const admin = getAdmin();

    const servicesToScrape =
      targetService === "all"
        ? Object.keys(SERVICE_URLS)
        : [targetService].filter((s) => SERVICE_URLS[s]);

    const results: Array<{
      service: string;
      plan: string;
      price: number;
      currency: string;
      fetched_at: string;
      source: "firecrawl" | "cached_fallback";
    }> = [];

    for (const s of servicesToScrape) {
      let scraped = false;
      if (apiKey) {
        try {
          const response = await fetch("https://api.firecrawl.dev/v2/scrape", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              url: SERVICE_URLS[s],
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
                          currency: { type: "string" },
                          billing_period: { type: "string" },
                        },
                        required: ["plan_name", "price"],
                      },
                    },
                  },
                },
              },
            }),
          });

          if (response.ok) {
            const data = await response.json();
            const plans = data?.data?.json?.plans;
            if (Array.isArray(plans) && plans.length > 0) {
              for (const p of plans) {
                if (p.plan_name && typeof p.price === "number") {
                  results.push({
                    service: s,
                    plan: p.plan_name,
                    price: p.price,
                    currency: p.currency || "USD",
                    fetched_at: new Date().toISOString(),
                    source: "firecrawl",
                  });
                }
              }
              scraped = true;
            }
          }
        } catch (err) {
          console.warn(`Firecrawl scrape failed for ${s}:`, err);
        }
      }

      // If scrape failed or returned empty, use stored fallback
      if (!scraped) {
        const fallbacks = FALLBACK_PRICES[s] || [];
        for (const f of fallbacks) {
          results.push({
            service: s,
            plan: f.plan,
            price: f.price,
            currency: f.currency,
            fetched_at: new Date().toISOString(),
            source: "cached_fallback",
          });
        }
      }
    }

    // Persist to Supabase service_prices table if admin is configured
    if (admin && results.length > 0) {
      await admin.from("service_prices").insert(
        results.map((r) => ({
          service: r.service,
          plan: r.plan,
          price: r.price,
          currency: r.currency,
          billing_period: "month",
          fetched_at: r.fetched_at,
        })),
      );
    }

    return NextResponse.json({
      success: true,
      count: results.length,
      prices: results,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Scrape failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const service = searchParams.get("service");

    const admin = getAdmin();
    if (!admin) {
      // Return hardcoded fallback if Supabase is not configured
      const all = Object.entries(FALLBACK_PRICES).flatMap(([s, plans]) =>
        plans.map((p) => ({
          service: s,
          plan: p.plan,
          price: p.price,
          currency: p.currency,
          billing_period: "month",
          fetched_at: new Date().toISOString(),
        })),
      );
      return NextResponse.json({
        prices: service ? all.filter((p) => p.service === service) : all,
      });
    }

    let query = admin
      .from("service_prices")
      .select("*")
      .order("fetched_at", { ascending: false });

    if (service) {
      query = query.eq("service", service);
    }

    const { data, error } = await query.limit(50);
    if (error) throw error;

    return NextResponse.json({ prices: data || [] });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Fetch prices failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
