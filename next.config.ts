import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // drei <Html> labels create their own React roots; strict-mode double mounting
  // makes them log spurious unmount warnings in development.
  reactStrictMode: false,
  cacheComponents: true,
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

export default nextConfig;
