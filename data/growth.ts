import type { DexState } from "@/types";
import { CARDS } from "@/data/cards";

/**
 * 개발자 성장 마일스톤 — 총 수집 수(꿀팁 기준)로 방/포즈/에러 연출이 결정된다.
 * 값 조정은 이 테이블만 만지면 됨.
 */
export interface GrowthTier {
  /** 이 tier가 되기 위한 최소 꿀팁 수집 수 */
  minTips: number;
  /** 인트로 방 이미지 (room-tier{n}.png) */
  room: 1 | 2;
  /** 평상시 개발자 포즈 (dev-{pose}.png) */
  devPose: "typing" | "happy";
  /** 인트로 시네마틱에서 에러→분노 반복 횟수 (적을수록 성장한 것) */
  errorBursts: number;
  label: string;
}

export const GROWTH_TIERS: GrowthTier[] = [
  { minTips: 0, room: 1, devPose: "typing", errorBursts: 3, label: "야근의 늪" },
  { minTips: 6, room: 1, devPose: "happy", errorBursts: 2, label: "감 잡는 중" },
  { minTips: 12, room: 2, devPose: "happy", errorBursts: 1, label: "물오른 개발자" },
];

/** 수집한 꿀팁(distinct) 수 */
export function countTips(dex: DexState): number {
  return CARDS.filter((c) => c.type === "tip" && dex[c.id]).length;
}

export function growthFor(tipCount: number): GrowthTier {
  let tier = GROWTH_TIERS[0];
  for (const t of GROWTH_TIERS) {
    if (tipCount >= t.minTips) tier = t;
  }
  return tier;
}
