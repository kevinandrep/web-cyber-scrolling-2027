import type { NextConfig } from "next";

const config: NextConfig = {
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
