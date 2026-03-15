/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  
  // For Next.js 14: externalize packages that use WASM/native modules
  experimental: {
    serverComponentsExternalPackages: ['privacycash', '@lightprotocol/hasher.rs'],
    outputFileTracingIncludes: {
      '/api/privacycash/deposit/route': [
        './vendor/privacycash-sdk/circuit2/**/*',
        './node_modules/privacycash/circuit2/**/*',
        './node_modules/.pnpm/privacycash@*/node_modules/privacycash/circuit2/**/*',
        './node_modules/@lightprotocol/hasher.rs/dist/**/*',
        './node_modules/.pnpm/@lightprotocol+hasher.rs@*/node_modules/@lightprotocol/hasher.rs/dist/**/*',
      ],
      '/api/privacycash/withdraw/route': [
        './vendor/privacycash-sdk/circuit2/**/*',
        './node_modules/privacycash/circuit2/**/*',
        './node_modules/.pnpm/privacycash@*/node_modules/privacycash/circuit2/**/*',
        './node_modules/@lightprotocol/hasher.rs/dist/**/*',
        './node_modules/.pnpm/@lightprotocol+hasher.rs@*/node_modules/@lightprotocol/hasher.rs/dist/**/*',
      ],
      '/api/privacycash/balance/route': [
        './vendor/privacycash-sdk/circuit2/**/*',
        './node_modules/privacycash/circuit2/**/*',
        './node_modules/.pnpm/privacycash@*/node_modules/privacycash/circuit2/**/*',
        './node_modules/@lightprotocol/hasher.rs/dist/**/*',
        './node_modules/.pnpm/@lightprotocol+hasher.rs@*/node_modules/@lightprotocol/hasher.rs/dist/**/*',
      ],
    },
  },
  
  webpack: (config, { isServer }) => {
    // Handle Node.js polyfills for wallet-adapter (client-side only)
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        crypto: false,
      };
    }

    // Handle WASM files for server-side (API routes)
    if (isServer) {
      config.experiments = {
        ...config.experiments,
        asyncWebAssembly: true,
        layers: true,
      };
      
      // Mark privacycash as external - don't bundle it, load at runtime
      // This prevents webpack from trying to resolve it at build time
      config.externals = [
        ...(config.externals || []),
        'privacycash',
        '@lightprotocol/hasher.rs',
      ];
    }

    return config;
  },

  // Allow external images from IPFS gateways
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'ipfs.io',
      },
      {
        protocol: 'https',
        hostname: 'gateway.pinata.cloud',
      },
      {
        protocol: 'https',
        hostname: 'nftstorage.link',
      },
      {
        protocol: 'https',
        hostname: 'placehold.co',
      },
    ],
  },
};

export default nextConfig;
