/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config, { dev }) => {
    if (dev) {
      // public/ 의 대용량 픽셀아트 PNG(~100MB+)를 파일 워처가 감시하지 않게 한다 —
      // Windows에서 워처 핸들/메모리 압박으로 장시간 구동 시 dev 서버가 죽는 문제 완화 (버그 1-4).
      // public 은 빌드 대상이 아니라 감시할 필요가 없다 (에셋 교체 시 새로고침만 하면 됨).
      config.watchOptions = {
        ...config.watchOptions,
        ignored: ["**/node_modules/**", "**/.git/**", "**/public/**", "**/.next/**"],
      };
    }
    return config;
  },
};

export default nextConfig;
