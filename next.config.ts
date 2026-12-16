import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 성경 본문 파일: 폰에 일주일 저장 (회원 전용 번역본이 있어 공유 캐시는 X)
  async headers() {
    return [
      { source: "/bible/:path*", headers: [{ key: "Cache-Control", value: "private, max-age=604800" }] },
      // 알림 서비스 워커는 늘 새로 받게
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }, { key: "Service-Worker-Allowed", value: "/" }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
