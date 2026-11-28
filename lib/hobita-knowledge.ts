export type KnowledgeEntry = {
  id: string;
  topic: string;
  title: string;
  /** Keywords & phrases that match this topic (weighted by length/specificity) */
  keywords: string[];
  /** Related topic IDs for follow-up disambiguation */
  followUpTo?: string[];
  /** Plain-English, spoken-friendly answer (under ~370 chars for ElevenLabs) */
  answer: string;
};

export const HOBITA_KNOWLEDGE: KnowledgeEntry[] = [
  {
    id: "overview",
    topic: "Hobita Overview",
    title: "What Hobita does",
    keywords: [
      "what is hobita",
      "how does hobita work",
      "how it works",
      "explain hobita",
      "guide",
      "help",
      "new here",
      "begin",
      "start",
      "app work",
      "features",
    ],
    answer:
      "Hobita has two main features: group savings circles (like ajo, esusu, or chama) where members save together and take turns receiving the pot, and automatic monthly subscriptions for Spotify, Netflix, and ChatGPT without needing a bank card.",
  },
  {
    id: "circles_how",
    topic: "Savings Circles",
    title: "How savings circles work",
    keywords: [
      "savings circle",
      "circle work",
      "ajo",
      "esusu",
      "chama",
      "tanda",
      "susu",
      "kameti",
      "chit fund",
      "rotating",
      "pot",
      "rotation",
      "order",
    ],
    answer:
      "In a savings circle, everyone puts in the same amount each round, and one person takes the full pot in order until everyone has had a turn. A smart contract holds the money instead of a person, and Hobita takes 0% of your pot.",
  },
  {
    id: "collateral_deposit",
    topic: "Safety Deposit",
    title: "How the safety deposit works",
    keywords: [
      "deposit",
      "collateral",
      "safety",
      "lock",
      "refundable",
      "refund",
      "get back",
      "trust",
      "run away",
      "scam",
      "steal",
      "protect",
      "why pay extra",
    ],
    answer:
      "Before a circle starts, every member locks a refundable safety deposit equal to one contribution times the number of other members. It guarantees nobody can take an early payout and disappear. After the final round, your unspent deposit is returned in full.",
  },
  {
    id: "missed_payment",
    topic: "Missed Payments",
    title: "What happens if someone misses a payment",
    keywords: [
      "miss",
      "missed",
      "late",
      "default",
      "grace",
      "fail to pay",
      "doesn't pay",
      "does not pay",
      "skip",
      "cover",
    ],
    followUpTo: ["circles_how", "collateral_deposit"],
    answer:
      "If a member misses a round after the deadline and short grace period, anyone in the circle can click Cover to pull that missed payment from the member's safety deposit. That way the round pot still pays out on time without hurting the group.",
  },
  {
    id: "create_join_circle",
    topic: "Create & Join",
    title: "Creating or joining a circle",
    keywords: [
      "create",
      "start a circle",
      "new circle",
      "invite",
      "join",
      "link",
      "how to join",
      "slots",
      "cadence",
      "round length",
    ],
    answer:
      "To start a circle, tap New Circle on the Circles tab, pick your USDC amount, member count (2 to 16), and round speed (30 seconds for demo, or weekly/monthly), then share the invite link. Once all slots are filled, the creator taps Start Circle.",
  },
  {
    id: "cancel_circle",
    topic: "Cancel Circle",
    title: "Cancelling a circle or withdrawing",
    keywords: [
      "cancel circle",
      "leave circle",
      "withdraw",
      "get deposit back",
      "stop circle",
      "exit circle",
    ],
    followUpTo: ["circles_how", "create_join_circle", "collateral_deposit"],
    answer:
      "If a circle has not started yet, the creator can cancel it anytime and every member can immediately withdraw their locked deposit. Once all rounds finish, a Withdraw Collateral button appears so you can claim your remaining deposit back.",
  },
  {
    id: "fees",
    topic: "Protocol Fees",
    title: "Fees and gas costs",
    keywords: [
      "fee",
      "fees",
      "cost",
      "charge",
      "gas",
      "sol",
      "free",
      "cut",
      "commission",
    ],
    answer:
      "Hobita takes 0% of your savings circle pot — 100% goes to the member whose turn it is. And thanks to Pollar's sponsored gas relayer, you do not need any SOL or crypto gas tokens to sign in or use the app.",
  },
  {
    id: "pollar_wallet",
    topic: "Sign-In & Wallet",
    title: "Signing in without a crypto wallet",
    keywords: [
      "pollar",
      "login",
      "sign in",
      "wallet",
      "seed phrase",
      "google",
      "no crypto",
      "beginner",
      "account",
      "phantom",
      "solflare",
    ],
    answer:
      "You do not need crypto experience or a seed phrase. Just click Pollar Sign-In at the top to log in with Google and get an instant wallet with sponsored fees. If you already use Phantom or Solflare, you can connect those too.",
  },
  {
    id: "subscriptions_how",
    topic: "Subscriptions",
    title: "How recurring subscriptions work",
    keywords: [
      "how do subscriptions",
      "how subscriptions work",
      "recurring",
      "auto-pull",
      "delegation",
      "allowance",
      "cap",
      "12",
      "month",
      "without card",
      "card wahala",
    ],
    answer:
      "On the Subs tab, pick Spotify, Netflix, or ChatGPT Plus and approve once. That pays month 1 and sets a strict 12-month spending cap in your wallet. Hobita collects each month automatically without bank card declines.",
  },
  {
    id: "cancel_subscription",
    topic: "Cancel Subscription",
    title: "Cancelling a subscription",
    keywords: [
      "cancel subscription",
      "revoke",
      "stop paying",
      "unsubscribe",
      "cancel it",
      "stop subscription",
      "how to cancel",
    ],
    followUpTo: ["subscriptions_how"],
    answer:
      "To stop a subscription, go to the Subs tab and tap Revoke on your active plan. That removes the permission right away so no future payments can be pulled from your wallet.",
  },
  {
    id: "price_guard_insights",
    topic: "Price Guard & Insights",
    title: "Price hike protection and Insights",
    keywords: [
      "firecrawl",
      "price increase",
      "price hike",
      "went up",
      "insights",
      "spending",
      "overcharge",
      "pause",
      "alert",
    ],
    followUpTo: ["subscriptions_how"],
    answer:
      "Hobita uses Firecrawl to check official pricing pages for Spotify, Netflix, and ChatGPT. If a service raises its price above what you approved, Hobita pauses the renewal and asks your permission first. Visit the Insights tab to see your total monthly spend.",
  },
  {
    id: "hobita_card",
    topic: "Hobita Card",
    title: "How the Hobita Card works",
    keywords: [
      "card",
      "debit",
      "freeze",
      "unfreeze",
      "spend cap",
      "virtual card",
      "simulated",
    ],
    answer:
      "The Card tab shows the Hobita Virtual Card prototype. It demonstrates how your USDC balance connects to everyday merchants with instant Freeze/Unfreeze controls and a selectable $50, $100, or $250 monthly spend cap.",
  },
  {
    id: "faucet_demo",
    topic: "Test USDC & Demo",
    title: "Getting test USDC and demo mode",
    keywords: [
      "faucet",
      "test usdc",
      "free usdc",
      "demo",
      "devnet",
      "real money",
      "test mode",
      "simulate",
    ],
    answer:
      "Hobita currently runs on Solana Devnet with test USDC — no real money is used. You can mint 500 free test USDC using the Mint Devnet USDC button inside any open circle, or use Demo Multi-Signer Tools to test a full 5-person circle yourself.",
  },
  {
    id: "voice_feature",
    topic: "Voice Alerts",
    title: "Voice reminders and Ask Hobita",
    keywords: [
      "voice",
      "elevenlabs",
      "audio",
      "speak",
      "reminder",
      "listen",
      "microphone",
    ],
    answer:
      "Hobita uses ElevenLabs voice to read out payment reminders, payout countdowns, and renewal receipts in plain English. You can tap Voice Alert on the dashboard, Voice Briefing inside an active circle, or ask me anything right here.",
  },
];

export function matchKnowledge(
  question: string,
  lastTopic?: string,
): KnowledgeEntry | null {
  const q = question.toLowerCase().trim();
  let bestEntry: KnowledgeEntry | null = null;
  let bestScore = 0;

  for (const entry of HOBITA_KNOWLEDGE) {
    let score = 0;
    for (const kw of entry.keywords) {
      if (q.includes(kw)) {
        // Longer multi-word phrases score higher than single words
        score += kw.includes(" ") ? 4 : 2;
      }
    }

    // Boost entries that naturally follow up the previous topic
    if (
      score > 0 &&
      lastTopic &&
      entry.followUpTo?.includes(lastTopic)
    ) {
      score += 2;
    }

    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  return bestScore >= 2 ? bestEntry : null;
}
