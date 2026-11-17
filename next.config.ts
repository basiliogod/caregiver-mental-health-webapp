import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep isolated E2E servers independent of the developer server.
  distDir: process.env.CQC_E2E === "1" ? ".next-e2e" : ".next",
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
