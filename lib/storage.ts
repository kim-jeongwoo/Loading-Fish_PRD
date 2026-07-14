import type { DexState, Flags, ItemsState, Settings, StageState } from "@/types";

const PREFIX = "loadingFishing.";
/** 구 게임명(await 낚시터) 시절 키 — 최초 로드시 1회 마이그레이션 */
const LEGACY_PREFIX = "awaitFishing.";

const KEYS = {
  dex: `${PREFIX}dex.v1`,
  stage: `${PREFIX}stage.v1`,
  settings: `${PREFIX}settings.v1`,
  items: `${PREFIX}items.v1`,
  flags: `${PREFIX}flags.v1`,
} as const;

export const DEFAULT_SETTINGS: Settings = {
  bgmVolume: 0.5,
  sfxVolume: 0.7,
  sensitivity: 0.1,
};

export const DEFAULT_STAGE_STATE: StageState = { current: 1, unlocked: 1 };
export const DEFAULT_ITEMS: ItemsState = { owned: [], worn: [] };
export const DEFAULT_FLAGS: Flags = { seenIntro: false, seenTutorial: false };

let migrated = false;
/** awaitFishing.* → loadingFishing.* 데이터 마이그레이션 (새 키가 없을 때만) */
function migrateLegacy() {
  if (migrated || typeof window === "undefined") return;
  migrated = true;
  try {
    for (const k of ["dex", "stage", "settings"] as const) {
      const nk = `${PREFIX}${k}.v1`;
      const old = window.localStorage.getItem(`${LEGACY_PREFIX}${k}.v1`);
      if (old && !window.localStorage.getItem(nk)) window.localStorage.setItem(nk, old);
    }
  } catch {
    /* 마이그레이션 실패는 무시 — 새 데이터로 시작 */
  }
}

function load<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  migrateLegacy();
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
  migrateLegacy();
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

export function loadItems(): ItemsState {
  return load(KEYS.items, DEFAULT_ITEMS);
}

export function saveItems(items: ItemsState) {
  save(KEYS.items, items);
}

export function loadFlags(): Flags {
  return load(KEYS.flags, DEFAULT_FLAGS);
}

export function saveFlags(flags: Flags) {
  save(KEYS.flags, flags);
}
