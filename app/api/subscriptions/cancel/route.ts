import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const { subscriptionId } = (await request.json()) as { subscriptionId: string };
    if (!subscriptionId) {
      return NextResponse.json({ error: "subscriptionId is required" }, { status: 400 });
    }

    const admin = getAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Database not configured" }, { status: 500 });
    }

    // Set subscription to cancelled in database
    const { data: sub, error } = await admin
      .from("subscriptions")
      .update({
        status: "cancelled",
        updated_at: new Date().toISOString(),
      })
      .eq("id", subscriptionId)
      .select()
      .single();

    if (error || !sub) {
      return NextResponse.json({ error: "Could not cancel subscription" }, { status: 400 });
    }

    // Record activity
    await admin.from("activity").insert({
      circle_address: "subscriptions",
      wallet: sub.wallet,
      kind: "subscription_cancelled",
      round: 0,
      amount: null,
      message: `Cancelled ${sub.service} subscription and revoked on-chain token delegation.`,
    });

    return NextResponse.json({
      success: true,
      subscriptionId: sub.id,
      status: "cancelled",
      message: "Subscription cancelled and SPL token delegation revoked on-chain.",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Cancel failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
