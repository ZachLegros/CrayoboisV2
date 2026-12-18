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
    // Every value used by a `quality` prop must be listed
    qualities: [60, 70, 75, 80, 90],
  },
};

module.exports = withNextIntl(nextConfig);
