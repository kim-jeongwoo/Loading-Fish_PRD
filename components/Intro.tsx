"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import PixelImage from "@/components/PixelImage";
import SettingsPanel from "@/components/SettingsPanel";
import { fishSrc, legendOfStage } from "@/data/cards";
import { burstsFor, growthFor, type GrowthTier } from "@/data/growth";
import { getStage } from "@/data/stages";
import { bgm } from "@/lib/bgm";
import { initAudio, playKeyTick, playSplash, setSfxVolume } from "@/lib/sound";
import {
  DEFAULT_SETTINGS,
  loadDex,
  loadFlags,
  loadSettings,
  loadStageState,
  resetAll,
  saveFlags,
  saveSettings,
} from "@/lib/storage";
import type { Card, Settings, StageId, StageMeta } from "@/types";

/** 보유한 방 이미지 범위 — 성장 tier가 이를 넘어도 여기로 클램프한다 */
const MAX_ROOM_TIER = 5;

interface RoomLayout {
  /** 창문 유리 영역 (틴트/별 오버레이) */
  window: { x: number; y: number; w: number; h: number };
  /** 모니터 화면 영역 (에러 팝업/깜빡임/글로우/클릭 히트박스) */
  monitor: { x: number; y: number; w: number; h: number };
  /** 개발자 스프라이트: 중심 x, 바닥 y, 높이 (화면 비율) */
  dev: { cx: number; bottom: number; h: number };
  /** 분노 말풍선 위치 */
  speech: { x: number; y: number };
  /** 꿈 구름 말풍선 위치/크기 */
  dream: { x: number; y: number; w: number };
  /** 경고 삼각형 (모니터 위) */
  warn: { x: number; y: number };
  /** 전설 물고기 전시 앵커 5개 — index = 스테이지-1 (벽·선반·책상 위, 실화면 보며 조정) */
  exhibits: { x: number; y: number }[];
}

/**
 * 방 레이아웃 실측치 (room-tier{n}.png, 2752x1536).
 * tier1~4는 같은 구도(모니터 우측/의자 중앙)를 공유하고, tier5만 구도가 다르다
 * (책상이 우측 끝, 두 모니터, 의자가 더 오른쪽).
 */
const ROOM_BASE: RoomLayout = {
  window: { x: 0.34, y: 0.045, w: 0.35, h: 0.44 },
  monitor: { x: 0.7, y: 0.33, w: 0.155, h: 0.175 },
  dev: { cx: 0.565, bottom: 0.86, h: 0.5 },
  speech: { x: 0.62, y: 0.22 },
  dream: { x: 0.3, y: 0.13, w: 260 },
  warn: { x: 0.77, y: 0.24 },
  exhibits: [
    { x: 0.2, y: 0.55 }, // 왼쪽 벽 포스터 아래
    { x: 0.09, y: 0.28 }, // 왼쪽 상단 선반
    { x: 0.9, y: 0.14 }, // 오른쪽 상단 선반
    { x: 0.95, y: 0.32 }, // 오른쪽 벽
    { x: 0.6, y: 0.28 }, // 창문 오른쪽·모니터 위 벽
  ],
};

const ROOM_TIER5: RoomLayout = {
  window: { x: 0.36, y: 0.14, w: 0.32, h: 0.33 },
  monitor: { x: 0.77, y: 0.41, w: 0.18, h: 0.16 },
  dev: { cx: 0.66, bottom: 0.93, h: 0.5 },
  speech: { x: 0.7, y: 0.28 },
  dream: { x: 0.25, y: 0.15, w: 260 },
  warn: { x: 0.82, y: 0.32 },
  exhibits: [
    { x: 0.1, y: 0.24 }, // 왼쪽 벽 액자들 사이
    { x: 0.22, y: 0.18 }, // 왼쪽 벽 위
    { x: 0.66, y: 0.2 }, // 오른쪽 선반 왼편
    { x: 0.08, y: 0.5 }, // 왼쪽 아래 선반
    { x: 0.31, y: 0.45 }, // 벽난로 왼쪽 벽
  ],
};

function roomFor(tier: number): RoomLayout {
  return tier >= 5 ? ROOM_TIER5 : ROOM_BASE;
}

/** dev 스프라이트는 기본적으로 오른쪽(모니터 방향)을 본다 — sleep만 왼쪽을 봐서 반전 */
const DEV_FLIP: Record<string, boolean> = { "dev-sleep": true };

/** 개발자 단계 전환 토스트 문구 (새 단계 기준) */
const POSE_TOAST: Record<string, string> = {
  typing: "…다시 야근의 늪으로. 그래도 어제보단 낫다.",
  normal: "다크서클이 옅어졌다… 어깨가 펴졌다!",
  happy: "눈이 반짝인다! 코딩이 즐거워 보인다!",
};

type IntroPhase = "typing" | "errors" | "angry" | "sleep" | "dream" | "awake";

/**
 * 인트로 시퀀스 — 개발자의 방.
 * mode "first": 타이핑 → 에러 → 분노 (반복, 저녁→밤 전환) → 잠듦 → 꿈 말풍선 클릭 → 낚시터.
 * mode "wake": 꿈에서 깬 아침 방 — 모니터 클릭 시 "재코딩 사이클"이 항상 재생:
 *   에러 팝업 (≤2회) → 개발자 기절(엎드려 잠) → 꿈 말풍선 → 클릭 → 꿈 재진입.
 * 방 tier는 성장 테이블(min(해금, 꿈 방문 수))이, 에러 횟수는 burstsFor 상한이 결정.
 */
export default function Intro({
  mode,
  onEnterDream,
}: {
  mode: "first" | "wake";
  onEnterDream: () => void;
}) {
  const [growth, setGrowth] = useState<GrowthTier | null>(null);
  const [stageMeta, setStageMeta] = useState<StageMeta | null>(null);
  const [bursts, setBursts] = useState(3);
  const [seenIntro, setSeenIntro] = useState(false);
  const [phase, setPhase] = useState<IntroPhase>(mode === "wake" ? "awake" : "typing");
  const [cycle, setCycle] = useState(0); // 에러→분노 반복 카운트 (밤 전환 진행도)
  const [recoding, setRecoding] = useState(false); // 재방문 사이클 (모니터 클릭 후)
  const [leaving, setLeaving] = useState(false); // 꿈 진입 전환 연출
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  /** 수집한 전설 카드 (방 전시) */
  const [legends, setLegends] = useState<Card[]>([]);
  /** 이번 복귀에 새로 전시된 전설 id (반짝 이펙트 대상) */
  const [newLegendIds, setNewLegendIds] = useState<string[]>([]);
  const [legendToast, setLegendToast] = useState(false);
  /** 개발자 단계 전환 연출 (반짝 + 토스트 문구) */
  const [poseToast, setPoseToast] = useState<string | null>(null);
  /** 방 이미지(수 MB) 로드 전 가벼운 로딩 커버 */
  const [roomLoading, setRoomLoading] = useState(true);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const audioStartedRef = useRef(false);

  const after = useCallback((ms: number, fn: () => void) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);

  // 성장 상태 로드 (방 tier / 포즈 / 에러 빈도) + 설정 + 전설 전시/단계 전환 연출
  useEffect(() => {
    const st = loadStageState();
    const tier = growthFor(st.unlocked, st.dreamVisits);
    setGrowth(tier);
    setStageMeta(getStage(st.current));
    const flags = loadFlags();
    setSeenIntro(flags.seenIntro);
    setBursts(burstsFor(tier, !flags.seenIntro));
    setSettings(loadSettings());
    setSettingsLoaded(true);

    // 수집한 전설 → 방 전시 목록
    const dex = loadDex();
    const collected = ([1, 2, 3, 4, 5] as StageId[])
      .map((s) => legendOfStage(s))
      .filter((c): c is Card => !!c && !!dex[c.id]);
    setLegends(collected);

    const nextFlags = { ...flags };
    let dirty = false;

    // 새 전설을 낚고 방에 복귀한 첫 순간 — 전시물 반짝 + 토스트 (1회)
    if (mode === "wake" && flags.unseenLegends.length > 0) {
      setNewLegendIds(flags.unseenLegends);
      setLegendToast(true);
      nextFlags.unseenLegends = [];
      dirty = true;
      timers.current.push(
        setTimeout(() => {
          setNewLegendIds([]);
          setLegendToast(false);
        }, 3400)
      );
    }

    // 개발자 단계 전환 연출 — 방 복귀 시 단계가 바뀐 순간에만 (초기화 후 첫 기록은 무연출)
    if (flags.lastDevPose !== tier.devPose) {
      if (mode === "wake" && flags.lastDevPose !== "") {
        setPoseToast(POSE_TOAST[tier.devPose] ?? "…뭔가 달라졌다?");
        timers.current.push(setTimeout(() => setPoseToast(null), 3400));
      }
      nextFlags.lastDevPose = tier.devPose;
      dirty = true;
    }
    if (dirty) saveFlags(nextFlags);

    // 방 이미지 프리로드 감지 — 로드 전엔 가벼운 로딩 커버 표시
    const roomTier = Math.min(Math.max(tier.room, 1), MAX_ROOM_TIER);
    const roomImg = new Image();
    roomImg.src = `/assets/intro/room-tier${roomTier}.png`;
    if (roomImg.complete) setRoomLoading(false);
    else {
      roomImg.onload = () => setRoomLoading(false);
      roomImg.onerror = () => setRoomLoading(false);
    }

    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, [mode]);

  // 설정 즉시 반영 + 저장 (게임과 같은 localStorage 키 공유)
  useEffect(() => {
    if (!settingsLoaded) return;
    setSfxVolume(settings.sfxVolume);
    bgm.setVolume(settings.bgmVolume);
    saveSettings(settings);
  }, [settings, settingsLoaded]);

  // 인트로 BGM — 자동재생 정책상 첫 사용자 제스처 이후에만 시작
  const ensureAudio = useCallback(() => {
    initAudio();
    if (!audioStartedRef.current) {
      audioStartedRef.current = true;
      const se = loadSettings();
      setSfxVolume(se.sfxVolume);
      bgm.setVolume(se.bgmVolume);
      bgm.play("intro");
    }
  }, []);

  // 시네마틱 타임라인 — 최초 인트로(first) 또는 재코딩 사이클(recoding)
  useEffect(() => {
    if (!growth || (mode !== "first" && !recoding)) return;
    if (phase === "typing") after(2200, () => setPhase("errors"));
    else if (phase === "errors") after(2400, () => setPhase("angry"));
    else if (phase === "angry")
      after(1800, () => {
        const next = cycle + 1;
        setCycle(next);
        if (next >= bursts) setPhase("sleep");
        else setPhase("errors");
      });
    else if (phase === "sleep") after(1400, () => setPhase("dream"));
  }, [phase, growth, bursts, cycle, mode, recoding, after]);

  // 타이핑 효과음 (오디오는 사용자 제스처 후에만 들림 — 재방문/스킵 이후용)
  useEffect(() => {
    if (phase !== "typing" && phase !== "awake") return;
    const t = setInterval(() => playKeyTick(), 110 + Math.random() * 90);
    return () => clearInterval(t);
  }, [phase]);

  const enterDream = () => {
    initAudio();
    playSplash();
    saveFlags({ ...loadFlags(), seenIntro: true });
    setLeaving(true);
    setTimeout(onEnterDream, 700);
  };

  /** 아침 방 모니터 클릭 → 재코딩 사이클 시작 (에러 → 기절 → 꿈 말풍선) */
  const startRecoding = () => {
    ensureAudio();
    setCycle(0);
    setRecoding(true);
    setPhase("errors");
  };

  if (!growth || !stageMeta) return <div className="h-screen w-screen bg-[#14100c]" />;

  const roomTier = Math.min(Math.max(growth.room, 1), MAX_ROOM_TIER);
  const ROOM = roomFor(roomTier);

  const devSrc =
    phase === "angry"
      ? "dev-angry"
      : phase === "sleep" || phase === "dream"
        ? "dev-sleep"
        : phase === "awake"
          ? `dev-${growth.devPose}`
          : "dev-typing";

  /** 밤 전환 진행도 0..1 (에러 사이클이 돌수록 밤이 깊어진다) */
  const night =
    phase === "sleep" || phase === "dream"
      ? 1
      : bursts > 0
        ? Math.min(1, cycle / bursts)
        : 0;

  const canSkip = ((seenIntro && mode === "first") || recoding) && phase !== "dream" && phase !== "awake";

  return (
    <main
      className="cursor-pixel-arrow relative h-screen w-screen select-none overflow-hidden bg-[#14100c]"
      onPointerDown={ensureAudio}
    >
      {/* 방 배경 (성장 tier, 클램프) — 로드 실패 시 tier1 → 단색 순으로 폴백 */}
      <PixelImage
        src={`/assets/intro/room-tier${roomTier}.png`}
        className="absolute inset-0 h-full w-full"
        fallback={
          roomTier > 1 ? (
            <PixelImage
              src="/assets/intro/room-tier1.png"
              className="absolute inset-0 h-full w-full"
              fallback={<div className="absolute inset-0 bg-[#2a2018]" />}
            />
          ) : (
            <div className="absolute inset-0 bg-[#2a2018]" />
          )
        }
      />

      {/* 창문 틴트: 저녁 주황 → 밤 남색 (awake는 아침 밝게) */}
      <div
        className="absolute transition-opacity duration-[2500ms]"
        style={{
          left: `${ROOM.window.x * 100}%`,
          top: `${ROOM.window.y * 100}%`,
          width: `${ROOM.window.w * 100}%`,
          height: `${ROOM.window.h * 100}%`,
          background:
            phase === "awake"
              ? "linear-gradient(180deg, rgba(255,240,190,0.35), rgba(255,220,150,0.15))"
              : "rgb(10, 16, 48)",
          opacity: phase === "awake" ? 1 : night * 0.72,
        }}
      >
        {/* 밤이 되면 별 반짝임 */}
        {night > 0.6 &&
          phase !== "awake" &&
          [
            ["18%", "14%"],
            ["42%", "8%"],
            ["66%", "18%"],
            ["82%", "10%"],
            ["30%", "26%"],
            ["58%", "30%"],
          ].map(([left, top], i) => (
            <div
              key={i}
              className="anim-twinkle absolute h-1 w-1 rounded-full bg-[#fff3c4]"
              style={{ left, top, animationDelay: `${i * 0.5}s` }}
            />
          ))}
      </div>

      {/* 수면 시 방 조명 톤 다운 */}
      <div
        className="pointer-events-none absolute inset-0 bg-[#050814] transition-opacity duration-1000"
        style={{ opacity: phase === "sleep" || phase === "dream" ? 0.38 : 0 }}
      />

      {/* 중앙 상단 타이틀 — 픽셀풍 + 발광 펄스 */}
      <div className="pointer-events-none absolute inset-x-0 top-8 z-20 flex flex-col items-center">
        <h1 className="title-glow text-5xl font-black tracking-[0.12em] text-[#ffe9a8]">
          로딩 낚시터
        </h1>
        <p className="mt-2 text-sm font-semibold text-[#f5ecd7]/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
          {stageMeta.name} — {stageMeta.subtitle}
        </p>
        {seenIntro && (
          <p className="mt-1 text-[10px] text-[#f5ecd7]/45">
            모니터를 클릭하면 다시 시작됩니다
          </p>
        )}
      </div>

      {/* 개발자 스프라이트 — 방은 캐릭터 없는 이미지라 항상 오버레이로 렌더.
          기본 오른쪽(모니터)을 보고, sleep 포즈만 원본이 왼쪽을 봐서 반전한다 */}
      <div
        className={phase === "typing" || phase === "awake" ? "anim-typing-bob absolute" : "absolute"}
        style={{
          left: `calc(${ROOM.dev.cx * 100}% - ${ROOM.dev.h * 50}vh)`,
          bottom: `${(1 - ROOM.dev.bottom) * 100}%`,
          width: `${ROOM.dev.h * 100}vh`,
          height: `${ROOM.dev.h * 100}vh`,
        }}
      >
        <div
          className="h-full w-full"
          style={{ transform: DEV_FLIP[devSrc] ? "scaleX(-1)" : undefined }}
        >
          <PixelImage
            src={`/assets/intro/${devSrc}.png`}
            fit="contain"
            className="h-full w-full"
            fallback={<div className="mx-auto mt-[30%] h-1/2 w-1/3 rounded bg-[#5a4630]" />}
          />
        </div>
        {/* 단계 전환 반짝 이펙트 (개발자 주변) */}
        {poseToast &&
          [
            ["18%", "22%"],
            ["72%", "16%"],
            ["58%", "48%"],
            ["30%", "60%"],
            ["82%", "40%"],
          ].map(([left, top], i) => (
            <span
              key={i}
              className="anim-twinkle absolute text-lg"
              style={{ left, top, animationDelay: `${i * 0.25}s` }}
            >
              ✨
            </span>
          ))}
      </div>

      {/* 전설 물고기 전시 — 수집한 전설이 방에 걸린다 (hover 시 어종명) */}
      {legends.map((c) => {
        const a = ROOM.exhibits[c.stage - 1];
        if (!a) return null;
        const isNew = newLegendIds.includes(c.id);
        return (
          <div
            key={c.id}
            className="group absolute z-10"
            style={{ left: `${a.x * 100}%`, top: `${a.y * 100}%`, transform: "translate(-50%, -50%)" }}
          >
            {/* 픽셀풍 어항 액자 (코드 드로잉) */}
            <div
              className={`relative h-14 w-14 border-4 border-[#3b2413] bg-gradient-to-b from-[#2e6f8e] to-[#1d4e64] p-0.5 shadow-[3px_3px_0_rgba(0,0,0,0.45)] ${
                isNew ? "anim-exhibit-glow" : ""
              }`}
            >
              <div className="pointer-events-none absolute inset-0 border border-[#8a5a28]/70" />
              <PixelImage
                src={fishSrc(c)}
                fit="contain"
                className="h-full w-full"
                fallback={
                  <span className="flex h-full w-full items-center justify-center text-2xl">
                    {c.emoji}
                  </span>
                }
              />
              {isNew &&
                [
                  ["-30%", "-25%"],
                  ["70%", "-35%"],
                  ["100%", "60%"],
                ].map(([left, top], i) => (
                  <span
                    key={i}
                    className="anim-twinkle absolute text-base"
                    style={{ left, top, animationDelay: `${i * 0.3}s` }}
                  >
                    ✨
                  </span>
                ))}
            </div>
            <span className="tooltip-pixel">★ {c.name}</span>
          </div>
        );
      })}

      {/* 방 복귀 연출 토스트 (전설 전시 / 개발자 단계 전환) */}
      {(legendToast || poseToast) && (
        <div className="pointer-events-none absolute inset-x-0 top-36 z-30 flex flex-col items-center gap-2">
          {legendToast && (
            <p className="anim-modal-pop border-2 border-[#3b2413] bg-[#fdf7e3] px-4 py-2 text-sm font-bold text-[#3b2413] shadow-[3px_3px_0_rgba(0,0,0,0.35)]">
              🌟 전설의 어종을 방에 전시했다!
            </p>
          )}
          {poseToast && (
            <p className="anim-modal-pop border-2 border-[#3b2413] bg-[#fdf7e3] px-4 py-2 text-sm font-bold text-[#3b2413] shadow-[3px_3px_0_rgba(0,0,0,0.35)]">
              {poseToast}
            </p>
          )}
        </div>
      )}

      {/* 모니터: 에러 팝업 연출 */}
      <div
        className="absolute"
        style={{
          left: `${ROOM.monitor.x * 100}%`,
          top: `${ROOM.monitor.y * 100}%`,
          width: `${ROOM.monitor.w * 100}%`,
          height: `${ROOM.monitor.h * 100}%`,
        }}
      >
        {/* 화면 미세 깜빡임 */}
        <div className="anim-monitor-flicker absolute inset-0 bg-[#9fffb0]" />
        {phase === "errors" &&
          [0, 1, 2].map((i) => (
            <div
              key={i}
              className="anim-error-pop absolute rounded-sm border border-red-300 bg-red-600/90 px-1 py-0.5 text-[8px] font-bold leading-tight text-white shadow"
              style={{
                left: `${8 + i * 18}%`,
                top: `${12 + i * 22}%`,
                animationDelay: `${i * 0.55}s`,
              }}
            >
              ✕ ERROR
              <div className="h-1 w-14 bg-red-300/60" />
            </div>
          ))}
        {/* 아침(awake): 모니터 hover 글로우 + 클릭 → 재코딩 사이클 */}
        {phase === "awake" && (
          <button
            onClick={startRecoding}
            aria-label="모니터"
            className="group absolute -inset-2 rounded-md"
          >
            {/* 외곽 글로우 (모니터 실측 사각형을 따라 펄스) */}
            <span className="monitor-glow absolute inset-0 rounded-md border-2 border-[#fff4b4]/80 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
            <span className="absolute inset-0 rounded-md bg-[#fff8d0] opacity-0 transition-opacity duration-200 group-hover:opacity-25" />
            <span className="absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-black/60 px-2 py-0.5 text-[11px] text-[#f5ecd7] opacity-0 transition-opacity group-hover:opacity-100">
              다시 코딩하러… (클릭)
            </span>
          </button>
        )}
      </div>

      {/* 모니터 위 경고 삼각형 */}
      {phase === "errors" && (
        <div
          className="anim-exclaim-pop absolute"
          style={{ left: `${ROOM.warn.x * 100}%`, top: `${ROOM.warn.y * 100}%` }}
        >
          <div className="relative">
            <div className="h-0 w-0 border-b-[30px] border-l-[18px] border-r-[18px] border-b-red-500 border-l-transparent border-r-transparent" />
            <span className="absolute left-1/2 top-[9px] -translate-x-1/2 text-sm font-black text-white">
              !
            </span>
          </div>
        </div>
      )}

      {/* 분노 말풍선 */}
      {phase === "angry" && (
        <div
          className="anim-exclaim-pop absolute"
          style={{ left: `${ROOM.speech.x * 100}%`, top: `${ROOM.speech.y * 100}%` }}
        >
          <div className="relative rounded-lg border-4 border-[#3b2413] bg-[#fdf7e3] px-4 py-2 text-lg font-black tracking-widest text-red-600 shadow-[4px_4px_0_rgba(0,0,0,0.3)]">
            @#$%&amp;!
            <div className="absolute -bottom-3 left-5 h-0 w-0 border-l-[10px] border-r-[4px] border-t-[12px] border-l-transparent border-r-transparent border-t-[#3b2413]" />
          </div>
        </div>
      )}

      {/* 꿈 구름 말풍선 (클릭 → 낚시터) */}
      {phase === "dream" && (
        <button
          onClick={enterDream}
          className="anim-float-slow absolute"
          style={{ left: `${ROOM.dream.x * 100}%`, top: `${ROOM.dream.y * 100}%`, width: ROOM.dream.w }}
          aria-label="꿈으로 들어가기"
        >
          <div className="relative">
            {/* 뭉게구름 (원 겹치기) */}
            <div className="relative h-32 w-full">
              <div className="absolute left-[8%] top-6 h-20 w-24 rounded-full border-4 border-[#b9c7dd] bg-[#f4f7ff]" />
              <div className="absolute left-[32%] top-0 h-24 w-32 rounded-full border-4 border-[#b9c7dd] bg-[#f4f7ff]" />
              <div className="absolute right-[6%] top-8 h-16 w-24 rounded-full border-4 border-[#b9c7dd] bg-[#f4f7ff]" />
              <div className="absolute inset-x-[14%] top-10 h-16 rounded-full bg-[#f4f7ff]" />
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-5xl">
                🎣
              </span>
              <span className="anim-twinkle absolute right-[12%] top-1 text-xl">✨</span>
            </div>
            {/* 꼬리 방울 */}
            <div className="absolute -bottom-4 left-[62%] h-4 w-4 rounded-full border-2 border-[#b9c7dd] bg-[#f4f7ff]" />
            <div className="absolute -bottom-9 left-[68%] h-2.5 w-2.5 rounded-full border-2 border-[#b9c7dd] bg-[#f4f7ff]" />
            <p className="anim-twinkle mt-5 text-center text-xs font-semibold text-[#f5ecd7] drop-shadow">
              클릭해서 꿈속 낚시터로…
            </p>
          </div>
        </button>
      )}

      {/* 잠듦 zZ */}
      {(phase === "sleep" || phase === "dream") && (
        <div
          className="anim-float-slow absolute text-2xl font-black text-[#cdd8f0] drop-shadow"
          style={{ left: `${ROOM.dev.cx * 100 + 6}%`, top: "40%" }}
        >
          z <span className="text-lg">z</span> <span className="text-sm">z</span>
        </div>
      )}

      {/* 우상단: 설정 (게임과 동일한 상태/저장 공유) */}
      <div className="absolute right-4 top-4 z-30">
        <button
          onClick={() => {
            ensureAudio();
            setShowSettings((v) => !v);
          }}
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

      {/* 좌하단: 게임 초기화 (은은하게 — 실수로 누르기 어렵게 작고 어두운 톤) */}
      <button
        onClick={() => setConfirmReset(true)}
        className="absolute bottom-4 left-4 z-30 rounded border border-white/10 bg-black/35 px-2.5 py-1.5 text-[10px] font-semibold text-white/35 backdrop-blur-sm transition-colors hover:bg-black/60 hover:text-white/70"
      >
        게임 초기화
      </button>

      {/* 초기화 경고 팝업 */}
      {confirmReset && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60">
          <div className="anim-modal-pop w-[380px] max-w-[90vw] rounded-xl border-4 border-[#3b2413] bg-[#fdf7e3] p-6 text-center text-[#3b2413] shadow-[6px_6px_0_rgba(0,0,0,0.4)]">
            <p className="text-lg font-black">⚠️ 게임 초기화</p>
            <p className="mt-3 text-sm leading-relaxed text-[#5a4630]">
              모든 게임 데이터(도감, 탈것, 성장, 진행도)가 삭제됩니다.
              <br />
              <span className="font-bold text-red-700">되돌릴 수 없습니다.</span>
            </p>
            <div className="mt-5 flex gap-2">
              <button
                onClick={() => setConfirmReset(false)}
                className="flex-1 rounded-lg border-2 border-[#3b2413] bg-[#e5d5ae] py-2.5 font-bold hover:bg-[#dcc99c]"
              >
                취소
              </button>
              <button
                onClick={() => {
                  resetAll();
                  window.location.reload();
                }}
                className="flex-1 rounded-lg border-2 border-[#3b2413] bg-red-500 py-2.5 font-bold text-white hover:bg-red-400"
              >
                초기화
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 건너뛰기 (재방문 시네마틱/재코딩 사이클) — 누르면 바로 꿈 말풍선 */}
      {canSkip && (
        <button
          onClick={() => {
            setCycle(99);
            setPhase("dream");
          }}
          className="absolute bottom-4 right-4 rounded-lg bg-black/50 px-3 py-2 text-sm font-semibold text-[#f5ecd7] backdrop-blur-sm hover:bg-black/70"
        >
          건너뛰기 ≫
        </button>
      )}

      {/* 꿈 진입 전환 (물결 페이드) */}
      <div
        className={`pointer-events-none absolute inset-0 bg-[#1d4e64] transition-opacity duration-700 ${
          leaving ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="anim-water-shimmer absolute inset-0" />
      </div>

      {/* 로딩 커버 — 방 이미지가 준비되면 사라진다 */}
      {roomLoading && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-[#14100c]">
          <p className="anim-twinkle text-sm font-bold tracking-widest text-[#f5ecd7]/80">
            🎣 낚시터 준비 중…
          </p>
        </div>
      )}
    </main>
  );
}
