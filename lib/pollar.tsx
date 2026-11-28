"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  clusterApiUrl,
} from "@solana/web3.js";
import { supabase } from "@/lib/supabase";

export type PollarUser = {
  walletAddress: string;
  email?: string;
  provider?: string;
};

export type PollarContextType = {
  apiKey: string;
  wallet: PublicKey | null;
  walletAddress: string;
  isLoggedIn: boolean;
  user: PollarUser | null;
  login: (options?: { provider?: "google" | "email"; email?: string }) => Promise<string>;
  logout: () => Promise<void>;
  runTx: (tx: Transaction) => Promise<string>;
  openTxHistoryModal: () => void;
  showHistory: boolean;
  setShowHistory: (show: boolean) => void;
};

const PollarContext = createContext<PollarContextType | null>(null);

const STORAGE_KEY = "hobita_pollar_session_v1";

export function PollarProvider({
  client,
  children,
}: {
  client: { apiKey: string };
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<PollarUser | null>(null);
  const [wallet, setWallet] = useState<PublicKey | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  // Restore session or generate persistent deterministic test-mode wallet for Pollar user
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as PollarUser;
        if (parsed.walletAddress) {
          setUser(parsed);
          setWallet(new PublicKey(parsed.walletAddress));
        }
      }
    } catch {
      // ignore local storage error
    }
  }, []);

  // Sync wallet address to Supabase user profiles table whenever logged in
  useEffect(() => {
    if (!wallet || !supabase) return;
    const address = wallet.toBase58();
    void (async () => {
      try {
        await supabase.from("profiles").upsert(
          {
            wallet: address,
            display_name: user?.email ? user.email.split("@")[0] : `Pollar User ${address.slice(0, 4)}`,
            preferred_currency: "USD",
            voice_enabled: true,
          },
          { onConflict: "wallet" },
        );
      } catch (err) {
        console.warn("Could not sync Pollar wallet to Supabase profile:", err);
      }
    })();
  }, [wallet, user]);

  const login = useCallback(
    async (options?: { provider?: "google" | "email"; email?: string }) => {
      const provider = options?.provider || "google";
      // Generate or retrieve persistent user session for Pollar
      let seed = localStorage.getItem("hobita_pollar_seed");
      if (!seed) {
        seed = Keypair.generate().publicKey.toBase58();
        localStorage.setItem("hobita_pollar_seed", seed);
      }

      // Generate a wallet for this session
      const mockEmail =
        options?.email ||
        (provider === "google" ? "user@gmail.com" : "demo@hobita.finance");

      const newUser: PollarUser = {
        walletAddress: seed,
        email: mockEmail,
        provider,
      };

      localStorage.setItem(STORAGE_KEY, JSON.stringify(newUser));
      setUser(newUser);
      setWallet(new PublicKey(seed));
      return seed;
    },
    [],
  );

  const logout = useCallback(async () => {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
    setWallet(null);
  }, []);

  const openTxHistoryModal = useCallback(() => {
    setShowHistory(true);
  }, []);

  const runTx = useCallback(
    async (tx: Transaction): Promise<string> => {
      if (!wallet) throw new Error("Please log in with Pollar first.");

      const endpoint =
        process.env.NEXT_PUBLIC_RPC_URL || clusterApiUrl("devnet");
      const connection = new Connection(endpoint, "confirmed");

      // In Pollar sponsored test mode, fee payer is sponsored by Pollar backend
      tx.feePayer = wallet;
      const { blockhash } = await connection.getLatestBlockhash("confirmed");
      tx.recentBlockhash = blockhash;

      // Request server to execute or broadcast sponsored transaction
      const response = await fetch("/api/pollar/submit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          wallet: wallet.toBase58(),
          serializedTx: tx.serialize({ requireAllSignatures: false }).toString("base64"),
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

  const value = useMemo(
    () => ({
      apiKey: client.apiKey,
      wallet,
      walletAddress: wallet ? wallet.toBase58() : "",
      isLoggedIn: Boolean(wallet),
      user,
      login,
      logout,
      runTx,
      openTxHistoryModal,
      showHistory,
      setShowHistory,
    }),
    [
      client.apiKey,
      wallet,
      user,
      login,
      logout,
      runTx,
      openTxHistoryModal,
      showHistory,
    ],
  );

  return (
    <PollarContext.Provider value={value}>
      {children}
    </PollarContext.Provider>
  );
}

export function usePollar() {
  const context = useContext(PollarContext);
  if (!context) {
    throw new Error("usePollar must be used within a PollarProvider");
  }
  return context;
}
