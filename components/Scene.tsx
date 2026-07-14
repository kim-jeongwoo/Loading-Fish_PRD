"use client";

import PixelImage from "@/components/PixelImage";
import type { StageMeta } from "@/types";

/**
 * 통짜 배경(scene.png) 렌더링 — 배경 방식은 solid로 확정.
 * - 배경 전체 1~2px 마우스 패럴랙스 (Game의 rAF가 --mx 갱신)
 * - 수면 밴드에만 은은한 반투명 일렁임
 * - 스테이지1 생동감: 굴뚝 연기 파티클 + 가장자리 갈대 살랑임 (deco 좌표 실측)
 * - 에셋 로드 전/실패 시 팔레트 그라디언트 폴백
 */
export default function Scene({ stage }: { stage: StageMeta }) {
  const sc = stage.scene;
  const deco = stage.deco;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0" style={{ background: stage.backdrop }} />

      <div
        className="absolute inset-0"
        style={{ transform: "translateX(calc(var(--mx, 0) * 2px))" }}
      >
        <PixelImage
          src={sc.src}
          className="h-full w-full"
          fallback={
            <div className="absolute inset-0" style={{ background: stage.palette.sky }}>
              <div
                className="absolute inset-x-0 bottom-0"
                style={{ top: `${sc.waterTop * 100}%`, background: stage.palette.water }}
              />
            </div>
          }
        />

        {/* 수면 일렁임 (은은하게) */}
        <div
          className="anim-water-shimmer absolute inset-x-0"
          style={{
            top: `${sc.waterTop * 100}%`,
            height: `${(sc.waterBottom - sc.waterTop) * 100}%`,
          }}
        />

        {/* 굴뚝 연기 파티클 */}
        {deco?.smoke &&
          [0, 1, 2].map((i) => (
            <div
              key={i}
              className="anim-smoke-rise absolute h-3 w-3 rounded-full bg-white/45"
              style={{
                left: `calc(${deco.smoke!.x * 100}% - 6px)`,
                top: `${deco.smoke!.y * 100}%`,
                animationDelay: `${i * 1.4}s`,
              }}
            />
          ))}

        {/* 갈대 오버레이 (배경에 구워진 갈대와 톤 맞춤) */}
        {deco?.reeds?.map((r, i) => (
          <Reed key={i} x={r.x} h={r.h} flip={r.flip} delay={i * 0.7} />
        ))}
      </div>
    </div>
  );
}

/** 코드로 그린 갈대 한 포기 — 바닥 고정점 기준으로 바람에 살랑인다 */
function Reed({ x, h, flip, delay }: { x: number; h: number; flip?: boolean; delay: number }) {
  return (
    <div
      className="anim-reed-sway absolute bottom-0 origin-bottom"
      style={{
        left: `${x * 100}%`,
        height: h,
        width: 26,
        animationDelay: `${delay}s`,
        transform: flip ? "scaleX(-1)" : undefined,
      }}
    >
      {/* 줄기 3대 */}
      <div className="absolute bottom-0 left-[4px] h-[92%] w-[3px] rounded-t bg-[#3f5a35] [transform:rotate(-4deg)]" />
      <div className="absolute bottom-0 left-[11px] h-full w-[3px] rounded-t bg-[#4a6b42]" />
      <div className="absolute bottom-0 left-[18px] h-[80%] w-[3px] rounded-t bg-[#37502f] [transform:rotate(5deg)]" />
      {/* 부들 이삭 */}
      <div className="absolute left-[8px] top-0 h-[22%] w-[7px] rounded-full bg-[#7a4a2a]" />
      <div className="absolute left-[16px] top-[16%] h-[18%] w-[6px] rounded-full bg-[#6b3f24]" />
    </div>
  );
}
