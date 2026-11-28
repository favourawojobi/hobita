import { NextResponse } from "next/server";
import {
  Connection,
  Keypair,
  Transaction,
  clusterApiUrl,
} from "@solana/web3.js";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      wallet: string;
      serializedTx: string;
    };

    if (!body.wallet || !body.serializedTx) {
      return NextResponse.json(
        { error: "wallet and serializedTx are required" },
        { status: 400 },
      );
    }

    const endpoint =
      process.env.NEXT_PUBLIC_RPC_URL || clusterApiUrl("devnet");
    const connection = new Connection(endpoint, "confirmed");

    const secret = process.env.SOLANA_FAUCET_SECRET;
    let feePayer: Keypair | null = null;
    if (secret) {
      try {
        feePayer = Keypair.fromSecretKey(
          Uint8Array.from(JSON.parse(secret) as number[]),
        );
      } catch (err) {
        console.warn("Could not load fee payer keypair:", err);
      }
    }

    // Decode the transaction
    const buffer = Buffer.from(body.serializedTx, "base64");
    const tx = Transaction.from(buffer);

    // Sponsor fee if feePayer is available
    if (feePayer) {
      tx.feePayer = feePayer.publicKey;
      const { blockhash } = await connection.getLatestBlockhash("confirmed");
      tx.recentBlockhash = blockhash;
      tx.partialSign(feePayer);
    }

    // Send the transaction to Solana devnet
    const rawTx = tx.serialize({ requireAllSignatures: false });
    const signature = await connection.sendRawTransaction(rawTx, {
      skipPreflight: true,
      preflightCommitment: "confirmed",
    });

    await connection.confirmTransaction(signature, "confirmed");

    return NextResponse.json({
      success: true,
      signature,
      sponsored: true,
      explorer: `https://explorer.solana.com/tx/${signature}?cluster=devnet`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Pollar execution error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
