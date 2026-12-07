import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['playwright-core', 'better-sqlite3', '@sparticuz/chromium'],
};

export default nextConfig;
