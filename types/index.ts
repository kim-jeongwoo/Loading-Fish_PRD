export type CardType = "tip" | "bad";
export type Rarity = "common" | "rare";
export type StageId = 1 | 2 | 3;

export interface Card {
  id: string;
  stage: StageId;
  type: CardType;
  /** 어종처럼 위트있는 이름 (예: "로그부터읽어붕어") */
  name: string;
  /** 이미지 에셋이 없는 동안 카드 아트로 쓰는 이모지 */
  emoji: string;
  /** 한 줄 요약 */
  summary: string;
  /** 상세 해설 (3~5문장) */
  detail: string;
  rarity: Rarity;
}

export interface StageMeta {
  id: StageId;
  name: string;
  subtitle: string;
  /** public 기준 에셋 디렉터리 (예: /assets/stage1) */
  assetDir: string;
  /** 에셋 파일이 없을 때 쓰는 폴백 팔레트 (CSS background 값) */
  palette: {
    sky: string;
    bg: string;
    water: string;
    fg: string;
    accent: string;
  };
}

/** 도감 수집 상태: cardId → 기록 */
export type DexState = Record<string, { count: number; firstCaughtAt: number }>;

export interface StageState {
  current: StageId;
  unlocked: StageId;
}

export interface Settings {
  bgmVolume: number; // 0..1
  sfxVolume: number; // 0..1
  sensitivity: number; // lerp 계수 0.03..0.3
}

export type Phase = "idle" | "waiting" | "bite" | "catch" | "popup" | "cooldown";
