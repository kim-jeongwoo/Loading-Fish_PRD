/**
 * 효과음은 외부 파일 없이 Web Audio API로 즉석 합성한다.
 * initAudio()는 반드시 사용자 제스처(클릭 등) 안에서 최초 호출되어야 한다.
 */

let ctx: AudioContext | null = null;
let sfxGain: GainNode | null = null;
let sfxVolume = 0.7;

export function initAudio() {
  if (typeof window === "undefined") return;
  if (!ctx) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    sfxGain = ctx.createGain();
    sfxGain.gain.value = sfxVolume;
    sfxGain.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
}

export function setSfxVolume(v: number) {
  sfxVolume = v;
  if (sfxGain) sfxGain.gain.value = v;
}

interface ToneOpts {
  type?: OscillatorType;
  gain?: number;
  when?: number;
  slideTo?: number;
}

function tone(freq: number, dur: number, opts: ToneOpts = {}) {
  if (!ctx || !sfxGain) return;
  const { type = "sine", gain = 0.2, when = 0, slideTo } = opts;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(sfxGain);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** 밴드패스 필터를 거친 노이즈 버스트 (물소리 계열) */
function noiseBurst(dur: number, freq: number, gain = 0.25, when = 0) {
  if (!ctx || !sfxGain) return;
  const t0 = ctx.currentTime + when;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(sfxGain);
  src.start(t0);
}

/** 찌 던질 때 / 입질 때의 첨벙 */
export function playSplash(small = false) {
  noiseBurst(small ? 0.18 : 0.3, small ? 1400 : 900, small ? 0.18 : 0.28);
  tone(180, 0.25, { type: "sine", gain: small ? 0.12 : 0.2, slideTo: 70 });
}

/** UI 클릭음 */
export function playClick() {
  tone(1100, 0.05, { type: "square", gain: 0.06 });
}

/** 입질 느낌표 */
export function playExclaim() {
  tone(520, 0.1, { type: "square", gain: 0.1, slideTo: 880 });
  tone(880, 0.12, { type: "square", gain: 0.08, when: 0.09 });
}

/** 꿀팁 카드 획득 — 잔잔한 상승 아르페지오 */
export function playAcquire() {
  tone(523.25, 0.28, { type: "triangle", gain: 0.14 });
  tone(659.25, 0.28, { type: "triangle", gain: 0.14, when: 0.1 });
  tone(783.99, 0.4, { type: "triangle", gain: 0.14, when: 0.2 });
}

/** 나쁜 습관 놓아주기 — 부드러운 하강음 */
export function playRelease() {
  tone(392, 0.3, { type: "sine", gain: 0.13 });
  tone(329.63, 0.3, { type: "sine", gain: 0.12, when: 0.14 });
  tone(261.63, 0.45, { type: "sine", gain: 0.11, when: 0.28 });
  noiseBurst(0.2, 1200, 0.08, 0.32); // 첨벙 하고 돌아가는 소리
}

/** 버튼 클릭 퐁당 (물방울) */
export function playPop() {
  tone(620, 0.11, { type: "sine", gain: 0.16, slideTo: 240 });
  noiseBurst(0.06, 2200, 0.06, 0.01);
}

/** 도감 책 페이지 넘김 */
export function playPageFlip() {
  noiseBurst(0.1, 2600, 0.12);
  noiseBurst(0.08, 1300, 0.09, 0.05);
}

/** 키보드 타건 한 번 (인트로 타이핑 연출용, 호출부에서 랜덤 간격 반복) */
export function playKeyTick() {
  tone(1500 + Math.random() * 900, 0.03, { type: "square", gain: 0.035 });
  noiseBurst(0.02, 3500, 0.03);
}

/** 전설 어종 획득 — 웅장하지만 힐링톤: 낮은 받침음 위로 오르는 5음 + 은은한 반짝임 */
export function playLegend() {
  tone(130.81, 1.6, { type: "sine", gain: 0.1 }); // C3 받침음
  tone(196, 1.4, { type: "sine", gain: 0.07, when: 0.05 }); // G3
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5]; // C5 E5 G5 C6 E6
  notes.forEach((f, i) => tone(f, 0.5, { type: "triangle", gain: 0.12, when: 0.12 + i * 0.14 }));
  // 별가루 반짝임
  [1567.98, 2093, 2637].forEach((f, i) =>
    tone(f, 0.35, { type: "sine", gain: 0.045, when: 0.9 + i * 0.12 })
  );
}

/** 스테이지 해금 팡파르 */
export function playUnlock() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => tone(f, 0.35, { type: "triangle", gain: 0.14, when: i * 0.11 }));
  tone(1568, 0.5, { type: "sine", gain: 0.07, when: 0.46 });
}
