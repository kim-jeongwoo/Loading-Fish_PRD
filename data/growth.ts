import type { StageId } from "@/types";

/**
 * 개발자 성장 마일스톤 — 스테이지 진행도(해금된 최고 스테이지)가 기준.
 * 스테이지N 해금 = 방 tier N. 값 조정은 이 테이블만 만지면 됨.
 *
 * 에러 연출(errorBursts)은 성장할수록 줄어들되, 인트로 상황별 상한이 있다:
 * 최초 인트로(seenIntro=false)는 최대 3회, 이후 재방문은 최대 2회 —
 * 최종 횟수는 burstsFor()가 min(테이블값, 상한)으로 계산한다.
 */
export interface GrowthTier {
  /** 이 tier가 되기 위한 해금 스테이지 (방 tier와 동일) */
  stage: StageId;
  /** 인트로 방 이미지 (room-tier{n}.png) */
  room: 1 | 2 | 3 | 4 | 5;
  /** 평상시 개발자 포즈: 지침(typing) → 보통(normal) → 행복(happy) */
  devPose: "typing" | "normal" | "happy";
  /** 에러→분노 반복 횟수 기본값 (상한 적용 전) */
  errorBursts: number;
  label: string;
}

export const GROWTH_TIERS: GrowthTier[] = [
  { stage: 1, room: 1, devPose: "typing", errorBursts: 3, label: "야근의 늪" },
  { stage: 2, room: 2, devPose: "typing", errorBursts: 3, label: "감 잡는 중" },
  { stage: 3, room: 3, devPose: "normal", errorBursts: 2, label: "숨통 트임" },
  { stage: 4, room: 4, devPose: "normal", errorBursts: 2, label: "물오른 개발자" },
  { stage: 5, room: 5, devPose: "happy", errorBursts: 1, label: "꿈을 낚는 자" },
];

/** 해금 스테이지 → 성장 tier */
export function growthFor(unlockedStage: StageId): GrowthTier {
  let tier = GROWTH_TIERS[0];
  for (const t of GROWTH_TIERS) {
    if (unlockedStage >= t.stage) tier = t;
  }
  return tier;
}

/** 인트로 에러 연출 횟수 — 최초 방문 최대 3회, 재방문 최대 2회 상한 */
export function burstsFor(tier: GrowthTier, firstVisit: boolean): number {
  return Math.min(tier.errorBursts, firstVisit ? 3 : 2);
}
