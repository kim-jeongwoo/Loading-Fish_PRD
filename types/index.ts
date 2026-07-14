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

export type LayerName = "sky" | "bg" | "water" | "fg";

/** 배경 렌더 모드 — TEMP: 비교 판단이 끝나면 한쪽으로 정리 예정 */
export type BgMode = "layered" | "solid";

/** 실물 에셋에 맞춘 레이어별 미세 조정 (AI 생성 이미지의 투명 영역 편차 보정용) */
export interface LayerTune {
  /** translateY, 레이어 높이 대비 % (양수 = 아래로) */
  dy: number;
  /** 확대 배율 (1 = 원본) */
  scale: number;
}

export interface StageMeta {
  id: StageId;
  name: string;
  subtitle: string;
  /** public 기준 에셋 디렉터리 (예: /assets/stage1) */
  assetDir: string;
  /** 레이어 투명 틈으로 페이지 배경이 비치지 않게 맨 뒤에 까는 색 */
  backdrop: string;
  /** 레이어별 y 오프셋/스케일 */
  layers: Record<LayerName, LayerTune>;
  /** layered 모드 게임플레이용 수면 밴드 (화면 높이 비율) */
  waterBand: { top: number; bottom: number };
  /** 통짜 배경 (TEMP: 배경 비교용, scene.png가 있는 스테이지만) */
  scene?: {
    src: string;
    /** 수면 밴드 (이미지 높이 비율, 실측) */
    waterTop: number;
    waterBottom: number;
  };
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
