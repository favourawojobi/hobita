"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { Connection, PublicKey, Transaction, clusterApiUrl } from "@solana/web3.js";
import { useWallet } from "@solana/wallet-adapter-react";

export type PollarUser = {
  walletAddress: string;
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
  openSignInModal: (onSuccess?: () => void) => void;
  login: () => Promise<string>;
  logout: () => Promise<void>;
  runTx: (tx: Transaction) => Promise<string>;
  openTxHistoryModal: () => void;
  showHistory: boolean;
  setShowHistory: (show: boolean) => void;
};

const PollarContext = createContext<PollarContextType | null>(null);

export function PollarProvider({
  client,
  children,
}: {
  client: { apiKey: string };
  children: React.ReactNode;
}) {
  const { publicKey, connected, disconnect, wallet: adapterWallet } = useWallet();
  const [showHistory, setShowHistory] = useState(false);

  const walletAddress = publicKey ? publicKey.toBase58() : "";

  const user = useMemo<PollarUser | null>(() => {
    if (!connected || !walletAddress) return null;
    return {
      walletAddress,
      provider: adapterWallet?.adapter?.name || "solana",
    };
  }, [connected, walletAddress, adapterWallet?.adapter?.name]);

  const openSignInModal = useCallback(() => {
    const btn = document.querySelector<HTMLButtonElement>(".wallet-adapter-button-trigger");
    btn?.click();
  }, []);

  const login = useCallback(async () => {
    openSignInModal();
    return walletAddress;
  }, [openSignInModal, walletAddress]);

  const logout = useCallback(async () => {
    await disconnect().catch(() => {});
  }, [disconnect]);

  const openTxHistoryModal = useCallback(() => {
    setShowHistory(true);
  }, []);

  const runTx = useCallback(
    async (tx: Transaction): Promise<string> => {
      if (!publicKey) throw new Error("Connect a Solana wallet first.");

      const endpoint =
        process.env.NEXT_PUBLIC_RPC_URL || clusterApiUrl("devnet");
      const connection = new Connection(endpoint, "confirmed");

      tx.feePayer = publicKey;
      const { blockhash } = await connection.getLatestBlockhash("confirmed");
      tx.recentBlockhash = blockhash;

      const response = await fetch("/api/pollar/submit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          wallet: publicKey.toBase58(),
          serializedTx: tx
            .serialize({ requireAllSignatures: false })
            .toString("base64"),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Sponsored transaction failed");
      }

      const data = await response.json();
      return data.signature;
    },
    [publicKey],
  );

  const value = useMemo<PollarContextType>(
    () => ({
      apiKey: client.apiKey,
      wallet: publicKey ?? null,
      walletAddress,
      isLoggedIn: connected && Boolean(publicKey),
      provisioning: false,
      verified: connected && Boolean(publicKey),
      user,
      openSignInModal,
      login,
      logout,
      runTx,
      openTxHistoryModal,
      showHistory,
      setShowHistory,
    }),
    [
      client.apiKey,
      publicKey,
      walletAddress,
      connected,
      user,
      openSignInModal,
      login,
      logout,
      runTx,
      openTxHistoryModal,
      showHistory,
    ],
  );

  return (
    <PollarContext.Provider value={value}>{children}</PollarContext.Provider>
  );
}

export function usePollar() {
  const context = useContext(PollarContext);
  if (!context) {
    throw new Error("usePollar must be used within a PollarProvider");
  }
  return context;
}
