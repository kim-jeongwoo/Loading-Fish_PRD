"use client";

import { useState } from "react";
import ClickFx from "@/components/ClickFx";
import Game from "@/components/Game";
import Intro from "@/components/Intro";

/**
 * 최상위 흐름: 인트로(개발자의 방) ⇄ 꿈속 낚시터.
 * - 최초 진입: 시네마틱 인트로 → 꿈 말풍선 클릭 → 낚시터
 * - 낚시터에서 8마리 후 "꿈에서 깨기" → 아침 방(wake) → 모니터 클릭 → 재진입
 */
export default function GameApp() {
  const [view, setView] = useState<"intro" | "game">("intro");
  const [introMode, setIntroMode] = useState<"first" | "wake">("first");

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
