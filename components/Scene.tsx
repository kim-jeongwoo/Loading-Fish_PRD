"use client";

import PixelImage from "@/components/PixelImage";
import type { StageMeta } from "@/types";

/**
 * 통짜 배경(scene.png) 렌더링 + 스테이지별 생동감 이펙트.
 * - 배경 전체 1~2px 마우스 패럴랙스 (Game의 rAF가 --mx 갱신)
 * - 수면 밴드에만 은은한 반투명 일렁임
 * - 생동감 요소는 전부 data/stages.ts의 deco 좌표 상수 기반 (배열 길이 = 파티클 상한):
 *   연기/갈대(1), 나룻배 들썩임·반딧불이(2), 오로라·별·글로우(3),
 *   불씨·균열 글로우(4), 달·유성·반짝이(5)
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

        {/* 오로라 리본 (밤하늘 은은한 흐름) */}
        {deco?.aurora && (
          <div
            className="absolute inset-x-0 overflow-hidden"
            style={{ top: `${deco.aurora.y * 100}%`, height: `${deco.aurora.h * 100}%` }}
          >
            <div className="anim-aurora absolute -inset-x-1/4 inset-y-0 opacity-40 blur-md" />
            <div
              className="anim-aurora absolute -inset-x-1/4 inset-y-0 opacity-25 blur-lg"
              style={{ animationDelay: "-9s", animationDuration: "26s" }}
            />
          </div>
        )}

        {/* 달 글로우 */}
        {deco?.moon && (
          <div
            className="anim-glow-pulse absolute rounded-full"
            style={{
              left: deco.moon.x * 100 + "%",
              top: deco.moon.y * 100 + "%",
              width: deco.moon.r * 2,
              height: deco.moon.r * 2,
              transform: "translate(-50%, -50%)",
              background:
                "radial-gradient(circle, rgba(255,240,190,0.35) 0%, rgba(255,240,190,0.12) 55%, transparent 75%)",
              animationDuration: "5.5s",
            }}
          />
        )}

        {/* 유성 (가끔 지나감) */}
        {deco?.meteor && <div className="anim-meteor absolute h-[2px] w-24" />}

        {/* 수면 일렁임 (은은하게) */}
        <div
          className="anim-water-shimmer absolute inset-x-0"
          style={{
            top: `${sc.waterTop * 100}%`,
            height: `${(sc.waterBottom - sc.waterTop) * 100}%`,
          }}
        />

        {/* 나룻배 들썩임 — scene의 배 영역을 복제해 위아래로 살랑 (원본 위에 겹침) */}
        {deco?.boat && (
          <div
            className="anim-boat-bob absolute overflow-hidden"
            style={{
              left: `${deco.boat.x * 100}%`,
              top: `${deco.boat.y * 100}%`,
              width: `${deco.boat.w * 100}%`,
              height: `${deco.boat.h * 100}%`,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={sc.src}
              alt=""
              draggable={false}
              className="pixelated absolute max-w-none object-cover"
              style={{
                width: "100vw",
                height: "100vh",
                left: `calc(${deco.boat.x} * -100vw)`,
                top: `calc(${deco.boat.y} * -100vh)`,
              }}
            />
          </div>
        )}

        {/* 별 반짝임 */}
        {deco?.stars?.map((s, i) => (
          <div
            key={`star-${i}`}
            className="anim-twinkle absolute h-1 w-1 rounded-full bg-[#fff8dc]"
            style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, animationDelay: `${i * 0.55}s` }}
          />
        ))}

        {/* 반딧불이 */}
        {deco?.fireflies?.map((f, i) => (
          <div
            key={`ff-${i}`}
            className="anim-firefly absolute h-1.5 w-1.5 rounded-full bg-[#ffe9a0]"
            style={{
              left: `${f.x * 100}%`,
              top: `${f.y * 100}%`,
              boxShadow: "0 0 6px 2px rgba(255,233,160,0.6)",
              animationDelay: `${i * 1.1}s`,
            }}
          />
        ))}

        {/* 글로우 펄스 (모닥불/랜턴/창문/균열) */}
        {deco?.glows?.map((g, i) => (
          <div
            key={`glow-${i}`}
            className="anim-glow-pulse absolute rounded-full"
            style={{
              left: `${g.x * 100}%`,
              top: `${g.y * 100}%`,
              width: g.r * 2,
              height: g.r * 2,
              transform: "translate(-50%, -50%)",
              background: `radial-gradient(circle, ${g.color} 0%, transparent 70%)`,
              animationDelay: `${i * 0.8}s`,
            }}
          />
        ))}

        {/* 용암 불씨 상승 */}
        {deco?.embers?.map((e, i) => (
          <div
            key={`ember-${i}`}
            className="anim-ember-rise absolute h-1 w-1 rounded-full bg-[#ffb35c]"
            style={{
              left: `${e.x * 100}%`,
              top: `${e.y * 100}%`,
              boxShadow: "0 0 4px 1px rgba(255,140,40,0.7)",
              animationDelay: `${i * 0.9}s`,
            }}
          />
        ))}

        {/* 구름/수면 반짝이 드리프트 */}
        {deco?.sparkles?.map((s, i) => (
          <div
            key={`sp-${i}`}
            className="anim-sparkle-drift absolute h-1 w-1 rounded-full bg-white/85"
            style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, animationDelay: `${i * 1.3}s` }}
          />
        ))}

        {/* 굴뚝/화산 연기 파티클 */}
        {deco?.smokes?.map((sm, si) =>
          [0, 1, 2].map((i) => (
            <div
              key={`smoke-${si}-${i}`}
              className="anim-smoke-rise absolute h-3 w-3 rounded-full bg-white/45"
              style={{
                left: `calc(${sm.x * 100}% - 6px)`,
                top: `${sm.y * 100}%`,
                animationDelay: `${si * 0.8 + i * 1.4}s`,
              }}
            />
          ))
        )}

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
