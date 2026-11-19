import path from 'node:path';
import { fileURLToPath } from 'node:url';
const nextConfig = {
  devIndicators: false,
  output: 'standalone', outputFileTracingRoot: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  transpilePackages: ['@workshop/core'], poweredByHeader: false,
  async rewrites() { return [{ source: '/api/:path*', destination: `${process.env.API_URL || 'http://127.0.0.1:4101'}/api/:path*` }]; }
};
export default nextConfig;
