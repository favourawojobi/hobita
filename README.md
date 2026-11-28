# Hobita

**Your savings circle and recurring subscription payments, held by code on Solana.**

Hobita brings rotating savings circles (*Ajo/Esusu* in Nigeria, *chamas* in Kenya, *tandas* in Mexico, *susu* in Ghana, *kameti* in South Asia) and on-chain recurring subscriptions (*Spotify, Netflix, ChatGPT Plus*) into one seamless mobile-first app. A Solana smart contract and capped SPL token delegations hold and move the funds — not an organizer, collector, or centralized company.

Built for the **Dev3pack Global Hackathon 2026** (Solana, hybrid), 27–29 November 2026.

---

## The 5 Pillars of Hobita

### 1. Savings Circles (Phase 1 Core)
- **Rotating Pot:** A group contributes USDC each round; one member receives the full pot in rotation until everyone has had a turn.
- **Uniform Collateral Guarantee:** Every member locks a uniform `(n − 1) × contribution` safety deposit upon joining. If a member misses a round, the deposit covers it automatically after the deadline + grace period so the payout goes out on time without failure.
- **Deposit Refund:** After the final round, remaining safety deposits are fully returned to each member.
- **Zero Pot Cut:** 100% of the pot belongs to the saving members (`fee = 0%`).

### 2. On-Chain Recurring Subscriptions (Phase 2)
- **Capped SPL Token Delegations:** Users subscribe to Spotify, Netflix, or ChatGPT Plus with one wallet approval. The transaction pays the 1st period and grants a capped SPL token delegation (`plan_price × 12 periods max`).
- **Autonomous Keeper Pull:** Hobita's keeper collects each period when due directly from the user's wallet without interrupting them or requiring monthly prompts.
- **On-Chain Cancellation:** Users can revoke the delegation in one tap. Once revoked, any subsequent collection attempts fail on-chain.
- **Virtual Hobita Card Prop:** A prop debit card representing the production bridge from USDC balances to fiat merchant gateways.

### 3. Pollar Embedded Wallet & Sponsored Gas
- **Zero Seed Phrase:** Instant login via Google or Email OTP powered by Pollar (`@pollar/react`).
- **Zero SOL Required:** Sponsored transaction fees ensure users only need test USDC to interact with circles and subscriptions.

### 4. Firecrawl Live Pricing & Spending Insights
- **Live Price Scrapes:** Powered by Firecrawl (`api.firecrawl.dev/v2`), fetching verified real-time subscription prices from official pricing pages.
- **Automated Price Hike Protection:** If a service increases its price beyond the user's approved cap, the subscription pauses and requests fresh approval before charging.
- **Spend Insights:** Aggregates total monthly commitments across active services.

### 5. ElevenLabs Voice Reminders
- **Server-Side TTS:** Spoken reminders for contribution deadlines, pot payouts, and subscription renewals generated via ElevenLabs (`eleven_turbo_v2_5`).

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                       HOBITA CLIENT                         │
│       Next.js 15 • React 19 • Tailwind CSS • PWA            │
├──────────────────────────────┬──────────────────────────────┤
│    Phase 1: SAVINGS CIRCLES  │    Phase 2: SUBSCRIPTIONS    │
│  • Rotating Ajo / Esusu Pots │  • Spotify, Netflix, ChatGPT │
│  • (n-1) Collateral Escrow   │  • One-Time SPL Delegation   │
│  • Claim Payout & Defaults   │  • Recurring Keeper Pull     │
├──────────────────────────────┴──────────────────────────────┤
│               POLLAR WALLET & SPONSORED RAILS                │
│       Google / Email Login • Zero Seed Phrase • No SOL      │
├──────────────────────────────┬──────────────────────────────┤
│         FIRECRAWL INSIGHTS   │     ELEVENLABS VOICE         │
│   • Live Scraped Pricing     │   • Renewal Nudge Audio      │
│   • Price-Change Alerts      │   • Payout Announcements     │
├──────────────────────────────┴──────────────────────────────┤
│               SUPABASE CLUSTER (PostgreSQL & RLS)            │
│  Profiles • Circles • Subscriptions • Activity • Prices     │
├─────────────────────────────────────────────────────────────┤
│                    SOLANA DEVNET PROGRAM                    │
│   Escrow PDA Vault • SPL Token Delegations • Checked CPI    │
└─────────────────────────────────────────────────────────────┘
```

---

## Repo Layout

```
programs/hobita/src/lib.rs    # Anchor smart contract (escrow, deposits, payouts)
tests/hobita.ts               # End-to-end program tests
app/                          # Next.js app routes
  page.tsx                    # Landing & Hero with rotating circle visualization
  create/                     # Circle creation wizard
  join/[address]/             # Circle invitation and deposit lock
  circle/[address]/           # Live round timeline, contributions, payouts
  circles/                    # Circle directory & explorer
  subscriptions/              # Service catalogue, plan pickers, simulate renewal
  card/                       # Demo virtual card prop & transaction history
  insights/                   # Firecrawl pricing index & spend monitor
  api/
    pollar/submit/            # Pollar gas-sponsored transaction submission
    subscriptions/            # Subscription registration, keeper collection & cancel
    firecrawl/scrape/         # Live pricing extraction via Firecrawl API
    voice/                    # ElevenLabs text-to-speech route
    faucet/                   # Devnet test USDC faucet
    sync/                     # Chain state sync to Supabase
components/                   # Pollar provider, wallet adapters, DemoPanel, AI Nudge
lib/                          # Anchor, Solana Web3, Pollar & Supabase utilities
supabase/schema.sql           # Database schema & RLS policies
```

---

## Program Instructions

| Instruction | Who | What |
|---|---|---|
| `create_circle` | Creator | Creates the circle escrow account, vault and initializes state |
| `join_circle` | Member | Locks uniform `(n − 1) × contribution` safety deposit into vault |
| `start_circle` | Creator | Starts round 1 once all slots are filled |
| `contribute` | Member | Pays this round's contribution into the vault |
| `cover_default` | Anyone | After deadline + grace, covers a missed payment from deposit into pot |
| `claim_payout` | Anyone | Releases round pot to the member in rotation |
| `withdraw_collateral` | Member | Refunds remaining safety deposit after circle completes or cancels |
| `cancel_circle` | Creator | Cancels an open circle; members withdraw deposits |

---

## Real vs. Simulated

- **Real on Solana Devnet:** The Anchor escrow program, SPL token transfers, uniform collateral deposits, contributions, default coverage from deposits, pot payouts, collateral refunds, and capped SPL delegations.
- **Real Backend Integrations:** Supabase database records with RLS, Firecrawl live web scraping, ElevenLabs text-to-speech generation, Pollar sponsored gas.
- **Simulated / Mocked (labelled in UI):** The physical plastic card processing network (represented by the Hobita Card prop), production fiat banking rails.

---

## Getting Started Locally

### 1. Prerequisites
- Node.js 20+ and npm / yarn
- Rust & Solana CLI (for contract testing/building)
- Anchor CLI 1.2.2

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Setup
Create a `.env.local` file with:
```env
NEXT_PUBLIC_SOLANA_CLUSTER=devnet
NEXT_PUBLIC_RPC_URL=https://api.devnet.solana.com
NEXT_PUBLIC_PROGRAM_ID=9eFuz8LMR8ED84Bm5ri4mxNrCfpjuWTrY9r9xpkHnDfJ
NEXT_PUBLIC_USDC_MINT=4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU
NEXT_PUBLIC_MERCHANT_WALLET=BMWZmrY7rLToLnLiQVGRmbDkgy1cqcVGvcwpua8qGAn3

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://vmgorkyvgllcwxkgehxd.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Pollar (Test Mode)
NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY=pub_testnet_3d1cea4eb4236ec13ad12c4bd4b0fe3c
POLLAR_SECRET_KEY=sec_testnet_...

# Firecrawl & ElevenLabs
FIRECRAWL_API_KEY=fc-...
ELEVENLABS_API_KEY=sk_...
```

### 4. Run the App
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the app.
