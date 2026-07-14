import type { StageMeta } from "@/types";

/**
 * 레이어 튜닝 기준 (stage1 실물 측정, 2752x1536 캔버스 기준):
 * - sky: 위 0%~67%에 콘텐츠, 아래로 페이드 → 오프셋 불필요
 * - bg: 27%~68%에 원경(숲/오두막/호수) → 오프셋 불필요
 * - water: 41.5%~67.7%에 수면 띠 → +19% 내려서 60.5%~86.7%가 되게
 *   (bg의 물가선 아래부터 fg 데크 상단 밑까지 물이 이어지도록)
 * - fg: 81%~100%에 낚시 데크 → 오프셋 불필요
 * 세 스테이지가 같은 프롬프트 템플릿이라 우선 동일 값 적용.
 * 에셋 재생성 후 스테이지별로 시각 확인하며 미세 조정할 것.
 */
const DEFAULT_LAYERS: StageMeta["layers"] = {
  sky: { dy: 0, scale: 1 },
  bg: { dy: 0, scale: 1 },
  water: { dy: 19, scale: 1 },
  fg: { dy: 0, scale: 1 },
};

export const STAGES: StageMeta[] = [
  {
    id: 1,
    name: "숲속 호숫가",
    subtitle: "로그를 읽을 줄 아는 자, 버그를 낚는다",
    assetDir: "/assets/stage1",
    backdrop: "#1d4e64",
    layers: { ...DEFAULT_LAYERS },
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
    layers: { ...DEFAULT_LAYERS },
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
