export type CardType = "tip" | "bad" | "legend";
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
  /** 한 줄 요약 ("위트있는 격언" 톤 — 수확 툴팁 등에 노출) */
  summary: string;
  /** 상세 해설 (3~5문장) */
  detail: string;
  rarity: Rarity;
}

/**
 * scene.png 위에 얹는 생동감 장식 좌표 (화면 비율, scene 실측 기반).
 * 전부 선택적 — 스테이지마다 어울리는 것만 정의한다. 파티클 수는 배열 길이가 상한.
 */
export interface SceneDeco {
  /** 굴뚝/화산 연기 파티클 시작점 (복수) */
  smokes?: { x: number; y: number }[];
  /** 갈대 오버레이: x 위치, 높이(px), 좌우 반전 */
  reeds?: { x: number; h: number; flip?: boolean }[];
  /** 나룻배 들썩임 — scene의 해당 영역을 복제해 위아래로 살랑 (배 바운딩 박스) */
  boat?: { x: number; y: number; w: number; h: number };
  /** 반딧불이 깜빡임 지점들 */
  fireflies?: { x: number; y: number }[];
  /** 오로라 리본 흐름 영역 (세로 범위) */
  aurora?: { y: number; h: number };
  /** 별 반짝임 지점들 */
  stars?: { x: number; y: number }[];
  /** 글로우 펄스 (모닥불/랜턴/창문/균열): 중심, 반경(px), CSS 색 */
  glows?: { x: number; y: number; r: number; color: string }[];
  /** 용암 불씨 상승 시작점들 */
  embers?: { x: number; y: number }[];
  /** 유성 (가끔 지나감) */
  meteor?: boolean;
  /** 달 은은한 글로우: 중심, 반경(px) */
  moon?: { x: number; y: number; r: number };
  /** 구름/수면 반짝이 드리프트 지점들 */
  sparkles?: { x: number; y: number }[];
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
  /** 꿈(낚시터) 방문 누적 횟수 — 방 tier 게이팅에 사용 (방 tier = min(unlocked, dreamVisits)) */
  dreamVisits: number;
}

export interface Settings {
  bgmVolume: number; // 0..1
  sfxVolume: number; // 0..1
  sensitivity: number; // lerp 계수 0.03..0.3
}

/** 탈것 — 스테이지N 클리어(카드 8종) 시 탈것N 확정 획득. ride{N}.png */
export interface RidesState {
  owned: StageId[];
  /** 현재 탑승 중인 탈것 (null = 맨몸 낚시꾼) */
  riding: StageId | null;
}

/** 꿈 세션 상태 — 새로고침 복원용 */
export interface SessionState {
  /** true면 꿈속(낚시 중) — 로드 시 인트로를 건너뛰고 게임으로 복원 */
  inDream: boolean;
  stage: StageId;
  /** 이번 꿈에서 낚은 카드 id 목록 (중복 허용 — 수확 요약/깨기 카운트) */
  catches: string[];
}

/** 인트로/튜토리얼 1회성 플래그 + 방 복귀 연출 상태 */
export interface Flags {
  seenIntro: boolean;
  seenTutorial: boolean;
  /** 낚았지만 아직 방 전시 연출(반짝+토스트)을 못 본 전설 카드 id들 */
  unseenLegends: string[];
  /** 마지막으로 방에서 보여준 개발자 포즈 — 단계 전환 연출 중복 발화 방지 ("" = 미기록) */
  lastDevPose: "" | "typing" | "normal" | "happy";
}

export type Phase = "idle" | "waiting" | "bite" | "catch" | "popup" | "cooldown";
