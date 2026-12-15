import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 성경 본문 파일: 폰에 일주일 저장 (회원 전용 번역본이 있어 공유 캐시는 X)
  async headers() {
    return [{ source: "/bible/:path*", headers: [{ key: "Cache-Control", value: "private, max-age=604800" }] }];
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
