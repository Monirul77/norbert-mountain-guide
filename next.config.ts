import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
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
