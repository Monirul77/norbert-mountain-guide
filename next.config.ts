import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // All imagery is served locally from /public — no remote image hosts.
  turbopack: {
    root: "C:/Users/91880/norbert-mountain-frontend",
  },
};

export default nextConfig;
