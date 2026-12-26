import type { NextConfig } from "next";

// GITHUB_PAGES=true builds a static site for https://<user>.github.io/onlineshopping/.
// Static export has no server, so Cache Components are off and the stylist and cart
// checks run in the browser (see src/lib/client-api.ts). The default build keeps the
// server API routes.
const pages = process.env.GITHUB_PAGES === "true";
const basePath = pages ? (process.env.PAGES_BASE_PATH ?? "/onlineshopping") : "";

const turbopack: NextConfig["turbopack"] = {
  rules: {
    "*.css": {
      loaders: ["@tailwindcss/turbopack"],
      as: "*.css",
    },
  },
};

const nextConfig: NextConfig = pages
  ? {
      output: "export",
      basePath,
      trailingSlash: true,
      images: { unoptimized: true },
      env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_STATIC: "1" },
      turbopack,
    }
  : {
      cacheComponents: true,
      partialPrefetching: true,
      turbopack,
    };

export default nextConfig;
