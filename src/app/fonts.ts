import { Playfair_Display, Cormorant_Garamond, Inter } from "next/font/google";

/*
 * Shared by both root layouts (`app/(en)` and `app/(de)`). next/font
 * deduplicates these declarations, so defining them once here means the two
 * language trees load exactly the same font files and CSS variables.
 */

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

/** Every font variable, for the `<html>` element's className. */
export const fontVariables = `${playfair.variable} ${cormorant.variable} ${inter.variable}`;
