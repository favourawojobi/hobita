---
name: hobita-demo-video
description: >-
  Complete production runbook, pre-flight checklist, and 3-minute shot-by-shot
  script for recording the Hobita hackathon demo video across Solana Devnet,
  Pollar, Supabase, Firecrawl, and ElevenLabs.
---

# Hobita Hackathon Demo Video Skill

Use this skill whenever preparing, rehearsing, debugging, or recording a demo
video for **Hobita** (Dev3pack Global Hackathon 2026).

---

## 1. Pre-Flight Checklist (Run Before Recording)

1. **App & Server**
   - Ensure `npm run dev` is running in `hobita/` on `http://localhost:3000` (or open the live Vercel deployment).
   - Verify `.env.local` has:
     - `NEXT_PUBLIC_SOLANA_CLUSTER=devnet`
     - `NEXT_PUBLIC_RPC_URL=https://api.devnet.solana.com`
     - `NEXT_PUBLIC_PROGRAM_ID=9eFuz8LMR8ED84Bm5ri4mxNrCfpjuWTrY9r9xpkHnDfJ`
     - `NEXT_PUBLIC_USDC_MINT=4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`
     - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
     - `NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY`, `FIRECRAWL_API_KEY`, `ELEVENLABS_API_KEY`
2. **Clean Demo State**
   - Visit `http://localhost:3000/`. If already signed in, click **Sign out** in the top nav so **Sign in** and **Get started** are visible for Scene 1.
   - If demonstrating `DemoPanel` (multi-signer 5-member circle simulation), select **Demo 1** in the top-right Solana Wallet Adapter button (`WalletMultiButton`).
3. **Audio & Viewport**
   - Unmute system/browser audio so **ElevenLabs TTS** (or browser speech fallback) is audible on mic/system capture.
   - Test both desktop (`1280×800` or `1440×900`) and mobile (`390×844`) if showing responsiveness.

---

## 2. 3-Minute Shot-by-Shot Demo Script

### Scene 1 — Hook & Front Door (`/` · 0:00–0:25)
- **On Screen:** `http://localhost:3000/` (Landing Page).
- **Show:** Scroll briefly past the hero (`Save together. Subscribe without card wahala.`), the composed product preview (`Round 3 of 5`, `Spotify Premium — $11.99/mo — Active`, `+$100 pot received`), and the Trust section (`Your money answers to rules, not people`).
- **Narration:**
  > "Millions of people save through rotating circles like ajo, esusu, and chamas — and struggle with cross-border card declines on everyday subscriptions. Hobita puts both on Solana in one mobile-first app, with zero seed phrases and zero SOL gas fees."

### Scene 2 — Zero-Friction Pollar Sign-In & Auto Wallet (`/` → `/home` · 0:25–0:50)
- **Action:**
  1. Click **Get started** on `/`.
  2. Point out both **Continue with Google** and **Continue with email**, plus the helper text (*"Your Solana wallet is created automatically when you sign in — no seed phrase, nothing to set up"*).
  3. Click **Continue with email**, enter a demo email (e.g. `amara@hobita.app`), and click **Continue**.
  4. Land on `/home` and highlight **Your Pollar Wallet** card (auto-created address, copy button, Devnet USDC & SOL balances) and the **Sponsored Gas Relayer · 0 SOL** banner.
- **Narration:**
  > "With Pollar, users sign in with Google or email — no wallet setup, no seed phrase. Pollar provisions a persistent Solana wallet automatically, stores it in Supabase, and sponsors transaction fees."

### Scene 3 — Phase 1: Rotating Savings Circle & Collateral Escrow (`/create` → `/circle/[address]` · 0:50–1:40)
- **Action:**
  1. Open **Circles** tab → click **New Circle** (`/create`).
  2. Set `$20` USDC, `5` members, `30 seconds (demo speed)`. Highlight the **Escrow Parameters** card (`$100` pot, `$80` refundable deposit, `0.0%` fee).
  3. Click **Deploy Circle On-Chain** (using `Demo 1` wallet if running the multi-signer demo).
  4. Inside `/circle/[address]`:
     - Show **Devnet Multi-Signer Tools** (`DemoPanel`): click **1 · Fund all** → **2 · Join** → **Start Circle (Round 1)**.
     - Click **3 · Pay** → **Release $100 to Slot 1**.
     - Click the **Solana Explorer** transaction chip (`AddressChip`) and point out the **On-Chain Activity (Realtime)** Supabase feed.
     - *(Optional 10s bonus)*: Wait 35s for round 2 grace to pass and click **4 · Cover** to show automatic default coverage from collateral.
- **Narration:**
  > "Every member locks a uniform `(n - 1) × contribution` safety deposit. If someone misses a round, anyone can cover it from their deposit so the pot still pays out on time. Zero collector risk, zero protocol fee."

### Scene 4 — Phase 2: Capped Subscriptions, Firecrawl & Card (`/subscriptions` → `/card` → `/insights` · 1:40–2:20)
- **Action:**
  1. Open **Subs** (`/subscriptions`). Click **Sync Live Prices** (Firecrawl) to pull live plan pricing.
  2. Tap **Spotify · Individual ($11.99)** → show the **12× max delegation cap** → click **Authorize & Pay**.
  3. Click **Simulate Renewal** → show Period 2 collected + **Renewal Voice Receipt** audio.
  4. Click **Revoke** → click **Simulate Renewal** again → show the rejection message (*delegation revoked*).
  5. Quickly visit **Card** (`/card`: toggle **Freeze Card** & `$50/$100/$250` spend cap) and **Insights** (`/insights`: Monthly Commitments + **Firecrawl Price Hike Guardrails**).
- **Narration:**
  > "For subscriptions, one approval sets a 12-month capped allowance. Firecrawl monitors official pricing pages and pauses renewals if a merchant hikes prices. Cancelling revokes the permission on-chain in one tap."

### Scene 5 — Floating Ask Hobita Voice Concierge (Non-Web3 Guide · 2:20–2:45)
- **Action:**
  1. Click the floating **Ask Hobita** button (bottom-right above nav).
  2. Tap **"How does the safety deposit protect me?"** or **"When is my next circle turn?"** (or use the mic button).
  3. Show the plain-English answer, source badges (`Hobita Guide`, `Firecrawl Index`), and audio playback.
- **Narration:**
  > "For users new to Web3, Ask Hobita acts as a built-in voice guide powered by ElevenLabs and Firecrawl — answering questions about turns, deposits, and live pricing in plain English."

### Scene 6 — Close (`2:45–3:00`)
- **On Screen:** Return to `/home` showing the orbital escrow ring.
- **Narration:**
  > "Hobita — savings circles and recurring subscriptions, held by code on Solana. Built for Dev3pack 2026."

---

## 3. Troubleshooting During Recording

- **DemoPanel not visible on `/circle/[address]`:** Ensure the Solana Wallet Adapter (`WalletMultiButton`) is connected to one of the 5 demo wallets (`Demo 1`–`Demo 5`).
- **ElevenLabs returns `401` / `402`:**
  - `401 missing_permissions` on `/api/transcribe`: Enable `speech_to_text` on `ELEVENLABS_API_KEY` in the ElevenLabs dashboard.
  - `402 paid_plan_required` on `/api/voice`: Set `ELEVENLABS_VOICE_ID` in `.env.local` to a voice allowed on your plan (browser `speechSynthesis` still plays automatically as fallback).
- **Google OAuth opens a blocked origin error on localhost:** `PollarBridge` automatically falls back to a deterministic Google demo wallet and navigates to `/home`.
- **Reseeding test USDC:** Use **Mint 500 devnet USDC** (`FaucetButton`) on `/join/[address]` or `/circle/[address]`, or **1 · Fund all** in `DemoPanel`.
