import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // 매일 Claude 예약 작업이 저장소에 올리는 소식 초안(content/news/*.json)을 서버에서 읽을 수 있게
  outputFileTracingIncludes: { "/api/**/*": ["./content/news/**/*"] },
  experimental: {
    // 입금 사진(폰 사진) 올리기 — 기본 1MB라 늘림
    serverActions: { bodySizeLimit: "10mb" },
  },
};

export default nextConfig;
