// One shared metronome with lookahead scheduling: setInterval decides what to
// play ~120 ms ahead on the audio clock, and requestAnimationFrame tells the
// screen when each step actually sounds. Steps are eighth notes.
import { getCtx, unlock, markStale, click, strum, keepAwake } from './audio.js';
import { CHORDS } from '../data/chords.js';

export const PATTERNS = {
  beats:  { name: 'Beats only (click)', grid: '--------', beats: 4 },
  down4:  { name: 'Down on each beat', grid: 'D-D-D-D-', beats: 4 },
  du8:    { name: 'Down-up eighths', grid: 'DUDUDUDU', beats: 4 },
  ddu:    { name: 'Down, down-up', grid: 'D-DUD-DU', beats: 4 },
  island: { name: 'Island strum', grid: 'D-DU-UDU', beats: 4 },
  waltz3: { name: 'Waltz (3/4)', grid: 'D-DUDU', beats: 3 },
  down3:  { name: 'Down on each beat (3/4)', grid: 'D-D-D-', beats: 3 },
  beats3: { name: 'Beats only (3/4)', grid: '------', beats: 3 },
};

const m = {
  running: false, bpm: 70, pattern: 'down4', chords: ['C'], barsPerChord: 1,
  strums: true, click: true, countIn: 0, stopAfterBars: 0,
  step: 0, nextTime: 0, timer: null, raf: 0, watch: 0, end: 0, queue: [], listeners: new Set(),
};
const STALL_MS = 900; // if the audio clock hasn't moved by then, the context is stuck

export const metro = {
  get running() { return m.running; },
  get bpm() { return m.bpm; },
  get pattern() { return m.pattern; },
  grid() { return PATTERNS[m.pattern].grid; },
  set(opts) {
    if (opts.bpm) m.bpm = Math.min(200, Math.max(30, Math.round(opts.bpm)));
    for (const k of ['pattern', 'chords', 'barsPerChord', 'strums', 'click', 'countIn', 'stopAfterBars']) if (k in opts) m[k] = opts[k];
    emit({ type: 'config' });
  },
  start(opts = {}) {
    this.set(opts);
    const ctx = unlock();
    if (!ctx) return;
    if (m.running) this.stop();
    m.running = true; m.step = 0; m.queue = [];
    m.nextTime = ctx.currentTime + 0.12;
    m.timer = setInterval(schedule, 25);
    schedule();
    m.raf = requestAnimationFrame(frame);
    keepAwake(true, 'metro');
    emit({ type: 'start' });
    // Everything (sound, count, grid) runs on the audio clock. If iOS never lets it
    // start, stop cleanly and say so, instead of showing "Stop" with nothing moving.
    const t0 = ctx.currentTime;
    clearTimeout(m.watch);
    m.watch = setTimeout(() => {
      if (!m.running || getCtx() !== ctx || ctx.currentTime > t0 + 0.05) return;
      // 'stalled' goes out before 'stop', so listeners can still tell whose run it was.
      emit({ type: 'stalled', state: ctx.state });
      metro.stop();
      markStale();
    }, STALL_MS);
  },
  stop() {
    clearTimeout(m.watch); clearTimeout(m.end);
    if (!m.running) return;
    m.running = false;
    clearInterval(m.timer); cancelAnimationFrame(m.raf);
    m.queue = [];
    keepAwake(false, 'metro');
    emit({ type: 'stop' });
  },
  on(fn) { m.listeners.add(fn); return () => m.listeners.delete(fn); },
};

// The chord for a given bar of the loop, or null when there are no chords.
const chordAt = bar => m.chords.length ? m.chords[Math.floor(bar / m.barsPerChord) % m.chords.length] : null;

function emit(ev) { m.listeners.forEach(fn => { try { fn(ev); } catch (e) { console.error(e); } }); }

function schedule() {
  const ctx = getCtx();
  const pat = PATTERNS[m.pattern];
  const stepsPerBar = pat.grid.length;
  while (m.nextTime < ctx.currentTime + 0.12) {
    const t = m.nextTime;
    const bar = Math.floor(m.step / stepsPerBar);
    const stepInBar = m.step % stepsPerBar;
    const counting = bar < m.countIn;
    const playBar = bar - m.countIn;
    if (m.stopAfterBars && playBar >= m.stopAfterBars) {
      // Let the last notes ring, then stop on the audio clock.
      const wait = Math.max(0, (t - ctx.currentTime) * 1000);
      clearInterval(m.timer);
      m.end = setTimeout(() => { metro.stop(); emit({ type: 'finished' }); }, wait);
      return;
    }
    const chordName = chordAt(Math.max(0, playBar));
    const isBeat = stepInBar % 2 === 0;
    const sym = pat.grid[stepInBar];
    if (isBeat && (m.click || counting)) click(t, stepInBar === 0, false);
    if (!counting && m.strums && chordName && sym !== '-') strum(CHORDS[chordName].frets, t, sym);
    const ev = { type: 'step', time: t, step: m.step, bar: playBar, counting, stepInBar, beat: stepInBar / 2, isBeat, sym, chord: chordName,
      nextChord: chordAt(Math.max(0, playBar) + 1) };
    m.queue.push(ev);
    emit({ ...ev, type: 'sched' });
    m.nextTime += 60 / m.bpm / 2;
    m.step++;
  }
}

function frame() {
  const ctx = getCtx();
  const now = ctx.currentTime - (ctx.outputLatency || 0);
  while (m.queue.length && m.queue[0].time <= now) emit(m.queue.shift());
  if (m.running) m.raf = requestAnimationFrame(frame);
}
