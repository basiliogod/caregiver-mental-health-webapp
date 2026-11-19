import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.0.206", "172.20.10.14"],
  // Keep isolated E2E servers independent of the developer server.
  distDir: process.env.CQC_E2E === "1" ? ".next-e2e" : ".next",
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
