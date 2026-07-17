/**
 * 개발 단계 설정 플래그.
 *
 * DEV_DRAW_MODE: true면 카드 추첨이 "중복 없이 순차 소진"으로 동작한다
 * (미수집 카드가 있으면 반드시 미수집에서만, 전부 수집한 스테이지에서는
 * 수집 완료 카드가 랜덤으로 다시 낚인다 — 도감 중복 등록 없이 세션 카운트만 증가).
 * 콘텐츠 검수가 끝나면 false로 되돌려 기존 가중치 랜덤(65:35, 미수집 x3,
 * rare 0.4)으로 복귀할 것 — 랜덤 로직은 lib/gacha.ts에 그대로 남아 있다.
 */
export const DEV_DRAW_MODE = true;

/** 전설 물고기 등장 확률 — 매 낚기마다 우선 판정 (이미 잡은 전설 제외) */
export const LEGEND_RATE = 0.03;

/**
 * 전설 강제 트리거 (검증용 dev 플래그) — true면 미수집 전설이 있는 스테이지에서
 * 다음 낚기가 반드시 전설. 검증 후 false로 되돌릴 것.
 */
export const DEV_FORCE_LEGEND = false;
