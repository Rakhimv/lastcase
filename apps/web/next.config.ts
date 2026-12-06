import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // для Docker: самодостаточная сборка server.js + нужные node_modules
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  transpilePackages: ["@lastcase/shared"],
  // кейсы лежат вне apps/web — кладём их в серверную сборку
  outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
  outputFileTracingIncludes: { "/**": ["../../cases/**/*"] },
  images: { qualities: [75, 90] },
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
