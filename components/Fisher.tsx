"use client";

import PixelImage from "@/components/PixelImage";

export type FisherState = "idle" | "bite" | "catch";

/** 화면 렌더 크기(px), 정사각 */
export const FISHER_SIZE = 176;

export interface FisherAnchor {
  /** 캐릭터 몸통 중심 x (캔버스 비율) */
  centerX: number;
  /** 발(의자 다리) 바닥 y */
  feet: number;
  /** 낚싯대 끝 */
  rodTipX: number;
  rodTipY: number;
  /** 머리 위 (느낌표 배치용) */
  headTopY: number;
}

/**
 * 낚시꾼 v2 스프라이트(2048x2048, 마젠타 크로마키 처리본) 앵커.
 * v2는 포즈마다 캐릭터 위치가 달라서 상태별로 정의한다 —
 * Game.tsx가 이 값으로 발 위치를 고정해 포즈 전환 시 점프를 방지한다.
 */
export const FISHER_ANCHORS: Record<FisherState, FisherAnchor> = {
  idle: { centerX: 0.43, feet: 0.82, rodTipX: 0.81, rodTipY: 0.385, headTopY: 0.11 },
  bite: { centerX: 0.33, feet: 0.855, rodTipX: 0.865, rodTipY: 0.32, headTopY: 0.14 },
  catch: { centerX: 0.38, feet: 0.89, rodTipX: 0.785, rodTipY: 0.165, headTopY: 0.15 },
};

/**
 * 낚시꾼 스프라이트. 기본은 오른쪽을 보는 포즈이며,
 * 찌가 왼쪽에 있으면 flip으로 수평 반전한다 (반전축 = 몸통 중심).
 * 스프라이트에 그려진 낚싯줄은 176px로 축소되면 거의 보이지 않으므로
 * 화면상의 낚싯줄은 Game.tsx의 SVG 라인이 담당한다.
 */
export default function Fisher({ state, flip = false }: { state: FisherState; flip?: boolean }) {
  const a = FISHER_ANCHORS[state];
  return (
    <div className={state === "catch" ? "anim-hop" : ""}>
      <div
        style={{
          transform: flip ? "scaleX(-1)" : undefined,
          transformOrigin: `${a.centerX * 100}% 50%`,
        }}
      >
        <PixelImage
          src={`/assets/fisher/${state}.png`}
          alt="낚시꾼"
          fit="contain"
          className="h-44 w-44"
          fallback={<FallbackFisher state={state} />}
        />
      </div>
    </div>
  );
}

/**
 * 폴백 도형 낚시꾼 — idle 앵커(중심 x=76px, 발 y=144px)에 맞춰 배치해
 * 에셋 유무와 무관하게 게임 좌표가 유지되게 한다.
 */
function FallbackFisher({ state }: { state: FisherState }) {
  const rodAngle = state === "catch" ? -70 : state === "bite" ? -18 : -34;
  return (
    <div className="absolute inset-0">
      {/* 모자 */}
      <div className="absolute left-[56px] top-[20px] h-[5px] w-10 bg-[#6d4425]" />
      <div className="absolute left-[62px] top-[12px] h-[9px] w-7 bg-[#845528]" />
      {/* 머리 */}
      <div className="absolute left-[64px] top-[25px] h-6 w-6 bg-[#f2c894]" />
      {/* 몸통 (앉은 자세) */}
      <div className="absolute left-[56px] top-[49px] h-9 w-8 bg-[#e8842c]" />
      {/* 허벅지 + 종아리 */}
      <div className="absolute left-[84px] top-[76px] h-[10px] w-[22px] bg-[#3d5568]" />
      <div className="absolute left-[98px] top-[84px] h-[30px] w-[10px] bg-[#3d5568]" />
      {/* 부츠 */}
      <div className="absolute left-[96px] top-[112px] h-[10px] w-[16px] bg-[#6d4425]" />
      {/* 의자 */}
      <div className="absolute left-[52px] top-[88px] h-[6px] w-[28px] bg-[#845528]" />
      <div className="absolute left-[55px] top-[94px] h-[50px] w-[5px] bg-[#6d4425]" />
      <div className="absolute left-[71px] top-[94px] h-[50px] w-[5px] bg-[#6d4425]" />
      {/* 팔 */}
      <div className="absolute left-[84px] top-[58px] h-[7px] w-5 bg-[#f2c894]" />
      {/* 낚싯대: 손에서 rodTip(142, 68) 방향으로 */}
      <div
        className="absolute left-[92px] top-[64px] h-[3px] w-[58px] origin-left bg-[#8b5a2b]"
        style={{ transform: `rotate(${rodAngle}deg)` }}
      />
    </div>
  );
}
