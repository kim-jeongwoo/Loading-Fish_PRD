import { cardsOfStage } from "@/data/cards";
import { DEV_DRAW_MODE, ITEM_RATE } from "@/lib/config";
import type { Card, DexState, ItemId } from "@/types";

/** 꿀팁이 낚일 확률 (나머지는 나쁜 습관) — 랜덤 모드용 */
const TIP_RATIO = 0.65;
/** rare 카드의 가중치 (common = 1) — 랜덤 모드용 */
const RARE_WEIGHT = 0.4;
/** 미수집 카드의 가중치 배수 — 랜덤 모드용 */
const UNCOLLECTED_BOOST = 3;

export const ITEM_IDS: ItemId[] = ["hat", "glasses", "scarf"];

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
 * 현재 스테이지 풀에서 카드 한 장을 추첨한다.
 * - DEV_DRAW_MODE(개발 모드): 중복 없이 순차 소진 — 미수집 카드를 데이터 순서대로.
 *   전부 수집했으면 null을 반환한다 (호출부에서 안내 문구 처리).
 * - 랜덤 모드: 꿀팁 65:35, 미수집 x3, rare 0.4 가중치 추첨.
 */
export function drawCard(stage: number, dex: DexState): Card | null {
  const pool = cardsOfStage(stage);

  if (DEV_DRAW_MODE) {
    const uncollected = pool.filter((c) => !dex[c.id]);
    return uncollected.length > 0 ? uncollected[0] : null;
  }

  const wantTip = Math.random() < TIP_RATIO;
  const candidates = pool.filter((c) => c.type === (wantTip ? "tip" : "bad"));
  return weightedPick(candidates.length > 0 ? candidates : pool, dex);
}

/**
 * 아이템 추첨 — 낚시 성공의 ITEM_RATE(5%) 확률로 카드 대신 아이템.
 * 미보유 우선(개발 모드에선 미보유만, 순서대로). 전부 보유면 null.
 */
export function drawItem(owned: ItemId[]): ItemId | null {
  const unowned = ITEM_IDS.filter((i) => !owned.includes(i));
  if (unowned.length === 0) return null;
  if (Math.random() >= ITEM_RATE) return null;
  if (DEV_DRAW_MODE) return unowned[0];
  return unowned[Math.floor(Math.random() * unowned.length)];
}
