import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ['*.lvh.me'],

  // Skip type-checking during build — run tsc separately
  typescript: { ignoreBuildErrors: true },

  // Tree-shake heavy icon/component libraries so only used exports are bundled
  experimental: {
    optimizePackageImports: ['lucide-react', 'sonner', '@base-ui/react'],
  },

  // Minimal self-contained output for production server deployments
  output: 'standalone',
};

export default nextConfig;
