import type { NextConfig } from "next";

const privateNoStore = [
  { key: "Cache-Control", value: "private, no-store, no-cache, max-age=0, must-revalidate" },
  { key: "Vary", value: "Cookie, Authorization" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
  async headers() {
    return [
      {
        source: "/_next/static/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      { source: "/api/:path*", headers: privateNoStore },
      { source: "/auth/:path*", headers: privateNoStore },
      { source: "/", headers: privateNoStore },
      { source: "/account/:path*", headers: privateNoStore },
      { source: "/assistant/:path*", headers: privateNoStore },
      { source: "/inventory/:path*", headers: privateNoStore },
      { source: "/join/:path*", headers: privateNoStore },
      { source: "/login/:path*", headers: privateNoStore },
      { source: "/preferences/:path*", headers: privateNoStore },
      { source: "/smart-random/:path*", headers: privateNoStore },
      { source: "/workspace/:path*", headers: privateNoStore },
    ];
  },
};

export default nextConfig;
