import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep @google/genai and @tavily/core strictly server-side in API routes.
  serverExternalPackages: ["@google/genai", "@tavily/core"],
};

export default nextConfig;
