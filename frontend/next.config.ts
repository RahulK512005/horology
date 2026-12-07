import type { NextConfig } from "next";

const backendUrl = process.env.BACKEND_URL || "http://localhost:4000";

const config: NextConfig = {
  poweredByHeader: false,
  distDir: process.env.HOROLOGY_BUILD_DIR || ".next",
  images: { remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }] },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendUrl}/api/:path*`,
      },
    ];
  },
};

export default config;
