// Shared Web Audio: one AudioContext, unlocked on the first tap (iOS rule),
// Karplus-Strong plucked strings and metronome clicks. No audio files.
let ctx = null;
let master = null;
const cache = new Map();

export const STRINGS = [
  { name: 'G', freq: 392.0 },   // G4 (re-entrant, high G)
  { name: 'C', freq: 261.63 },  // C4
  { name: 'E', freq: 329.63 },  // E4
  { name: 'A', freq: 440.0 },   // A4
];

export function getCtx() { return ctx; }

// Goes up whenever the audio setup changes (new context, or the session type
// switches, e.g. the mic in the tuner or the chord-change drill). A timing calibration only holds for one setup.
let gen = 0;
export const audioGen = () => gen;

// If the audio clock never starts (iOS can leave a context stuck), the metronome
// marks it stale; the next tap then throws it away and builds a fresh one inside
// that tap, which iOS does allow to start.
let stale = false;
export function markStale() { stale = true; }

export function unlock() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!recording) applySession('playback'); // set before (re)creating the context
  if (ctx && (stale || ctx.state === 'closed')) {
    try { ctx.close(); } catch (e) { /* already closed */ }
    ctx = null; master = null; cache.clear();
  }
  stale = false;
  if (!ctx) {
    ctx = new AC({ latencyHint: 'interactive' }); gen++;
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    // A silent buffer starts output on older iOS.
    const b = ctx.createBuffer(1, 1, 22050);
    const s = ctx.createBufferSource();
    s.buffer = b; s.connect(master); s.start(0);
  }
  if (ctx.state !== 'running') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
  return ctx;
}

// Safari 17+: 'playback' lets sound play with the ringer switch on silent; the tuner
// switches to 'play-and-record' while the mic is on. Only touch the session when the
// type actually changes, and never flip it back to 'playback' while recording.
let recording = false;
function applySession(type) {
  try { const s = navigator.audioSession; if (s && s.type !== type) { s.type = type; gen++; } } catch (e) { /* unsupported */ }
}
export function setSession(type) {
  recording = type === 'play-and-record';
  applySession(type);
}

function pluckBuffer(freq) {
  const key = Math.round(freq * 100);
  if (cache.has(key)) return cache.get(key);
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * 1.8);
  const buf = ctx.createBuffer(1, len, sr);
  const out = buf.getChannelData(0);
  const N = Math.max(2, Math.round(sr / freq));
  const ring = new Float32Array(N);
  let seed = key % 2147483646 + 1;
  for (let i = 0; i < N; i++) { seed = seed * 16807 % 2147483647; ring[i] = (seed / 2147483647) * 2 - 1; }
  // Soften the initial noise so it sounds like a nylon string, not a harpsichord.
  for (let p = 0; p < 2; p++) for (let i = 1; i < N; i++) ring[i] = 0.5 * (ring[i] + ring[i - 1]);
  const decay = 0.996;
  let idx = 0;
  for (let i = 0; i < len; i++) {
    const nxt = (idx + 1) % N;
    const v = ring[idx];
    out[i] = v;
    ring[idx] = decay * 0.5 * (v + ring[nxt]);
    idx = nxt;
  }
  cache.set(key, buf);
  return buf;
}

export function pluck(freq, when = 0, gain = 0.5) {
  if (!ctx) return;
  const t = Math.max(when, ctx.currentTime);
  const src = ctx.createBufferSource();
  src.buffer = pluckBuffer(freq);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.setTargetAtTime(0, t + 1.2, 0.15);
  src.connect(g); g.connect(master);
  src.start(t); src.stop(t + 1.8);
}

export const fretFreq = (stringIdx, fret) => STRINGS[stringIdx].freq * 2 ** (fret / 12);

// Strum a chord: frets = [G, C, E, A]. Down strums go G->A, up strums A->G.
export function strum(frets, when = 0, dir = 'D', gain = 0.32) {
  if (!ctx) return;
  const order = dir === 'U' ? [3, 2, 1, 0] : [0, 1, 2, 3];
  const t0 = Math.max(when, ctx.currentTime);
  order.forEach((s, i) => {
    if (frets[s] < 0) return;
    pluck(fretFreq(s, frets[s]), t0 + i * 0.014, gain * (dir === 'U' ? 0.75 : 1));
  });
}

export function click(when, accent = false, soft = false) {
  if (!ctx) return;
  const t = Math.max(when, ctx.currentTime);
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.value = accent ? 1760 : soft ? 990 : 1320;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(soft ? 0.15 : accent ? 0.6 : 0.4, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + 0.06);
}

// Keep the phone screen on while practising. Several things can want it at once (the
// metronome, the mic, the drill, the practice timer), so each asks under its own name
// and the screen may sleep only when none of them still wants it.
const owners = new Set();
let lock = null, pending = false;
export function keepAwake(on, owner = 'app') {
  if (on) owners.add(owner); else owners.delete(owner);
  syncLock();
}
function syncLock() {
  if (owners.size && !lock && !pending && navigator.wakeLock) {
    pending = true;
    navigator.wakeLock.request('screen').then(l => {
      pending = false;
      lock = l;
      l.addEventListener('release', () => { if (lock === l) lock = null; });
      if (!owners.size) syncLock(); // everyone let go while we waited
    }, () => { pending = false; });
  } else if (!owners.size && lock) {
    const l = lock; lock = null;
    l.release().catch(() => {});
  }
}
// iOS drops the lock when the page is hidden; take it back when it returns.
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden) syncLock(); });
