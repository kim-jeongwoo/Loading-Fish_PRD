"use client";

import PixelImage from "@/components/PixelImage";
import { getStage } from "@/data/stages";
import type { Card } from "@/types";

/**
 * 낚아 올린 카드 팝업.
 * - 꿀팁: "도감에 등록!" 연출
 * - 나쁜 습관: "이건 놓아주자…" + 왜 나쁜지 해설, '주의 어종'으로 도감 기록
 */
export default function CardPopup({
  card,
  isNew,
  onClose,
}: {
  card: Card;
  isNew: boolean;
  onClose: () => void;
}) {
  const isTip = card.type === "tip";

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-black/50"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className={`anim-modal-pop w-[420px] max-w-[90vw] rounded-xl border-2 p-6 shadow-2xl ${
          isTip
            ? "border-amber-300/70 bg-[#14243a]"
            : "border-rose-400/60 bg-[#2a1a22]"
        }`}
      >
        <p className={`text-center text-sm font-bold ${isTip ? "text-amber-300" : "text-rose-300"}`}>
          {isTip ? "🎣 월척이다! 개발 꿀팁을 낚았다" : "🎣 이런… 잘못된 개발 습관이 걸렸다"}
        </p>

        <div className="mt-4 flex flex-col items-center">
          <div
            className={`flex h-24 w-24 items-center justify-center rounded-lg ${
              isTip ? "bg-[#1d3552]" : "bg-[#3a2430]"
            }`}
          >
            {card.fishId ? (
              <PixelImage
                src={`${getStage(card.stage).assetDir}/fish/${card.fishId}.png`}
                fit="contain"
                className={`h-20 w-20 ${isTip ? "" : "grayscale"}`}
                fallback={
                  <span className={`text-6xl ${isTip ? "" : "grayscale"}`}>{card.emoji}</span>
                }
              />
            ) : (
              <span className={`text-6xl ${isTip ? "" : "grayscale"}`}>{card.emoji}</span>
            )}
          </div>
          <h2 className="mt-3 text-xl font-bold tracking-tight">{card.name}</h2>
          <div className="mt-1 flex items-center gap-2 text-xs">
            {card.rarity === "rare" && (
              <span className="rounded bg-violet-500/30 px-2 py-0.5 font-semibold text-violet-200">
                ★ 희귀
              </span>
            )}
            <span
              className={`rounded px-2 py-0.5 font-semibold ${
                isTip ? "bg-emerald-500/25 text-emerald-200" : "bg-rose-500/25 text-rose-200"
              }`}
            >
              {isTip ? "꿀팁" : "주의 어종"}
            </span>
            <span className="rounded bg-white/10 px-2 py-0.5 text-white/70">
              {isNew ? "NEW!" : "다시 만났다"}
            </span>
          </div>
        </div>

        <p className="mt-4 text-center text-sm font-semibold text-white/90">{card.summary}</p>

        <div
          className={`mt-3 rounded-lg p-3 text-sm leading-relaxed text-white/75 ${
            isTip ? "bg-white/5" : "bg-rose-950/40"
          }`}
        >
          {card.detail}
        </div>

        <p className="mt-4 text-center text-sm text-white/60">
          {isTip ? "도감에 등록!" : "이건 놓아주자… (도감에 '주의 어종'으로 기록됨)"}
        </p>

        <button
          onClick={onClose}
          className={`mt-3 w-full cursor-pointer rounded-lg py-2.5 font-bold transition-colors ${
            isTip
              ? "bg-amber-400 text-[#14243a] hover:bg-amber-300"
              : "bg-rose-400 text-[#2a1a22] hover:bg-rose-300"
          }`}
        >
          {isTip ? "좋아, 챙겼다" : "돌아가렴…"}
        </button>
      </div>
    </div>
  );
}
