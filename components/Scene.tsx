"use client";

import PixelImage from "@/components/PixelImage";
import type { StageMeta } from "@/types";

/**
 * 배경 4레이어(sky/bg/water/fg)를 z순서로 겹쳐 렌더링한다.
 * - 각 레이어는 화면 전체 크기 (실제 에셋은 투명 PNG 전제)
 * - 에셋이 없으면 스테이지 팔레트 기반 단색/도형 폴백
 * - 패럴랙스: Game의 rAF 루프가 컨테이너에 --mx (-1..1) CSS 변수를 갱신
 */
export default function Scene({ stage }: { stage: StageMeta }) {
  const p = stage.palette;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* sky */}
      <div
        className="absolute inset-0"
        style={{ transform: "translateX(calc(var(--mx, 0) * -1px))" }}
      >
        <div className="anim-sky-drift h-full w-full">
          <PixelImage
            src={`${stage.assetDir}/sky.png`}
            className="h-full w-full"
            fallback={
              <div className="absolute inset-0" style={{ background: p.sky }}>
                <SkyExtras stageId={stage.id} accent={p.accent} />
              </div>
            }
          />
        </div>
      </div>

      {/* bg (숲/갈대/설원 실루엣) */}
      <div
        className="absolute inset-0"
        style={{ transform: "translateX(calc(var(--mx, 0) * 2px))" }}
      >
        <PixelImage
          src={`${stage.assetDir}/bg.png`}
          className="h-full w-full"
          fallback={
            <div className="absolute inset-x-0" style={{ top: "26%", bottom: "38%" }}>
              <div
                className="h-full w-full"
                style={{
                  background: p.bg,
                  clipPath:
                    "polygon(0 100%, 0 55%, 8% 30%, 16% 52%, 25% 18%, 34% 48%, 43% 25%, 52% 55%, 61% 15%, 70% 45%, 79% 28%, 88% 50%, 96% 22%, 100% 45%, 100% 100%)",
                }}
              />
            </div>
          }
        />
      </div>

      {/* water (미세한 상하 움직임) */}
      <div
        className="absolute inset-0"
        style={{ transform: "translateX(calc(var(--mx, 0) * 3px))" }}
      >
        <div className="anim-water-bob h-full w-full">
          <PixelImage
            src={`${stage.assetDir}/water.png`}
            className="h-full w-full"
            fallback={
              <div
                className="absolute inset-x-0 bottom-0"
                style={{ top: "62%", background: p.water }}
              >
                {/* 물결 하이라이트 */}
                <div
                  className="absolute inset-x-0 top-0 h-[2px] opacity-60"
                  style={{ background: p.accent }}
                />
                <div className="absolute left-[12%] top-[28%] h-[2px] w-16 bg-white/15" />
                <div className="absolute left-[55%] top-[45%] h-[2px] w-24 bg-white/10" />
                <div className="absolute left-[78%] top-[20%] h-[2px] w-12 bg-white/15" />
                <div className="absolute left-[30%] top-[62%] h-[2px] w-20 bg-white/10" />
              </div>
            }
          />
        </div>
      </div>

      {/* fg (물가 앞 풀숲/얼음턱) */}
      <div
        className="absolute inset-0"
        style={{ transform: "translateX(calc(var(--mx, 0) * 3px))" }}
      >
        <PixelImage
          src={`${stage.assetDir}/fg.png`}
          className="h-full w-full"
          fallback={
            <div
              className="absolute inset-x-0 bottom-0 h-[9%]"
              style={{
                background: p.fg,
                clipPath:
                  "polygon(0 100%, 0 40%, 6% 15%, 13% 45%, 21% 10%, 29% 40%, 38% 20%, 47% 50%, 56% 12%, 65% 42%, 74% 18%, 83% 48%, 91% 15%, 100% 38%, 100% 100%)",
              }}
            />
          }
        />
      </div>
    </div>
  );
}

/** 에셋 없는 동안 하늘을 심심하지 않게 하는 스테이지별 장식 */
function SkyExtras({ stageId, accent }: { stageId: number; accent: string }) {
  if (stageId === 1) {
    return (
      <>
        <div
          className="absolute right-[14%] top-[10%] h-14 w-14 rounded-full"
          style={{ background: "#fff3b0", boxShadow: "0 0 40px 14px rgba(255,243,176,0.5)" }}
        />
        <div className="absolute left-[10%] top-[16%] h-4 w-20 rounded-full bg-white/70" />
        <div className="absolute left-[16%] top-[19%] h-4 w-14 rounded-full bg-white/60" />
        <div className="absolute left-[60%] top-[8%] h-4 w-24 rounded-full bg-white/60" />
      </>
    );
  }
  if (stageId === 2) {
    return (
      <>
        <div
          className="absolute left-[42%] top-[34%] h-20 w-20 rounded-full"
          style={{ background: "#ffdd99", boxShadow: "0 0 60px 20px rgba(255,180,100,0.55)" }}
        />
        <div className="absolute left-[8%] top-[12%] h-3 w-24 rounded-full bg-white/20" />
        <div className="absolute right-[12%] top-[20%] h-3 w-16 rounded-full bg-white/15" />
      </>
    );
  }
  return (
    <>
      <div
        className="absolute right-[18%] top-[9%] h-12 w-12 rounded-full"
        style={{ background: "#eef4ff", boxShadow: "0 0 30px 10px rgba(200,220,255,0.35)" }}
      />
      {[
        ["12%", "8%"],
        ["24%", "22%"],
        ["38%", "6%"],
        ["55%", "16%"],
        ["70%", "26%"],
        ["86%", "30%"],
        ["6%", "34%"],
        ["47%", "31%"],
      ].map(([left, top], i) => (
        <div
          key={i}
          className="anim-twinkle absolute h-1 w-1 rounded-full"
          style={{ left, top, background: accent, animationDelay: `${i * 0.4}s` }}
        />
      ))}
    </>
  );
}
