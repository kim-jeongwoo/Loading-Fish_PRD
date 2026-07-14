"use client";

import PixelImage from "@/components/PixelImage";
import type { ItemId } from "@/types";

export type FisherState = "idle" | "bite" | "catch";

/** 화면 렌더 크기(px), 정사각 — 대개편에서 기존 176의 60%로 축소 */
export const FISHER_SIZE = 106;

/** 착용 아이템 앵커: 아이템 중심이 놓일 위치 + 크기 배율 (보정 모드 ?calibrate=1 로 측정) */
export interface ItemAnchor {
  x: number;
  y: number;
  scale: number;
}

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
  /** 커스텀 아이템 착용 앵커 */
  hat: ItemAnchor;
  glasses: ItemAnchor;
  scarf: ItemAnchor;
}

/**
 * 낚시꾼 스프라이트(2048x2048, 마젠타 크로마키 처리본) 앵커.
 * 포즈마다 캐릭터 위치가 달라서 상태별로 정의한다 —
 * Game.tsx가 이 값으로 발 위치를 고정해 포즈 전환 시 점프를 방지하고,
 * 착용 아이템도 이 앵커를 따라 포즈 전환/좌우 반전에 같이 붙어다닌다.
 * 아이템 x/y/scale 초기값은 실측 기반 — 최종 미세조정은 보정 모드(?calibrate=1)로.
 */
export const FISHER_ANCHORS: Record<FisherState, FisherAnchor> = {
  idle: {
    centerX: 0.43,
    feet: 0.82,
    rodTipX: 0.81,
    rodTipY: 0.385,
    headTopY: 0.11,
    hat: { x: 0.435, y: 0.145, scale: 1 },
    glasses: { x: 0.47, y: 0.25, scale: 1 },
    scarf: { x: 0.43, y: 0.345, scale: 1 },
  },
  bite: {
    centerX: 0.33,
    feet: 0.855,
    rodTipX: 0.865,
    rodTipY: 0.32,
    headTopY: 0.14,
    hat: { x: 0.33, y: 0.18, scale: 1 },
    glasses: { x: 0.37, y: 0.285, scale: 1 },
    scarf: { x: 0.33, y: 0.38, scale: 1 },
  },
  catch: {
    centerX: 0.38,
    feet: 0.89,
    rodTipX: 0.785,
    rodTipY: 0.165,
    headTopY: 0.15,
    hat: { x: 0.38, y: 0.19, scale: 1 },
    glasses: { x: 0.42, y: 0.295, scale: 1 },
    scarf: { x: 0.38, y: 0.39, scale: 1 },
  },
};

export const FISHER_STATES: FisherState[] = ["idle", "bite", "catch"];

/** 아이템별 기본 렌더 크기 (FISHER_SIZE 비율) — 앵커 scale이 여기에 곱해진다 */
export const ITEM_BOX: Record<ItemId, { w: number; h: number }> = {
  hat: { w: 0.56, h: 0.32 },
  glasses: { w: 0.44, h: 0.24 },
  scarf: { w: 0.5, h: 0.4 },
};

/**
 * 낚시꾼 스프라이트. 기본은 오른쪽을 보는 포즈이며,
 * 바늘(캐스팅 지점)이 왼쪽이면 flip으로 수평 반전한다 (반전축 = 몸통 중심).
 * 세 포즈의 <img>를 전부 항상 마운트해두고 visibility만 토글한다 —
 * 전환 시 <img> 리마운트로 인한 폴백 한 프레임 번쩍임을 구조적으로 차단 (버그 1-1).
 * worn 아이템은 포즈별 앵커에 오버레이 — flip 컨테이너 안이라 함께 반전된다.
 */
export default function Fisher({
  state,
  flip = false,
  worn = [],
  size = FISHER_SIZE,
}: {
  state: FisherState;
  flip?: boolean;
  worn?: ItemId[];
  size?: number;
}) {
  const a = FISHER_ANCHORS[state];
  return (
    <div className={state === "catch" ? "anim-hop" : ""}>
      <div
        className="relative"
        style={{
          width: size,
          height: size,
          transform: flip ? "scaleX(-1)" : undefined,
          transformOrigin: `${a.centerX * 100}% 50%`,
        }}
      >
        {FISHER_STATES.map((s) => (
          <div
            key={s}
            className="absolute inset-0"
            style={{ visibility: s === state ? "visible" : "hidden" }}
          >
            <PixelImage
              src={`/assets/fisher/${s}.png`}
              alt="낚시꾼"
              fit="contain"
              className="h-full w-full"
              fallback={<FallbackFisher state={s} size={size} />}
            />
          </div>
        ))}
        {worn.map((item) => {
          const box = ITEM_BOX[item];
          const anchor = a[item];
          const bw = box.w * size * anchor.scale;
          const bh = box.h * size * anchor.scale;
          return (
            <PixelImage
              key={item}
              src={`/assets/items/${item}.png`}
              alt={item}
              fit="contain"
              className="absolute"
              style={{
                width: bw,
                height: bh,
                left: anchor.x * size - bw / 2,
                top: anchor.y * size - bh / 2,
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
 * (기준 106px, size에 비례해 스케일)
 */
function FallbackFisher({ state, size = FISHER_SIZE }: { state: FisherState; size?: number }) {
  const rodAngle = state === "catch" ? -70 : state === "bite" ? -18 : -34;
  const k = size / FISHER_SIZE;
  return (
    <div className="absolute inset-0" style={{ transform: `scale(${k})`, transformOrigin: "0 0" }}>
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
