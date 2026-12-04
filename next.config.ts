import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";
import path from "path";
import { fileURLToPath } from "url";

const dirname = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // Образ Docker: .next/standalone — сервер і лише потрібні node_modules (Dockerfile)
  output: "standalone",
  images: {
    // Фото товарів віддає Payload з колекції media
    localPatterns: [{ pathname: "/api/media/file/**" }],
  },
  // Payload імпортує TS-файли з розширенням .js (ESM) — вчимо webpack їх знаходити
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      ".cjs": [".cts", ".cjs"],
      ".js": [".ts", ".tsx", ".js", ".jsx"],
      ".mjs": [".mts", ".mjs"],
    };
    return webpackConfig;
  },
  turbopack: {
    root: path.resolve(dirname),
  },
};

export default withPayload(nextConfig, { devBundleServerPackages: false });
