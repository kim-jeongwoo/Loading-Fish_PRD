/**
 * BGM 매니저.
 * - 트랙 규약: 인트로 = /audio/intro_music.mp3, 스테이지N = /audio/stageN_music.mp3.
 *   해당 파일이 없으면 무음으로 진행하고 콘솔 경고를 파일당 1회만 남긴다 (폴백 없음).
 * - 시작 시 1.5초 페이드인, 다른 트랙으로 바뀔 때 1.5초 크로스페이드.
 * - 같은 트랙을 이미 재생 중이면 끊지 않고 유지.
 * - play()는 반드시 사용자 제스처 이후에 호출할 것 (자동재생 정책).
 */

export type BgmKey = "intro" | number; // number = 스테이지 id

const FADE_MS = 1500;
const FADE_STEPS = 30;

function srcFor(key: BgmKey): string {
  return key === "intro" ? "/audio/intro_music.mp3" : `/audio/stage${key}_music.mp3`;
}

class BgmManager {
  private current: HTMLAudioElement | null = null;
  private currentSrc = "";
  private key: BgmKey | null = null;
  private volume = 0.5;
  private warned = new Set<string>();
  private fadeTimer: ReturnType<typeof setInterval> | null = null;

  play(key: BgmKey) {
    if (typeof window === "undefined" || key === this.key) return;
    this.key = key;
    const src = srcFor(key);

    // 같은 파일이 이미 흐르고 있으면 그대로 둔다
    if (this.current && this.currentSrc === src && !this.current.paused) return;

    const audio = new Audio(src);
    audio.loop = true;
    audio.volume = 0;
    audio.addEventListener(
      "error",
      () => {
        // 탭 전환/언로드 시의 미디어 abort 등은 무시 — 진짜 소스 실패(404/포맷)만 처리
        const code = audio.error?.code;
        if (code !== MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED && code !== MediaError.MEDIA_ERR_NETWORK)
          return;
        if (!this.warned.has(src)) {
          this.warned.add(src);
          console.warn(`[로딩 낚시터] BGM 파일 없음: ${src} → 무음으로 진행합니다.`);
        }
        // 파일이 없으면 현재 트랙을 페이드아웃하고 무음
        if (key === this.key) this.stopCurrent();
      },
      { once: true }
    );
    void audio
      .play()
      .then(() => {
        if (key !== this.key) {
          audio.pause();
          return;
        }
        this.fadeTo(audio, src);
      })
      .catch(() => {
        /* 파일 없음(→ error 이벤트) 또는 자동재생 차단 */
      });
  }

  private stopCurrent() {
    if (this.fadeTimer) clearInterval(this.fadeTimer);
    const prev = this.current;
    this.current = null;
    this.currentSrc = "";
    if (!prev) return;
    let step = 0;
    this.fadeTimer = setInterval(() => {
      step++;
      prev.volume = Math.max(0, 1 - step / FADE_STEPS) * this.volume;
      if (step >= FADE_STEPS) {
        if (this.fadeTimer) clearInterval(this.fadeTimer);
        this.fadeTimer = null;
        prev.pause();
        prev.src = "";
      }
    }, FADE_MS / FADE_STEPS);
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
