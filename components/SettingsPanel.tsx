"use client";

import type { BgMode, Settings } from "@/types";

/**
 * ⚙️ 설정 팝오버 — BGM 볼륨 / 효과음 볼륨 / 마우스 감도.
 * 변경 즉시 반영되고 localStorage에 저장된다 (Game.tsx의 effect에서).
 * TEMP: bgMode/onBgModeChange가 오면 배경 비교용 토글을 함께 보여준다.
 */
export default function SettingsPanel({
  settings,
  onChange,
  onClose,
  bgMode,
  onBgModeChange,
}: {
  settings: Settings;
  onChange: (next: Settings) => void;
  onClose: () => void;
  bgMode?: BgMode;
  onBgModeChange?: (mode: BgMode) => void;
}) {
  return (
    <div className="anim-modal-pop w-64 rounded-xl border-2 border-sky-800/60 bg-[#0d1830]/95 p-4 shadow-2xl">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold">⚙️ 설정</h3>
        <button
          onClick={onClose}
          className="cursor-pointer rounded bg-white/10 px-2 py-0.5 text-xs hover:bg-white/20"
        >
          ✕
        </button>
      </div>

      <Slider
        label="BGM 볼륨"
        value={settings.bgmVolume}
        min={0}
        max={1}
        step={0.01}
        display={`${Math.round(settings.bgmVolume * 100)}%`}
        onChange={(v) => onChange({ ...settings, bgmVolume: v })}
      />
      <Slider
        label="효과음 볼륨"
        value={settings.sfxVolume}
        min={0}
        max={1}
        step={0.01}
        display={`${Math.round(settings.sfxVolume * 100)}%`}
        onChange={(v) => onChange({ ...settings, sfxVolume: v })}
      />
      <Slider
        label="마우스 감도 (낚시꾼 속도)"
        value={settings.sensitivity}
        min={0.03}
        max={0.3}
        step={0.01}
        display={`${Math.round(((settings.sensitivity - 0.03) / 0.27) * 100)}%`}
        onChange={(v) => onChange({ ...settings, sensitivity: v })}
      />

      {/* TEMP: 배경 비교용 임시 토글 — layered/solid 판단이 끝나면 이 블록과 관련 프롭 제거 */}
      {bgMode && onBgModeChange && (
        <div className="mt-3">
          <div className="text-xs text-white/70">배경 (임시 비교용)</div>
          <div className="mt-1 flex gap-1.5">
            <ModeButton active={bgMode === "layered"} onClick={() => onBgModeChange("layered")}>
              레이어
            </ModeButton>
            <ModeButton active={bgMode === "solid"} onClick={() => onBgModeChange("solid")}>
              통짜
            </ModeButton>
          </div>
        </div>
      )}
    </div>
  );
}

/* TEMP: 배경 비교 토글 버튼 */
function ModeButton({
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
      className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${
        active ? "bg-amber-400 text-[#14243a]" : "bg-white/10 text-white/60 hover:bg-white/20"
      }`}
    >
      {children}
    </button>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="mt-3 block">
      <div className="flex justify-between text-xs text-white/70">
        <span>{label}</span>
        <span>{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 w-full cursor-pointer accent-amber-400"
      />
    </label>
  );
}
