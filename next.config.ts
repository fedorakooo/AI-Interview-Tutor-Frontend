import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A second build or server can run next to the first one with a directory of its own.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
};

export default nextConfig;
