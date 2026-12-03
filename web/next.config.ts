import type { NextConfig } from "next";

// Không bật cacheComponents / partialPrefetching (mặc định của create-next-app 16.5):
// @ant-design/nextjs-registry 1.3.0 gọi Math.random() khi prerender → `next build` lỗi.
// Tắt agentRules / agentUpgrade: không để `next dev` tự sinh web/AGENTS.md
// (quy tắc dự án nằm ở AGENTS.md gốc).
const nextConfig: NextConfig = {
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
