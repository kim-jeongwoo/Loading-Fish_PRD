"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import CardPopup from "@/components/CardPopup";
import DexPanel from "@/components/DexPanel";
import Fisher, { type FisherState } from "@/components/Fisher";
import PixelImage from "@/components/PixelImage";
import Scene from "@/components/Scene";
import SettingsPanel from "@/components/SettingsPanel";
import StageDock from "@/components/StageDock";
import { cardsOfStage } from "@/data/cards";
import { getStage, UNLOCK_COUNT } from "@/data/stages";
import { bgm } from "@/lib/bgm";
import { drawCard } from "@/lib/gacha";
import {
  initAudio,
  playAcquire,
  playClick,
  playExclaim,
  playRelease,
  playSplash,
  playUnlock,
  setSfxVolume,
} from "@/lib/sound";
import {
  DEFAULT_SETTINGS,
  loadDex,
  loadSettings,
  loadStageState,
  saveDex,
  saveSettings,
  saveStageState,
} from "@/lib/storage";
import type { Card, DexState, Phase, Settings, StageId } from "@/types";

// ── 게임 상수 ────────────────────────────────────────────
const SHORE_Y = 0.6; // 물가 라인 (컨테이너 높이 비율)
const BOBBER_Y = 0.74; // 찌가 뜨는 높이
const CAST_STILL_MS = 900; // 이만큼 멈추면 자동 캐스팅
const BITE_MIN_MS = 5000; // 입질 최소 대기
const BITE_MAX_MS = 15000; // 입질 최대 대기
const BITE_WINDOW_MS = 2500; // 입질 후 클릭 허용 시간
const CATCH_ANIM_MS = 900; // 카드 떠오르는 연출 시간
const RECAST_DELAY_MS = 1500; // 팝업 닫은 뒤 재캐스팅까지
const MOVE_CANCEL_PX = 90; // 이만큼 벗어나면 줄 걷기
const BOBBER_OFFSET_X = 26; // 낚시꾼 기준 찌 위치

export default function Game() {
  // ── React 상태 (렌더링용) ──────────────────────────────
  const [phase, setPhase] = useState<Phase>("idle");
  const [stage, setStage] = useState<StageId>(1);
  const [unlocked, setUnlocked] = useState<StageId>(1);
  const [dex, setDex] = useState<DexState>({});
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [caught, setCaught] = useState<{ card: Card; isNew: boolean } | null>(null);
  const [showDex, setShowDex] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [celebrate, setCelebrate] = useState<StageId | null>(null);
  const [ripple, setRipple] = useState<{ x: number; y: number; key: number } | null>(null);
  const [rise, setRise] = useState<{ x: number; y: number; key: number } | null>(null);
  const [loaded, setLoaded] = useState(false);

  // ── ref 미러 (rAF 루프와 타이머 콜백은 항상 ref만 읽는다) ──
  const phaseRef = useRef<Phase>("idle");
  const stageRef = useRef<StageId>(1);
  const unlockedRef = useRef<StageId>(1);
  const dexRef = useRef<DexState>({});
  const settingsRef = useRef<Settings>(DEFAULT_SETTINGS);
  const audioStartedRef = useRef(false);
  const rippleKeyRef = useRef(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const fisherRef = useRef<HTMLDivElement>(null);
  const bobberRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<SVGLineElement>(null);

  const pos = useRef({ fisherX: -1, targetX: -1, castX: 0, stillMs: 0 });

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
    const el = containerRef.current;
    if (!el) return;
    rippleKeyRef.current += 1;
    setRipple({
      x: pos.current.castX + BOBBER_OFFSET_X,
      y: el.clientHeight * BOBBER_Y,
      key: rippleKeyRef.current,
    });
  }, []);

  const scheduleBite = useCallback(() => {
    if (biteTimer.current) clearTimeout(biteTimer.current);
    const wait = BITE_MIN_MS + Math.random() * (BITE_MAX_MS - BITE_MIN_MS);
    biteTimer.current = setTimeout(() => {
      if (phaseRef.current !== "waiting") return;
      go("bite");
      playExclaim();
      playSplash(true);
      spawnRipple();
      // 2.5초 안에 클릭 못 하면 감점 없이 재대기
      biteWindow.current = setTimeout(() => {
        if (phaseRef.current !== "bite") return;
        go("waiting");
        scheduleBite();
      }, BITE_WINDOW_MS);
    }, wait);
  }, [go, spawnRipple]);

  const cast = useCallback(() => {
    const ph = phaseRef.current;
    if (ph !== "idle" && ph !== "cooldown") return;
    pos.current.castX = pos.current.fisherX;
    go("waiting");
    playSplash();
    spawnRipple();
    scheduleBite();
  }, [go, scheduleBite, spawnRipple]);

  const reelIn = useCallback(() => {
    clearTimers();
    go("idle");
    pos.current.stillMs = 0;
  }, [clearTimers, go]);

  /** 입질 성공 → catch 연출 → 카드 등록 + 팝업 */
  const onCatchSuccess = useCallback(() => {
    if (biteWindow.current) {
      clearTimeout(biteWindow.current);
      biteWindow.current = null;
    }
    go("catch");
    playSplash();
    const card = drawCard(stageRef.current, dexRef.current);
    const el = containerRef.current;
    rippleKeyRef.current += 1;
    setRise({
      x: pos.current.castX + BOBBER_OFFSET_X,
      y: el ? el.clientHeight * BOBBER_Y : 400,
      key: rippleKeyRef.current,
    });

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
      go("popup");
      if (card.type === "tip") playAcquire();
      else playRelease();

      // 스테이지 해금 체크: 현재 스테이지 카드 8종 수집 시
      const collected = cardsOfStage(stageRef.current).filter((c) => nextDex[c.id]).length;
      if (
        collected >= UNLOCK_COUNT &&
        stageRef.current === unlockedRef.current &&
        stageRef.current < 3
      ) {
        const next = (stageRef.current + 1) as StageId;
        unlockedRef.current = next;
        setUnlocked(next);
        setCelebrate(next);
        playUnlock();
      }
    }, CATCH_ANIM_MS);
  }, [go]);

  const closePopup = useCallback(() => {
    setCaught(null);
    go("cooldown");
    playClick();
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
      playClick();
      if (audioStartedRef.current) bgm.play(s);
    },
    [clearTimers, go]
  );

  // ── 저장된 상태 로드 ───────────────────────────────────
  useEffect(() => {
    const d = loadDex();
    const st = loadStageState();
    const se = loadSettings();
    dexRef.current = d;
    setDex(d);
    stageRef.current = st.current;
    setStage(st.current);
    unlockedRef.current = st.unlocked;
    setUnlocked(st.unlocked);
    settingsRef.current = se;
    setSettings(se);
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
    settingsRef.current = settings;
    setSfxVolume(settings.sfxVolume);
    bgm.setVolume(settings.bgmVolume);
    if (loaded) saveSettings(settings);
  }, [settings, loaded]);

  // 언마운트 시 타이머 정리
  useEffect(() => clearTimers, [clearTimers]);

  // ── rAF 루프: lerp 이동 · 패럴랙스 · 찌/낚싯줄 · 자동 캐스팅 ──
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const el = containerRef.current;
      if (!el) return;
      const dt = Math.min(50, t - last);
      last = t;
      const w = el.clientWidth;
      const h = el.clientHeight;
      const p = pos.current;
      if (p.targetX < 0) p.targetX = w / 2;
      if (p.fisherX < 0) p.fisherX = w / 2;

      // 마우스 감도 = lerp 계수 (프레임 시간 보정)
      const k = Math.min(1, settingsRef.current.sensitivity * (dt / 16.7));
      p.fisherX += (p.targetX - p.fisherX) * k;
      p.fisherX = Math.max(50, Math.min(w - 50, p.fisherX)); // 물가 라인 범위 제한

      const shoreY = h * SHORE_Y;
      if (fisherRef.current) {
        fisherRef.current.style.transform = `translate(${p.fisherX - 24}px, ${shoreY - 64}px)`;
      }

      // 패럴랙스: 마우스 X → --mx (-1..1), 레이어별 1~3px
      el.style.setProperty("--mx", ((p.targetX / w) * 2 - 1).toFixed(3));

      // 찌 + 낚싯줄
      const ph = phaseRef.current;
      const bobberOn = ph === "waiting" || ph === "bite" || ph === "catch";
      const bx = p.castX + BOBBER_OFFSET_X;
      const by = h * BOBBER_Y;
      if (bobberRef.current) {
        bobberRef.current.style.opacity = bobberOn ? "1" : "0";
        bobberRef.current.style.transform = `translate(${bx - 7}px, ${by - 10}px)`;
      }
      if (lineRef.current) {
        lineRef.current.style.opacity = bobberOn ? "0.8" : "0";
        lineRef.current.setAttribute("x1", String(p.fisherX + 22));
        lineRef.current.setAttribute("y1", String(shoreY - 52));
        lineRef.current.setAttribute("x2", String(bx));
        lineRef.current.setAttribute("y2", String(by - 4));
      }

      // 잠시 멈추면 자동 캐스팅
      if (ph === "idle") {
        if (Math.abs(p.targetX - p.fisherX) < 4) {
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

      // 찌를 둔 채 멀리 이동하면 줄을 걷는다
      if ((ph === "waiting" || ph === "bite") && Math.abs(p.targetX - p.castX) > MOVE_CANCEL_PX) {
        reelIn();
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [cast, reelIn]);

  // ── 입력 ──────────────────────────────────────────────
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    pos.current.targetX = e.clientX - rect.left;
  };

  const onPointerDown = () => {
    ensureAudio();
    if (phaseRef.current === "bite") onCatchSuccess();
  };

  const stageMeta = getStage(stage);
  const fisherState: FisherState =
    phase === "bite" ? "bite" : phase === "catch" || phase === "popup" ? "catch" : "idle";

  return (
    <main
      ref={containerRef}
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      className="relative h-screen w-screen cursor-none select-none overflow-hidden"
    >
      <Scene stage={stageMeta} />

      {/* 낚싯줄 */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full">
        <line ref={lineRef} stroke="#e8ecf4" strokeWidth="1" style={{ opacity: 0 }} />
      </svg>

      {/* 낚시꾼 (rAF가 transform으로 이동) */}
      <div ref={fisherRef} className="pointer-events-none absolute left-0 top-0 z-10 will-change-transform">
        <div className="relative">
          {phase === "bite" && (
            <div className="anim-exclaim-pop absolute -top-12 left-1/2 h-10 w-10 -translate-x-1/2">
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
          )}
          <Fisher state={fisherState} />
        </div>
      </div>

      {/* 찌 (rAF가 위치/표시 제어) */}
      <div
        ref={bobberRef}
        className="pointer-events-none absolute left-0 top-0 z-10 will-change-transform"
        style={{ opacity: 0 }}
      >
        <div className={phase === "bite" ? "anim-bobber-shake" : "anim-bobber-idle"}>
          <div className="h-2 w-3.5 rounded-t-full bg-rose-500" />
          <div className="h-2 w-3.5 rounded-b-full bg-white/90" />
        </div>
      </div>

      {/* 파문 */}
      {ripple && (
        <div
          key={ripple.key}
          className="anim-ripple pointer-events-none absolute z-[5] h-10 w-10 rounded-full border-2 border-white/60"
          style={{ left: ripple.x - 20, top: ripple.y - 10 }}
        />
      )}

      {/* 물에서 떠오르는 카드 연출 */}
      {phase === "catch" && rise && (
        <div
          key={rise.key}
          className="anim-card-rise pointer-events-none absolute z-20 flex h-16 w-12 items-center justify-center rounded-md border-2 border-amber-300 bg-[#14243a] text-2xl shadow-[0_0_18px_rgba(252,211,77,0.6)]"
          style={{ left: rise.x - 24, top: rise.y - 40 }}
        >
          ❔
        </div>
      )}

      {/* ── UI 오버레이 ── */}
      {/* 좌상단: 타이틀 */}
      <div className="pointer-events-none absolute left-4 top-4 z-20">
        <h1 className="text-lg font-black tracking-tight drop-shadow">
          await <span className="text-amber-300">낚시터</span>
        </h1>
        <p className="text-xs text-white/70 drop-shadow">
          {stageMeta.name} — {stageMeta.subtitle}
        </p>
      </div>

      {/* 우상단: 도감 + 설정 */}
      <div
        className="absolute right-4 top-4 z-30 flex items-start gap-2"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => {
            playClick();
            setShowDex(true);
          }}
          className="cursor-pointer rounded-lg bg-black/35 px-3 py-2 text-sm font-semibold backdrop-blur-sm hover:bg-black/55"
        >
          📖 도감
        </button>
        <div className="relative">
          <button
            onClick={() => {
              playClick();
              setShowSettings((v) => !v);
            }}
            className="cursor-pointer rounded-lg bg-black/35 px-3 py-2 text-sm backdrop-blur-sm hover:bg-black/55"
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
        className="absolute bottom-4 right-4 z-20"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <StageDock stage={stage} unlocked={unlocked} dex={dex} onSwitch={switchStage} />
      </div>

      {/* 하단 중앙: 조작 힌트 */}
      <p className="pointer-events-none absolute bottom-4 left-1/2 z-20 -translate-x-1/2 text-xs text-white/45 drop-shadow">
        마우스를 멈추면 자동으로 찌를 던집니다 · 찌가 흔들리면 클릭! (놓쳐도 괜찮아요)
      </p>

      {/* 카드 팝업 */}
      {caught && <CardPopup card={caught.card} isNew={caught.isNew} onClose={closePopup} />}

      {/* 도감 모달 */}
      {showDex && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-8"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => setShowDex(false)}
        >
          <div
            className="anim-modal-pop relative h-full max-h-[640px] w-[720px] max-w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <DexPanel dex={dex} onClose={() => setShowDex(false)} />
          </div>
        </div>
      )}

      {/* 스테이지 해금 축하 연출 */}
      {celebrate && (
        <div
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
                className="flex-1 cursor-pointer rounded-lg bg-amber-400 py-2.5 font-bold text-[#14243a] hover:bg-amber-300"
              >
                새 낚시터로 이동
              </button>
              <button
                onClick={() => {
                  playClick();
                  setCelebrate(null);
                }}
                className="flex-1 cursor-pointer rounded-lg bg-white/10 py-2.5 font-semibold hover:bg-white/20"
              >
                여기 더 있기
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
