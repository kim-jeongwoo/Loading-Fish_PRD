"use client";

import { useState } from "react";
import { CARDS } from "@/data/cards";
import { STAGES } from "@/data/stages";
import type { Card, CardType, DexState } from "@/types";

/**
 * 도감 — 꿀팁 / 주의 어종 탭, 미수집은 어두운 실루엣 + "???",
 * 수집 카드 클릭 시 상세 해설 모달, 전체 수집률 % 표시.
 */
export default function DexPanel({ dex, onClose }: { dex: DexState; onClose?: () => void }) {
  const [tab, setTab] = useState<CardType>("tip");
  const [selected, setSelected] = useState<Card | null>(null);

  const collectedCount = CARDS.filter((c) => dex[c.id]).length;
  const percent = Math.round((collectedCount / CARDS.length) * 100);

  return (
    <div className="relative flex h-full w-full flex-col rounded-xl border-2 border-sky-800/60 bg-[#0d1830] p-5 shadow-2xl">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">📖 낚시 도감</h2>
          <p className="text-xs text-white/50">
            수집률 {percent}% ({collectedCount}/{CARDS.length})
          </p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="cursor-pointer rounded-lg bg-white/10 px-3 py-1.5 text-sm hover:bg-white/20"
          >
            ✕ 닫기
          </button>
        )}
      </div>

      {/* 탭 */}
      <div className="mt-4 flex gap-2">
        <TabButton active={tab === "tip"} onClick={() => setTab("tip")}>
          🐟 꿀팁 어종
        </TabButton>
        <TabButton active={tab === "bad"} onClick={() => setTab("bad")}>
          ⚠️ 주의 어종
        </TabButton>
      </div>

      {/* 스테이지별 그리드 */}
      <div className="mt-4 flex-1 space-y-5 overflow-y-auto pr-1">
        {STAGES.map((stage) => {
          const cards = CARDS.filter((c) => c.stage === stage.id && c.type === tab);
          const got = cards.filter((c) => dex[c.id]).length;
          return (
            <section key={stage.id}>
              <h3 className="mb-2 text-sm font-semibold text-white/70">
                {stage.id}. {stage.name}{" "}
                <span className="text-white/40">
                  ({got}/{cards.length})
                </span>
              </h3>
              <div className="grid grid-cols-4 gap-2">
                {cards.map((card) => {
                  const entry = dex[card.id];
                  return entry ? (
                    <button
                      key={card.id}
                      onClick={() => setSelected(card)}
                      className={`cursor-pointer rounded-lg border p-2 text-left transition-colors hover:bg-white/10 ${
                        card.type === "bad"
                          ? "border-rose-500/40 bg-rose-950/20"
                          : "border-sky-700/50 bg-white/5"
                      }`}
                    >
                      <div className="text-2xl">
                        <span className={card.type === "bad" ? "grayscale" : ""}>{card.emoji}</span>
                        {card.rarity === "rare" && (
                          <span className="ml-1 align-top text-[10px] text-violet-300">★</span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-[11px] font-semibold">{card.name}</p>
                      <p className="text-[10px] text-white/40">{entry.count}회</p>
                    </button>
                  ) : (
                    <div
                      key={card.id}
                      className="rounded-lg border border-white/10 bg-black/40 p-2"
                    >
                      <div className="text-2xl opacity-60 brightness-0 saturate-0">
                        {card.emoji}
                      </div>
                      <p className="mt-1 text-[11px] font-semibold text-white/30">???</p>
                      <p className="text-[10px] text-white/20">미수집</p>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* 상세 모달 */}
      {selected && (
        <div
          className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-black/60"
          onClick={() => setSelected(null)}
        >
          <div
            className="anim-modal-pop w-[380px] max-w-[85%] rounded-xl border-2 border-sky-700/60 bg-[#14243a] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-[#1d3552] text-4xl">
                <span className={selected.type === "bad" ? "grayscale" : ""}>{selected.emoji}</span>
              </div>
              <div>
                <h3 className="font-bold">{selected.name}</h3>
                <div className="mt-1 flex gap-1.5 text-[10px]">
                  {selected.rarity === "rare" && (
                    <span className="rounded bg-violet-500/30 px-1.5 py-0.5 text-violet-200">
                      ★ 희귀
                    </span>
                  )}
                  <span
                    className={`rounded px-1.5 py-0.5 ${
                      selected.type === "tip"
                        ? "bg-emerald-500/25 text-emerald-200"
                        : "bg-rose-500/25 text-rose-200"
                    }`}
                  >
                    {selected.type === "tip" ? "꿀팁" : "주의 어종"}
                  </span>
                </div>
              </div>
            </div>
            <p className="mt-3 text-sm font-semibold text-white/90">{selected.summary}</p>
            <p className="mt-2 rounded-lg bg-white/5 p-3 text-sm leading-relaxed text-white/70">
              {selected.detail}
            </p>
            <button
              onClick={() => setSelected(null)}
              className="mt-3 w-full cursor-pointer rounded-lg bg-white/10 py-2 text-sm font-semibold hover:bg-white/20"
            >
              닫기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
        active ? "bg-sky-600 text-white" : "bg-white/10 text-white/60 hover:bg-white/20"
      }`}
    >
      {children}
    </button>
  );
}
