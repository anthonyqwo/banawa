import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ['discord.js', '@google/genai'],
};

export default nextConfig;
