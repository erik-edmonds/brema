import type { NextConfig } from "next";

// A static export: the page is one HTML file plus assets, no server at request
// time. Cache Components and Partial Prefetching are not supported with
// `output: "export"` (see node_modules/next/dist/docs/app/guides/static-exports.md).
const nextConfig: NextConfig = {
  output: "export",
  reactCompiler: true,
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
