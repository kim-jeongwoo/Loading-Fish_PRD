"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import CardPopup from "@/components/CardPopup";
import DexBook from "@/components/DexBook";
import Fisher, {
  anchorsFor,
  FISHER_SIZE,
  RIDE_INFO,
  rideSrc,
  type FisherState,
} from "@/components/Fisher";
import PixelImage from "@/components/PixelImage";
import Scene from "@/components/Scene";
import SettingsPanel from "@/components/SettingsPanel";
import StageDock from "@/components/StageDock";
import Tutorial from "@/components/Tutorial";
import { cardById, cardsOfStage, fishSrc, normalCardsOfStage } from "@/data/cards";
import { getStage, STAGES, UNLOCK_COUNT, WAKE_CATCH_COUNT } from "@/data/stages";
import { bgm } from "@/lib/bgm";
import { DEV_DRAW_MODE } from "@/lib/config";
import { drawCard } from "@/lib/gacha";
import {
  initAudio,
  playAcquire,
  playExclaim,
  playLegend,
  playRelease,
  playSplash,
  playUnlock,
  setSfxVolume,
} from "@/lib/sound";
import {
  clearSession,
  DEFAULT_RIDES,
  DEFAULT_SETTINGS,
  loadDex,
  loadFlags,
  loadRides,
  loadSession,
  loadSettings,
  loadStageState,
  saveDex,
  saveFlags,
  saveRides,
  saveSession,
  saveSettings,
  saveStageState,
} from "@/lib/storage";
import type { Card, DexState, Phase, RidesState, Settings, StageId } from "@/types";

// ── 게임 상수 (낚시꾼 106px 스케일 기준) ─────────────────────
// 낚시꾼은 마우스를 따라 화면 어디든 자유 이동. 수면 밴드(scene 실측) 근처에
// 멈춰 있을 때만 자동 캐스팅하고, 바늘은 낚시꾼 앞쪽 가장 가까운 물 위에 던진다.
const CAST_STILL_MS = 900; // 이만큼 멈추면 자동 캐스팅
const BITE_MIN_MS = 5000; // 입질 최소 대기
const BITE_MAX_MS = 14000; // 입질 최대 대기
const BITE_WINDOW_MS = 2500; // 입질 후 클릭 허용 시간
const CATCH_ANIM_MS = 900; // 물고기 튀어오르는 연출 시간
const RECAST_DELAY_MS = 1500; // 팝업 닫은 뒤 재캐스팅까지
const NEAR_WATER_PX = 36; // 수면 밴드 위아래 허용 여유
const REEL_DIST_X = 147; // 바늘에서 x로 이만큼 멀어지면 줄 걷기 (160의 0.92배)
const REEL_DIST_Y = 110; // 바늘에서 y로 이만큼 멀어지면 줄 걷기 (120의 0.92배)
const HOOK_DX = 56; // 캐스팅 지점: 낚시꾼 중심에서 앞쪽(바라보는 방향)으로
const FLIP_HYST = 0.12; // 좌우 반전 히스테리시스 (화면폭 비율)

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

interface RiseFx {
  card: Card;
  x: number;
  y: number;
  key: number;
}

/** 스테이지5 클리어(일반 카드 8종) 여부 — 이후 꿈 진입은 랜덤 스테이지 시작 (전설은 미포함) */
function stage5Cleared(dex: DexState): boolean {
  return normalCardsOfStage(5).filter((c) => dex[c.id]).length >= UNLOCK_COUNT;
}

export default function Game({ onWake }: { onWake: () => void }) {
  // ── React 상태 (렌더링용) ──────────────────────────────
  const [phase, setPhase] = useState<Phase>("idle");
  const [stage, setStage] = useState<StageId>(1);
  const [unlocked, setUnlocked] = useState<StageId>(1);
  const [dreamVisits, setDreamVisits] = useState(0);
  const [dex, setDex] = useState<DexState>({});
  const [rides, setRides] = useState<RidesState>(DEFAULT_RIDES);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [caught, setCaught] = useState<{ card: Card; isNew: boolean } | null>(null);
  const [rideGet, setRideGet] = useState<StageId | null>(null);
  const [teaser, setTeaser] = useState(false);
  const [showDex, setShowDex] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showHarvest, setShowHarvest] = useState(false);
  /** "지금 깨어나기"(조기 기상) 확인 팝업 */
  const [confirmWake, setConfirmWake] = useState(false);
  const [celebrate, setCelebrate] = useState<StageId | null>(null);
  /** 전설 획득 순간 금빛 플래시+파티클 (key 증가로 재생) */
  const [legendFx, setLegendFx] = useState(0);
  const [ripple, setRipple] = useState<{ x: number; y: number; key: number } | null>(null);
  const [rise, setRise] = useState<RiseFx | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [castDir, setCastDir] = useState<1 | -1>(1);
  /** UI 위에 마우스가 있으면 낚시꾼 대신 화살표 커서 */
  const [uiHover, setUiHover] = useState(false);
  /** 이번 꿈(세션)에서 낚은 카드들 — 꿈에서 깨기/수확 요약용 (새로고침 복원됨) */
  const [sessionCards, setSessionCards] = useState<Card[]>([]);

  // ── ref 미러 (rAF 루프와 타이머 콜백은 항상 ref만 읽는다) ──
  const phaseRef = useRef<Phase>("idle");
  const stageRef = useRef<StageId>(1);
  const unlockedRef = useRef<StageId>(1);
  const dexRef = useRef<DexState>({});
  const ridesRef = useRef<RidesState>(DEFAULT_RIDES);
  const settingsRef = useRef<Settings>(DEFAULT_SETTINGS);
  const audioStartedRef = useRef(false);
  const rippleKeyRef = useRef(0);
  const dirRef = useRef<1 | -1>(1);
  const fisherStateRef = useRef<FisherState>("idle");
  const uiHoverRef = useRef(false);
  const bandRef = useRef<{ top: number; bottom: number }>({ top: 0.55, bottom: 0.86 });
  /** 탈것 획득 연출 뒤에 이어서 띄울 모달 (해금 축하 / 스테이지6 티저) */
  const pendingAfterRideRef = useRef<{ celebrate?: StageId; teaser?: boolean }>({});

  const containerRef = useRef<HTMLDivElement>(null);
  const fisherRef = useRef<HTMLDivElement>(null);
  const hookRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<SVGLineElement>(null);

  const pos = useRef({
    fisherX: -1,
    fisherY: -1,
    targetX: -1,
    targetY: -1,
    castX: 0,
    castY: 0,
    stillMs: 0,
  });

  const biteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const biteWindow = useRef<ReturnType<typeof setTimeout> | null>(null);
  const catchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const go = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  const clearTimers = useCallback(() => {
    for (const t of [biteTimer, biteWindow, catchTimer, recastTimer]) {
      if (t.current) {
        clearTimeout(t.current);
        t.current = null;
      }
    }
  }, []);

  // ── 게임 로직 (ref만 읽으므로 최초 렌더 클로저로도 안전) ──
  const spawnRipple = useCallback(() => {
    rippleKeyRef.current += 1;
    setRipple({ x: pos.current.castX, y: pos.current.castY + 4, key: rippleKeyRef.current });
  }, []);

  const scheduleBite = useCallback(() => {
    if (biteTimer.current) clearTimeout(biteTimer.current);
    const wait = BITE_MIN_MS + Math.random() * (BITE_MAX_MS - BITE_MIN_MS);
    biteTimer.current = setTimeout(() => {
      if (phaseRef.current !== "waiting") return;
      // 낚시꾼이 UI 뒤에 숨어 있으면 입질을 미룬다 (hover 해제 시 재예약)
      if (uiHoverRef.current) {
        biteTimer.current = null;
        return;
      }
      go("bite");
      playExclaim();
      playSplash(true);
      spawnRipple();
      biteWindow.current = setTimeout(() => {
        if (phaseRef.current !== "bite") return;
        go("waiting");
        scheduleBite();
      }, BITE_WINDOW_MS);
    }, wait);
  }, [go, spawnRipple]);

  const nearWater = useCallback((feetY: number, h: number) => {
    const band = bandRef.current;
    return feetY >= band.top * h - NEAR_WATER_PX && feetY <= band.bottom * h + NEAR_WATER_PX;
  }, []);

  const cast = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const ph = phaseRef.current;
    if (ph !== "idle" && ph !== "cooldown") return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const p = pos.current;
    // 수면에서 멀거나 낚시꾼이 UI 뒤에 숨어 있으면 캐스팅하지 않는다
    if (!nearWater(p.fisherY, h) || uiHoverRef.current) {
      if (ph === "cooldown") go("idle");
      return;
    }
    let dir = dirRef.current;
    const spaceR = w - p.fisherX;
    const spaceL = p.fisherX;
    if (dir === 1 && spaceL > spaceR + w * FLIP_HYST) dir = -1;
    else if (dir === -1 && spaceR > spaceL + w * FLIP_HYST) dir = 1;
    dirRef.current = dir;
    setCastDir(dir);
    const band = bandRef.current;
    p.castX = clamp(p.fisherX + dir * HOOK_DX, 16, w - 16);
    p.castY = clamp(p.fisherY, band.top * h + 12, band.bottom * h - 6);
    go("waiting");
    playSplash();
    spawnRipple();
    scheduleBite();
  }, [go, nearWater, scheduleBite, spawnRipple]);

  const reelIn = useCallback(() => {
    clearTimers();
    go("idle");
    pos.current.stillMs = 0;
  }, [clearTimers, go]);

  /**
   * 입질 성공 → catch 연출 → 카드 등록 + 팝업.
   * 개발 모드에서 전량 수집 스테이지는 수집 완료 카드가 다시 낚인다 —
   * 도감에 중복 등록하지 않고 세션 카운트만 올린다 (꿈에서 깨기 조건용).
   */
  const onCatchSuccess = useCallback(() => {
    if (biteWindow.current) {
      clearTimeout(biteWindow.current);
      biteWindow.current = null;
    }
    go("catch");
    playSplash();
    rippleKeyRef.current += 1;
    const at = { x: pos.current.castX, y: pos.current.castY, key: rippleKeyRef.current };

    const card = drawCard(stageRef.current, dexRef.current);
    if (!card) return; // 빈 풀 (발생하지 않음)

    setRise({ card, ...at });
    catchTimer.current = setTimeout(() => {
      const prev = dexRef.current;
      const isNew = !prev[card.id];

      // 개발 모드의 반복 낚기(전량 수집 스테이지)는 도감을 건드리지 않는다
      if (isNew || !DEV_DRAW_MODE) {
        const nextDex: DexState = {
          ...prev,
          [card.id]: {
            count: (prev[card.id]?.count ?? 0) + 1,
            firstCaughtAt: prev[card.id]?.firstCaughtAt ?? Date.now(),
          },
        };
        dexRef.current = nextDex;
        setDex(nextDex);
      }

      setRise(null);
      setCaught({ card, isNew });
      setSessionCards((prev2) => [...prev2, card]);
      go("popup");
      if (card.type === "legend") {
        // 전설 획득 — 전용 획득음 + 금빛 플래시 + 방 전시 예약 (복귀 시 반짝+토스트)
        playLegend();
        setLegendFx((k) => k + 1);
        const flags = loadFlags();
        if (!flags.unseenLegends.includes(card.id)) {
          saveFlags({ ...flags, unseenLegends: [...flags.unseenLegends, card.id] });
        }
      } else if (card.type === "tip") playAcquire();
      else playRelease();

      // 스테이지 클리어 판정 (일반 카드 기준, 전설 제외) — 정확히 8종째를 채우는 순간에만 발화
      if (isNew && card.type !== "legend") {
        const collected = normalCardsOfStage(stageRef.current).filter(
          (c) => dexRef.current[c.id]
        ).length;
        if (collected === UNLOCK_COUNT) {
          const s = stageRef.current;
          const pending: { celebrate?: StageId; teaser?: boolean } = {};

          if (s === unlockedRef.current && s < STAGES.length) {
            const next = (s + 1) as StageId;
            unlockedRef.current = next;
            setUnlocked(next);
            pending.celebrate = next;
          }
          if (s === 5) pending.teaser = true;

          if (!ridesRef.current.owned.includes(s)) {
            const nextRides: RidesState = {
              ...ridesRef.current,
              owned: [...ridesRef.current.owned, s],
            };
            ridesRef.current = nextRides;
            setRides(nextRides);
            pendingAfterRideRef.current = pending;
            setRideGet(s);
            playUnlock();
          } else if (pending.celebrate) {
            setCelebrate(pending.celebrate);
            playUnlock();
          } else if (pending.teaser) {
            setTeaser(true);
            playUnlock();
          }
        }
      }
    }, CATCH_ANIM_MS);
  }, [go]);

  const closePopup = useCallback(() => {
    setCaught(null);
    go("cooldown");
    recastTimer.current = setTimeout(() => {
      if (phaseRef.current === "cooldown") cast();
    }, RECAST_DELAY_MS);
  }, [cast, go]);

  /** 탈것 획득 연출 닫기 → 이어서 해금 축하/티저 표시 */
  const closeRideGet = useCallback(() => {
    setRideGet(null);
    const pending = pendingAfterRideRef.current;
    pendingAfterRideRef.current = {};
    if (pending.celebrate) setCelebrate(pending.celebrate);
    else if (pending.teaser) setTeaser(true);
  }, []);

  const ensureAudio = useCallback(() => {
    initAudio();
    if (!audioStartedRef.current) {
      audioStartedRef.current = true;
      setSfxVolume(settingsRef.current.sfxVolume);
      bgm.setVolume(settingsRef.current.bgmVolume);
      bgm.play(stageRef.current);
    }
  }, []);

  const switchStage = useCallback(
    (s: StageId) => {
      if (s === stageRef.current || s > unlockedRef.current) return;
      clearTimers();
      go("idle");
      pos.current.stillMs = 0;
      stageRef.current = s;
      setStage(s);
      if (audioStartedRef.current) bgm.play(s);
    },
    [clearTimers, go]
  );

  const toggleRide = useCallback((id: StageId) => {
    const cur = ridesRef.current;
    if (!cur.owned.includes(id)) return;
    const next: RidesState = { ...cur, riding: cur.riding === id ? null : id };
    ridesRef.current = next;
    setRides(next);
  }, []);

  /** 꿈에서 깨기 — 세션 종료 후 방으로 */
  const wakeUp = useCallback(() => {
    clearSession();
    onWake();
  }, [onWake]);

  // ── 저장된 상태 로드 + 세션 복원/시작 ───────────────────
  useEffect(() => {
    const d = loadDex();
    const st = loadStageState();
    const se = loadSettings();
    const rd = loadRides();
    const sess = loadSession();

    // 과거(탈것 도입 전)에 이미 클리어한 스테이지의 탈것을 소급 지급 (연출 없이, 일반 카드 기준)
    const backfilled = STAGES.map((s) => s.id).filter(
      (id) => normalCardsOfStage(id).filter((c) => d[c.id]).length >= UNLOCK_COUNT
    );
    const owned = Array.from(new Set([...rd.owned, ...backfilled])) as StageId[];
    const rd2: RidesState = { ...rd, owned };

    let cur = st.current;
    let visits = st.dreamVisits;
    let restored: Card[] = [];

    if (sess.inDream) {
      // 새로고침 복원 — 같은 꿈을 이어간다 (방문 수 증가 없음)
      cur = sess.stage;
      restored = sess.catches.map(cardById).filter((c): c is Card => !!c);
    } else {
      // 새 꿈 진입 — 방문 수 +1, 스테이지5 클리어 후에는 랜덤 스테이지 시작
      visits += 1;
      if (stage5Cleared(d)) {
        cur = (1 + Math.floor(Math.random() * STAGES.length)) as StageId;
      }
      saveSession({ inDream: true, stage: cur, catches: [] });
    }

    dexRef.current = d;
    setDex(d);
    stageRef.current = cur;
    setStage(cur);
    unlockedRef.current = st.unlocked;
    setUnlocked(st.unlocked);
    setDreamVisits(visits);
    settingsRef.current = se;
    setSettings(se);
    ridesRef.current = rd2;
    setRides(rd2);
    setSessionCards(restored);
    setShowTutorial(!loadFlags().seenTutorial);
    saveStageState({ current: cur, unlocked: st.unlocked, dreamVisits: visits });
    setLoaded(true);
  }, []);

  // ── 저장 & 즉시 반영 ───────────────────────────────────
  useEffect(() => {
    if (loaded) saveDex(dex);
  }, [dex, loaded]);

  useEffect(() => {
    if (loaded) saveStageState({ current: stage, unlocked, dreamVisits });
  }, [stage, unlocked, dreamVisits, loaded]);

  useEffect(() => {
    if (loaded) saveRides(rides);
  }, [rides, loaded]);

  // 세션 스냅샷 (새로고침 복원용) — 낚을 때/스테이지 이동 때마다 갱신
  useEffect(() => {
    if (loaded) saveSession({ inDream: true, stage, catches: sessionCards.map((c) => c.id) });
  }, [sessionCards, stage, loaded]);

  useEffect(() => {
    settingsRef.current = settings;
    setSfxVolume(settings.sfxVolume);
    bgm.setVolume(settings.bgmVolume);
    if (loaded) saveSettings(settings);
  }, [settings, loaded]);

  // 수면 밴드 (scene.png 실측치)
  useEffect(() => {
    const meta = getStage(stage);
    bandRef.current = { top: meta.scene.waterTop, bottom: meta.scene.waterBottom };
  }, [stage]);

  // 스프라이트 예열 — 포즈/느낌표/이 스테이지 물고기/보유 탈것
  useEffect(() => {
    if (!loaded) return;
    const urls = [
      "/assets/fisher/idle.png",
      "/assets/fisher/bite.png",
      "/assets/fisher/catch.png",
      "/assets/ui/exclaim.png",
      ...cardsOfStage(stage).map((c) => fishSrc(c)),
      ...rides.owned.map((id) => rideSrc(id)),
    ];
    for (const u of urls) {
      const img = new Image();
      img.src = u;
    }
  }, [stage, loaded, rides.owned]);

  const fisherState: FisherState =
    phase === "bite" ? "bite" : phase === "catch" || phase === "popup" ? "catch" : "idle";
  useEffect(() => {
    fisherStateRef.current = fisherState;
  }, [fisherState]);

  // UI hover 동안 입질 일시정지: 낚시꾼이 숨어 클릭할 수 없는 상태라
  // 진행 중 입질은 조용히 되돌리고, 예약된 입질은 취소했다가 벗어나면 재예약
  useEffect(() => {
    if (uiHover) {
      if (phaseRef.current === "bite") {
        if (biteWindow.current) {
          clearTimeout(biteWindow.current);
          biteWindow.current = null;
        }
        go("waiting");
      }
      if (biteTimer.current) {
        clearTimeout(biteTimer.current);
        biteTimer.current = null;
      }
    } else if (phaseRef.current === "waiting" && !biteTimer.current) {
      scheduleBite();
    }
  }, [uiHover, go, scheduleBite]);

  useEffect(() => clearTimers, [clearTimers]);

  // ── rAF 루프: lerp 이동 · 패럴랙스 · 바늘/낚싯줄 · 자동 캐스팅 ──
  // 탭이 숨겨지면 브라우저가 rAF를 멈추므로 게임도 자연스럽게 일시정지된다 (의도된 동작).
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const el = containerRef.current;
      if (!el) return;
      const dt = Math.min(50, Math.max(0, t - last));
      last = t;
      const w = el.clientWidth;
      const h = el.clientHeight;
      const p = pos.current;
      if (p.targetX < 0) {
        p.targetX = w / 2;
        p.targetY = h * 0.5;
      }
      if (p.fisherX < 0) {
        p.fisherX = p.targetX;
        p.fisherY = p.targetY;
      }

      const k = Math.min(1, settingsRef.current.sensitivity * (dt / 16.7));
      p.fisherX += (p.targetX - p.fisherX) * k;
      p.fisherY += (p.targetY - p.fisherY) * k;
      p.fisherX = clamp(p.fisherX, 40, w - 40);
      p.fisherY = clamp(p.fisherY, 90, h - 8);

      const a = anchorsFor(fisherStateRef.current, ridesRef.current.riding);
      if (fisherRef.current) {
        fisherRef.current.style.transform = `translate(${p.fisherX - a.centerX * FISHER_SIZE}px, ${
          p.fisherY - a.feet * FISHER_SIZE
        }px)`;
      }

      el.style.setProperty("--mx", ((p.targetX / w) * 2 - 1).toFixed(3));

      const ph = phaseRef.current;
      const dir = dirRef.current;
      const hookOn = ph === "waiting" || ph === "bite";
      // 입질 시 줄/바늘이 살짝 흔들린다
      const jitter = ph === "bite" ? Math.sin(t * 0.03) * 2.5 : 0;
      if (hookRef.current) {
        hookRef.current.style.opacity = hookOn ? "1" : "0";
        hookRef.current.style.transform = `translate(${p.castX - 7 + jitter}px, ${p.castY - 8}px)`;
      }
      if (lineRef.current) {
        const tipX = p.fisherX + dir * (a.rodTipX - a.centerX) * FISHER_SIZE;
        const tipY = p.fisherY - (a.feet - a.rodTipY) * FISHER_SIZE;
        lineRef.current.style.opacity = hookOn ? "0.9" : "0";
        lineRef.current.setAttribute("x1", String(tipX));
        lineRef.current.setAttribute("y1", String(tipY));
        lineRef.current.setAttribute("x2", String(p.castX + jitter));
        lineRef.current.setAttribute("y2", String(p.castY - 6));
      }

      const inWater = nearWater(p.fisherY, h);
      if (ph === "idle") {
        // UI 위(낚시꾼 숨김)에서는 자동 캐스팅하지 않는다
        if (
          !uiHoverRef.current &&
          Math.abs(p.targetX - p.fisherX) < 4 &&
          Math.abs(p.targetY - p.fisherY) < 4 &&
          inWater
        ) {
          p.stillMs += dt;
          if (p.stillMs >= CAST_STILL_MS) {
            p.stillMs = 0;
            cast();
          }
        } else {
          p.stillMs = 0;
        }
      } else {
        p.stillMs = 0;
      }

      if (
        (ph === "waiting" || ph === "bite") &&
        (Math.abs(p.fisherX - p.castX) > REEL_DIST_X || Math.abs(p.fisherY - p.castY) > REEL_DIST_Y)
      ) {
        reelIn();
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [cast, nearWater, reelIn]);

  // ── 입력 ──────────────────────────────────────────────
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    // 인터랙티브 UI 위에서는 낚시꾼 → 화살표 커서 전환.
    // 이때 낚시꾼 목표 좌표는 갱신하지 않는다 — 낚시꾼(과 캐스팅된 줄/바늘)이
    // 제자리에 머물러 줄 걷기가 오발되지 않게.
    const overUI = !!(e.target as Element | null)?.closest?.("[data-ui]");
    if (overUI !== uiHoverRef.current) {
      uiHoverRef.current = overUI;
      setUiHover(overUI);
    }
    if (overUI) return;
    const rect = el.getBoundingClientRect();
    pos.current.targetX = e.clientX - rect.left;
    pos.current.targetY = e.clientY - rect.top;
  };

  const onPointerDown = () => {
    ensureAudio();
    if (phaseRef.current === "bite") onCatchSuccess();
  };

  const stageMeta = getStage(stage);
  const exclaimAnchor = anchorsFor(fisherState, rides.riding);
  const sessionTotal = sessionCards.length;

  return (
    <main
      ref={containerRef}
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      className={`relative h-screen w-screen select-none overflow-hidden ${
        uiHover ? "cursor-pixel-arrow" : "game-cursor-none"
      }`}
    >
      <Scene stage={stageMeta} />

      {/* 낚싯줄 (픽셀풍 — 웜톤, 계단 렌더) */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        shapeRendering="crispEdges"
      >
        <line
          ref={lineRef}
          stroke="#8a5a28"
          strokeWidth="2.5"
          strokeLinecap="square"
          style={{ opacity: 0 }}
        />
      </svg>

      {/* 낚시바늘 (rAF가 위치/표시 제어) */}
      <div
        ref={hookRef}
        className="pointer-events-none absolute left-0 top-0 z-10 will-change-transform"
        style={{ opacity: 0 }}
      >
        <div className={phase === "bite" ? "anim-bobber-shake" : "anim-bobber-idle"}>
          <svg width="14" height="16" viewBox="0 0 14 16" shapeRendering="crispEdges">
            <path
              d="M9 1 v8 a4 4 0 1 1 -7 -2"
              fill="none"
              stroke="#3b2413"
              strokeWidth="4.5"
              strokeLinecap="square"
            />
            <path
              d="M9 1 v8 a4 4 0 1 1 -7 -2"
              fill="none"
              stroke="#e8d9ac"
              strokeWidth="2"
              strokeLinecap="square"
            />
          </svg>
        </div>
      </div>

      {/* 전설 획득 연출 — 은은한 금빛 플래시 + 반짝 파티클 (획득마다 key 재생) */}
      {legendFx > 0 && (
        <div key={legendFx} className="pointer-events-none absolute inset-0 z-[90]">
          <div className="anim-legend-flash absolute inset-0" />
          {[
            [18, 30], [34, 62], [50, 22], [63, 55], [78, 34],
            [26, 78], [45, 42], [70, 72], [86, 58], [12, 50],
          ].map(([left, top], i) => (
            <span
              key={i}
              className="anim-legend-spark absolute text-xl"
              style={{ left: `${left}%`, top: `${top}%`, animationDelay: `${i * 0.09}s` }}
            >
              ✨
            </span>
          ))}
          <p className="anim-legend-spark absolute left-1/2 top-[30%] -translate-x-1/2 text-2xl font-black tracking-widest text-amber-200 drop-shadow-[0_0_12px_rgba(255,215,120,0.9)]">
            전설의 어종이다!
          </p>
        </div>
      )}

      {/* 파문 */}
      {ripple && (
        <div
          key={ripple.key}
          className="anim-ripple pointer-events-none absolute z-[5] h-8 w-8 rounded-full border-2 border-white/60"
          style={{ left: ripple.x - 16, top: ripple.y - 8 }}
        />
      )}

      {/* 물고기가 물에서 튀어오르는 연출 (카드 1:1 이미지) */}
      {phase === "catch" && rise && (
        <div
          key={rise.key}
          className="anim-fish-jump pointer-events-none absolute z-20 h-16 w-16"
          style={{ left: rise.x - 32, top: rise.y - 44 }}
        >
          <PixelImage
            src={fishSrc(rise.card)}
            fit="contain"
            className="h-full w-full drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
            fallback={
              <span className="flex h-full w-full items-center justify-center text-4xl">
                {rise.card.emoji}
              </span>
            }
          />
        </div>
      )}

      {/* ── HUD ── */}
      {/* 좌상단: 타이틀 칩 (어떤 배경에서도 읽히게) */}
      <div className="pointer-events-none absolute left-4 top-4 z-20 rounded-lg border-2 border-black/40 bg-[#1c1410]/70 px-3 py-2 backdrop-blur-[2px]">
        <h1 className="text-lg font-black tracking-tight text-[#f5ecd7]">
          로딩 <span className="text-amber-300">낚시터</span>
        </h1>
        <p className="text-xs text-[#f5ecd7]/75">
          {stageMeta.name} — {stageMeta.subtitle}
        </p>
      </div>

      {/* 우상단: 도감 + 설정 */}
      <div
        data-ui="true"
        className="absolute right-4 top-4 z-30 flex items-start gap-2"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => setShowDex(true)}
          className="rounded-lg border-2 border-black/40 bg-[#1c1410]/70 px-3 py-2 text-sm font-semibold text-[#f5ecd7] backdrop-blur-[2px] hover:bg-[#1c1410]/90"
        >
          📖 도감
        </button>
        <div className="relative">
          <button
            onClick={() => setShowSettings((v) => !v)}
            className="rounded-lg border-2 border-black/40 bg-[#1c1410]/70 px-3 py-2 text-sm text-[#f5ecd7] backdrop-blur-[2px] hover:bg-[#1c1410]/90"
            aria-label="설정"
          >
            ⚙️
          </button>
          {showSettings && (
            <div className="absolute right-0 top-12">
              <SettingsPanel
                settings={settings}
                onChange={setSettings}
                onClose={() => setShowSettings(false)}
              />
            </div>
          )}
        </div>
        {/* 지금 깨어나기 — 8마리 전에도 언제든 (은은한 보조 버튼) */}
        <button
          onClick={() => setConfirmWake(true)}
          className="rounded-lg border border-white/10 bg-[#1c1410]/45 px-2.5 py-2 text-xs text-[#f5ecd7]/45 backdrop-blur-[2px] transition-colors hover:bg-[#1c1410]/80 hover:text-[#f5ecd7]/80"
        >
          🌙 지금 깨어나기
        </button>
      </div>

      {/* 우하단: 스테이지 진행도 + 이동 */}
      <div
        data-ui="true"
        className="absolute bottom-4 right-4 z-20"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <StageDock stage={stage} unlocked={unlocked} dex={dex} onSwitch={switchStage} />
      </div>

      {/* 좌하단: 꿈에서 깨기 (세션 8마리 이후 은은하게 등장 — 반복 낚기 포함) */}
      {sessionTotal >= WAKE_CATCH_COUNT && !showHarvest && (
        <button
          data-ui="true"
          onClick={() => {
            reelIn();
            setShowHarvest(true);
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="anim-wake-in absolute bottom-4 left-4 z-20 rounded-lg border-2 border-amber-300/60 bg-[#1c1410]/70 px-4 py-2.5 text-sm font-bold text-amber-200 backdrop-blur-[2px] hover:bg-[#1c1410]/90"
        >
          🌅 꿈에서 깨기 <span className="font-normal text-[#f5ecd7]/60">(오늘 {sessionTotal}마리)</span>
        </button>
      )}

      {/* 하단 중앙: 조작 힌트 칩 */}
      <p className="pointer-events-none absolute bottom-4 left-1/2 z-10 -translate-x-1/2 rounded-md bg-[#1c1410]/60 px-3 py-1.5 text-xs text-[#f5ecd7]/80">
        낚시꾼을 물가에 데려가 멈추면 찌를 던집니다 · 느낌표가 뜨면 클릭!
      </p>

      {/* 카드 팝업 */}
      {caught && (
        <div data-ui="true" className="absolute inset-0 z-40">
          <CardPopup card={caught.card} isNew={caught.isNew} onClose={closePopup} />
        </div>
      )}

      {/* 탈것 획득 연출 (스테이지 클리어 보상) */}
      {rideGet && (
        <div
          data-ui="true"
          className="absolute inset-0 z-40 flex items-center justify-center bg-black/60"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="anim-modal-pop w-[400px] max-w-[90vw] rounded-xl border-2 border-amber-300 bg-[#14243a] p-6 text-center">
            <p className="text-sm font-bold text-amber-300">⚓ 낚시터의 선물이 도착했다!</p>
            <div className="anim-float-slow mx-auto mt-4 flex h-40 w-40 items-center justify-center rounded-lg bg-[#1d3552]">
              <PixelImage
                src={rideSrc(rideGet)}
                fit="contain"
                className="h-36 w-36 drop-shadow-[0_0_14px_rgba(252,211,77,0.55)]"
                fallback={<span className="text-6xl">⛵</span>}
              />
            </div>
            <h2 className="mt-3 text-xl font-bold text-white">{RIDE_INFO[rideGet].name}</h2>
            <p className="mt-1 text-sm text-white/70">{RIDE_INFO[rideGet].desc}</p>
            <p className="mt-3 text-xs text-white/50">선착장에 정박! (도감 → ⚓ 선착장에서 탑승)</p>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => {
                  toggleRide(rideGet);
                  closeRideGet();
                }}
                className="flex-1 rounded-lg bg-amber-400 py-2.5 font-bold text-[#14243a] hover:bg-amber-300"
              >
                바로 탑승!
              </button>
              <button
                onClick={closeRideGet}
                className="flex-1 rounded-lg bg-white/10 py-2.5 font-semibold text-white/80 hover:bg-white/20"
              >
                나중에
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 스테이지6 티저 (스테이지5 클리어) */}
      {teaser && (
        <div
          data-ui="true"
          className="absolute inset-0 z-40 flex items-center justify-center bg-black/60"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="anim-modal-pop w-[420px] max-w-[90vw] rounded-xl border-4 border-[#3b2413] bg-[#fdf7e3] p-6 text-center text-[#3b2413] shadow-[6px_6px_0_rgba(0,0,0,0.4)]">
            <p className="text-xs font-black tracking-widest text-[#a8905f]">COMING SOON</p>
            <h2 className="mt-2 text-2xl font-black tracking-tight">
              스테이지 6 <span className="text-amber-600">— 출시 예정</span>
            </h2>
            <div className="mx-auto mt-4 flex h-24 w-full items-center justify-center rounded-lg border-2 border-dashed border-[#c9b990] bg-[#efe2bf]">
              <span className="anim-twinkle text-4xl">🌌 🎣 ❓</span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[#5a4630]">
              구름 위보다 더 높은 곳의 낚시터를 준비 중입니다.
              <br />
              모든 낚시터를 정복한 당신 — 오늘은 개운하게 일어나 볼까요?
            </p>
            <div className="mt-5 flex gap-2">
              <button
                onClick={() => {
                  setTeaser(false);
                  reelIn();
                  setShowHarvest(true);
                }}
                className="flex-1 rounded-lg border-2 border-[#3b2413] bg-amber-400 py-2.5 font-bold hover:bg-amber-300"
              >
                🌅 꿈에서 깨기
              </button>
              <button
                onClick={() => setTeaser(false)}
                className="flex-1 rounded-lg border-2 border-[#3b2413] bg-[#e5d5ae] py-2.5 font-semibold hover:bg-[#dcc99c]"
              >
                조금만 더 낚시
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 지금 깨어나기 확인 팝업 (8마리 전 조기 기상) */}
      {confirmWake && (
        <div
          data-ui="true"
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/60"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="anim-modal-pop w-[360px] max-w-[90vw] rounded-xl border-2 border-sky-300/50 bg-[#14243a] p-6 text-center">
            <div className="anim-float-slow text-4xl">🌙</div>
            <h2 className="mt-3 text-lg font-bold text-sky-200">아직 꿈이 얕은데, 깨어날까요?</h2>
            <p className="mt-2 text-sm text-white/60">
              지금까지 낚은 {sessionTotal}마리는 그대로 챙겨갑니다.
            </p>
            <div className="mt-5 flex gap-2">
              <button
                onClick={() => setConfirmWake(false)}
                className="flex-1 rounded-lg bg-white/10 py-2.5 font-semibold text-white/80 hover:bg-white/20"
              >
                조금 더 꿈꾸기
              </button>
              <button
                onClick={() => {
                  setConfirmWake(false);
                  reelIn();
                  setShowHarvest(true);
                }}
                className="flex-1 rounded-lg bg-amber-400 py-2.5 font-bold text-[#14243a] hover:bg-amber-300"
              >
                깨어나기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 오늘의 수확 (꿈에서 깨기) */}
      {showHarvest && (
        <div
          data-ui="true"
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/60"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="anim-modal-pop max-h-[80vh] w-[440px] max-w-[92vw] overflow-y-auto rounded-xl border-2 border-amber-300/70 bg-[#14243a] p-6">
            <h2 className="text-center text-lg font-black text-amber-300">🌅 오늘의 수확</h2>
            <p className="mt-1 text-center text-xs text-white/60">
              이번 꿈에서 낚은 것들 — 총 {sessionTotal}마리
            </p>
            {sessionTotal === 0 && (
              <p className="mt-4 rounded-lg bg-white/5 px-3 py-4 text-center text-sm text-white/70">
                허탕도 낚시다 — 물멍만으로도 충분히 쉬었다. 🎣
              </p>
            )}
            <div className="mt-4 space-y-1.5">
              {sessionCards.map((c, i) => (
                <div
                  key={`${c.id}-${i}`}
                  className={`group relative flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm ${
                    c.type === "legend"
                      ? "border border-amber-300/50 bg-amber-500/15"
                      : c.type === "tip"
                        ? "bg-emerald-500/15"
                        : "bg-rose-500/15"
                  }`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center">
                    <PixelImage
                      src={fishSrc(c)}
                      fit="contain"
                      className="h-7 w-7"
                      fallback={<span>{c.emoji}</span>}
                    />
                  </span>
                  <span className="flex-1 truncate font-semibold text-white/90">{c.name}</span>
                  <span
                    className={`text-[10px] font-bold ${
                      c.type === "legend"
                        ? "text-amber-300"
                        : c.type === "tip"
                          ? "text-emerald-300"
                          : "text-rose-300"
                    }`}
                  >
                    {c.type === "legend" ? "★ 전설" : c.type === "tip" ? "꿀팁" : "놓아줌"}
                  </span>
                  {/* hover 시 한 줄 요약 툴팁 (픽셀풍) */}
                  <span className="tooltip-pixel">{c.summary}</span>
                </div>
              ))}
            </div>
            <button
              onClick={wakeUp}
              className="mt-5 w-full rounded-lg bg-amber-400 py-2.5 font-bold text-[#14243a] hover:bg-amber-300"
            >
              개운하게 일어나기
            </button>
            <button
              onClick={() => setShowHarvest(false)}
              className="mt-2 w-full rounded-lg bg-white/10 py-2 text-sm font-semibold text-white/80 hover:bg-white/20"
            >
              조금만 더 낚시하기
            </button>
          </div>
        </div>
      )}

      {/* 도감 책 모달 */}
      {showDex && (
        <div
          data-ui="true"
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-8"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => setShowDex(false)}
        >
          <div
            className="anim-modal-pop relative h-full max-h-[560px] w-[820px] max-w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <DexBook
              dex={dex}
              rides={rides}
              onToggleRide={toggleRide}
              onClose={() => setShowDex(false)}
            />
          </div>
        </div>
      )}

      {/* 스테이지 해금 축하 연출 */}
      {celebrate && (
        <div
          data-ui="true"
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/60"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="anim-modal-pop w-[400px] max-w-[90vw] rounded-xl border-2 border-amber-300 bg-[#14243a] p-8 text-center">
            <div className="anim-float-slow text-5xl">🎉</div>
            <h2 className="mt-3 text-xl font-bold text-amber-300">새로운 낚시터 해금!</h2>
            <p className="mt-2 text-sm text-white/80">
              카드 {UNLOCK_COUNT}종을 모아{" "}
              <span className="font-semibold text-white">{getStage(celebrate).name}</span>
              {"가 열렸습니다."}
            </p>
            <p className="mt-1 text-xs text-white/50">{getStage(celebrate).subtitle}</p>
            <div className="mt-5 flex gap-2">
              <button
                onClick={() => {
                  const target = celebrate;
                  setCelebrate(null);
                  switchStage(target);
                }}
                className="flex-1 rounded-lg bg-amber-400 py-2.5 font-bold text-[#14243a] hover:bg-amber-300"
              >
                새 낚시터로 이동
              </button>
              <button
                onClick={() => setCelebrate(null)}
                className="flex-1 rounded-lg bg-white/10 py-2.5 font-semibold hover:bg-white/20"
              >
                여기 더 있기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 튜토리얼 (꿈 첫 진입) */}
      {showTutorial && (
        <Tutorial
          onDone={() => {
            saveFlags({ ...loadFlags(), seenTutorial: true });
            setShowTutorial(false);
          }}
        />
      )}

      {/* 낚시꾼 (커서 대체물 — 모든 UI/모달보다 위. UI hover 시 페이드아웃) */}
      <div
        ref={fisherRef}
        className="pointer-events-none absolute left-0 top-0 z-[100] will-change-transform"
        style={{ opacity: uiHover ? 0 : 1, transition: "opacity 250ms" }}
      >
        <div className="relative">
          {/* 느낌표 — 항상 마운트하고 visibility만 토글 (리마운트 폴백 번쩍임 방지) */}
          <div
            className={`absolute h-10 w-10 ${phase === "bite" ? "anim-exclaim-pop" : ""}`}
            style={{
              left: exclaimAnchor.centerX * FISHER_SIZE - 20,
              top: exclaimAnchor.headTopY * FISHER_SIZE - 46,
              visibility: phase === "bite" ? "visible" : "hidden",
            }}
          >
            <PixelImage
              src="/assets/ui/exclaim.png"
              alt="!"
              fit="contain"
              className="h-full w-full"
              fallback={
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border-2 border-[#14243a] bg-amber-300 text-2xl font-black text-[#14243a] shadow-lg">
                  !
                </div>
              }
            />
          </div>
          <Fisher state={fisherState} flip={castDir === -1} ride={rides.riding} />
        </div>
      </div>
    </main>
  );
}
