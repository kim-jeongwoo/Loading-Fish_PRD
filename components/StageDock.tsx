"use client";

import { normalCardsOfStage } from "@/data/cards";
import { STAGES, UNLOCK_COUNT, getStage } from "@/data/stages";
import type { DexState, StageId } from "@/types";

/**
 * 우하단 스테이지 독 — 현재 스테이지 진행도(8칸)와 스테이지 이동 버튼.
 * 해금된 스테이지 간에는 자유 이동 가능.
 */
export default function StageDock({
  stage,
  unlocked,
  dex,
  onSwitch,
}: {
  stage: StageId;
  unlocked: StageId;
  dex: DexState;
  onSwitch: (s: StageId) => void;
}) {
  const meta = getStage(stage);
  const collected = normalCardsOfStage(stage).filter((c) => dex[c.id]).length;
  const filled = Math.min(UNLOCK_COUNT, collected);

  return (
    <div className="pointer-events-auto flex flex-col items-end gap-2">
      {/* 진행도 */}
      <div className="rounded-lg bg-black/35 px-3 py-2 backdrop-blur-sm">
        <p className="text-right text-[11px] text-white/60">
          {meta.name} · {filled}/{UNLOCK_COUNT}
          {stage < STAGES.length && filled >= UNLOCK_COUNT && " · 다음 낚시터 해금!"}
        </p>
        <div className="mt-1 flex gap-1">
          {Array.from({ length: UNLOCK_COUNT }, (_, i) => (
            <div
              key={i}
              className={`h-2.5 w-2.5 rounded-sm ${
                i < filled ? "bg-amber-400" : "bg-white/15"
              }`}
            />
          ))}
        </div>
      </div>

      {/* 스테이지 버튼 */}
      <div className="flex gap-1.5">
        {STAGES.map((s) => {
          const isLocked = s.id > unlocked;
          const isActive = s.id === stage;
          return (
            <button
              key={s.id}
              disabled={isLocked}
              onClick={() => onSwitch(s.id)}
              title={isLocked ? `${s.name} (카드 ${UNLOCK_COUNT}종 수집 시 해금)` : s.name}
              className={`h-9 w-9 rounded-lg text-sm font-bold transition-colors ${
                isActive
                  ? "bg-amber-400 text-[#14243a]"
                  : isLocked
                    ? "cursor-not-allowed bg-black/40 text-white/25"
                    : "cursor-pointer bg-black/35 text-white/80 backdrop-blur-sm hover:bg-black/55"
              }`}
            >
              {isLocked ? "🔒" : s.id}
            </button>
          );
        })}
      </div>
    </div>
  );
}
