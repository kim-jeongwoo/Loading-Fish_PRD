import { cardsOfStage } from "@/data/cards";
import type { Card, DexState } from "@/types";

/** 꿀팁이 낚일 확률 (나머지는 나쁜 습관) */
const TIP_RATIO = 0.65;
/** rare 카드의 가중치 (common = 1) */
const RARE_WEIGHT = 0.4;
/** 미수집 카드의 가중치 배수 */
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

/** 현재 스테이지 풀에서 카드 한 장을 추첨한다. */
export function drawCard(stage: number, dex: DexState): Card {
  const pool = cardsOfStage(stage);
  const wantTip = Math.random() < TIP_RATIO;
  const candidates = pool.filter((c) => c.type === (wantTip ? "tip" : "bad"));
  return weightedPick(candidates.length > 0 ? candidates : pool, dex);
}
