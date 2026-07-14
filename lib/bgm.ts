/**
 * BGM 매니저 — public/audio/bgm-stage{1..3}.mp3 를 재생한다.
 * 파일이 없으면 무음으로 동작하고 콘솔 경고를 1회만 남긴다.
 * 스테이지 전환 시 1.5초 크로스페이드.
 */

const FADE_MS = 1500;
const FADE_STEPS = 30;

class BgmManager {
  private current: HTMLAudioElement | null = null;
  private stage = 0;
  private volume = 0.5;
  private warned = new Set<number>();
  private fadeTimer: ReturnType<typeof setInterval> | null = null;

  play(stage: number) {
    if (typeof window === "undefined" || stage === this.stage) return;
    this.stage = stage;

    const next = new Audio(`/audio/bgm-stage${stage}.mp3`);
    next.loop = true;
    next.volume = 0;
    next.addEventListener("error", () => {
      if (!this.warned.has(stage)) {
        this.warned.add(stage);
        console.warn(
          `[await 낚시터] BGM 파일이 없어 무음으로 진행합니다: /audio/bgm-stage${stage}.mp3`
        );
      }
    });
    void next.play().catch(() => {
      /* 파일 없음 또는 자동재생 차단 — 무음 진행 */
    });

    const prev = this.current;
    this.current = next;

    if (this.fadeTimer) clearInterval(this.fadeTimer);
    let step = 0;
    this.fadeTimer = setInterval(() => {
      step++;
      const t = step / FADE_STEPS;
      next.volume = Math.min(1, t) * this.volume;
      if (prev) prev.volume = Math.max(0, 1 - t) * this.volume;
      if (step >= FADE_STEPS) {
        if (this.fadeTimer) clearInterval(this.fadeTimer);
        this.fadeTimer = null;
        if (prev) {
          prev.pause();
          prev.src = "";
        }
      }
    }, FADE_MS / FADE_STEPS);
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.current && !this.fadeTimer) this.current.volume = v;
  }
}

export const bgm = new BgmManager();
