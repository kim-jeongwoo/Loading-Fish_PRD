"use client";

import { useState } from "react";

const SLIDES = [
  {
    emoji: "🖱️",
    title: "낚시꾼이 곧 커서",
    body: "마우스를 움직이면 낚시꾼이 부드럽게 따라옵니다. 화면 어디든 자유롭게 데리고 다니세요.",
  },
  {
    emoji: "🎣",
    title: "물가에서 기다리면 자동 캐스팅",
    body: "물가 근처에 잠시 멈추면 알아서 찌를 던집니다. 느낌표(!)가 뜨면 바로 클릭! 놓쳐도 페널티는 없어요.",
  },
  {
    emoji: "📖",
    title: "꿀팁은 도감에, 나쁜 습관은 놓아주기",
    body: "낚이는 건 물고기가 아니라 개발 꿀팁 카드. 나쁜 습관 카드는 해설과 함께 놓아주되 '주의 어종'으로 기록됩니다.",
  },
];

/** 꿈(낚시터) 첫 진입 튜토리얼 — 픽셀풍 카드 2~3장, 다시 보지 않기 저장 */
export default function Tutorial({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const slide = SLIDES[step];
  const isLast = step === SLIDES.length - 1;

  return (
    <div data-ui="true" className="absolute inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="anim-modal-pop w-[380px] max-w-[90vw] rounded-lg border-4 border-[#3b2413] bg-[#f3e7c8] p-6 text-[#3b2413] shadow-[6px_6px_0_rgba(0,0,0,0.35)]">
        <div className="text-center text-5xl">{slide.emoji}</div>
        <h3 className="mt-3 text-center text-lg font-black">{slide.title}</h3>
        <p className="mt-2 text-center text-sm leading-relaxed text-[#5a4630]">{slide.body}</p>

        <div className="mt-4 flex items-center justify-center gap-1.5">
          {SLIDES.map((_, i) => (
            <div
              key={i}
              className={`h-2 w-2 rounded-sm ${i === step ? "bg-[#3b2413]" : "bg-[#3b2413]/25"}`}
            />
          ))}
        </div>

        <div className="mt-4 flex gap-2">
          {step > 0 && (
            <button
              onClick={() => setStep(step - 1)}
              className="rounded-md border-2 border-[#3b2413] bg-[#e5d5ae] px-3 py-2 text-sm font-bold hover:bg-[#dcc99c]"
            >
              ← 이전
            </button>
          )}
          <button
            onClick={() => (isLast ? onDone() : setStep(step + 1))}
            className="flex-1 rounded-md border-2 border-[#3b2413] bg-amber-400 px-3 py-2 text-sm font-black hover:bg-amber-300"
          >
            {isLast ? "낚시 시작! (다시 보지 않기)" : "다음 →"}
          </button>
        </div>
      </div>
    </div>
  );
}
