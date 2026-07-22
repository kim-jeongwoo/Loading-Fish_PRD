import type { DexState, Flags, RidesState, SessionState, Settings, StageState } from "@/types";

const PREFIX = "loadingFishing.";
/** 구 게임명(await 낚시터) 시절 키 — 최초 로드시 1회 마이그레이션 */
const LEGACY_PREFIX = "awaitFishing.";

/**
 * 데이터 버전 — 올리면 모든 사용자의 저장 데이터가 부팅 시 자동 초기화된다 (버전 버스트).
 * 세이브 포맷이 크게 바뀌거나 전 사용자를 처음부터 시작시키고 싶을 때 +1.
 * v2: 2026-07 마무리 라운드 — 기존 테스트 플레이어 전원 리셋.
 */
export const DATA_VERSION = 2;
const VERSION_KEY = `${PREFIX}dataVersion`;

const KEYS = {
  dex: `${PREFIX}dex.v1`,
  stage: `${PREFIX}stage.v1`,
  settings: `${PREFIX}settings.v1`,
  rides: `${PREFIX}rides.v1`,
  session: `${PREFIX}session.v1`,
  flags: `${PREFIX}flags.v1`,
} as const;

export const DEFAULT_SETTINGS: Settings = {
  bgmVolume: 0.5,
  sfxVolume: 0.7,
  sensitivity: 0.1,
};

export const DEFAULT_STAGE_STATE: StageState = { current: 1, unlocked: 1, dreamVisits: 0 };
export const DEFAULT_RIDES: RidesState = { owned: [], riding: null };
export const DEFAULT_SESSION: SessionState = { inDream: false, stage: 1, catches: [] };
export const DEFAULT_FLAGS: Flags = {
  seenIntro: false,
  seenTutorial: false,
  unseenLegends: [],
  lastDevPose: "",
};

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
  const st = load(KEYS.stage, DEFAULT_STAGE_STATE);
  // dreamVisits 도입 전 저장본: 방 tier가 내려가지 않게 해금 수준으로 백필
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(KEYS.stage);
      if (raw && JSON.parse(raw).dreamVisits === undefined) st.dreamVisits = st.unlocked;
    } catch {
      /* 무시 */
    }
  }
  return st;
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

export function loadRides(): RidesState {
  return load(KEYS.rides, DEFAULT_RIDES);
}

export function saveRides(rides: RidesState) {
  save(KEYS.rides, rides);
}

export function loadSession(): SessionState {
  return load(KEYS.session, DEFAULT_SESSION);
}

export function saveSession(session: SessionState) {
  save(KEYS.session, session);
}

export function clearSession() {
  save(KEYS.session, DEFAULT_SESSION);
}

export function loadFlags(): Flags {
  return load(KEYS.flags, DEFAULT_FLAGS);
}

export function saveFlags(flags: Flags) {
  save(KEYS.flags, flags);
}

/** 게임 초기화 — loadingFishing.* (및 구 awaitFishing.*) 키 전체 삭제 */
export function resetAll() {
  if (typeof window === "undefined") return;
  try {
    const doomed: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && (k.startsWith(PREFIX) || k.startsWith(LEGACY_PREFIX))) doomed.push(k);
    }
    doomed.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    /* 무시 */
  }
}

/**
 * 버전 버스트 — 부팅 시 저장된 데이터 버전이 없거나 DATA_VERSION과 다르면
 * 저장 데이터 전체를 삭제(resetAll)하고 새 버전을 기록한다.
 * 반드시 다른 load* 호출보다 먼저 실행할 것 (GameApp 부팅 시).
 * @returns 초기화가 발동했으면 true
 */
export function ensureDataVersion(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const stored = window.localStorage.getItem(VERSION_KEY);
    if (stored === String(DATA_VERSION)) return false;
    resetAll();
    window.localStorage.setItem(VERSION_KEY, String(DATA_VERSION));
    return true;
  } catch {
    return false;
  }
}
