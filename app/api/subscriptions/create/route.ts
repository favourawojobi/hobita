import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      wallet: string;
      service: string;
      plan: string;
      amount: number;
      merchant_wallet?: string;
      delegation_tx?: string;
    };

    if (!body.wallet || !body.service || !body.plan || !body.amount) {
      return NextResponse.json(
        { error: "wallet, service, plan, and amount are required" },
        { status: 400 },
      );
    }

    const merchantWallet =
      body.merchant_wallet ||
      process.env.NEXT_PUBLIC_MERCHANT_WALLET ||
      "BMWZmrY7rLToLnLiQVGRmbDkgy1cqcVGvcwpua8qGAn3";

    const admin = getAdmin();
    const nextChargeDate = new Date();
    nextChargeDate.setDate(nextChargeDate.getDate() + 30);

    const subscriptionRow = {
      wallet: body.wallet,
      service: body.service,
      plan: body.plan,
      amount: body.amount,
      merchant_wallet: merchantWallet,
      periods_total: 12,
      periods_remaining: 11,
      next_charge_date: nextChargeDate.toISOString(),
      status: "active",
      delegation_tx: body.delegation_tx || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    let subscriptionId = "sub_" + Math.random().toString(36).substring(2, 9);

    if (admin) {
      const { data, error } = await admin
        .from("subscriptions")
        .insert(subscriptionRow)
        .select()
        .single();

      if (error) throw error;
      if (data?.id) subscriptionId = data.id;

      // Record first payment receipt
      await admin.from("subscription_payments").insert({
        subscription_id: subscriptionId,
        wallet: body.wallet,
        service: body.service,
        plan: body.plan,
        amount: body.amount,
        period_number: 1,
        tx_signature: body.delegation_tx || null,
        status: "success",
      });

      // Record in activity feed
      await admin.from("activity").insert({
        circle_address: "subscriptions",
        wallet: body.wallet,
        kind: "subscription_started",
        round: 1,
        amount: Math.round(body.amount * 1_000_000),
        message: `Subscribed to ${body.service} (${body.plan}) for $${body.amount}/mo`,
      });
    }

    return NextResponse.json({
      success: true,
      subscriptionId,
      subscription: subscriptionRow,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Subscription failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const wallet = searchParams.get("wallet");

    const admin = getAdmin();
    if (!admin) {
      return NextResponse.json({ subscriptions: [] });
    }

    let query = admin
      .from("subscriptions")
      .select("*, subscription_payments(*)")
      .order("created_at", { ascending: false });

    if (wallet) {
      query = query.eq("wallet", wallet);
    }

    const { data, error } = await query;
    if (error) throw error;

    return NextResponse.json({ subscriptions: data || [] });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Fetch subscriptions failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
