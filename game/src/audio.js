// Emberfall Deck — seeded RNG and WebAudio sound synthesis (no assets).

export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

let audioCtx = null;
let muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ctx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (muted) return;
  try {
    const ac = ctx();
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  } catch (e) { /* audio unavailable */ }
}

export const sfx = {
  playCard() { tone(520, 0.12, 'triangle', 0.14, 760); },
  attack() { tone(220, 0.16, 'sawtooth', 0.13, 90); tone(880, 0.08, 'square', 0.05, 440, 0.02); },
  block() { tone(340, 0.14, 'sine', 0.16, 260); },
  hurt() { tone(160, 0.22, 'sawtooth', 0.15, 80); },
  draw() { tone(700, 0.07, 'triangle', 0.07, 900); },
  gold() { tone(1180, 0.1, 'sine', 0.12); tone(1560, 0.14, 'sine', 0.12, null, 0.08); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.15, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.15, null, i * 0.17)); },
  click() { tone(640, 0.06, 'triangle', 0.08); },
};
