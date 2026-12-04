import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 배포할 때마다 JS 파일 이름이 바뀌므로, 페이지 HTML 은 CDN에 오래 두지 않아요 (오래된 HTML → 없는 JS 파일 → 화면 깨짐 방지)
  async headers() {
    return [
      {
        source: "/((?!_next/static|_next/image|api/).*)",
        headers: [{ key: "Cache-Control", value: "public, max-age=0, s-maxage=300, must-revalidate" }],
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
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
