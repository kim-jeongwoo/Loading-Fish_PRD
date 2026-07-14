"use client";

import PixelImage from "@/components/PixelImage";

export type FisherState = "idle" | "bite" | "catch";

/**
 * 실물 스프라이트(2048x2048, 의자에 앉아 오른쪽으로 낚싯대) 기준 앵커 비율.
 * 캔버스 좌상단 기준 분율 — Game.tsx가 발 위치/낚싯대 끝/머리 위치 계산에 사용.
 */
export const FISHER_SIZE = 176; // 화면 렌더 크기(px), 정사각
export const FISHER_ANCHOR = {
  /** 발(의자 다리) 바닥 y */
  feet: 0.695,
  /** 캐릭터 몸통 중심 x */
  centerX: 0.435,
  /** 낚싯대 끝 (idle 기준) */
  rodTipX: 0.74,
  rodTipY: 0.33,
  /** 머리 위 (느낌표 배치용) */
  headTopY: 0.215,
};

/**
 * 낚시꾼 스프라이트. public/assets/fisher/{idle,bite,catch}.png 이 있으면 사용,
 * 없으면 CSS 도형으로 그린 폴백 낚시꾼을 보여준다.
 * 스프라이트에 낚싯줄이 그려져 있지만 176px로 축소되면 거의 보이지 않으므로
 * 화면상의 낚싯줄은 Game.tsx의 SVG 라인이 담당한다.
 */
export default function Fisher({ state }: { state: FisherState }) {
  return (
    <div className={state === "catch" ? "anim-hop" : ""}>
      <PixelImage
        src={`/assets/fisher/${state}.png`}
        alt="낚시꾼"
        fit="contain"
        className="h-44 w-44"
        fallback={<FallbackFisher state={state} />}
      />
    </div>
  );
}

/**
 * 폴백 도형 낚시꾼 — 실물 스프라이트와 같은 앵커(발 y=122px, 중심 x=76px 부근)에
 * 오도록 배치해 에셋 유무와 무관하게 게임 좌표가 맞게 유지한다.
 */
function FallbackFisher({ state }: { state: FisherState }) {
  const rodAngle = state === "catch" ? -72 : state === "bite" ? -22 : -38;
  return (
    <div className="absolute inset-0">
      {/* 모자 */}
      <div className="absolute left-[60px] top-[52px] h-[4px] w-8 bg-[#6d4425]" />
      <div className="absolute left-[64px] top-[46px] h-[7px] w-6 bg-[#845528]" />
      {/* 머리 */}
      <div className="absolute left-[66px] top-[56px] h-5 w-5 bg-[#f2c894]" />
      {/* 몸통 (앉은 자세) */}
      <div className="absolute left-[60px] top-[76px] h-7 w-[26px] bg-[#2f5d8a]" />
      {/* 허벅지(앞으로) + 종아리 */}
      <div className="absolute left-[80px] top-[94px] h-[8px] w-[18px] bg-[#333a45]" />
      <div className="absolute left-[92px] top-[100px] h-[22px] w-[8px] bg-[#333a45]" />
      {/* 의자 */}
      <div className="absolute left-[58px] top-[103px] h-[5px] w-[22px] bg-[#845528]" />
      <div className="absolute left-[60px] top-[108px] h-[14px] w-[4px] bg-[#6d4425]" />
      <div className="absolute left-[73px] top-[108px] h-[14px] w-[4px] bg-[#6d4425]" />
      {/* 팔 */}
      <div className="absolute left-[84px] top-[82px] h-[6px] w-4 bg-[#f2c894]" />
      {/* 낚싯대: 손에서 rodTip(130,58) 방향으로 */}
      <div
        className="absolute left-[88px] top-[84px] h-[3px] w-[52px] origin-left bg-[#8b5a2b]"
        style={{ transform: `rotate(${rodAngle}deg)` }}
      />
    </div>
  );
}
