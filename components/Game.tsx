"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import CardPopup from "@/components/CardPopup";
import DexBook, { ITEM_INFO } from "@/components/DexBook";
import Fisher, { FISHER_ANCHORS, FISHER_SIZE, type FisherState } from "@/components/Fisher";
import PixelImage from "@/components/PixelImage";
import Scene from "@/components/Scene";
import SettingsPanel from "@/components/SettingsPanel";
import StageDock from "@/components/StageDock";
import Tutorial from "@/components/Tutorial";
import { cardsOfStage } from "@/data/cards";
import { getStage, STAGES, UNLOCK_COUNT, WAKE_CATCH_COUNT } from "@/data/stages";
import { bgm } from "@/lib/bgm";
import { drawCard, drawItem, ITEM_IDS } from "@/lib/gacha";
import {
  initAudio,
  playAcquire,
  playExclaim,
  playRelease,
  playSplash,
  playUnlock,
  setSfxVolume,
} from "@/lib/sound";
import {
  DEFAULT_ITEMS,
  DEFAULT_SETTINGS,
  loadDex,
  loadFlags,
  loadItems,
  loadSettings,
  loadStageState,
  saveDex,
  saveFlags,
  saveItems,
  saveSettings,
  saveStageState,
} from "@/lib/storage";
import type {
  Card,
  DexState,
  ItemId,
  ItemsState,
  Phase,
  Settings,
  StageId,
} from "@/types";

// ── 게임 상수 (낚시꾼 106px 스케일 기준) ─────────────────────
// 낚시꾼은 마우스를 따라 화면 어디든 자유 이동. 수면 밴드(scene 실측) 근처에
// 멈춰 있을 때만 자동 캐스팅하고, 바늘은 낚시꾼 앞쪽 가장 가까운 물 위에 던진다.
const CAST_STILL_MS = 900; // 이만큼 멈추면 자동 캐스팅
const BITE_MIN_MS = 5000; // 입질 최소 대기
const BITE_MAX_MS = 15000; // 입질 최대 대기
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
  kind: "card" | "item";
  stage: StageId;
  fishId?: string;
  itemId?: ItemId;
  emoji: string;
  x: number;
  y: number;
  key: number;
}

export default function Game({ onWake }: { onWake: () => void }) {
  // ── React 상태 (렌더링용) ──────────────────────────────
  const [phase, setPhase] = useState<Phase>("idle");
  const [stage, setStage] = useState<StageId>(1);
  const [unlocked, setUnlocked] = useState<StageId>(1);
  const [dex, setDex] = useState<DexState>({});
  const [items, setItems] = useState<ItemsState>(DEFAULT_ITEMS);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [caught, setCaught] = useState<{ card: Card; isNew: boolean } | null>(null);
  const [caughtItem, setCaughtItem] = useState<ItemId | null>(null);
  const [showDex, setShowDex] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showHarvest, setShowHarvest] = useState(false);
  const [celebrate, setCelebrate] = useState<StageId | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [ripple, setRipple] = useState<{ x: number; y: number; key: number } | null>(null);
  const [rise, setRise] = useState<RiseFx | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [castDir, setCastDir] = useState<1 | -1>(1);
  /** UI 위에 마우스가 있으면 낚시꾼 대신 화살표 커서 */
  const [uiHover, setUiHover] = useState(false);
  /** 이번 꿈(세션)에서 낚은 것들 — 꿈에서 깨기/수확 요약용 */
  const [sessionCards, setSessionCards] = useState<Card[]>([]);
  const [sessionItems, setSessionItems] = useState<ItemId[]>([]);

  // ── ref 미러 (rAF 루프와 타이머 콜백은 항상 ref만 읽는다) ──
  const phaseRef = useRef<Phase>("idle");
  const stageRef = useRef<StageId>(1);
  const unlockedRef = useRef<StageId>(1);
  const dexRef = useRef<DexState>({});
  const itemsRef = useRef<ItemsState>(DEFAULT_ITEMS);
  const settingsRef = useRef<Settings>(DEFAULT_SETTINGS);
  const audioStartedRef = useRef(false);
  const rippleKeyRef = useRef(0);
  const dirRef = useRef<1 | -1>(1);
  const fisherStateRef = useRef<FisherState>("idle");
  const uiHoverRef = useRef(false);
  const bandRef = useRef<{ top: number; bottom: number }>({ top: 0.55, bottom: 0.86 });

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
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  /** 입질 성공 → catch 연출 → (5% 아이템 | 카드) 등록 + 팝업 */
  const onCatchSuccess = useCallback(() => {
    if (biteWindow.current) {
      clearTimeout(biteWindow.current);
      biteWindow.current = null;
    }
    go("catch");
    playSplash();
    rippleKeyRef.current += 1;
    const at = { x: pos.current.castX, y: pos.current.castY, key: rippleKeyRef.current };

    // 커스텀 아이템 (5%, 미보유 우선)
    const item = drawItem(itemsRef.current.owned);
    if (item) {
      setRise({ kind: "item", stage: stageRef.current, itemId: item, emoji: "🎁", ...at });
      catchTimer.current = setTimeout(() => {
        const next: ItemsState = { ...itemsRef.current, owned: [...itemsRef.current.owned, item] };
        itemsRef.current = next;
        setItems(next);
        setRise(null);
        setCaughtItem(item);
        setSessionItems((prev) => [...prev, item]);
        go("popup");
        playAcquire();
      }, CATCH_ANIM_MS);
      return;
    }

    const card = drawCard(stageRef.current, dexRef.current);
    if (!card) {
      // 개발 모드(중복 없음): 이 스테이지 카드를 전부 수집함
      catchTimer.current = setTimeout(() => {
        setToast("이 호수의 카드는 전부 수집했다! (개발 모드: 중복 없음)");
        if (toastTimer.current) clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast(null), 2600);
        go("cooldown");
        recastTimer.current = setTimeout(() => {
          if (phaseRef.current === "cooldown") cast();
        }, RECAST_DELAY_MS);
      }, 500);
      return;
    }

    setRise({ kind: "card", stage: stageRef.current, fishId: card.fishId, emoji: card.emoji, ...at });
    catchTimer.current = setTimeout(() => {
      const prev = dexRef.current;
      const isNew = !prev[card.id];
      const nextDex: DexState = {
        ...prev,
        [card.id]: {
          count: (prev[card.id]?.count ?? 0) + 1,
          firstCaughtAt: prev[card.id]?.firstCaughtAt ?? Date.now(),
        },
      };
      dexRef.current = nextDex;
      setDex(nextDex);
      setRise(null);
      setCaught({ card, isNew });
      setSessionCards((prev2) => [...prev2, card]);
      go("popup");
      if (card.type === "tip") playAcquire();
      else playRelease();

      const collected = cardsOfStage(stageRef.current).filter((c) => nextDex[c.id]).length;
      if (
        collected >= UNLOCK_COUNT &&
        stageRef.current === unlockedRef.current &&
        stageRef.current < STAGES.length
      ) {
        const next = (stageRef.current + 1) as StageId;
        unlockedRef.current = next;
        setUnlocked(next);
        setCelebrate(next);
        playUnlock();
      }
    }, CATCH_ANIM_MS);
  }, [cast, go]);

  const closePopup = useCallback(() => {
    setCaught(null);
    setCaughtItem(null);
    go("cooldown");
    recastTimer.current = setTimeout(() => {
      if (phaseRef.current === "cooldown") cast();
    }, RECAST_DELAY_MS);
  }, [cast, go]);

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

  const toggleWear = useCallback((id: ItemId) => {
    const cur = itemsRef.current;
    const worn = cur.worn.includes(id) ? cur.worn.filter((w) => w !== id) : [...cur.worn, id];
    const next = { ...cur, worn };
    itemsRef.current = next;
    setItems(next);
  }, []);

  // ── 저장된 상태 로드 ───────────────────────────────────
  useEffect(() => {
    const d = loadDex();
    const st = loadStageState();
    const se = loadSettings();
    const it = loadItems();
    dexRef.current = d;
    setDex(d);
    stageRef.current = st.current;
    setStage(st.current);
    unlockedRef.current = st.unlocked;
    setUnlocked(st.unlocked);
    settingsRef.current = se;
    setSettings(se);
    itemsRef.current = it;
    setItems(it);
    setShowTutorial(!loadFlags().seenTutorial);
    setLoaded(true);
  }, []);

  // ── 저장 & 즉시 반영 ───────────────────────────────────
  useEffect(() => {
    if (loaded) saveDex(dex);
  }, [dex, loaded]);

  useEffect(() => {
    if (loaded) saveStageState({ current: stage, unlocked });
  }, [stage, unlocked, loaded]);

  useEffect(() => {
    if (loaded) saveItems(items);
  }, [items, loaded]);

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

  // 스프라이트 예열 — 첫 입질/캐치 순간 포즈 PNG가 아직 로드 전이라
  // 폴백 도형이 번쩍이는 문제 방지 (bite/catch/느낌표/아이템/물고기)
  useEffect(() => {
    const meta = getStage(stage);
    const urls = [
      "/assets/fisher/idle.png",
      "/assets/fisher/bite.png",
      "/assets/fisher/catch.png",
      "/assets/ui/exclaim.png",
      ...ITEM_IDS.map((i) => `/assets/items/${i}.png`),
      ...Array.from({ length: 6 }, (_, i) => `${meta.assetDir}/fish/fish${i + 1}.png`),
    ];
    for (const u of urls) {
      const img = new Image();
      img.src = u;
    }
  }, [stage]);

  const fisherState: FisherState =
    phase === "bite" ? "bite" : phase === "catch" || phase === "popup" ? "catch" : "idle";
  useEffect(() => {
    fisherStateRef.current = fisherState;
  }, [fisherState]);

  // UI hover 동안 입질 일시정지 (버그 4): 낚시꾼이 숨어 클릭할 수 없는 상태라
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

      const a = FISHER_ANCHORS[fisherStateRef.current];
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
    // 제자리에 머물러 줄 걷기가 오발되지 않게 (버그 4).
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
  const exclaimAnchor = FISHER_ANCHORS[fisherState];
  const sessionTotal = sessionCards.length + sessionItems.length;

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

      {/* 파문 */}
      {ripple && (
        <div
          key={ripple.key}
          className="anim-ripple pointer-events-none absolute z-[5] h-8 w-8 rounded-full border-2 border-white/60"
          style={{ left: ripple.x - 16, top: ripple.y - 8 }}
        />
      )}

      {/* 물고기/아이템이 물에서 튀어오르는 연출 */}
      {phase === "catch" && rise && (
        <div
          key={rise.key}
          className="anim-fish-jump pointer-events-none absolute z-20 h-16 w-16"
          style={{ left: rise.x - 32, top: rise.y - 44 }}
        >
          {rise.kind === "item" ? (
            <PixelImage
              src={`/assets/items/${rise.itemId}.png`}
              fit="contain"
              className="h-full w-full drop-shadow-[0_0_10px_rgba(252,211,77,0.7)]"
              fallback={<span className="text-4xl">🎁</span>}
            />
          ) : rise.fishId ? (
            <PixelImage
              src={`${getStage(rise.stage).assetDir}/fish/${rise.fishId}.png`}
              fit="contain"
              className="h-full w-full drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
              fallback={
                <span className="flex h-full w-full items-center justify-center text-4xl">
                  {rise.emoji}
                </span>
              }
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-4xl">
              {rise.emoji}
            </span>
          )}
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
      </div>

      {/* 우하단: 스테이지 진행도 + 이동 */}
      <div
        data-ui="true"
        className="absolute bottom-4 right-4 z-20"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <StageDock stage={stage} unlocked={unlocked} dex={dex} onSwitch={switchStage} />
      </div>

      {/* 좌하단: 꿈에서 깨기 (8마리 이후 은은하게 등장) */}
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

      {/* 개발 모드 토스트 */}
      {toast && (
        <p className="anim-modal-pop absolute left-1/2 top-24 z-40 -translate-x-1/2 rounded-lg border-2 border-amber-300/50 bg-[#1c1410]/85 px-4 py-2 text-sm font-semibold text-[#f5ecd7]">
          {toast}
        </p>
      )}

      {/* 카드 팝업 */}
      {caught && (
        <div data-ui="true" className="absolute inset-0 z-40">
          <CardPopup card={caught.card} isNew={caught.isNew} onClose={closePopup} />
        </div>
      )}

      {/* 아이템 획득 팝업 */}
      {caughtItem && (
        <div
          data-ui="true"
          className="absolute inset-0 z-40 flex items-center justify-center bg-black/50"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="anim-modal-pop w-[360px] max-w-[90vw] rounded-xl border-2 border-amber-300/70 bg-[#14243a] p-6 text-center">
            <p className="text-sm font-bold text-amber-300">🎣 어라, 이건…?</p>
            <div className="mx-auto mt-4 flex h-24 w-24 items-center justify-center rounded-lg bg-[#1d3552]">
              <PixelImage
                src={`/assets/items/${caughtItem}.png`}
                fit="contain"
                className="h-20 w-20"
                fallback={<span className="text-5xl">🎁</span>}
              />
            </div>
            <h2 className="mt-3 text-xl font-bold text-white">{ITEM_INFO[caughtItem].name}</h2>
            <p className="mt-1 text-sm text-white/70">{ITEM_INFO[caughtItem].desc}</p>
            <p className="mt-3 text-sm text-white/60">옷장에 추가! (도감 → 🧢 옷장에서 착용)</p>
            <button
              onClick={closePopup}
              className="mt-3 w-full rounded-lg bg-amber-400 py-2.5 font-bold text-[#14243a] hover:bg-amber-300"
            >
              득템이다
            </button>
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
            <div className="mt-4 space-y-1.5">
              {sessionCards.map((c, i) => (
                <div
                  key={`${c.id}-${i}`}
                  className={`group relative flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm ${
                    c.type === "tip" ? "bg-emerald-500/15" : "bg-rose-500/15"
                  }`}
                >
                  <span>{c.emoji}</span>
                  <span className="flex-1 truncate font-semibold text-white/90">{c.name}</span>
                  <span
                    className={`text-[10px] font-bold ${
                      c.type === "tip" ? "text-emerald-300" : "text-rose-300"
                    }`}
                  >
                    {c.type === "tip" ? "꿀팁" : "놓아줌"}
                  </span>
                  {/* hover 시 한 줄 요약 툴팁 (픽셀풍) */}
                  <span className="tooltip-pixel">{c.summary}</span>
                </div>
              ))}
              {sessionItems.map((it, i) => (
                <div
                  key={`${it}-${i}`}
                  className="group relative flex items-center gap-2 rounded-lg bg-amber-500/15 px-3 py-1.5 text-sm"
                >
                  <span>🎁</span>
                  <span className="flex-1 font-semibold text-white/90">{ITEM_INFO[it].name}</span>
                  <span className="text-[10px] font-bold text-amber-300">아이템</span>
                  <span className="tooltip-pixel">{ITEM_INFO[it].desc}</span>
                </div>
              ))}
            </div>
            <button
              onClick={onWake}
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
              items={items}
              onToggleWear={toggleWear}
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
          {/* 느낌표 — 항상 마운트하고 visibility만 토글 (리마운트 폴백 번쩍임 방지, 버그 1-1) */}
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
          <Fisher state={fisherState} flip={castDir === -1} worn={items.worn} />
        </div>
      </div>
    </main>
  );
}
