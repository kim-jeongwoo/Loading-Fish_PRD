"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  FISHER_ANCHORS,
  FISHER_STATES,
  ITEM_BOX,
  type FisherState,
  type ItemAnchor,
} from "@/components/Fisher";
import PixelImage from "@/components/PixelImage";
import { ITEM_INFO } from "@/components/DexBook";
import type { ItemId } from "@/types";

const ITEMS: ItemId[] = ["hat", "glasses", "scarf"];
/** 보정용 대형 렌더 크기 (px) */
const CAL_SIZE = 480;

type AnchorTable = Record<FisherState, Record<ItemId, ItemAnchor>>;

function initialTable(): AnchorTable {
  const t = {} as AnchorTable;
  for (const s of FISHER_STATES) {
    t[s] = {
      hat: { ...FISHER_ANCHORS[s].hat },
      glasses: { ...FISHER_ANCHORS[s].glasses },
      scarf: { ...FISHER_ANCHORS[s].scarf },
    };
  }
  return t;
}

/**
 * 악세서리 앵커 보정 모드 — /?calibrate=1
 * 낚시꾼을 화면 중앙에 크게 고정 렌더하고, 아이템을 드래그(위치)/휠(크기)로 맞춘 뒤
 * "복사" 버튼으로 FISHER_ANCHORS에 붙여넣을 스니펫을 클립보드에 담는다.
 * 좌우 반전 토글로 flip 시 앵커 미러링(반전축=centerX)도 함께 확인할 수 있다.
 */
export default function Calibrate() {
  const [pose, setPose] = useState<FisherState>("idle");
  const [selected, setSelected] = useState<ItemId>("hat");
  const [worn, setWorn] = useState<ItemId[]>(["hat"]);
  const [flip, setFlip] = useState(false);
  const [table, setTable] = useState<AnchorTable>(initialTable);
  const [copied, setCopied] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const anchors = FISHER_ANCHORS[pose];

  const setAnchor = useCallback(
    (patch: Partial<ItemAnchor>) => {
      setTable((prev) => ({
        ...prev,
        [pose]: { ...prev[pose], [selected]: { ...prev[pose][selected], ...patch } },
      }));
    },
    [pose, selected]
  );

  /** 화면 좌표 → 스프라이트 비율 좌표 (flip 상태면 반전축 기준으로 미러 해제) */
  const toAnchorXY = useCallback(
    (clientX: number, clientY: number) => {
      const box = boxRef.current;
      if (!box) return null;
      const rect = box.getBoundingClientRect();
      let x = (clientX - rect.left) / rect.width;
      const y = (clientY - rect.top) / rect.height;
      if (flip) x = 2 * anchors.centerX - x; // scaleX(-1), transformOrigin=centerX
      return { x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000 };
    },
    [flip, anchors.centerX]
  );

  const onPointerDown = (e: React.PointerEvent) => {
    dragging.current = true;
    const p = toAnchorXY(e.clientX, e.clientY);
    if (p) setAnchor(p);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current) return;
    const p = toAnchorXY(e.clientX, e.clientY);
    if (p) setAnchor(p);
  };
  const onWheel = (e: React.WheelEvent) => {
    const cur = table[pose][selected].scale;
    const next = Math.round(Math.max(0.3, Math.min(3, cur + (e.deltaY < 0 ? 0.05 : -0.05))) * 100) / 100;
    setAnchor({ scale: next });
  };

  const snippet = useMemo(() => {
    const lines = FISHER_STATES.map((s) => {
      const t = table[s];
      const item = (id: ItemId) =>
        `${id}: { x: ${t[id].x}, y: ${t[id].y}, scale: ${t[id].scale} }`;
      return `  ${s}: { ${item("hat")}, ${item("glasses")}, ${item("scarf")} },`;
    });
    return `// FISHER_ANCHORS 아이템 앵커 (보정 모드 출력)\n${lines.join("\n")}`;
  }, [table]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* http 컨텍스트 등에서 실패 시 아래 textarea에서 수동 복사 */
    }
  };

  return (
    <main className="flex h-screen w-screen select-none overflow-hidden bg-[#12202f] text-[#f5ecd7]">
      {/* 중앙: 대형 낚시꾼 */}
      <div className="flex flex-1 items-center justify-center">
        <div
          ref={boxRef}
          className="relative border border-white/15 bg-[#1d4e64]/40"
          style={{ width: CAL_SIZE, height: CAL_SIZE }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => (dragging.current = false)}
          onPointerLeave={() => (dragging.current = false)}
          onWheel={onWheel}
        >
          <div
            className="absolute inset-0"
            style={{
              transform: flip ? "scaleX(-1)" : undefined,
              transformOrigin: `${anchors.centerX * 100}% 50%`,
            }}
          >
            <PixelImage
              src={`/assets/fisher/${pose}.png`}
              fit="contain"
              className="h-full w-full"
              fallback={<div className="absolute inset-0 bg-white/5" />}
            />
            {worn.map((item) => {
              const a = table[pose][item];
              const box = ITEM_BOX[item];
              const bw = box.w * CAL_SIZE * a.scale;
              const bh = box.h * CAL_SIZE * a.scale;
              return (
                <div
                  key={item}
                  className={`absolute ${item === selected ? "outline outline-2 outline-amber-300/80" : ""}`}
                  style={{ width: bw, height: bh, left: a.x * CAL_SIZE - bw / 2, top: a.y * CAL_SIZE - bh / 2 }}
                >
                  <PixelImage
                    src={`/assets/items/${item}.png`}
                    fit="contain"
                    className="h-full w-full"
                    fallback={<div className="h-full w-full rounded bg-amber-300/40" />}
                  />
                </div>
              );
            })}
          </div>
          {/* 십자선: 선택 아이템 앵커 중심 */}
          {(() => {
            const a = table[pose][selected];
            const x = flip ? 2 * anchors.centerX - a.x : a.x;
            return (
              <div
                className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2"
                style={{ left: x * CAL_SIZE, top: a.y * CAL_SIZE }}
              >
                <div className="absolute left-1/2 top-0 h-full w-px bg-rose-400" />
                <div className="absolute left-0 top-1/2 h-px w-full bg-rose-400" />
              </div>
            );
          })()}
        </div>
      </div>

      {/* 우측: 컨트롤 패널 */}
      <div className="flex w-80 flex-col gap-4 overflow-y-auto border-l border-white/10 bg-black/30 p-4">
        <div>
          <h1 className="text-sm font-black">🔧 앵커 보정 모드</h1>
          <p className="mt-1 text-[11px] leading-relaxed text-white/60">
            드래그 = 위치, 휠 = 크기. 값을 복사해 Fisher.tsx의 FISHER_ANCHORS에 붙여넣기.
            (일반 게임으로 돌아가려면 주소에서 ?calibrate=1 제거)
          </p>
        </div>

        <div>
          <p className="text-xs font-bold text-white/70">포즈</p>
          <div className="mt-1 flex gap-1.5">
            {FISHER_STATES.map((s) => (
              <button
                key={s}
                onClick={() => setPose(s)}
                className={`rounded px-3 py-1.5 text-xs font-semibold ${
                  pose === s ? "bg-amber-400 text-[#14243a]" : "bg-white/10 hover:bg-white/20"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-bold text-white/70">아이템 (클릭=조정 대상, 더블클릭=착용 토글)</p>
          <div className="mt-1 flex gap-1.5">
            {ITEMS.map((it) => (
              <button
                key={it}
                onClick={() => {
                  setSelected(it);
                  setWorn((prev) => (prev.includes(it) ? prev : [...prev, it]));
                }}
                onDoubleClick={() =>
                  setWorn((prev) => (prev.includes(it) ? prev.filter((w) => w !== it) : [...prev, it]))
                }
                className={`rounded px-3 py-1.5 text-xs font-semibold ${
                  selected === it ? "bg-amber-400 text-[#14243a]" : "bg-white/10 hover:bg-white/20"
                } ${worn.includes(it) ? "" : "opacity-40"}`}
              >
                {ITEM_INFO[it].name}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold">
          <input type="checkbox" checked={flip} onChange={(e) => setFlip(e.target.checked)} />
          좌우 반전 (미러링 확인)
        </label>

        <div className="rounded bg-white/5 p-2 text-[11px] leading-relaxed">
          <p className="font-bold text-amber-300">
            {pose} · {selected}
          </p>
          <p className="mt-1 font-mono">
            x={table[pose][selected].x} y={table[pose][selected].y} scale={table[pose][selected].scale}
          </p>
        </div>

        <button
          onClick={copy}
          className="rounded-lg bg-amber-400 py-2 text-sm font-bold text-[#14243a] hover:bg-amber-300"
        >
          {copied ? "복사됨!" : "📋 전체 앵커 클립보드 복사"}
        </button>

        <textarea
          readOnly
          value={snippet}
          className="h-48 w-full resize-none rounded bg-black/40 p-2 font-mono text-[10px] leading-relaxed text-white/80"
        />
      </div>
    </main>
  );
}
