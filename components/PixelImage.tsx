"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

/**
 * 에셋 파일이 아직 없을 수 있는 이미지.
 * - 로드 성공 전/실패 시 fallback 노드를 렌더링한다.
 * - 파일이 나중에 추가되면 (새로고침 시) 자동으로 이미지가 쓰인다.
 */
export default function PixelImage({
  src,
  alt = "",
  className = "",
  style,
  fit = "cover",
  fallback,
}: {
  src: string;
  alt?: string;
  className?: string;
  style?: CSSProperties;
  fit?: "cover" | "contain";
  fallback?: ReactNode;
}) {
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");

  // src가 바뀌면 다시 시도
  useEffect(() => {
    setStatus("loading");
  }, [src]);

  return (
    <div className={`relative ${className}`} style={style}>
      {status !== "ok" && fallback}
      {status !== "error" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          draggable={false}
          onLoad={() => setStatus("ok")}
          onError={() => setStatus("error")}
          className={`pixelated h-full w-full ${
            fit === "cover" ? "object-cover" : "object-contain"
          } ${status === "ok" ? "" : "invisible"}`}
        />
      )}
    </div>
  );
}
