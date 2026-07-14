import type { StageMeta } from "@/types";

/**
 * 레이어 튜닝 — 크로마키 제거 후 알파 밴드 실측값 기준 (2752x1536 캔버스, 세로 %):
 *   stage1: sky 0-68, bg 36-69, water 42-69, fg(데크) 83-100
 *   stage2: sky 0-51, bg 30-57, water 50-100(바닥까지), fg 78-100
 *   stage3: sky 0-66, bg 33-66, water 45-66, fg 83-100
 * water는 bg 물가선~fg 데크 상단(찌가 뜨는 76~81% 구간 포함)을 덮도록 내린다:
 *   stage1 +19% → 61~88, stage2 0%(원본이 이미 채움), stage3 +21% → 66~87.
 */
const DEFAULT_LAYERS: StageMeta["layers"] = {
  sky: { dy: 0, scale: 1 },
  bg: { dy: 0, scale: 1 },
  water: { dy: 0, scale: 1 },
  fg: { dy: 0, scale: 1 },
};

export const STAGES: StageMeta[] = [
  {
    id: 1,
    name: "숲속 호숫가",
    subtitle: "로그를 읽을 줄 아는 자, 버그를 낚는다",
    assetDir: "/assets/stage1",
    backdrop: "#1d4e64",
    layers: { ...DEFAULT_LAYERS, water: { dy: 19, scale: 1 } },
    // layered 모드: water 레이어(+19% 오프셋)가 화면 61~88%를 덮음 → 실사용 밴드
    waterBand: { top: 0.63, bottom: 0.85 },
    // TEMP: 통짜 배경 비교용. 수면 밴드는 scene.png 실측(호수 55~86%)
    scene: {
      src: "/assets/stage1/scene.png",
      waterTop: 0.55,
      waterBottom: 0.86,
    },
    palette: {
      sky: "linear-gradient(180deg, #8ecae6 0%, #c9ecf7 70%, #e8f6e8 100%)",
      bg: "linear-gradient(180deg, #4f8a5b 0%, #38653f 100%)",
      water: "linear-gradient(180deg, #4a94b8 0%, #1d4e64 100%)",
      fg: "#22402c",
      accent: "#ffd166",
    },
  },
  {
    id: 2,
    name: "노을 갈대 습지",
    subtitle: "AI에게 말 거는 법을 낚는 시간",
    assetDir: "/assets/stage2",
    backdrop: "#6f2f43",
    layers: { ...DEFAULT_LAYERS },
    waterBand: { top: 0.54, bottom: 0.92 }, // 원본 water가 50~100%를 채움

    palette: {
      sky: "linear-gradient(180deg, #f6bd60 0%, #f28c50 45%, #c65a6b 100%)",
      bg: "linear-gradient(180deg, #8a4a58 0%, #5e2f44 100%)",
      water: "linear-gradient(180deg, #d97b52 0%, #6f2f43 100%)",
      fg: "#3f1f30",
      accent: "#ffe8c2",
    },
  },
  {
    id: 3,
    name: "밤 설원 빙호",
    subtitle: "좋은 습관은 얼음장 아래에서도 자란다",
    assetDir: "/assets/stage3",
    backdrop: "#10243c",
    layers: { ...DEFAULT_LAYERS, water: { dy: 21, scale: 1 } },
    waterBand: { top: 0.68, bottom: 0.85 }, // water 레이어(+21%)가 66~87%를 덮음
    palette: {
      sky: "linear-gradient(180deg, #0b1030 0%, #1b2a52 70%, #2b3f6b 100%)",
      bg: "linear-gradient(180deg, #9db4cc 0%, #5c7693 100%)",
      water: "linear-gradient(180deg, #2b5075 0%, #10243c 100%)",
      fg: "#dfe9f5",
      accent: "#a8d8ff",
    },
  },
];

export function getStage(id: number): StageMeta {
  return STAGES.find((s) => s.id === id) ?? STAGES[0];
}

/** 스테이지 해금에 필요한 수집 카드 수 */
export const UNLOCK_COUNT = 8;
