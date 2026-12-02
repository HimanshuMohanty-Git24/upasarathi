import type { NextConfig } from "next";

// STATIC_EXPORT=1 (npm run build:static): the Cloudflare Pages build. Every page, share image and data file becomes a
// plain file in out/, so page views cost nothing and have no request cap. The two BYOK relay routes are then served
// by functions/api/ (Cloudflare Pages Functions) instead, and the redirect and cache headers by public/_redirects and
// public/_headers. Without it (npm run dev, next build && next start) this is an ordinary Next.js server, where
// src/app/api/**/route.server.ts are routes ("server.ts" is a page extension only here).
const STATIC = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = STATIC
  ? // the long texts' pages share the build with 1,706 share images, so give a page more than the default 60 s
    { reactStrictMode: true, output: "export", staticPageGenerationTimeout: 300 }
  : {
      reactStrictMode: true,
      pageExtensions: ["tsx", "ts", "server.ts"],
      async redirects() {
        return [{ source: "/explore", destination: "/map", permanent: true }];
      },
      async headers() {
        return [
          { source: "/data/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" }] },
        ];
      },
    };

export default nextConfig;
