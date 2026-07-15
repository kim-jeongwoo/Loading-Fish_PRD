"use client";

import PixelImage from "@/components/PixelImage";
import type { StageId } from "@/types";

export type FisherState = "idle" | "bite" | "catch";

/** 화면 렌더 크기(px), 정사각 */
export const FISHER_SIZE = 106;

export interface FisherAnchor {
  /** 캐릭터(또는 탈것) 몸통 중심 x — 좌우 반전축 (캔버스 비율) */
  centerX: number;
  /** 바닥(발/탈것 하단) y */
  feet: number;
  /** 낚싯대 끝 */
  rodTipX: number;
  rodTipY: number;
  /** 머리 위 (느낌표 배치용) */
  headTopY: number;
}

/**
 * 낚시꾼 3포즈 스프라이트(2048², 크로마키+낚싯줄 제거본) 앵커.
 * 포즈마다 캐릭터 위치가 달라서 상태별로 정의 — Game.tsx가 이 값으로 발 위치를
 * 고정해 포즈 전환 시 점프를 방지한다. 미세조정은 보정 모드(?calibrate=1)로.
 */
export const FISHER_ANCHORS: Record<FisherState, FisherAnchor> = {
  idle: { centerX: 0.43, feet: 0.82, rodTipX: 0.81, rodTipY: 0.385, headTopY: 0.11 },
  bite: { centerX: 0.33, feet: 0.855, rodTipX: 0.865, rodTipY: 0.32, headTopY: 0.14 },
  catch: { centerX: 0.38, feet: 0.89, rodTipX: 0.785, rodTipY: 0.165, headTopY: 0.15 },
};

/**
 * 탈것(낚시꾼+탈것 통합 스프라이트 ride{N}.png) 앵커 — 탈것은 포즈 1장이라
 * 상태와 무관하게 이 값을 쓴다. 초기값은 실측 — 보정 모드(?calibrate=1)로 미세조정.
 */
export const RIDE_ANCHORS: Record<StageId, FisherAnchor> = {
  1: { centerX: 0.42, feet: 0.85, rodTipX: 0.83, rodTipY: 0.41, headTopY: 0.13 },
  2: { centerX: 0.45, feet: 0.805, rodTipX: 0.82, rodTipY: 0.37, headTopY: 0.115 },
  3: { centerX: 0.42, feet: 0.91, rodTipX: 0.84, rodTipY: 0.4, headTopY: 0.15 },
  4: { centerX: 0.47, feet: 0.925, rodTipX: 0.81, rodTipY: 0.375, headTopY: 0.115 },
  5: { centerX: 0.43, feet: 0.89, rodTipX: 0.836, rodTipY: 0.38, headTopY: 0.135 },
};

/** 탈것 메타 — 선착장/획득 연출 문구 */
export const RIDE_INFO: Record<StageId, { name: string; desc: string }> = {
  1: { name: "연잎 방석", desc: "숲속 호수가 인정한 개발자에게 주어지는 천연 방석. 은은한 풀내음은 덤." },
  2: { name: "노을 나룻배", desc: "습지의 노을을 등지고 흔들리는 1인용 목선. 랜턴은 야간 커밋용." },
  3: { name: "모닥불 유빙", desc: "설원의 얼음 조각. 모닥불 완비 — 발은 시려도 마음은 따뜻하다." },
  4: { name: "용암거북", desc: "용암에서도 태연한 장수 거북. 등껍질 온돌이 일품이다." },
  5: { name: "꿈결 구름", desc: "가장 높은 곳의 낚시터가 보낸 구름. 반짝이는 별가루가 흩날린다." },
};

export const FISHER_STATES: FisherState[] = ["idle", "bite", "catch"];
export const RIDE_IDS: StageId[] = [1, 2, 3, 4, 5];

export function rideSrc(id: StageId): string {
  return `/assets/fisher/ride${id}.png`;
}

/** 현재 상태의 렌더 기준 앵커 — 탑승 중이면 탈것 앵커 */
export function anchorsFor(state: FisherState, ride: StageId | null): FisherAnchor {
  return ride ? RIDE_ANCHORS[ride] : FISHER_ANCHORS[state];
}

/**
 * 낚시꾼 스프라이트. 기본은 오른쪽을 보는 포즈이며,
 * 바늘(캐스팅 지점)이 왼쪽이면 flip으로 수평 반전한다 (반전축 = 몸통 중심).
 * - 맨몸: 세 포즈 <img>를 전부 항상 마운트해두고 visibility만 토글
 *   (전환 프레임 폴백 번쩍임 구조적 차단 — 이 구조를 깨지 말 것).
 * - 탑승 중: ride 스프라이트 1장 — 입질 시 통통 바운스, 낚는 순간 위로 젖히는 틸트.
 */
export default function Fisher({
  state,
  flip = false,
  ride = null,
  size = FISHER_SIZE,
}: {
  state: FisherState;
  flip?: boolean;
  ride?: StageId | null;
  size?: number;
}) {
  const a = anchorsFor(state, ride);
  const rideMotion =
    state === "bite" ? "anim-ride-bounce" : state === "catch" ? "anim-ride-tilt" : "";
  return (
    <div className={!ride && state === "catch" ? "anim-hop" : ""}>
      <div
        className="relative"
        style={{
          width: size,
          height: size,
          transform: flip ? "scaleX(-1)" : undefined,
          transformOrigin: `${a.centerX * 100}% 50%`,
        }}
      >
        {/* 맨몸 3포즈 — 탑승 중에도 마운트 유지(하차 시 폴백 번쩍임 방지), visibility만 토글 */}
        {FISHER_STATES.map((s) => (
          <div
            key={s}
            className="absolute inset-0"
            style={{ visibility: !ride && s === state ? "visible" : "hidden" }}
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
        {/* 탈것 (탑승 중일 때만 표시 — 모션은 래퍼 클래스로) */}
        {ride && (
          <div className={`absolute inset-0 ${rideMotion}`} style={{ transformOrigin: "50% 80%" }}>
            <PixelImage
              src={rideSrc(ride)}
              alt={RIDE_INFO[ride].name}
              fit="contain"
              className="h-full w-full"
              fallback={<FallbackFisher state={state} size={size} />}
            />
          </div>
        )}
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
