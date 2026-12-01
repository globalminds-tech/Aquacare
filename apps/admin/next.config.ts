import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

const rootEnvPath = path.resolve(process.cwd(), "../../.env");
if (fs.existsSync(rootEnvPath) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(rootEnvPath);
}

const nextConfig: NextConfig = {
  transpilePackages: ["@aquacare/ui", "@aquacare/db", "@aquacare/storage"],
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    proxyClientMaxBodySize: "55mb",
  },
  allowedDevOrigins: [
    "192.168.1.4",
    "192.168.1.4:3000",
    "192.168.1.4:3001",
    "192.168.1.4:3002",
    "localhost:3000",
    "localhost:3001",
    "localhost:3002",
  ],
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
