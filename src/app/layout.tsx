import type { Metadata } from "next";
import { Playfair_Display, Cormorant_Garamond, Inter } from "next/font/google";
import ChatWidget from "@/components/chat/ChatWidget";
import "./globals.css";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
  preload: true,
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
  preload: true,
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
  preload: true,
});

export const metadata: Metadata = {
  title: "Norbert Mountain Guide",
  description:
    "Guided by experience. Inspired by nature. IFMGA certified mountain guide leading expeditions across the Alps, Norway and Patagonia.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${cormorant.variable} ${inter.variable}`}
    >
      <body className="antialiased">
        {children}
        {/*
          Mounted here rather than per page: page.tsx and PageShell.tsx each
          render their own Navbar/Footer, so this is the only place that
          covers all ten routes at once.
        */}
        <ChatWidget />
      </body>
    </html>
  );
}
