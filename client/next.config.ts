import type { NextConfig } from "next";
import { isDev } from "@clientRoot/env";

// Public Strapi origin - the one the browser and the image optimizer can reach.
// Baked in at build time, so it must be passed as a build arg in Docker.
const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";
const strapiOrigin = new URL(STRAPI_URL);

const nextConfig = {
  // The e2e run starts a second client next to `yarn dev` and gives it its own build dir
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // The e2e client hides the dev tools badge - it would end up on the docs screenshots.
  // Compile and runtime errors still show.
  ...(process.env.NEXT_HIDE_DEV_INDICATORS === "true" && { devIndicators: false }),
  output: isDev ? undefined : "standalone",
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: `frame-ancestors 'self' ${STRAPI_URL}`,
          },
        ],
      },
    ];
  },
  images: {
    unoptimized: isDev,
    // The e2e client (CI serves a production build) loads its images from the test Strapi on
    // localhost, which the optimizer refuses by default (SSRF guard) - e2e/playwright.config.ts
    // turns it off there only. Production reaches Strapi through its public host.
    ...(process.env.NEXT_IMAGES_ALLOW_LOCAL_IP === "true" && { dangerouslyAllowLocalIP: true }),
    remotePatterns: [
      {
        protocol: strapiOrigin.protocol.replace(":", "") as "http" | "https",
        hostname: strapiOrigin.hostname,
        port: strapiOrigin.port,
        pathname: "/uploads/**",
      },
      {
        protocol: "https",
        hostname: "i.ytimg.com",
      },
    ],
  },
};

export default nextConfig as NextConfig;
