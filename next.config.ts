import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  /*
   * Pinned, not left to the default.
   *
   * With `output: "export"` this decides the shape of the emitted tree: false
   * writes `admin/waivers.html`, true writes `admin/waivers/index.html`. The
   * Fastify backend serves the admin pages by mapping `/admin/waivers` to
   * `<route>.html` (see backend/src/modules/admin/admin.static.ts), so
   * flipping this silently 404s every admin route.
   */
  trailingSlash: false,
  turbopack: {
    /*
     * Pin the project root.
     *
     * Next.js infers the root by walking up for a lockfile, so a stray
     * package-lock.json in any parent directory (a home folder, a OneDrive
     * root) silently moves it above this project. Turbopack resolves modules
     * only within that root, and the first thing to break is next/font: it
     * cannot find its own internal font loader and dev fails with
     * "Can't resolve '@vercel/turbopack-next/internal/font/google/font'".
     *
     * The webpack build is unaffected, so this only ever shows up in `next dev`.
     */
    root: __dirname,
  },
  experimental: {
    // The site has two root layouts (app/(en) and app/(de)), one per language,
    // so Next.js has no single layout to build a 404 from. This flag turns on
    // app/global-not-found.tsx, which supplies the whole document itself.
    globalNotFound: true,
  },
  images: {
    // `output: "export"` emits plain static files, so the /_next/image
    // optimizer endpoint does not exist at runtime. Serve images as-is.
    unoptimized: true,
  },
};

export default nextConfig;
