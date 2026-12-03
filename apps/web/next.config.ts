import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@sapargo/i18n", "@sapargo/shared", "@sapargo/db"],
  reactStrictMode: true,
};

export default nextConfig;
