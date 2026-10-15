import type { Metadata } from "next";
import "../globals.css";
import { fontVariables } from "../fonts";
import { getDictionary } from "@/i18n";
import ChatWidget from "@/components/chat/ChatWidget";

/*
 * Root layout for the English pages.
 *
 * The site is a static export, so there is no proxy to detect a language and
 * rewrite the URL. Each language is instead its own route group with its own
 * root layout, which is what lets the exported HTML carry the right
 * `<html lang>` from the very first byte rather than correcting it on the
 * client. See src/i18n/config.ts for how the two trees relate.
 */
const dict = getDictionary("en");

export const metadata: Metadata = {
  title: dict.meta.home.title,
  description: dict.meta.home.description,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={fontVariables}>
      <body className="antialiased">
        {children}
        {/*
          Mounted here rather than per page: the page components and PageShell
          each render their own Navbar/Footer, so this is the only place that
          covers every route in this language tree at once.
        */}
        <ChatWidget locale="en" dict={dict} />
      </body>
    </html>
  );
}
