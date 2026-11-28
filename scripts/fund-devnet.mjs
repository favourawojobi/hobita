import {
  Connection,
  PublicKey,
  LAMPORTS_PER_SOL,
  clusterApiUrl,
} from "@solana/web3.js";

const RPC = process.env.NEXT_PUBLIC_RPC_URL || clusterApiUrl("devnet");
const TARGET = process.env.FUND_TARGET || "3VyfDsn7kJcL5cfWicdcoDZnqZe2bwBYGNvLfHcbTZBG";

const connection = new Connection(RPC, "confirmed");
const pubkey = new PublicKey(TARGET);

console.log("RPC:", RPC);
console.log("Target:", pubkey.toBase58());

let balance = await connection.getBalance(pubkey);
console.log("Current balance:", balance / LAMPORTS_PER_SOL, "SOL");

const TARGET_LAMPORTS = 2 * LAMPORTS_PER_SOL;

for (let attempt = 0; attempt < 5 && balance < TARGET_LAMPORTS; attempt += 1) {
  try {
    console.log(`Airdrop attempt ${attempt + 1} (2 SOL)…`);
    const sig = await connection.requestAirdrop(pubkey, 2 * LAMPORTS_PER_SOL);
    await connection.confirmTransaction(sig, "confirmed");
    balance = await connection.getBalance(pubkey);
    console.log("Balance now:", balance / LAMPORTS_PER_SOL, "SOL");
  } catch (error) {
    console.warn("Airdrop attempt failed:", error.message);
  }
}

if (balance < TARGET_LAMPORTS) {
  console.error("Failed to fund wallet. Try again later or use https://faucet.solana.com");
  process.exit(1);
}
console.log("Funded OK.");
