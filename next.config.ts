import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 允许局域网设备连接 HMR WebSocket（dev 模式专用）
  allowedDevOrigins: ["192.168.76.184", "192.168.137.1", "localhost"],
  images: {
    qualities: [75, 80, 85, 90],
  },
};

export default nextConfig;
