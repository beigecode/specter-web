/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  
  experimental: {
    outputFileTracingIncludes: {
      '/api/privacycash/deposit/route': [
        './vendor/privacycash-sdk/dist/**/*',
        './vendor/privacycash-sdk/circuit2/**/*',
        './vendor/lightprotocol-hasher/**/*',
        './vendor/privacycash-sdk/package.json',
        './node_modules/privacycash/circuit2/**/*',
        './node_modules/.pnpm/privacycash@*/node_modules/privacycash/circuit2/**/*',
        './node_modules/@lightprotocol/hasher.rs/**/*',
        './node_modules/.pnpm/@lightprotocol+hasher.rs@*/node_modules/@lightprotocol/hasher.rs/**/*',
      ],
      '/api/privacycash/withdraw/route': [
        './vendor/privacycash-sdk/dist/**/*',
        './vendor/privacycash-sdk/circuit2/**/*',
        './vendor/lightprotocol-hasher/**/*',
        './vendor/privacycash-sdk/package.json',
        './node_modules/privacycash/circuit2/**/*',
        './node_modules/.pnpm/privacycash@*/node_modules/privacycash/circuit2/**/*',
        './node_modules/@lightprotocol/hasher.rs/**/*',
        './node_modules/.pnpm/@lightprotocol+hasher.rs@*/node_modules/@lightprotocol/hasher.rs/**/*',
      ],
      '/api/privacycash/balance/route': [
        './vendor/privacycash-sdk/dist/**/*',
        './vendor/privacycash-sdk/circuit2/**/*',
        './vendor/lightprotocol-hasher/**/*',
        './vendor/privacycash-sdk/package.json',
        './node_modules/privacycash/circuit2/**/*',
        './node_modules/.pnpm/privacycash@*/node_modules/privacycash/circuit2/**/*',
        './node_modules/@lightprotocol/hasher.rs/**/*',
        './node_modules/.pnpm/@lightprotocol+hasher.rs@*/node_modules/@lightprotocol/hasher.rs/**/*',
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
