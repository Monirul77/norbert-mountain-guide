import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  images: {
    // `output: "export"` emits plain static files, so the /_next/image
    // optimizer endpoint does not exist at runtime. Serve images as-is.
    unoptimized: true,
  },
};

export default nextConfig;
