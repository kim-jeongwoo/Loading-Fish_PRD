/**
 * BGM 매니저.
 * - 스테이지 전용 파일(/audio/bgm-stage{n}.mp3)을 먼저 시도하고,
 *   없으면 공유 BGM(/audio/Healing_Melody.mp3)으로 폴백한다.
 *   → 전용 파일이 나중에 추가되면 코드 수정 없이 자동으로 쓰인다.
 * - 시작 시 1.5초 페이드인, 다른 파일로 바뀔 때 1.5초 크로스페이드.
 * - 같은 파일을 이미 재생 중이면(공유 BGM으로 스테이지 이동) 끊지 않고 유지.
 * - 아무 파일도 없으면 무음으로 동작하고 콘솔 경고를 1회만 남긴다.
 * - play()는 반드시 사용자 제스처 이후에 호출할 것 (자동재생 정책).
 */

const SHARED_SRC = "/audio/Healing_Melody.mp3";
const FADE_MS = 1500;
const FADE_STEPS = 30;

class BgmManager {
  private current: HTMLAudioElement | null = null;
  private currentSrc = "";
  private stage = 0;
  private volume = 0.5;
  private warned = new Set<string>();
  private fadeTimer: ReturnType<typeof setInterval> | null = null;

  play(stage: number) {
    if (typeof window === "undefined" || stage === this.stage) return;
    this.stage = stage;
    this.tryCandidate(stage, 0);
  }

  private candidates(stage: number): string[] {
    return [`/audio/bgm-stage${stage}.mp3`, SHARED_SRC];
  }

  private tryCandidate(stage: number, index: number) {
    if (stage !== this.stage) return; // 그 사이 스테이지가 또 바뀜
    const list = this.candidates(stage);

    if (index >= list.length) {
      if (!this.warned.has("none")) {
        this.warned.add("none");
        console.warn("[await 낚시터] 재생 가능한 BGM 파일이 없어 무음으로 진행합니다.");
      }
      return;
    }

    const src = list[index];
    // 같은 파일이 이미 흐르고 있으면 그대로 둔다 (공유 BGM 스테이지 전환)
    if (this.current && this.currentSrc === src && !this.current.paused) return;

    const audio = new Audio(src);
    audio.loop = true;
    audio.volume = 0;
    audio.addEventListener("error", () => {
      if (!this.warned.has(src)) {
        this.warned.add(src);
        console.warn(
          `[await 낚시터] BGM 파일 없음: ${src} → ${
            index + 1 < list.length ? `${list[index + 1]} 로 폴백` : "무음 진행"
          }`
        );
      }
      this.tryCandidate(stage, index + 1);
    });
    void audio
      .play()
      .then(() => {
        if (stage !== this.stage) {
          audio.pause();
          return;
        }
        this.fadeTo(audio, src);
      })
      .catch(() => {
        /* 파일 없음(→ error 이벤트가 폴백 처리) 또는 자동재생 차단 */
      });
  }

  /** 페이드인 + 이전 트랙 크로스페이드 아웃 */
  private fadeTo(next: HTMLAudioElement, src: string) {
    const prev = this.current === next ? null : this.current;
    this.current = next;
    this.currentSrc = src;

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
    this.volume = v; // 페이드 중이면 인터벌이 이 값을 곱해 즉시 반영
    if (this.current && !this.fadeTimer) this.current.volume = v;
  }
}

export const bgm = new BgmManager();
