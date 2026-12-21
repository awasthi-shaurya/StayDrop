import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@staydrop/ui",
    "@staydrop/api-client",
    "@staydrop/config",
    "@staydrop/contracts",
    "@staydrop/i18n",
  ],
};

export default nextConfig;
