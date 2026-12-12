import { createMDX } from "fumadocs-mdx/next";

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  // There are separate roots for the public site and the legacy locales.
  experimental: { globalNotFound: true },
  outputFileTracingRoot: import.meta.dirname,
  turbopack: { root: import.meta.dirname },
  trailingSlash: true,
  images: {
    unoptimized: true
  },
  reactStrictMode: true
};

const withMDX = createMDX();

export default withMDX(nextConfig);
