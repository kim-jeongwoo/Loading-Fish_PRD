/**
 * BGM 매니저 (전역 싱글톤) — 재생 중인 곡은 항상 최대 1개.
 * - 트랙 규약: 인트로 = /audio/intro_music.mp3, 스테이지N = /audio/stageN_music.mp3.
 *   파일이 없으면 무음으로 진행하고 콘솔 경고를 파일당 1회만 남긴다 (폴백 없음).
 * - 전환 시 이전 트랙은 1.5초 페이드아웃 후 반드시 pause + src 해제(dispose)된다.
 *   페이드 타이머는 **트랙(Audio)별로 소유** — 다른 전환이 남의 페이드를 취소해
 *   이전 곡이 영원히 남는 겹침 버그를 구조적으로 차단한다.
 * - 빠른 연속 전환(1→2→1→3)은 token으로 레이스 가드: 늦게 도착한 play() 결과는
 *   현재 토큰과 다르면 즉시 dispose된다.
 * - play()는 반드시 사용자 제스처 이후에 호출할 것 (자동재생 정책).
 */

export type BgmKey = "intro" | number; // number = 스테이지 id

const FADE_MS = 1500;
const TICK_MS = 50;

function srcFor(key: BgmKey): string {
  return key === "intro" ? "/audio/intro_music.mp3" : `/audio/stage${key}_music.mp3`;
}

interface Fade {
  timer: ReturnType<typeof setInterval>;
  /** 페이드 진행도 0..1 (audio.volume = t * 전역 볼륨) */
  t: number;
  dir: 1 | -1;
}

class BgmManager {
  private current: { audio: HTMLAudioElement; src: string } | null = null;
  private fades = new Map<HTMLAudioElement, Fade>();
  private volume = 0.5;
  private warned = new Set<string>();
  private token = 0;

  play(key: BgmKey) {
    if (typeof window === "undefined") return;
    const src = srcFor(key);
    // 같은 곡이 이미 살아 있으면 그대로 둔다 (재방문 시 2겹 방지의 1차 방어)
    if (this.current && this.current.src === src && !this.current.audio.paused) return;

    const myToken = ++this.token;
    const audio = new Audio(src);
    audio.loop = true;
    audio.volume = 0;

    audio.addEventListener(
      "error",
      () => {
        // 탭 전환/언로드의 미디어 abort는 무시 — 진짜 소스 실패(404/포맷)만 처리
        const code = audio.error?.code;
        if (code !== MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED && code !== MediaError.MEDIA_ERR_NETWORK)
          return;
        if (!this.warned.has(src)) {
          this.warned.add(src);
          console.warn(`[로딩 낚시터] BGM 파일 없음: ${src} → 무음으로 진행합니다.`);
        }
        // 이 곡이 최신 요청이면: 기존 곡을 페이드아웃하고 무음 상태로
        if (myToken === this.token) {
          const prev = this.current;
          this.current = null;
          if (prev) this.fadeOut(prev.audio);
        }
        this.dispose(audio);
      },
      { once: true }
    );

    void audio
      .play()
      .then(() => {
        if (myToken !== this.token) {
          // 그 사이 다른 전환이 요청됨 — 이 트랙은 폐기
          this.dispose(audio);
          return;
        }
        const prev = this.current;
        this.current = { audio, src };
        if (prev) this.fadeOut(prev.audio);
        this.fadeIn(audio);
      })
      .catch(() => {
        /* 자동재생 차단(제스처 전) 또는 파일 없음(→ error 이벤트가 처리) */
      });
  }

  /** 전체 정지 (페이드아웃 후 해제) */
  stop() {
    this.token++;
    const prev = this.current;
    this.current = null;
    if (prev) this.fadeOut(prev.audio);
  }

  setVolume(v: number) {
    this.volume = v;
    // 페이드 중인 트랙은 인터벌이 t * volume으로 계속 갱신하므로 현재 트랙만 즉시 반영
    if (this.current && !this.fades.has(this.current.audio)) this.current.audio.volume = v;
  }

  // ── 내부 ──────────────────────────────────────────────
  private fadeIn(audio: HTMLAudioElement) {
    this.startFade(audio, 1);
  }

  private fadeOut(audio: HTMLAudioElement) {
    this.startFade(audio, -1);
  }

  /** 트랙별 페이드 — 이미 페이드 중이면 그 진행도에서 방향만 바꿔 이어간다 */
  private startFade(audio: HTMLAudioElement, dir: 1 | -1) {
    const existing = this.fades.get(audio);
    let t = existing ? existing.t : dir === 1 ? 0 : 1;
    if (existing) clearInterval(existing.timer);

    const timer = setInterval(() => {
      t += (dir * TICK_MS) / FADE_MS;
      t = Math.max(0, Math.min(1, t));
      const fade = this.fades.get(audio);
      if (fade) fade.t = t;
      try {
        audio.volume = t * this.volume;
      } catch {
        /* 이미 해제된 요소 */
      }
      if ((dir === 1 && t >= 1) || (dir === -1 && t <= 0)) {
        clearInterval(timer);
        this.fades.delete(audio);
        if (dir === -1) this.dispose(audio);
      }
    }, TICK_MS);
    this.fades.set(audio, { timer, t, dir });
  }

  /** 확실한 해제: 페이드 타이머 정리 + pause + 소스 제거 */
  private dispose(audio: HTMLAudioElement) {
    const fade = this.fades.get(audio);
    if (fade) {
      clearInterval(fade.timer);
      this.fades.delete(audio);
    }
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  }
}

export const bgm = new BgmManager();
