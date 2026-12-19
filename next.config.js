const createNextIntlPlugin = require("next-intl/plugin");

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  productionBrowserSourceMaps: true,
  // This repository keeps its agent instructions in CLAUDE.md
  agentRules: false,
  experimental: { agentUpgrade: false },
  images: {
    // Serve the files as they are: the optimizer is metered by the host, and
    // uploads are already resized
    unoptimized: true,
  },
};

module.exports = withNextIntl(nextConfig);
