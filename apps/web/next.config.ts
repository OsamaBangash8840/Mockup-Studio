import type { NextConfig } from 'next';

const API_URL = (process.env.API_URL ?? 'http://localhost:4000').replace(/\/+$/, '');

const nextConfig: NextConfig = {
  transpilePackages: ['@mockup/shared'],
  // Proxy API + locally stored images through Next so the browser only talks to one origin.
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${API_URL}/api/:path*` },
      { source: '/storage/:path*', destination: `${API_URL}/storage/:path*` },
    ];
  },
  experimental: {
    proxyTimeout: 120_000,
  },
};

export default nextConfig;
