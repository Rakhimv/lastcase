import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // для Docker: самодостаточная сборка server.js + нужные node_modules
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  transpilePackages: ["@lastcase/shared"],
  // кейсы лежат вне apps/web — кладём их в серверную сборку
  outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
  outputFileTracingIncludes: { "/**": ["../../cases/**/*"] },
  images: { qualities: [75, 90], minimumCacheTTL: 60 * 60 * 24 * 30 },
  // картинки из public/assets меняются редко — пусть браузер не перезапрашивает их на каждом заходе
  async headers() {
    return [
      {
        source: "/assets/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }],
      },
    ];
  },
  // PGlite (dev-песочница) тянет WASM — не бандлим
  serverExternalPackages: ["@electric-sql/pglite"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
