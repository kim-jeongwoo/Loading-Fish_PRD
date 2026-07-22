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
      smokes: [{ x: 0.433, y: 0.372 }], // 오두막 굴뚝 꼭대기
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
    scene: {
      src: "/assets/stage2/scene.png",
      // 실측: 노을 강은 화면 위쪽부터 넓게 열려 있다
      waterTop: 0.44,
      waterBottom: 0.88,
    },
    deco: {
      // 나룻배 "MARSH LARK" 바운딩 박스 (좌하단) — 위아래 살랑 들썩임
      boat: { x: 0.163, y: 0.69, w: 0.275, h: 0.18 },
      fireflies: [
        { x: 0.08, y: 0.83 },
        { x: 0.16, y: 0.91 },
        { x: 0.26, y: 0.96 },
        { x: 0.6, y: 0.8 },
        { x: 0.68, y: 0.88 },
        { x: 0.9, y: 0.8 },
      ],
      reeds: [
        { x: 0.02, h: 140 },
        { x: 0.075, h: 105 },
        { x: 0.9, h: 118, flip: true },
        { x: 0.96, h: 150, flip: true },
      ],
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
    scene: {
      src: "/assets/stage3/scene.png",
      // 실측: 빙호의 뚫린 수면은 화면 중하단 좁은 영역
      waterTop: 0.62,
      waterBottom: 0.84,
    },
    deco: {
      aurora: { y: 0.0, h: 0.3 },
      stars: [
        { x: 0.23, y: 0.08 },
        { x: 0.16, y: 0.18 },
        { x: 0.46, y: 0.3 },
        { x: 0.61, y: 0.05 },
        { x: 0.66, y: 0.27 },
        { x: 0.83, y: 0.07 },
      ],
      glows: [
        { x: 0.325, y: 0.86, r: 40, color: "rgba(255,150,60,0.5)" }, // 모닥불
        { x: 0.105, y: 0.8, r: 20, color: "rgba(255,205,110,0.45)" }, // 랜턴(좌)
        { x: 0.715, y: 0.85, r: 20, color: "rgba(255,205,110,0.45)" }, // 랜턴(우)
        { x: 0.63, y: 0.43, r: 34, color: "rgba(255,180,80,0.35)" }, // 오두막 창
      ],
      smokes: [{ x: 0.683, y: 0.2 }], // 오두막 굴뚝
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
    deco: {
      embers: [
        { x: 0.25, y: 0.6 },
        { x: 0.42, y: 0.55 },
        { x: 0.55, y: 0.64 },
        { x: 0.7, y: 0.58 },
        { x: 0.82, y: 0.52 },
        { x: 0.34, y: 0.66 },
      ],
      smokes: [
        { x: 0.145, y: 0.04 }, // 화산 분화구
        { x: 0.815, y: 0.06 }, // 오두막 굴뚝
      ],
      glows: [
        { x: 0.35, y: 0.88, r: 26, color: "rgba(255,120,30,0.4)" }, // 플랫폼 균열
        { x: 0.53, y: 0.93, r: 30, color: "rgba(255,120,30,0.4)" },
        { x: 0.68, y: 0.85, r: 24, color: "rgba(255,120,30,0.4)" },
        { x: 0.765, y: 0.66, r: 20, color: "rgba(255,170,70,0.5)" }, // 석등
      ],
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
    deco: {
      moon: { x: 0.47, y: 0.16, r: 150 },
      meteor: true,
      stars: [
        { x: 0.1, y: 0.1 },
        { x: 0.22, y: 0.05 },
        { x: 0.3, y: 0.16 },
        { x: 0.62, y: 0.06 },
        { x: 0.7, y: 0.14 },
        { x: 0.87, y: 0.08 },
      ],
      sparkles: [
        { x: 0.18, y: 0.55 },
        { x: 0.35, y: 0.68 },
        { x: 0.55, y: 0.6 },
        { x: 0.75, y: 0.72 },
        { x: 0.62, y: 0.85 },
      ],
      glows: [
        { x: 0.845, y: 0.585, r: 18, color: "rgba(255,205,110,0.45)" }, // 랜턴
        { x: 0.615, y: 0.9, r: 18, color: "rgba(255,205,110,0.45)" },
        { x: 0.735, y: 0.36, r: 24, color: "rgba(255,190,90,0.35)" }, // 오두막 창
      ],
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
