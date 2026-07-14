"use client";

import { useEffect, useRef, useState } from "react";
import { initAudio, playPop } from "@/lib/sound";

interface Bubble {
  key: number;
  x: number;
  y: number;
  dx: number;
  size: number;
  delay: number;
}

/**
 * 전역 버튼 클릭 이펙트 — 모든 <button> 클릭에 퐁당 효과음 + 클릭 지점에서
 * 작은 물방울 버블이 터져 올라가는 파티클. GameApp 루트에 한 번만 렌더.
 */
export default function ClickFx() {
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const keyRef = useRef(0);

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target || !target.closest("button")) return;
      initAudio();
      playPop();
      const spawned: Bubble[] = Array.from({ length: 5 }, (_, i) => ({
        key: ++keyRef.current,
        x: e.clientX,
        y: e.clientY,
        dx: (Math.random() - 0.5) * 36,
        size: 4 + Math.random() * 6,
        delay: i * 0.03,
      }));
      setBubbles((prev) => [...prev, ...spawned]);
      const keys = spawned.map((b) => b.key);
      setTimeout(() => {
        setBubbles((prev) => prev.filter((b) => !keys.includes(b.key)));
      }, 900);
    };
    window.addEventListener("pointerdown", onDown, true);
    return () => window.removeEventListener("pointerdown", onDown, true);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-[200]">
      {bubbles.map((b) => (
        <div
          key={b.key}
          className="anim-bubble-pop absolute rounded-full border border-white/80 bg-sky-200/50"
          style={{
            left: b.x - b.size / 2,
            top: b.y - b.size / 2,
            width: b.size,
            height: b.size,
            animationDelay: `${b.delay}s`,
            ["--bx" as string]: `${b.dx}px`,
          }}
        />
      ))}
    </div>
  );
}
