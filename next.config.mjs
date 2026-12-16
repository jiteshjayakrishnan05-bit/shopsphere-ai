/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Pin the project root so a stray package-lock.json higher up the disk is ignored.
  turbopack: { root: import.meta.dirname },
  images: {
    // DummyJSON serves all product imagery from this CDN.
    remotePatterns: [{ protocol: "https", hostname: "cdn.dummyjson.com" }],
  },
};
export default nextConfig;
