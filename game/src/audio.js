// Ember Kick — sound: everything synthesised with Web Audio, no files.
// One job: a kick thump, a whistle, a goal cheer, and a UI click.

export function createAudio() {
  return { ctx: null, master: null, muted: false };
}

export function ensureAudio(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audio.ctx = new AC();
  audio.master = audio.ctx.createGain();
  audio.master.gain.value = 0.5;
  audio.master.connect(audio.ctx.destination);
}

function tone(audio, freq, dur, type, vol, slideTo) {
  if (!audio.ctx || audio.muted) return;
  const t = audio.ctx.currentTime;
  const osc = audio.ctx.createOscillator();
  const g = audio.ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g);
  g.connect(audio.master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(audio, dur, vol, filterFreq) {
  if (!audio.ctx || audio.muted) return;
  const t = audio.ctx.currentTime;
  const len = Math.floor(audio.ctx.sampleRate * dur);
  const buf = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audio.ctx.createBufferSource();
  src.buffer = buf;
  const filter = audio.ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  filter.Q.value = 0.8;
  const g = audio.ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(audio.master);
  src.start(t);
}

export function playKick(audio) {
  tone(audio, 110, 0.09, 'sine', 0.5, 55);
  noise(audio, 0.05, 0.25, 900);
}

export function playWhistle(audio, long) {
  tone(audio, 2350, long ? 0.7 : 0.28, 'square', 0.12);
  tone(audio, 2480, long ? 0.7 : 0.28, 'square', 0.08);
}

export function playCheer(audio) {
  noise(audio, 1.6, 0.5, 1200);
  noise(audio, 1.2, 0.35, 2400);
  tone(audio, 523, 0.5, 'triangle', 0.15, 784);
}

export function playClick(audio) {
  tone(audio, 660, 0.06, 'triangle', 0.2);
}

export function playBounce(audio) {
  tone(audio, 180, 0.05, 'sine', 0.18, 90);
}
