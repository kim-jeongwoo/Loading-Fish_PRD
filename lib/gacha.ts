import { cardsOfStage } from "@/data/cards";
import { DEV_DRAW_MODE } from "@/lib/config";
import type { Card, DexState } from "@/types";

/** 꿀팁이 낚일 확률 (나머지는 나쁜 습관) — 랜덤 모드용 */
const TIP_RATIO = 0.65;
/** rare 카드의 가중치 (common = 1) — 랜덤 모드용 */
const RARE_WEIGHT = 0.4;
/** 미수집 카드의 가중치 배수 — 랜덤 모드용 */
const UNCOLLECTED_BOOST = 3;

function weightedPick(cards: Card[], dex: DexState): Card {
  const weights = cards.map(
    (c) => (c.rarity === "rare" ? RARE_WEIGHT : 1) * (dex[c.id] ? 1 : UNCOLLECTED_BOOST)
  );
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < cards.length; i++) {
    r -= weights[i];
    if (r <= 0) return cards[i];
  }
  return cards[cards.length - 1];
}

/**
 * 현재 스테이지 풀에서 카드 한 장을 추첨한다. (풀이 비어 있지 않는 한 항상 카드 반환)
 * - DEV_DRAW_MODE(개발 모드): 미수집 카드를 데이터 순서대로 소진.
 *   전부 수집한 스테이지에서는 풀에서 랜덤으로 다시 낚인다 — 호출부(Game)가
 *   "이미 수집한 카드"는 도감에 중복 등록하지 않고 세션 카운트만 올린다.
 * - 랜덤 모드: 꿀팁 65:35, 미수집 x3, rare 0.4 가중치 추첨.
 */
export function drawCard(stage: number, dex: DexState): Card | null {
  const pool = cardsOfStage(stage);
  if (pool.length === 0) return null;

  if (DEV_DRAW_MODE) {
    const uncollected = pool.filter((c) => !dex[c.id]);
    if (uncollected.length > 0) return uncollected[0];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  const wantTip = Math.random() < TIP_RATIO;
  const candidates = pool.filter((c) => c.type === (wantTip ? "tip" : "bad"));
  return weightedPick(candidates.length > 0 ? candidates : pool, dex);
}
