import type { NextConfig } from "next";
import path from "node:path";

const day = 86400;
const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  turbopack: { root: path.resolve(".") },
  images: { minimumCacheTTL: day },
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    },
    { source: "/fonts/:file*", headers: [{ key: "Cache-Control", value: `public, max-age=${365 * day}, immutable` }] }, // versioned in the name
    // file names here are not hashed, so they stay replaceable: fresh for a day, then refreshed in the background
    { source: "/:dir(media|brand)/:file*", headers: [{ key: "Cache-Control", value: `public, max-age=${day}, stale-while-revalidate=${30 * day}` }] },
  ],
};

export default config;
