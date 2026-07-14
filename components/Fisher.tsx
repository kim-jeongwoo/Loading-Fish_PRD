"use client";

import PixelImage from "@/components/PixelImage";

export type FisherState = "idle" | "bite" | "catch";

/**
 * 낚시꾼 스프라이트. public/assets/fisher/{idle,bite,catch}.png 이 있으면 사용,
 * 없으면 CSS 도형으로 그린 폴백 낚시꾼을 보여준다.
 */
export default function Fisher({ state }: { state: FisherState }) {
  return (
    <div className={state === "catch" ? "anim-hop" : ""}>
      <PixelImage
        src={`/assets/fisher/${state}.png`}
        alt="낚시꾼"
        fit="contain"
        className="h-16 w-12"
        fallback={<FallbackFisher state={state} />}
      />
    </div>
  );
}

function FallbackFisher({ state }: { state: FisherState }) {
  // 낚싯대 각도: 평소엔 물 쪽으로, catch 땐 번쩍 들어올림
  const rodAngle = state === "catch" ? -72 : state === "bite" ? -30 : -38;
  return (
    <div className="absolute inset-0">
      {/* 모자 */}
      <div className="absolute left-[10px] top-0 h-[3px] w-7 bg-[#6d4425]" />
      <div className="absolute left-[14px] top-[-4px] h-[5px] w-5 bg-[#845528]" />
      {/* 머리 */}
      <div className="absolute left-[16px] top-[3px] h-4 w-4 bg-[#f2c894]" />
      {/* 몸통 */}
      <div className="absolute left-[13px] top-[19px] h-6 w-[22px] bg-[#2f5d8a]" />
      {/* 팔 */}
      <div
        className="absolute left-[30px] top-[22px] h-[5px] w-3 bg-[#f2c894]"
        style={{ transform: state === "catch" ? "translateY(-6px)" : undefined }}
      />
      {/* 다리 */}
      <div className="absolute left-[15px] top-[43px] h-4 w-[7px] bg-[#333a45]" />
      <div className="absolute left-[26px] top-[43px] h-4 w-[7px] bg-[#333a45]" />
      {/* 낚싯대 */}
      <div
        className="absolute left-[32px] top-[20px] h-[2px] w-12 origin-left bg-[#8b5a2b]"
        style={{ transform: `rotate(${rodAngle}deg)` }}
      />
    </div>
  );
}
