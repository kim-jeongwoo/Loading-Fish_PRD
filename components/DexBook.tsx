"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { RIDE_IDS, RIDE_INFO, rideSrc } from "@/components/Fisher";
import PixelImage from "@/components/PixelImage";
import { CARDS, fishSrc, legendOfStage } from "@/data/cards";
import { STAGES } from "@/data/stages";
import { playPageFlip } from "@/lib/sound";
import type { Card, DexState, RidesState, StageId } from "@/types";

type Tab = "tip" | "bad" | "dock";
const CARDS_PER_PAGE = 4;

interface PageData {
  header?: string;
  cards?: Card[];
  dock?: boolean;
  blank?: boolean;
}

/**
 * 도감 책 — 펼쳐진 양면 책 모양, 책갈피 탭(꿀팁/주의 어종/선착장),
 * 페이지 3D 플립 연출 + 종이 넘김 효과음. 미수집은 실루엣 + ???.
 * 선착장: 스테이지 클리어로 얻은 탈것을 표시하고 탑승/하차한다.
 */
export default function DexBook({
  dex,
  rides,
  onToggleRide,
  onClose,
}: {
  dex: DexState;
  rides: RidesState;
  onToggleRide?: (id: StageId) => void;
  onClose?: () => void;
}) {
  const [tab, setTab] = useState<Tab>("tip");
  const [spread, setSpread] = useState(0);
  const [flip, setFlip] = useState<"next" | "prev" | null>(null);
  const [selected, setSelected] = useState<Card | null>(null);

  const collectedCount = CARDS.filter((c) => dex[c.id]).length;
  const percent = Math.round((collectedCount / CARDS.length) * 100);

  // 탭별 페이지 구성: 스테이지 섹션 헤더 + 카드 4장/페이지
  const pages = useMemo<PageData[]>(() => {
    if (tab === "dock") return [{ dock: true }, { blank: true }];
    const result: PageData[] = [];
    for (const stage of STAGES) {
      let cards = CARDS.filter((c) => c.stage === stage.id && c.type === tab);
      // 전설 슬롯은 꿀팁 탭의 각 스테이지 섹션 맨 앞 (금테 강조)
      if (tab === "tip") {
        const legend = legendOfStage(stage.id);
        if (legend) cards = [legend, ...cards];
      }
      for (let i = 0; i < cards.length; i += CARDS_PER_PAGE) {
        result.push({
          header: i === 0 ? `${stage.id}. ${stage.name}` : undefined,
          cards: cards.slice(i, i + CARDS_PER_PAGE),
        });
      }
    }
    if (result.length % 2 === 1) result.push({ blank: true });
    return result;
  }, [tab]);

  const maxSpread = Math.max(0, pages.length / 2 - 1);

  const switchTab = (t: Tab) => {
    if (t === tab) return;
    playPageFlip();
    setTab(t);
    setSpread(0);
    setFlip(null);
  };

  const turnNext = () => {
    if (flip || spread >= maxSpread) return;
    playPageFlip();
    setFlip("next");
  };
  const turnPrev = () => {
    if (flip || spread <= 0) return;
    playPageFlip();
    setFlip("prev");
  };
  const onFlipEnd = () => {
    if (flip === "next") setSpread((s) => s + 1);
    if (flip === "prev") setSpread((s) => s - 1);
    setFlip(null);
  };

  // 애니메이션 이벤트가 유실돼도(탭 백그라운드 등) 플립이 고착되지 않게 보험
  useEffect(() => {
    if (!flip) return;
    const t = setTimeout(onFlipEnd, 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flip]);

  // 플립 중 정적/시트 페이지 배치 (스프레드 s: [2s, 2s+1])
  const leftIdx = flip === "prev" ? 2 * (spread - 1) : 2 * spread;
  const rightIdx = flip === "next" ? 2 * (spread + 1) + 1 : 2 * spread + 1;

  const renderPage = (idx: number): ReactNode => {
    const page = pages[idx];
    if (!page || page.blank) {
      return <div className="flex h-full items-center justify-center text-[#c9b990]">✦</div>;
    }
    if (page.dock) {
      return <DockPage rides={rides} onToggleRide={onToggleRide} />;
    }
    return (
      <div className="flex h-full flex-col">
        {page.header && (
          <p className="mb-2 border-b-2 border-[#c9b990] pb-1 text-xs font-black text-[#6b4f2a]">
            {page.header}
          </p>
        )}
        <div className="grid flex-1 grid-cols-2 gap-2">
          {page.cards!.map((card) => (
            <CardCell key={card.id} card={card} entry={dex[card.id]} onSelect={setSelected} />
          ))}
        </div>
        <p className="mt-1 text-right text-[10px] text-[#a8905f]">{idx + 1}</p>
      </div>
    );
  };

  return (
    <div data-ui="true" className="relative h-full w-full">
      {/* 책 본체 */}
      <div className="relative mx-auto h-full w-full max-w-[780px] rounded-xl border-4 border-[#3b2413] bg-[#5a3b22] p-3 shadow-[8px_8px_0_rgba(0,0,0,0.4)]">
        {/* 헤더 */}
        <div className="flex items-center justify-between px-2 pb-2">
          <p className="text-sm font-black text-[#f3e7c8]">
            📖 낚시 도감 <span className="font-semibold text-[#d8c08e]">— 수집률 {percent}% ({collectedCount}/{CARDS.length})</span>
          </p>
          {onClose && (
            <button
              onClick={onClose}
              className="rounded bg-black/30 px-2.5 py-1 text-xs font-bold text-[#f3e7c8] hover:bg-black/50"
            >
              ✕ 덮기
            </button>
          )}
        </div>

        {/* 펼침면 */}
        <div className="relative flex h-[calc(100%-72px)] [perspective:1400px]">
          {/* 왼쪽 페이지 */}
          <div className="h-full w-1/2 rounded-l-md border-2 border-r-0 border-[#c9b990] bg-[#f3e7c8] p-3 shadow-[inset_-14px_0_18px_-14px_rgba(59,36,19,0.5)]">
            {renderPage(leftIdx)}
          </div>
          {/* 오른쪽 페이지 */}
          <div className="h-full w-1/2 rounded-r-md border-2 border-l-0 border-[#c9b990] bg-[#efe2bf] p-3 shadow-[inset_14px_0_18px_-14px_rgba(59,36,19,0.5)]">
            {renderPage(rightIdx)}
          </div>
          {/* 책등 그림자 */}
          <div className="pointer-events-none absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 bg-gradient-to-r from-transparent via-[#3b2413]/30 to-transparent" />

          {/* 넘어가는 시트 (front: 현재면, back: 다음면) */}
          {flip && (
            <div
              className={`absolute inset-y-0 w-1/2 [transform-style:preserve-3d] ${
                flip === "next"
                  ? "anim-page-flip-next left-1/2 origin-left"
                  : "anim-page-flip-prev left-0 origin-right"
              }`}
              onAnimationEnd={onFlipEnd}
            >
              <div className="absolute inset-0 [backface-visibility:hidden] rounded-r-md border-2 border-[#c9b990] bg-[#efe2bf] p-3">
                {renderPage(flip === "next" ? 2 * spread + 1 : 2 * spread)}
              </div>
              <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)] rounded-l-md border-2 border-[#c9b990] bg-[#f3e7c8] p-3">
                {renderPage(flip === "next" ? 2 * (spread + 1) : 2 * (spread - 1) + 1)}
              </div>
            </div>
          )}
        </div>

        {/* 페이지 이동 */}
        <div className="flex items-center justify-between px-2 pt-2">
          <button
            onClick={turnPrev}
            disabled={spread <= 0 || !!flip}
            className="rounded bg-black/30 px-3 py-1 text-xs font-bold text-[#f3e7c8] hover:bg-black/50 disabled:opacity-30"
          >
            ← 이전 장
          </button>
          <p className="text-[11px] text-[#d8c08e]">
            {spread + 1} / {maxSpread + 1}
          </p>
          <button
            onClick={turnNext}
            disabled={spread >= maxSpread || !!flip}
            className="rounded bg-black/30 px-3 py-1 text-xs font-bold text-[#f3e7c8] hover:bg-black/50 disabled:opacity-30"
          >
            다음 장 →
          </button>
        </div>
      </div>

      {/* 책갈피 탭 */}
      <div className="absolute -right-1 top-16 flex flex-col gap-1.5">
        <BookmarkTab active={tab === "tip"} color="bg-emerald-600" onClick={() => switchTab("tip")}>
          🐟 꿀팁
        </BookmarkTab>
        <BookmarkTab active={tab === "bad"} color="bg-rose-600" onClick={() => switchTab("bad")}>
          ⚠️ 주의
        </BookmarkTab>
        <BookmarkTab active={tab === "dock"} color="bg-amber-600" onClick={() => switchTab("dock")}>
          ⚓ 선착장
        </BookmarkTab>
      </div>

      {/* 카드 상세 */}
      {selected && (
        <div
          className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-black/55"
          onClick={() => setSelected(null)}
        >
          <div
            className="anim-modal-pop w-[380px] max-w-[85%] rounded-lg border-4 border-[#3b2413] bg-[#f3e7c8] p-5 text-[#3b2413]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <FishArt card={selected} collected size={64} />
              <div>
                <h3 className="font-black">{selected.name}</h3>
                <div className="mt-1 flex gap-1.5 text-[10px] font-bold">
                  {selected.type === "legend" ? (
                    <span className="rounded bg-amber-300 px-1.5 py-0.5 text-amber-900">★ 전설</span>
                  ) : (
                    selected.rarity === "rare" && (
                      <span className="rounded bg-violet-200 px-1.5 py-0.5 text-violet-800">
                        ★ 희귀
                      </span>
                    )
                  )}
                  <span
                    className={`rounded px-1.5 py-0.5 ${
                      selected.type === "bad"
                        ? "bg-rose-200 text-rose-900"
                        : "bg-emerald-200 text-emerald-900"
                    }`}
                  >
                    {selected.type === "legend" ? "궁극 꿀팁" : selected.type === "tip" ? "꿀팁" : "주의 어종"}
                  </span>
                </div>
              </div>
            </div>
            <p className="mt-3 text-sm font-bold">{selected.summary}</p>
            <p className="mt-2 rounded bg-[#e5d5ae]/60 p-3 text-sm leading-relaxed text-[#5a4630]">
              {selected.detail}
            </p>
            <button
              onClick={() => setSelected(null)}
              className="mt-3 w-full rounded-md border-2 border-[#3b2413] bg-[#e5d5ae] py-2 text-sm font-bold hover:bg-[#dcc99c]"
            >
              닫기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** 물고기 아트 — 카드 1:1 이미지(stage{n}/fish/{id}.png), 미수집은 실루엣 */
function FishArt({ card, collected, size }: { card: Card; collected: boolean; size: number }) {
  const silhouette = collected ? "" : "brightness-0 opacity-50";
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded bg-[#cfe3d8]/70"
      style={{ width: size, height: size }}
    >
      <PixelImage
        src={fishSrc(card)}
        fit="contain"
        className={`h-full w-full ${silhouette}`}
        fallback={
          <span
            className={`flex h-full w-full items-center justify-center text-3xl ${silhouette}`}
          >
            {card.emoji}
          </span>
        }
      />
    </div>
  );
}

function CardCell({
  card,
  entry,
  onSelect,
}: {
  card: Card;
  entry?: { count: number };
  onSelect: (c: Card) => void;
}) {
  const isLegend = card.type === "legend";
  if (!entry) {
    // 미수집 — 전설은 금테 실루엣 + ???
    return (
      <div
        className={`flex flex-col items-center justify-center rounded border-2 border-dashed p-1.5 ${
          isLegend
            ? "border-amber-500 bg-amber-100/50 shadow-[inset_0_0_10px_rgba(217,164,32,0.25)]"
            : "border-[#c9b990] bg-[#e9dbb4]/50"
        }`}
      >
        <FishArt card={card} collected={false} size={44} />
        <p className={`mt-1 text-[10px] font-bold ${isLegend ? "text-amber-700" : "text-[#a8905f]"}`}>
          {isLegend ? "★ ???" : "???"}
        </p>
      </div>
    );
  }
  return (
    <button
      onClick={() => onSelect(card)}
      className={`flex flex-col items-center justify-center rounded p-1.5 text-[#3b2413] transition-colors hover:bg-[#e5d5ae] ${
        isLegend
          ? "border-[3px] border-amber-500 bg-amber-100/70 shadow-[0_0_8px_rgba(217,164,32,0.45)]"
          : card.type === "bad"
            ? "border-2 border-rose-300 bg-rose-100/40"
            : "border-2 border-[#c9b990] bg-white/30"
      }`}
    >
      <FishArt card={card} collected size={44} />
      <p className="mt-1 w-full truncate text-center text-[10px] font-black">
        {isLegend && <span className="text-amber-600">★ </span>}
        {card.name}
        {!isLegend && card.rarity === "rare" && <span className="text-violet-600"> ★</span>}
      </p>
      <p className="text-[9px] text-[#a8905f]">{entry.count}회</p>
    </button>
  );
}

/** 선착장 페이지 — 보유 탈것 탑승/하차 (미보유는 실루엣) */
function DockPage({
  rides,
  onToggleRide,
}: {
  rides: RidesState;
  onToggleRide?: (id: StageId) => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <p className="mb-2 border-b-2 border-[#c9b990] pb-1 text-xs font-black text-[#6b4f2a]">
        ⚓ 선착장 — 낚시터를 정복하면 탈것이 따라온다
      </p>
      <div className="grid flex-1 grid-cols-1 content-start gap-1.5 overflow-y-auto">
        {RIDE_IDS.map((id) => {
          const owned = rides.owned.includes(id);
          const riding = rides.riding === id;
          return (
            <button
              key={id}
              disabled={!owned || !onToggleRide}
              onClick={() => onToggleRide?.(id)}
              className={`flex items-center gap-3 rounded border-2 p-1.5 text-left ${
                owned
                  ? "border-[#c9b990] bg-white/40 hover:bg-[#e5d5ae]"
                  : "border-dashed border-[#c9b990] bg-[#e9dbb4]/50 opacity-70"
              }`}
            >
              <div className="h-11 w-11 shrink-0">
                <PixelImage
                  src={rideSrc(id)}
                  fit="contain"
                  className={`h-full w-full ${owned ? "" : "brightness-0 opacity-40"}`}
                  fallback={<div className="h-full w-full rounded bg-[#c9b990]" />}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black text-[#3b2413]">
                  {owned ? RIDE_INFO[id].name : "???"}
                </p>
                <p className="truncate text-[10px] text-[#a8905f]">
                  {owned ? RIDE_INFO[id].desc : `스테이지 ${id} 카드 8종 수집 시 획득`}
                </p>
              </div>
              {owned && (
                <span
                  className={`shrink-0 rounded px-2 py-1 text-[10px] font-black ${
                    riding ? "bg-emerald-600 text-white" : "bg-[#c9b990] text-[#3b2413]"
                  }`}
                >
                  {riding ? "탑승중" : "탑승"}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function BookmarkTab({
  active,
  color,
  onClick,
  children,
}: {
  active: boolean;
  color: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-r-md border-2 border-l-0 border-[#3b2413] py-2 pl-2 pr-1.5 text-xs font-black text-white shadow transition-transform ${color} ${
        active ? "translate-x-2" : "translate-x-0 opacity-80 hover:translate-x-1"
      }`}
      style={{ writingMode: "vertical-rl" }}
    >
      {children}
    </button>
  );
}
