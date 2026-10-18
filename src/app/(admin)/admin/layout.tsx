import type { Metadata } from "next";
import "../../globals.css";
import { fontVariables } from "../../fonts";
import AuthGate from "@/components/admin/AuthGate";

/*
 * Root layout for the admin portal — a third one, alongside `app/(en)` and
 * `app/(de)`.
 *
 * It is its own root rather than a branch of either language tree because
 * nothing those trees supply belongs here: no Navbar, no Footer, no chat
 * widget, no language switcher, and no `src/i18n` at all. The portal is
 * English-only; it has one reader.
 *
 * These pages are served by the Fastify backend rather than the static host
 * (see backend/src/modules/admin/admin.static.ts), which is what makes the
 * session cookie first-party. The build step that puts them there is
 * `npm run build:admin`.
 */

export const metadata: Metadata = {
  title: "Admin — Norbert Mountain Guide",
  /*
   * Belt and braces with the `X-Robots-Tag: noindex, nofollow` the backend
   * sets on every response under /admin. A header covers fetches the crawler
   * makes; this covers a page someone saved and re-served.
   */
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={fontVariables}>
      <body className="antialiased">
        {/*
          A convenience, not the access control. Every byte of data comes from
          the gated API; this only decides which of two screens to render.
        */}
        <AuthGate>{children}</AuthGate>
      </body>
    </html>
  );
}
