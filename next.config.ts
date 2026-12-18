import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  cacheComponents: false,
  partialPrefetching: false,
  allowedDevOrigins: [
    "172.19.200.78:3000",
    "172.19.200.78",
    "172.172.13.93:3000",
    "172.172.13.93",
    "172.172.21.45",
    "local-origin.dev",
    "*.local-origin.dev",
    "192.168.1.113:3000",
    "192.168.1.33",
    "172.172.15.99",
    "192.168.1.14",
    "192.168.1.34",
    "localhost",
    "127.0.0.1",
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