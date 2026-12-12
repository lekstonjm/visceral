// Sons 100 % synthétisés (WebAudio) : pas d'assets, marche hors-ligne.
let ctx = null;
let master = null;
let noiseBuf = null;

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.7;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp).connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  ambience();
}

function noise(t, dur, { type = 'lowpass', freq = 1000, q = 1, gain = 0.5, attack = 0.002, freqEnd } = {}) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.playbackRate.value = 0.8 + Math.random() * 0.4;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(freq, t);
  if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t, Math.random());
  src.stop(t + dur + 0.05);
}

function tone(t, freq, dur, { type = 'sine', gain = 0.2, freqEnd } = {}) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const sfx = {
  clang(power = 1) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const base = 900 + Math.random() * 500;
    [1, 2.76, 5.4, 8.93].forEach((m, i) => tone(t, base * m, 0.5 / (i + 1) + 0.15, { gain: 0.12 * power / (i + 1), type: 'triangle' }));
    noise(t, 0.05, { type: 'highpass', freq: 3000, gain: 0.4 * power });
  },
  swish() {
    if (!ctx) return;
    const t = ctx.currentTime;
    noise(t, 0.18, { type: 'bandpass', freq: 600, freqEnd: 3500, q: 2, gain: 0.25, attack: 0.03 });
  },
  flesh(power = 1) {
    if (!ctx) return;
    const t = ctx.currentTime;
    noise(t, 0.25, { type: 'lowpass', freq: 1800, freqEnd: 150, gain: 0.8 * power, q: 4 });
    noise(t + 0.03, 0.4, { type: 'bandpass', freq: 400, freqEnd: 120, gain: 0.5 * power, q: 6 });
    tone(t, 120, 0.25, { type: 'sawtooth', gain: 0.15 * power, freqEnd: 40 });
    // éclaboussures
    for (let i = 0; i < 5; i++) noise(t + 0.08 + Math.random() * 0.4, 0.06, { type: 'bandpass', freq: 900 + Math.random() * 1200, q: 3, gain: 0.15 });
  },
  crunch() {
    if (!ctx) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 6; i++) noise(t + i * 0.015, 0.05, { type: 'bandpass', freq: 1500 + Math.random() * 2500, q: 2, gain: 0.3 });
  },
  gunshot() {
    if (!ctx) return;
    const t = ctx.currentTime;
    noise(t, 0.6, { type: 'lowpass', freq: 5000, freqEnd: 200, gain: 1.0, attack: 0.001 });
    tone(t, 160, 0.3, { type: 'sine', gain: 0.6, freqEnd: 35 });
    noise(t + 0.12, 1.2, { type: 'lowpass', freq: 600, freqEnd: 100, gain: 0.15, attack: 0.05 }); // écho sur les docks
  },
  click() {
    if (!ctx) return;
    const t = ctx.currentTime;
    noise(t, 0.03, { type: 'highpass', freq: 4000, gain: 0.3 });
    noise(t + 0.09, 0.03, { type: 'highpass', freq: 3000, gain: 0.25 });
  },
  whiz() {
    if (!ctx) return;
    const t = ctx.currentTime;
    tone(t, 2400, 0.25, { type: 'sine', gain: 0.05, freqEnd: 900 });
  },
  thud() {
    if (!ctx) return;
    const t = ctx.currentTime;
    tone(t, 90, 0.2, { gain: 0.4, freqEnd: 40 });
    noise(t, 0.12, { type: 'lowpass', freq: 500, gain: 0.3 });
  },
  step() {
    if (!ctx) return;
    noise(ctx.currentTime, 0.05, { type: 'lowpass', freq: 700, gain: 0.08 });
  },
  gasp() {
    if (!ctx) return;
    const t = ctx.currentTime;
    noise(t, 0.6, { type: 'bandpass', freq: 900, freqEnd: 500, q: 5, gain: 0.12, attack: 0.08 });
  },
  heart() {
    if (!ctx) return;
    const t = ctx.currentTime;
    tone(t, 62, 0.16, { gain: 0.5, freqEnd: 38 });
    tone(t + 0.17, 55, 0.2, { gain: 0.35, freqEnd: 34 });
  },
  signal() {
    if (!ctx) return;
    // le mouchoir tombe : un claquement sec
    const t = ctx.currentTime;
    noise(t, 0.08, { type: 'bandpass', freq: 2200, q: 1.5, gain: 0.6 });
    tone(t, 880, 0.4, { gain: 0.08 });
  },
  bell() {
    if (!ctx) return;
    const t = ctx.currentTime;
    [1, 2.01, 3.2].forEach((m, i) => tone(t, 220 * m, 2.5 / (i + 1), { gain: 0.15 / (i + 1) }));
  },
};

function ambience() {
  // vent sur le terrain vague + grondement lointain des usines
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 400;
  f.Q.value = 0.6;
  const g = ctx.createGain();
  g.gain.value = 0.035;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lg = ctx.createGain();
  lg.gain.value = 250;
  lfo.connect(lg).connect(f.frequency);
  src.connect(f).connect(g).connect(master);
  src.start();
  lfo.start();
  const hum = ctx.createOscillator();
  hum.frequency.value = 48;
  const hg = ctx.createGain();
  hg.gain.value = 0.02;
  hum.connect(hg).connect(master);
  hum.start();
}
