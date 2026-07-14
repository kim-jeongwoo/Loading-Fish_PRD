export type CardType = "tip" | "bad";
export type Rarity = "common" | "rare";
export type StageId = 1 | 2 | 3 | 4 | 5;

export interface Card {
  id: string;
  stage: StageId;
  type: CardType;
  /** 어종처럼 위트있는 이름 (예: "로그부터읽어붕어") */
  name: string;
  /** 물고기 이미지가 없을 때 카드 아트로 쓰는 이모지 */
  emoji: string;
  /**
   * 물고기 스프라이트 매핑 (assets/stage{n}/fish/{fishId}.png).
   * cards.ts 하단에서 자동 부여: 꿀팁 8종→fish1~4 x2, 나쁜습관 4종→fish5~6 x2.
   * 스테이지2·3은 이미지가 아직 없어 이모지 폴백으로 렌더된다.
   */
  fishId?: string;
  /** 한 줄 요약 */
  summary: string;
  /** 상세 해설 (3~5문장) */
  detail: string;
  rarity: Rarity;
}

/** 스테이지1 scene.png 위에 얹는 코드 그림 장식 좌표 (이미지 비율) */
export interface SceneDeco {
  /** 굴뚝 연기 파티클 시작점 */
  smoke?: { x: number; y: number };
  /** 갈대 오버레이: x 위치, 높이(px), 좌우 반전 */
  reeds?: { x: number; h: number; flip?: boolean }[];
}

export interface StageMeta {
  id: StageId;
  name: string;
  subtitle: string;
  /** public 기준 에셋 디렉터리 (예: /assets/stage1) — 물고기 경로 등에 사용 */
  assetDir: string;
  /** scene.png 로드 전/실패 시 바닥색 */
  backdrop: string;
  /** 통짜 배경 (확정 렌더 방식) + 수면 밴드 실측치 (이미지 높이 비율) */
  scene: {
    src: string;
    waterTop: number;
    waterBottom: number;
  };
  /** 배경 생동감 장식 (스테이지1만, 2~5는 TODO) */
  deco?: SceneDeco;
  /** 에셋 로드 실패 시 폴백 팔레트 */
  palette: {
    sky: string;
    water: string;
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

/** 커스텀 아이템 (꾸미기) */
export type ItemId = "hat" | "glasses" | "scarf";

export interface ItemsState {
  owned: ItemId[];
  worn: ItemId[];
}

/** 인트로/튜토리얼 1회성 플래그 */
export interface Flags {
  seenIntro: boolean;
  seenTutorial: boolean;
}

export type Phase = "idle" | "waiting" | "bite" | "catch" | "popup" | "cooldown";
