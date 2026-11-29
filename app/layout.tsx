import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Sora } from "next/font/google";
import "./globals.css";
import "@pollar/react/styles.css";
import "@solana/wallet-adapter-react-ui/styles.css";
import { WalletProvider } from "@/components/WalletProvider";
import { PollarProvider } from "@/lib/pollar";

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  weight: ["500", "600", "700"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Hobita — Save together. Subscribe without card wahala.",
  description:
    "Hobita turns your ajo, esusu, chama or tanda into a savings circle a smart contract protects — and pays your Spotify, Netflix and ChatGPT subscriptions from one wallet you control.",
  applicationName: "Hobita",
};

export const viewport: Viewport = {
  themeColor: "#FFF9EF",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${sora.variable} ${jakarta.variable}`}>
      <body className="font-[family-name:var(--font-jakarta),ui-sans-serif,system-ui,sans-serif]">
        <WalletProvider>
          <PollarProvider
            client={{
              apiKey:
                process.env.NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY ||
                "pub_testnet_3d1cea4eb4236ec13ad12c4bd4b0fe3c",
            }}
          >
            {children}
          </PollarProvider>
        </WalletProvider>
      </body>
    </html>
  );
}
