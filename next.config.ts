import type { NextConfig } from "next";

// Locus internal network uses SSL inspection — disable cert verification for Node.js fetch
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const nextConfig: NextConfig = {
  serverExternalPackages: ['pdf-parse', 'pdfjs-dist'],
};

export default nextConfig;
