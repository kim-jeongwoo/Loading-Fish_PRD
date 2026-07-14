import type { DexState, Settings, StageState } from "@/types";

const KEYS = {
  dex: "awaitFishing.dex.v1",
  stage: "awaitFishing.stage.v1",
  settings: "awaitFishing.settings.v1",
} as const;

export const DEFAULT_SETTINGS: Settings = {
  bgmVolume: 0.5,
  sfxVolume: 0.7,
  sensitivity: 0.1,
};

export const DEFAULT_STAGE_STATE: StageState = {
  current: 1,
  unlocked: 1,
};

function load<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) } as T;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장 실패(용량 초과 등)는 게임 진행을 막지 않는다
  }
}

export function loadDex(): DexState {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEYS.dex);
    return raw ? (JSON.parse(raw) as DexState) : {};
  } catch {
    return {};
  }
}

export function saveDex(dex: DexState) {
  save(KEYS.dex, dex);
}

export function loadStageState(): StageState {
  return load(KEYS.stage, DEFAULT_STAGE_STATE);
}

export function saveStageState(state: StageState) {
  save(KEYS.stage, state);
}

export function loadSettings(): Settings {
  return load(KEYS.settings, DEFAULT_SETTINGS);
}

export function saveSettings(settings: Settings) {
  save(KEYS.settings, settings);
}
