import type { Metadata, Viewport } from "next";
import "./globals.css";
import "@solana/wallet-adapter-react-ui/styles.css";
import { WalletProvider } from "@/components/WalletProvider";

export const metadata: Metadata = {
  title: "Hobita — your savings circle, held by code",
  description:
    "A rotating savings circle on Solana. Ajo, chama, tanda, susu — one app, one shared pot, no collector holding the cash.",
  applicationName: "Hobita",
};

export const viewport: Viewport = {
  themeColor: "#F7F1E7",
  width: "device-width",
  initialScale: 1,
};

import { PollarProvider } from "@/lib/pollar";

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <PollarProvider
          client={{
            apiKey:
              process.env.NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY ||
              "pub_testnet_3d1cea4eb4236ec13ad12c4bd4b0fe3c",
          }}
        >
          <WalletProvider>{children}</WalletProvider>
        </PollarProvider>
      </body>
    </html>
  );
}
