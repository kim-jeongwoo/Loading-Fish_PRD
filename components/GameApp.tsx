"use client";

import { useEffect, useState } from "react";
import Calibrate from "@/components/Calibrate";
import ClickFx from "@/components/ClickFx";
import Game from "@/components/Game";
import Intro from "@/components/Intro";
import { ensureDataVersion, loadSession } from "@/lib/storage";

/**
 * 최상위 흐름: 인트로(개발자의 방) ⇄ 꿈속 낚시터.
 * - 최초 진입: 시네마틱 인트로 → 꿈 말풍선 클릭 → 낚시터
 * - 낚시터에서 8마리 후 "꿈에서 깨기" → 아침 방(wake) → 모니터 클릭 → 재코딩 사이클 → 재진입
 * - 꿈속에서 새로고침하면 인트로를 건너뛰고 그 스테이지 낚시터로 바로 복원 (session.v1)
 * - /?calibrate=1 → 앵커 보정 모드 (개발 전용)
 */
export default function GameApp() {
  const [view, setView] = useState<"boot" | "intro" | "game" | "calibrate">("boot");
  const [introMode, setIntroMode] = useState<"first" | "wake">("first");

  useEffect(() => {
    // 데이터 버전 버스트 — 버전 불일치 시 저장 전체 초기화 (다른 load*보다 먼저)
    ensureDataVersion();
    if (new URLSearchParams(window.location.search).has("calibrate")) {
      setView("calibrate");
      return;
    }
    // 꿈속(낚시 중) 새로고침 → 인트로 건너뛰고 게임으로 복원
    setView(loadSession().inDream ? "game" : "intro");
  }, []);

  if (view === "boot") return <div className="h-screen w-screen bg-[#14100c]" />;
  if (view === "calibrate") return <Calibrate />;

  return (
    <>
      <ClickFx />
      {view === "intro" ? (
        <Intro mode={introMode} onEnterDream={() => setView("game")} />
      ) : (
        <Game
          onWake={() => {
            setIntroMode("wake");
            setView("intro");
          }}
        />
      )}
    </>
  );
}
