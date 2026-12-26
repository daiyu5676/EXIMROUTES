import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  devIndicators: false,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Dev-only pages (user 12-26): files named `page.dev.tsx` (/spike, /storyboard) are routes on `next dev` only.
// Every other phase (production build, OpenNext/Cloudflare) skips them, so those URLs are a real 404 in production.
const DEFAULT_EXTS = ["tsx", "ts", "jsx", "js"];

export default function config(phase: string): NextConfig {
  return {
    ...nextConfig,
    pageExtensions: phase === PHASE_DEVELOPMENT_SERVER ? ["dev.tsx", ...DEFAULT_EXTS] : DEFAULT_EXTS,
  };
}
