/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@zooni/shared-types"],
  images: {
    remotePatterns: [{ protocol: "http", hostname: "localhost" }],
  },
};
module.exports = nextConfig;
