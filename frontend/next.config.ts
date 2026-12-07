import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  distDir: process.env.HOROLOGY_BUILD_DIR || ".next",
  images: { remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }] },
  async rewrites() {
    // On Vercel, top-level vercel.json rewrites route /api/* directly to the backend service.
    if (process.env.VERCEL) return [];
    const backendUrl = process.env.BACKEND_URL || "http://localhost:4000";
    return [
      {
        source: "/api/:path*",
        destination: `${backendUrl}/api/:path*`,
      },
    ];
  },
};

export default config;
