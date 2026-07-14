"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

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
  const imgRef = useRef<HTMLImageElement>(null);

  // src가 바뀌면 다시 시도. 캐시된 이미지는 onLoad가 발화하지 않을 수 있으므로
  // complete 상태를 직접 확인한다 (SSR 마크업 하이드레이션 직후 케이스 포함).
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete) {
      setStatus(img.naturalWidth > 0 ? "ok" : "error");
    } else {
      setStatus("loading");
    }
  }, [src]);

  return (
    <div className={`relative ${className}`} style={style}>
      {status !== "ok" && fallback}
      {status !== "error" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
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
