import { legendOfStage, normalCardsOfStage } from "@/data/cards";
import { DEV_DRAW_MODE, DEV_FORCE_LEGEND, DEV_SEQUENTIAL_DRAW, LEGEND_RATE } from "@/lib/config";
import type { Card, DexState } from "@/types";

/** 배열에서 하나를 균등 랜덤 선택 (호출부에서 비어있지 않음을 보장) */
function randomOf<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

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
 * - 전설 롤(우선, 아래 일반 추첨과 별개): 매 낚기마다 LEGEND_RATE(10%) 판정.
 *   미수집 전설이 있을 때만 발동하고, 이미 잡은 전설은 제외된다.
 * - DEV_DRAW_MODE(중복 없는 추첨, 기본):
 *     · 미수집 일반 카드가 남아 있으면 그 풀에서만 뽑는다 → 도감을 다 채울 때까지 중복 없음.
 *       DEV_SEQUENTIAL_DRAW=false(기본)면 미수집 풀에서 랜덤, true면 데이터 순서대로 순차 소진.
 *     · 전량 수집 스테이지에서는 일반 풀 전체에서 랜덤 재등장 — 호출부(Game)가
 *       반복 카드는 도감에 중복 등록하지 않고 세션 카운트만 올린다.
 * - 가중치 랜덤 모드(비활성, DEV_DRAW_MODE=false): 꿀팁 65:35, 미수집 x3, rare 0.4.
 */
export function drawCard(stage: number, dex: DexState): Card | null {
  // 전설 우선 판정
  const legend = legendOfStage(stage);
  if (legend && !dex[legend.id] && (DEV_FORCE_LEGEND || Math.random() < LEGEND_RATE)) {
    return legend;
  }

  const pool = normalCardsOfStage(stage);
  if (pool.length === 0) return null;

  if (DEV_DRAW_MODE) {
    const uncollected = pool.filter((c) => !dex[c.id]);
    if (uncollected.length > 0) {
      // 중복 없는 추첨: 기본은 미수집 풀에서 랜덤, 순차 모드면 데이터 순서대로.
      return DEV_SEQUENTIAL_DRAW ? uncollected[0] : randomOf(uncollected);
    }
    // 전량 수집: 도감은 그대로 두고 랜덤 재등장(세션 카운트용).
    return randomOf(pool);
  }

  const wantTip = Math.random() < TIP_RATIO;
  const candidates = pool.filter((c) => c.type === (wantTip ? "tip" : "bad"));
  return weightedPick(candidates.length > 0 ? candidates : pool, dex);
}
