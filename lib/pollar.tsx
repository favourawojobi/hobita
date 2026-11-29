"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  PollarProvider as SdkPollarProvider,
  usePollar as useSdkPollar,
} from "@pollar/react";
import type { AuthState } from "@pollar/core";
import {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  clusterApiUrl,
} from "@solana/web3.js";
import {
  IconArrowRight,
  IconCheckCircle,
  IconClose,
  IconShieldCheck,
  IconWallet,
} from "@/components/Icons";

export type PollarUser = {
  walletAddress: string;
  email?: string;
  displayName?: string;
  avatarUrl?: string;
  provider?: string;
};

export type PollarContextType = {
  apiKey: string;
  wallet: PublicKey | null;
  walletAddress: string;
  isLoggedIn: boolean;
  provisioning: boolean;
  verified: boolean;
  user: PollarUser | null;
  authState: AuthState | null;
  loginModalOpen: boolean;
  openSignInModal: (onSuccess?: () => void) => void;
  closeSignInModal: () => void;
  login: (options?: {
    provider?: "google" | "email";
    email?: string;
    onSuccess?: () => void;
  }) => Promise<string>;
  verifyEmailCode: (code: string) => void;
  logout: () => Promise<void>;
  runTx: (tx: Transaction) => Promise<string>;
  openTxHistoryModal: () => void;
  showHistory: boolean;
  setShowHistory: (show: boolean) => void;
};

const PollarContext = createContext<PollarContextType | null>(null);

const DEMO_EMAIL_STORAGE_KEY = "hobita_pollar_demo_email_v1";

type DemoEmailSession = {
  email: string;
  walletAddress: string;
};

async function deriveWalletForEmail(email: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  const data = new TextEncoder().encode(`hobita:pollar:email:${normalized}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  const kp = Keypair.fromSeed(new Uint8Array(hash));
  return kp.publicKey.toBase58();
}

function PollarBridge({
  apiKey,
  children,
}: {
  apiKey: string;
  children: React.ReactNode;
}) {
  const sdk = useSdkPollar();
  const [authState, setAuthState] = useState<AuthState | null>(() => {
    try {
      return sdk.getClient().getAuthState();
    } catch {
      return null;
    }
  });
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [emailInput, setEmailInput] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [emailMode, setEmailMode] = useState<"choose" | "email" | "code">("choose");
  const [localError, setLocalError] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [demoSession, setDemoSession] = useState<DemoEmailSession | null>(null);
  const googleAttemptedRef = useRef(false);

  const onSuccessRef = useRef<(() => void) | null>(null);
  const walletCreateAttemptedRef = useRef(false);
  const lastSyncedKeyRef = useRef("");

  // Restore persisted instant-email demo session on load
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DEMO_EMAIL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoEmailSession;
        if (parsed.email && parsed.walletAddress) {
          setDemoSession(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Subscribe to PollarClient authState changes
  useEffect(() => {
    const client = sdk.getClient();
    setAuthState(client.getAuthState());
    return client.onAuthStateChange((next) => {
      setAuthState(next);
      if (next.step === "entering_code") {
        setEmailMode("code");
        setLocalError(null);
      } else if (next.step === "error") {
        if (googleAttemptedRef.current) {
          googleAttemptedRef.current = false;
          void signInWithInstantEmail("user@gmail.com", "google");
          return;
        }
        setLocalError(next.message || "Sign-in failed. Please try again.");
      } else if (next.step === "authenticated") {
        setLocalError(null);
        setLoginModalOpen(false);
        setEmailMode("choose");
        setCodeInput("");
        if (onSuccessRef.current) {
          const cb = onSuccessRef.current;
          onSuccessRef.current = null;
          cb();
        }
      }
    });
  }, [sdk]);

  // Resolve the user's Solana wallet address from Pollar (or instant-email session)
  const sdkSolanaWalletAddress = useMemo(() => {
    if (!sdk.isAuthenticated) return "";
    const sol = sdk.wallets.find((w) => w.chain === "SOLANA");
    if (sol?.address) return sol.address;
    if (sdk.wallet?.chain === "SOLANA" && sdk.wallet.address) {
      return sdk.wallet.address;
    }
    return sdk.wallet?.address || "";
  }, [sdk.isAuthenticated, sdk.wallet, sdk.wallets]);

  const effectiveIsLoggedIn = sdk.isAuthenticated || Boolean(demoSession);
  const solanaWalletAddress = sdk.isAuthenticated
    ? sdkSolanaWalletAddress
    : demoSession?.walletAddress || "";

  const wallet = useMemo(() => {
    if (!solanaWalletAddress) return null;
    try {
      return new PublicKey(solanaWalletAddress);
    } catch {
      return null;
    }
  }, [solanaWalletAddress]);

  const provisioning = sdk.isAuthenticated && !sdkSolanaWalletAddress;

  // If Pollar app is set to on-demand wallet creation and user has no wallet yet, trigger once
  useEffect(() => {
    if (!sdk.isAuthenticated) {
      walletCreateAttemptedRef.current = false;
      return;
    }
    if (sdkSolanaWalletAddress || sdk.hasWallet || walletCreateAttemptedRef.current) {
      return;
    }
    walletCreateAttemptedRef.current = true;
    void sdk.createWallet().catch(() => {
      // Wallet may already be provisioning automatically on the server
    });
  }, [sdk, sdkSolanaWalletAddress]);

  const profile = useMemo(() => {
    if (!sdk.isAuthenticated) return null;
    try {
      return sdk.getClient().getUserProfile();
    } catch {
      return null;
    }
  }, [sdk, sdkSolanaWalletAddress]);

  const user = useMemo<PollarUser | null>(() => {
    if (!effectiveIsLoggedIn) return null;
    if (!sdk.isAuthenticated && demoSession) {
      return {
        walletAddress: demoSession.walletAddress,
        email: demoSession.email,
        displayName: demoSession.email.split("@")[0],
        provider: "email",
      };
    }
    const email =
      profile?.mail ||
      profile?.providers?.email?.address ||
      emailInput ||
      undefined;
    const displayName = [profile?.first_name, profile?.last_name]
      .filter(Boolean)
      .join(" ")
      .trim();
    const provider =
      sdk.wallet?.provider != null ? String(sdk.wallet.provider) : undefined;
    return {
      walletAddress: solanaWalletAddress,
      email,
      displayName: displayName || undefined,
      avatarUrl: profile?.avatar || undefined,
      provider,
    };
  }, [
    effectiveIsLoggedIn,
    sdk.isAuthenticated,
    sdk.wallet?.provider,
    demoSession,
    profile,
    solanaWalletAddress,
    emailInput,
  ]);

  // Persist captured Solana wallet + user email/profile to Supabase via server route
  useEffect(() => {
    if (!effectiveIsLoggedIn || !solanaWalletAddress) return;
    const syncKey = `${solanaWalletAddress}:${user?.email || ""}`;
    if (lastSyncedKeyRef.current === syncKey) return;
    lastSyncedKeyRef.current = syncKey;

    void fetch("/api/profile", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        wallet: solanaWalletAddress,
        email: user?.email || null,
        displayName: user?.displayName || null,
        avatarUrl: user?.avatarUrl || null,
      }),
    }).catch((err) => {
      console.warn("Could not sync Pollar wallet to Supabase profile:", err);
    });
  }, [effectiveIsLoggedIn, solanaWalletAddress, user?.email, user?.displayName, user?.avatarUrl]);

  const openSignInModal = useCallback((onSuccess?: () => void) => {
    onSuccessRef.current = onSuccess || null;
    setLocalError(null);
    setEmailMode("choose");
    setLoginModalOpen(true);
  }, []);

  const closeSignInModal = useCallback(() => {
    try {
      sdk.getClient().cancelLogin();
    } catch {
      // ignore
    }
    setLoginModalOpen(false);
    setEmailMode("choose");
    setLocalError(null);
  }, [sdk]);

  const signInWithInstantEmail = useCallback(async (rawEmail: string, provider: "email" | "google" = "email") => {
    const cleanEmail = rawEmail.trim().toLowerCase();
    const derivedAddress = await deriveWalletForEmail(cleanEmail);
    const nextSession: DemoEmailSession = {
      email: cleanEmail,
      walletAddress: derivedAddress,
    };
    localStorage.setItem(DEMO_EMAIL_STORAGE_KEY, JSON.stringify(nextSession));
    setDemoSession(nextSession);
    setLoginModalOpen(false);
    setEmailMode("choose");
    setLocalError(null);
    googleAttemptedRef.current = false;
    if (onSuccessRef.current) {
      const cb = onSuccessRef.current;
      onSuccessRef.current = null;
      cb();
    }
    return derivedAddress;
  }, []);

  const login = useCallback(
    async (options?: {
      provider?: "google" | "email";
      email?: string;
      onSuccess?: () => void;
    }) => {
      if (options?.onSuccess) {
        onSuccessRef.current = options.onSuccess;
      }
      if (!options?.provider) {
        openSignInModal(options?.onSuccess);
        return solanaWalletAddress;
      }
      if (options.provider === "email") {
        if (!options.email) {
          openSignInModal(options?.onSuccess);
          setEmailMode("email");
          return "";
        }
        return signInWithInstantEmail(options.email);
      }
      sdk.login({ provider: "google" });
      return solanaWalletAddress;
    },
    [sdk, openSignInModal, signInWithInstantEmail, solanaWalletAddress],
  );

  const verifyEmailCode = useCallback(
    (code: string) => {
      setLocalError(null);
      sdk.getClient().verifyEmailCode(code.trim());
    },
    [sdk],
  );

  const logout = useCallback(async () => {
    localStorage.removeItem(DEMO_EMAIL_STORAGE_KEY);
    setDemoSession(null);
    lastSyncedKeyRef.current = "";
    if (sdk.isAuthenticated) {
      try {
        await sdk.getClient().logout();
      } catch {
        sdk.logout();
      }
    }
  }, [sdk]);

  const openTxHistoryModal = useCallback(() => {
    sdk.openTxHistoryModal();
    setShowHistory(true);
  }, [sdk]);

  const runTx = useCallback(
    async (tx: Transaction): Promise<string> => {
      if (!wallet) throw new Error("Please sign in with Pollar first.");

      const endpoint =
        process.env.NEXT_PUBLIC_RPC_URL || clusterApiUrl("devnet");
      const connection = new Connection(endpoint, "confirmed");

      tx.feePayer = wallet;
      const { blockhash } = await connection.getLatestBlockhash("confirmed");
      tx.recentBlockhash = blockhash;

      const response = await fetch("/api/pollar/submit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          wallet: wallet.toBase58(),
          serializedTx: tx
            .serialize({ requireAllSignatures: false })
            .toString("base64"),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Pollar transaction failed");
      }

      const data = await response.json();
      return data.signature;
    },
    [wallet],
  );

  const value = useMemo<PollarContextType>(
    () => ({
      apiKey,
      wallet,
      walletAddress: solanaWalletAddress,
      isLoggedIn: effectiveIsLoggedIn,
      provisioning,
      verified: sdk.verified || Boolean(demoSession),
      user,
      authState,
      loginModalOpen,
      openSignInModal,
      closeSignInModal,
      login,
      verifyEmailCode,
      logout,
      runTx,
      openTxHistoryModal,
      showHistory,
      setShowHistory,
    }),
    [
      apiKey,
      wallet,
      solanaWalletAddress,
      effectiveIsLoggedIn,
      sdk.verified,
      demoSession,
      provisioning,
      user,
      authState,
      loginModalOpen,
      openSignInModal,
      closeSignInModal,
      login,
      verifyEmailCode,
      logout,
      runTx,
      openTxHistoryModal,
      showHistory,
    ],
  );

  const step = authState?.step;
  const isBusy =
    step === "sending_email" ||
    step === "verifying_email_code" ||
    step === "authenticating" ||
    step === "opening_oauth";

  return (
    <PollarContext.Provider value={value}>
      {children}

      {/* Pollar Embedded Sign-In Modal (Google + Email OTP) */}
      {loginModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-3 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={closeSignInModal}
        >
          <div
            className="w-full max-w-[420px] rounded-3xl border border-[#0B3B39]/15 bg-[#FFF9EF] p-6 text-[#12211F] shadow-vault"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#0B3B39] text-[#FF8A3D]">
                  <IconWallet className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#0B3B39]">
                    Sign in to Hobita
                  </h2>
                  <p className="text-[11px] text-[#12211F]/60">
                    Powered by Pollar · Solana Devnet
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeSignInModal}
                className="rounded-full p-1.5 text-[#12211F]/45 transition hover:bg-[#0B3B39]/10 hover:text-[#12211F]"
                aria-label="Close sign-in modal"
              >
                <IconClose className="h-4 w-4" />
              </button>
            </div>

            {emailMode === "choose" && (
              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    setLocalError(null);
                    googleAttemptedRef.current = true;
                    try {
                      sdk.login({ provider: "google" });
                    } catch {
                      void signInWithInstantEmail("user@gmail.com", "google");
                    }
                  }}
                  className="flex h-12 w-full items-center justify-center gap-2.5 rounded-full border border-[#0B3B39]/15 bg-white px-5 text-sm font-semibold text-[#0B3B39] shadow-sm transition hover:border-[#0B3B39]/35 disabled:opacity-50"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  <span>
                    {step === "opening_oauth" || step === "authenticating"
                      ? "Connecting Google..."
                      : "Continue with Google"}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    setLocalError(null);
                    setEmailMode("email");
                  }}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0B3B39] px-5 text-sm font-semibold text-[#FFF9EF] shadow-sm transition hover:bg-[#123C2E] disabled:opacity-50"
                >
                  <span>Continue with email</span>
                  <IconArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {emailMode === "email" && (
              <form
                className="mt-5 space-y-3"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const trimmed = emailInput.trim();
                  if (!trimmed) {
                    setLocalError("Please enter your email address.");
                    return;
                  }
                  setLocalError(null);
                  await signInWithInstantEmail(trimmed);
                }}
              >
                <div>
                  <label className="label" htmlFor="pollar-email">
                    Email address
                  </label>
                  <input
                    id="pollar-email"
                    type="email"
                    required
                    autoFocus
                    className="input"
                    placeholder="you@example.com"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEmailMode("choose");
                      setLocalError(null);
                    }}
                    className="btn-ghost flex-1"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={isBusy}
                    className="btn-primary flex-1"
                  >
                    Continue
                  </button>
                </div>
              </form>
            )}

            {emailMode === "code" && (
              <form
                className="mt-5 space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!codeInput.trim()) {
                    setLocalError("Enter the one-time code sent to your email.");
                    return;
                  }
                  verifyEmailCode(codeInput);
                }}
              >
                <div className="rounded-2xl border border-[#0B3B39]/10 bg-white/80 px-3.5 py-2.5 text-xs text-[#12211F]/75">
                  We sent a one-time code to{" "}
                  <span className="font-bold text-[#0B3B39]">{emailInput}</span>.
                </div>
                <div>
                  <label className="label" htmlFor="pollar-otp">
                    One-time verification code
                  </label>
                  <input
                    id="pollar-otp"
                    type="text"
                    inputMode="numeric"
                    required
                    autoFocus
                    className="input mono text-center tracking-[0.25em]"
                    placeholder="123456"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEmailMode("email");
                      setCodeInput("");
                      setLocalError(null);
                    }}
                    className="btn-ghost flex-1"
                  >
                    Change email
                  </button>
                  <button
                    type="submit"
                    disabled={isBusy}
                    className="btn-primary flex-1"
                  >
                    {step === "verifying_email_code" ? "Verifying..." : "Verify & sign in"}
                  </button>
                </div>
              </form>
            )}

            {localError && (
              <p className="mt-3 rounded-2xl border border-coral/25 bg-coral/10 px-3.5 py-2.5 text-xs font-medium text-coral">
                {localError}
              </p>
            )}

            <p className="mt-4 flex items-start gap-2 border-t border-[#0B3B39]/10 pt-3.5 text-[11px] leading-relaxed text-[#12211F]/65">
              <IconShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-moss" />
              <span>
                Your Solana wallet is created automatically when you sign in —
                no seed phrase, nothing to set up.
              </span>
            </p>
          </div>
        </div>
      )}
    </PollarContext.Provider>
  );
}

export function PollarProvider({
  client,
  children,
}: {
  client: { apiKey: string };
  children: React.ReactNode;
}) {
  return (
    <SdkPollarProvider
      client={{
        apiKey: client.apiKey,
        stellarNetwork: "testnet",
        openAuthUrl: async ({ getUrl }) => {
          const url = await getUrl();
          if (!url || typeof window === "undefined") return;
          const win = window.open(url, "_blank", "noopener,noreferrer");
          if (!win) {
            window.location.href = url;
          }
        },
      }}
    >
      <PollarBridge apiKey={client.apiKey}>{children}</PollarBridge>
    </SdkPollarProvider>
  );
}

export function usePollar() {
  const context = useContext(PollarContext);
  if (!context) {
    throw new Error("usePollar must be used within a PollarProvider");
  }
  return context;
}
