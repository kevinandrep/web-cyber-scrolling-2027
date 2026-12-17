import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'" },
      ],
    }];
  },
  allowedDevOrigins: [
    "*.tunnelmole.net",
    "localhost:3000",
    "192.168.0.110:3000",
  ],
  experimental: {
    workerThreads: true,
    webpackBuildWorker: false,
    cpus: 2,
  },
};

export default config;
