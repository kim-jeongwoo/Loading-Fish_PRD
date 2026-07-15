"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  FISHER_ANCHORS,
  FISHER_STATES,
  RIDE_ANCHORS,
  RIDE_IDS,
  RIDE_INFO,
  rideSrc,
  type FisherAnchor,
  type FisherState,
} from "@/components/Fisher";
import PixelImage from "@/components/PixelImage";
import type { StageId } from "@/types";

/** 보정용 대형 렌더 크기 (px) */
const CAL_SIZE = 480;

/** 보정 대상: 맨몸 3포즈 + 탈것 5종 */
type Subject = { kind: "pose"; pose: FisherState } | { kind: "ride"; ride: StageId };
type Field = "rodTip" | "centerFeet" | "headTop";

const SUBJECTS: Subject[] = [
  ...FISHER_STATES.map((pose) => ({ kind: "pose", pose }) as Subject),
  ...RIDE_IDS.map((ride) => ({ kind: "ride", ride }) as Subject),
];

const subjectKey = (s: Subject) => (s.kind === "pose" ? s.pose : `ride${s.ride}`);
const subjectLabel = (s: Subject) => (s.kind === "pose" ? s.pose : RIDE_INFO[s.ride].name);
const subjectSrc = (s: Subject) =>
  s.kind === "pose" ? `/assets/fisher/${s.pose}.png` : rideSrc(s.ride);

function initialTable(): Record<string, FisherAnchor> {
  const t: Record<string, FisherAnchor> = {};
  for (const s of SUBJECTS) {
    t[subjectKey(s)] = s.kind === "pose" ? { ...FISHER_ANCHORS[s.pose] } : { ...RIDE_ANCHORS[s.ride] };
  }
  return t;
}

/**
 * 앵커 보정 모드 — /?calibrate=1
 * 낚시꾼 포즈/탈것을 화면 중앙에 크게 고정 렌더하고, 필드를 골라 드래그로 맞춘 뒤
 * "복사" 버튼으로 FISHER_ANCHORS / RIDE_ANCHORS에 붙여넣을 스니펫을 클립보드에 담는다.
 * 좌우 반전 토글로 flip 시 앵커 미러링(반전축=centerX)도 함께 확인할 수 있다.
 */
export default function Calibrate() {
  const [subject, setSubject] = useState<Subject>(SUBJECTS[0]);
  const [field, setField] = useState<Field>("rodTip");
  const [flip, setFlip] = useState(false);
  const [table, setTable] = useState<Record<string, FisherAnchor>>(initialTable);
  const [copied, setCopied] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const key = subjectKey(subject);
  const anchor = table[key];

  const setAnchor = useCallback(
    (patch: Partial<FisherAnchor>) => {
      setTable((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }));
    },
    [key]
  );

  /** 화면 좌표 → 스프라이트 비율 좌표 (flip 상태면 반전축 기준으로 미러 해제) */
  const toXY = useCallback(
    (clientX: number, clientY: number) => {
      const box = boxRef.current;
      if (!box) return null;
      const rect = box.getBoundingClientRect();
      let x = (clientX - rect.left) / rect.width;
      const y = (clientY - rect.top) / rect.height;
      if (flip) x = 2 * anchor.centerX - x; // scaleX(-1), transformOrigin=centerX
      return { x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000 };
    },
    [flip, anchor.centerX]
  );

  const applyDrag = (clientX: number, clientY: number) => {
    const p = toXY(clientX, clientY);
    if (!p) return;
    if (field === "rodTip") setAnchor({ rodTipX: p.x, rodTipY: p.y });
    else if (field === "centerFeet") setAnchor({ centerX: p.x, feet: p.y });
    else setAnchor({ headTopY: p.y });
  };

  const snippet = useMemo(() => {
    const fmt = (a: FisherAnchor) =>
      `{ centerX: ${a.centerX}, feet: ${a.feet}, rodTipX: ${a.rodTipX}, rodTipY: ${a.rodTipY}, headTopY: ${a.headTopY} }`;
    const poses = FISHER_STATES.map((p) => `  ${p}: ${fmt(table[p])},`).join("\n");
    const rides = RIDE_IDS.map((r) => `  ${r}: ${fmt(table[`ride${r}`])},`).join("\n");
    return `// FISHER_ANCHORS (보정 모드 출력)\n${poses}\n// RIDE_ANCHORS\n${rides}`;
  }, [table]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* 실패 시 아래 textarea에서 수동 복사 */
    }
  };

  // 십자선/가이드 표시용 (flip이면 미러된 화면 좌표로 변환)
  const mirror = (x: number) => (flip ? 2 * anchor.centerX - x : x);

  return (
    <main className="flex h-screen w-screen select-none overflow-hidden bg-[#12202f] text-[#f5ecd7]">
      {/* 중앙: 대형 스프라이트 */}
      <div className="flex flex-1 items-center justify-center">
        <div
          ref={boxRef}
          className="relative border border-white/15 bg-[#1d4e64]/40"
          style={{ width: CAL_SIZE, height: CAL_SIZE }}
          onPointerDown={(e) => {
            dragging.current = true;
            applyDrag(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (dragging.current) applyDrag(e.clientX, e.clientY);
          }}
          onPointerUp={() => (dragging.current = false)}
          onPointerLeave={() => (dragging.current = false)}
        >
          <div
            className="absolute inset-0"
            style={{
              transform: flip ? "scaleX(-1)" : undefined,
              transformOrigin: `${anchor.centerX * 100}% 50%`,
            }}
          >
            <PixelImage
              src={subjectSrc(subject)}
              fit="contain"
              className="h-full w-full"
              fallback={<div className="absolute inset-0 bg-white/5" />}
            />
          </div>

          {/* 가이드: rodTip 십자선(빨강) / center 세로선+feet 가로선(하늘) / headTop 가로선(노랑) */}
          <div
            className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2"
            style={{ left: mirror(anchor.rodTipX) * CAL_SIZE, top: anchor.rodTipY * CAL_SIZE }}
          >
            <div className="absolute left-1/2 top-0 h-full w-px bg-rose-400" />
            <div className="absolute left-0 top-1/2 h-px w-full bg-rose-400" />
          </div>
          <div
            className="pointer-events-none absolute inset-y-0 w-px bg-sky-400/70"
            style={{ left: mirror(anchor.centerX) * CAL_SIZE }}
          />
          <div
            className="pointer-events-none absolute inset-x-0 h-px bg-sky-400/70"
            style={{ top: anchor.feet * CAL_SIZE }}
          />
          <div
            className="pointer-events-none absolute inset-x-0 h-px bg-amber-300/70"
            style={{ top: anchor.headTopY * CAL_SIZE }}
          />
        </div>
      </div>

      {/* 우측: 컨트롤 패널 */}
      <div className="flex w-80 flex-col gap-4 overflow-y-auto border-l border-white/10 bg-black/30 p-4">
        <div>
          <h1 className="text-sm font-black">🔧 앵커 보정 모드</h1>
          <p className="mt-1 text-[11px] leading-relaxed text-white/60">
            필드를 고르고 드래그로 위치를 맞춘다. 값을 복사해 Fisher.tsx의
            FISHER_ANCHORS / RIDE_ANCHORS에 붙여넣기. (일반 게임: 주소에서 ?calibrate=1 제거)
          </p>
        </div>

        <div>
          <p className="text-xs font-bold text-white/70">대상 (포즈 3 + 탈것 5)</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {SUBJECTS.map((s) => (
              <button
                key={subjectKey(s)}
                onClick={() => setSubject(s)}
                className={`rounded px-2.5 py-1.5 text-xs font-semibold ${
                  subjectKey(s) === key ? "bg-amber-400 text-[#14243a]" : "bg-white/10 hover:bg-white/20"
                }`}
              >
                {subjectLabel(s)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-bold text-white/70">조정 필드 (드래그 대상)</p>
          <div className="mt-1 flex gap-1.5">
            {(
              [
                ["rodTip", "🎣 낚싯대 끝"],
                ["centerFeet", "🧍 중심/바닥"],
                ["headTop", "❗ 머리 위"],
              ] as [Field, string][]
            ).map(([f, label]) => (
              <button
                key={f}
                onClick={() => setField(f)}
                className={`rounded px-2.5 py-1.5 text-xs font-semibold ${
                  field === f ? "bg-amber-400 text-[#14243a]" : "bg-white/10 hover:bg-white/20"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold">
          <input type="checkbox" checked={flip} onChange={(e) => setFlip(e.target.checked)} />
          좌우 반전 (미러링 확인)
        </label>

        <div className="rounded bg-white/5 p-2 text-[11px] leading-relaxed">
          <p className="font-bold text-amber-300">{subjectLabel(subject)}</p>
          <p className="mt-1 font-mono">
            centerX={anchor.centerX} feet={anchor.feet}
            <br />
            rodTip=({anchor.rodTipX}, {anchor.rodTipY}) headTopY={anchor.headTopY}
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
          className="h-52 w-full resize-none rounded bg-black/40 p-2 font-mono text-[10px] leading-relaxed text-white/80"
        />
      </div>
    </main>
  );
}
