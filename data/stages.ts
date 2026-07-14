import type { StageMeta } from "@/types";

/**
 * 배경은 통짜(scene.png) 방식으로 확정 (레이어 4장 방식은 제거됨 —
 * 구 레이어 이미지는 각 스테이지의 ver1/ 폴더에 백업).
 * 수면 밴드(waterTop/Bottom)는 scene.png 알파/색 실측값.
 * 스테이지1 deco 좌표(굴뚝 연기, 갈대)도 scene.png 실측 기반.
 */
export const STAGES: StageMeta[] = [
  {
    id: 1,
    name: "숲속 호숫가",
    subtitle: "로그를 읽을 줄 아는 자, 버그를 낚는다",
    assetDir: "/assets/stage1",
    backdrop: "#1d4e64",
    scene: {
      src: "/assets/stage1/scene.png",
      waterTop: 0.55,
      waterBottom: 0.86,
    },
    deco: {
      smoke: { x: 0.433, y: 0.372 }, // 오두막 굴뚝 꼭대기
      reeds: [
        { x: 0.03, h: 150 },
        { x: 0.095, h: 108 },
        { x: 0.895, h: 116, flip: true },
        { x: 0.955, h: 158, flip: true },
      ],
    },
    palette: {
      sky: "linear-gradient(180deg, #8ecae6 0%, #c9ecf7 70%, #4a94b8 100%)",
      water: "#2e6f8e",
      accent: "#ffd166",
    },
  },
  {
    id: 2,
    name: "노을 갈대 습지",
    subtitle: "AI에게 말 거는 법을 낚는 시간",
    assetDir: "/assets/stage2",
    backdrop: "#6f2f43",
    // TODO: 스테이지1 집중 체제 — 수면 밴드는 임시값, 스테이지2 검증 때 scene.png 실측할 것
    scene: {
      src: "/assets/stage2/scene.png",
      waterTop: 0.55,
      waterBottom: 0.86,
    },
    palette: {
      sky: "linear-gradient(180deg, #f6bd60 0%, #f28c50 45%, #c65a6b 100%)",
      water: "#d97b52",
      accent: "#ffe8c2",
    },
  },
  {
    id: 3,
    name: "밤 설원 빙호",
    subtitle: "좋은 습관은 얼음장 아래에서도 자란다",
    assetDir: "/assets/stage3",
    backdrop: "#10243c",
    // TODO: 스테이지1 집중 체제 — 수면 밴드는 임시값, 스테이지3 검증 때 scene.png 실측할 것
    scene: {
      src: "/assets/stage3/scene.png",
      waterTop: 0.55,
      waterBottom: 0.86,
    },
    palette: {
      sky: "linear-gradient(180deg, #0b1030 0%, #1b2a52 70%, #2b3f6b 100%)",
      water: "#2b5075",
      accent: "#a8d8ff",
    },
  },
  {
    id: 4,
    name: "용암 낚시터",
    subtitle: "뜨거운 코드일수록 식혀서 만진다",
    assetDir: "/assets/stage4",
    backdrop: "#3a0e08",
    // 수면(용암) 밴드는 scene.png 실측값 — 용암 호수 0.44~0.72, 앞쪽 돌 플랫폼 제외
    scene: {
      src: "/assets/stage4/scene.png",
      waterTop: 0.46,
      waterBottom: 0.7,
    },
    palette: {
      sky: "linear-gradient(180deg, #4a0d12 0%, #7a1a0e 60%, #a8330d 100%)",
      water: "#f5720c",
      accent: "#ffb347",
    },
  },
  {
    id: 5,
    name: "구름 위 초승달 낚시터",
    subtitle: "가장 높은 곳에서, 가장 차분한 코드를",
    assetDir: "/assets/stage5",
    backdrop: "#0b1030",
    // 수면(구름바다) 밴드는 scene.png 실측값 — 0.43부터 구름, 하단 뭉게구름 앞 0.84까지
    scene: {
      src: "/assets/stage5/scene.png",
      waterTop: 0.46,
      waterBottom: 0.84,
    },
    palette: {
      sky: "linear-gradient(180deg, #05081f 0%, #101838 60%, #26305c 100%)",
      water: "#d8d2c4",
      accent: "#ffe9a8",
    },
  },
];

export function getStage(id: number): StageMeta {
  return STAGES.find((s) => s.id === id) ?? STAGES[0];
}

/** 스테이지 해금에 필요한 수집 카드 수 */
export const UNLOCK_COUNT = 8;

/** 한 꿈(세션)에서 이만큼 낚으면 "꿈에서 깨기" 버튼 등장 */
export const WAKE_CATCH_COUNT = 8;
