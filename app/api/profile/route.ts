import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      wallet?: string;
      email?: string | null;
      displayName?: string | null;
      avatarUrl?: string | null;
    };

    const wallet = (body.wallet || "").trim();
    if (!wallet) {
      return NextResponse.json(
        { error: "wallet is required" },
        { status: 400 },
      );
    }

    const admin = getAdmin();
    if (!admin) {
      return NextResponse.json({ saved: false, configured: false });
    }

    const displayName =
      (body.displayName || "").trim() ||
      (body.email ? body.email.split("@")[0] : null) ||
      `Pollar User ${wallet.slice(0, 4)}`;

    const { data, error } = await admin
      .from("profiles")
      .upsert(
        {
          wallet,
          display_name: displayName,
          avatar_url: body.avatarUrl || null,
          preferred_currency: "USD",
          voice_enabled: true,
        },
        { onConflict: "wallet" },
      )
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ saved: true, profile: data });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to save profile",
      },
      { status: 500 },
    );
  }
}

export async function GET(request: Request) {
  try {
    const wallet = new URL(request.url).searchParams.get("wallet")?.trim();
    if (!wallet) {
      return NextResponse.json(
        { error: "wallet query param is required" },
        { status: 400 },
      );
    }

    const admin = getAdmin();
    if (!admin) {
      return NextResponse.json({ profile: null, configured: false });
    }

    const { data, error } = await admin
      .from("profiles")
      .select("*")
      .eq("wallet", wallet)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ profile: data ?? null, configured: true });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to load profile",
      },
      { status: 500 },
    );
  }
}
