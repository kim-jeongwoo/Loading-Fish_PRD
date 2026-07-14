/**
 * 개발 단계 설정 플래그.
 *
 * DEV_DRAW_MODE: true면 카드 추첨이 "중복 없이 순차 소진"으로 동작한다
 * (미수집 카드가 있으면 반드시 미수집에서만, 전부 수집하면 안내 문구).
 * 콘텐츠 검수가 끝나면 false로 되돌려 기존 가중치 랜덤(65:35, 미수집 x3,
 * rare 0.4)으로 복귀할 것 — 랜덤 로직은 lib/gacha.ts에 그대로 남아 있다.
 */
export const DEV_DRAW_MODE = true;

/** 낚시 성공 시 카드 대신 커스텀 아이템이 낚일 확률 */
export const ITEM_RATE = 0.05;
