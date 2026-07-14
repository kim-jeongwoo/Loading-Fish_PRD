"use client";

import PixelImage from "@/components/PixelImage";
import type { ItemId } from "@/types";

export type FisherState = "idle" | "bite" | "catch";

/** 화면 렌더 크기(px), 정사각 — 대개편에서 기존 176의 60%로 축소 */
export const FISHER_SIZE = 106;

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
  /** 커스텀 아이템 착용 앵커 (아이템 중심이 놓일 위치) */
  hat: { x: number; y: number };
  glasses: { x: number; y: number };
  scarf: { x: number; y: number };
}

/**
 * 낚시꾼 v2 스프라이트(2048x2048, 마젠타 크로마키 처리본) 앵커.
 * v2는 포즈마다 캐릭터 위치가 달라서 상태별로 정의한다 —
 * Game.tsx가 이 값으로 발 위치를 고정해 포즈 전환 시 점프를 방지하고,
 * 착용 아이템도 이 앵커를 따라 포즈 전환/좌우 반전에 같이 붙어다닌다.
 */
export const FISHER_ANCHORS: Record<FisherState, FisherAnchor> = {
  idle: {
    centerX: 0.43,
    feet: 0.82,
    rodTipX: 0.81,
    rodTipY: 0.385,
    headTopY: 0.11,
    hat: { x: 0.435, y: 0.145 },
    glasses: { x: 0.47, y: 0.25 },
    scarf: { x: 0.43, y: 0.345 },
  },
  bite: {
    centerX: 0.33,
    feet: 0.855,
    rodTipX: 0.865,
    rodTipY: 0.32,
    headTopY: 0.14,
    hat: { x: 0.33, y: 0.18 },
    glasses: { x: 0.37, y: 0.285 },
    scarf: { x: 0.33, y: 0.38 },
  },
  catch: {
    centerX: 0.38,
    feet: 0.89,
    rodTipX: 0.785,
    rodTipY: 0.165,
    headTopY: 0.15,
    hat: { x: 0.38, y: 0.19 },
    glasses: { x: 0.42, y: 0.295 },
    scarf: { x: 0.38, y: 0.39 },
  },
};

/** 아이템별 렌더 크기 (FISHER_SIZE 비율, 이미지 종횡비는 object-contain으로 유지) */
const ITEM_BOX: Record<ItemId, { w: number; h: number }> = {
  hat: { w: 0.56, h: 0.32 },
  glasses: { w: 0.44, h: 0.24 },
  scarf: { w: 0.5, h: 0.4 },
};

/**
 * 낚시꾼 스프라이트. 기본은 오른쪽을 보는 포즈이며,
 * 찌(캐스팅 지점)가 왼쪽이면 flip으로 수평 반전한다 (반전축 = 몸통 중심).
 * worn 아이템은 포즈별 앵커에 오버레이 — flip 컨테이너 안이라 함께 반전된다.
 */
export default function Fisher({
  state,
  flip = false,
  worn = [],
}: {
  state: FisherState;
  flip?: boolean;
  worn?: ItemId[];
}) {
  const a = FISHER_ANCHORS[state];
  return (
    <div className={state === "catch" ? "anim-hop" : ""}>
      <div
        className="relative"
        style={{
          width: FISHER_SIZE,
          height: FISHER_SIZE,
          transform: flip ? "scaleX(-1)" : undefined,
          transformOrigin: `${a.centerX * 100}% 50%`,
        }}
      >
        <PixelImage
          src={`/assets/fisher/${state}.png`}
          alt="낚시꾼"
          fit="contain"
          className="h-full w-full"
          fallback={<FallbackFisher state={state} />}
        />
        {worn.map((item) => {
          const box = ITEM_BOX[item];
          const anchor = a[item];
          return (
            <PixelImage
              key={item}
              src={`/assets/items/${item}.png`}
              alt={item}
              fit="contain"
              className="absolute"
              style={{
                width: box.w * FISHER_SIZE,
                height: box.h * FISHER_SIZE,
                left: anchor.x * FISHER_SIZE - (box.w * FISHER_SIZE) / 2,
                top: anchor.y * FISHER_SIZE - (box.h * FISHER_SIZE) / 2,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

/**
 * 폴백 도형 낚시꾼 — idle 앵커(중심 x=0.43, 발 y=0.82)에 대략 맞춰 배치.
 * (FISHER_SIZE 106 기준 px)
 */
function FallbackFisher({ state }: { state: FisherState }) {
  const rodAngle = state === "catch" ? -70 : state === "bite" ? -18 : -34;
  return (
    <div className="absolute inset-0">
      {/* 모자 */}
      <div className="absolute left-[33px] top-[12px] h-[3px] w-6 bg-[#6d4425]" />
      <div className="absolute left-[37px] top-[7px] h-[6px] w-4 bg-[#845528]" />
      {/* 머리 */}
      <div className="absolute left-[38px] top-[15px] h-4 w-4 bg-[#f2c894]" />
      {/* 몸통 (앉은 자세) */}
      <div className="absolute left-[34px] top-[30px] h-6 w-5 bg-[#e8842c]" />
      {/* 다리 */}
      <div className="absolute left-[50px] top-[46px] h-[6px] w-[14px] bg-[#3d5568]" />
      <div className="absolute left-[59px] top-[50px] h-[18px] w-[6px] bg-[#3d5568]" />
      {/* 의자 */}
      <div className="absolute left-[31px] top-[53px] h-[4px] w-[17px] bg-[#845528]" />
      <div className="absolute left-[33px] top-[57px] h-[30px] w-[3px] bg-[#6d4425]" />
      <div className="absolute left-[43px] top-[57px] h-[30px] w-[3px] bg-[#6d4425]" />
      {/* 낚싯대 */}
      <div
        className="absolute left-[55px] top-[38px] h-[2px] w-[35px] origin-left bg-[#8b5a2b]"
        style={{ transform: `rotate(${rodAngle}deg)` }}
      />
    </div>
  );
}
