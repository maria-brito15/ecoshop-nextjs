import type { NextConfig } from "next";
import { securityHeaders } from "./config/security-headers.mjs";

const nextConfig: NextConfig = {
  output: "standalone",
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders() }];
  },
};

export default nextConfig;
