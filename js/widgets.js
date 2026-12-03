// Shared pieces: chord diagrams, strum grids and a compact player used inside lessons.
import { CHORDS, chordNotes } from '../data/chords.js';
import { PATTERNS, metro } from './metronome.js';
import { unlock, strum, pluck, fretFreq, STRINGS } from './audio.js';

const STR = ['G', 'C', 'E', 'A'];

// Shown by the lesson player and the Rhythm stage when the metronome reports 'stalled'.
export const STALL_MSG = "The sound didn't start: Safari kept the audio paused. Tap Play again.";

// Restart a one-shot CSS animation class (remove, force a reflow, add back).
export function replay(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

// Upright neck drawn as a printed chord box: nut at top, strings G C E A left to right, 5 frets.
export function chordSVG(name, cls = '') {
  const c = CHORDS[name];
  const x = i => 30 + i * 40, y = f => 40 + f * 38;
  let s = `<svg class="chord-svg ${cls}" viewBox="0 0 180 262" role="img" aria-label="${name} chord diagram">`;
  for (let f = 1; f <= 5; f++) s += `<line x1="29" x2="151" y1="${y(f)}" y2="${y(f)}" class="cd-fret"/>`;
  s += `<rect x="28" y="34" width="124" height="9" rx="1.5" class="cd-nut"/>`;
  STR.forEach((n, i) => {
    s += `<line x1="${x(i)}" x2="${x(i)}" y1="40" y2="230" class="cd-string" style="stroke-width:${2.6 - i * 0.3}"/>`;
    s += `<text x="${x(i)}" y="252" class="cd-label">${n}</text>`;
    const f = c.frets[i];
    if (f === 0) s += `<circle cx="${x(i)}" cy="20" r="8" class="cd-open"/>`;
    else s += `<circle cx="${x(i)}" cy="${y(f) - 19}" r="14" class="cd-dot"/><text x="${x(i)}" y="${y(f) - 14}" class="cd-finger">${c.fingers[i]}</text>`;
  });
  return s + '</svg>';
}

// The eighth-note grid: one cell per half beat, with count labels underneath.
export function gridHTML(key) {
  const g = PATTERNS[key].grid;
  const cells = [...g].map((sym, i) => {
    const count = i % 2 ? '&' : String(i / 2 + 1);
    const arrow = sym === 'D' ? arrowSVG(true) : sym === 'U' ? arrowSVG(false) : '';
    return `<div class="cell ${i % 2 ? 'off' : 'on'} ${sym === '-' ? 'rest' : ''}" data-i="${i}"><span class="sym">${arrow}</span><span class="cnt">${count}</span></div>`;
  }).join('');
  return `<div class="grid8" style="--n:${g.length}" aria-label="Strum pattern ${PATTERNS[key].name}">${cells}</div>`;
}
const arrowSVG = down => `<svg viewBox="0 0 24 40" aria-label="${down ? 'down' : 'up'}"><path d="${down ? 'M12 3v30M4 25l8 10 8-10' : 'M12 37V7M4 15l8-10 8 10'}" /></svg>`;

export function gridMark(root, i) {
  root.querySelectorAll('.grid8 .cell').forEach(c => c.classList.toggle('now', +c.dataset.i === i));
}

export function playChord(name, dir = 'D') { unlock(); strum(CHORDS[name].frets, 0, dir); }
export function playString(i) { unlock(); pluck(STRINGS[i].freq, 0, 0.7); }
export function arpeggio(name) {
  const ctx = unlock(); if (!ctx) return;
  CHORDS[name].frets.forEach((f, i) => pluck(fretFreq(i, f), ctx.currentTime + 0.05 + i * 0.45, 0.55));
}

export function chordCard(name, { big = false } = {}) {
  const c = CHORDS[name];
  return `<figure class="chord-card ${big ? 'big' : ''}">
    ${chordSVG(name)}
    <figcaption><b class="cname">${name}</b><span class="cnotes">Notes ${chordNotes(name).join(' ')}</span>
    <span class="ctip">${c.tip}</span>
    <span class="btnrow"><button class="btn" data-strum="${name}">Strum</button><button class="btn ghost" data-arp="${name}">Play each string</button></span></figcaption>
  </figure>`;
}

export function wireChordButtons(root) {
  root.addEventListener('click', e => {
    const s = e.target.closest('[data-strum]'); if (s) playChord(s.dataset.strum);
    const a = e.target.closest('[data-arp]'); if (a) arpeggio(a.dataset.arp);
  });
}

// Compact player for lessons: chord + count display, strum grid, play/stop, tempo.
export function player(el, preset) {
  const p = { strums: true, barsPerChord: 1, chords: [], ...preset };
  const chords = p.chords.length ? p.chords : null;
  el.innerHTML = `<div class="player${p.quiet ? ' quiet' : ''}">
      <div class="pl-top">
        <div class="pl-chord"><span class="pl-now">${chords ? chords[0] : 'Count'}</span>${chords && chords.length > 1 ? `<span class="pl-next">next <b>${chords[1 % chords.length]}</b></span>` : ''}</div>
        <div class="pl-count" aria-live="off">–</div>
      </div>
      ${gridHTML(p.pattern)}
      <div class="pl-ctrl">
        <button class="btn play" data-act="toggle">Play</button>
        <div class="stepper"><button class="btn icon" data-act="slower" aria-label="Slower">−</button><span class="bpm"><b>${p.bpm}</b> BPM</span><button class="btn icon" data-act="faster" aria-label="Faster">+</button></div>
      </div>
      ${chords ? `<p class="pl-seq">Loop: ${chords.map(c => `<b>${c}</b>`).join(' → ')}${p.barsPerChord > 1 ? ` (${p.barsPerChord} bars each)` : ''}</p>` : ''}
      <p class="pl-msg" role="status"></p>
    </div>`;
  const $ = s => el.querySelector(s);
  let mine = false;
  const off = metro.on(ev => {
    if (ev.type === 'start') $('.pl-msg').textContent = '';
    if (ev.type === 'stalled' && mine) $('.pl-msg').textContent = STALL_MSG;
    if (ev.type === 'stop' || ev.type === 'start') { mine = false; $('.play').textContent = 'Play'; $('.player').classList.remove('running'); gridMark(el, -1); $('.pl-count').textContent = '–'; }
    if (!mine || ev.type !== 'step') return;
    gridMark(el, ev.stepInBar);
    if (ev.isBeat) {
      const cnt = $('.pl-count');
      cnt.textContent = ev.counting ? `${ev.beat + 1}…` : ev.beat + 1;
      cnt.classList.toggle('one', ev.beat === 0);
      replay(cnt, 'pulse');
    }
    if (ev.chord && chords) { $('.pl-now').textContent = ev.chord; const n = $('.pl-next b'); if (n) n.textContent = ev.nextChord; }
  });
  // `el` can be reused for a new player (Chords swaps pairs), so cleanup removes this.
  const onClick = e => {
    const a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'toggle') {
      if (mine && metro.running) { metro.stop(); mine = false; return; }
      metro.start({ bpm: p.bpm, pattern: p.pattern, chords: chords || [], barsPerChord: p.barsPerChord, strums: p.strums && !!chords, click: true, countIn: 1, stopAfterBars: 0 });
      mine = true; $('.play').textContent = 'Stop'; $('.player').classList.add('running');
    } else {
      p.bpm = Math.min(160, Math.max(40, p.bpm + (a.dataset.act === 'faster' ? 5 : -5)));
      $('.bpm b').textContent = p.bpm;
      if (mine) metro.set({ bpm: p.bpm });
    }
  };
  el.addEventListener('click', onClick);
  return () => { off(); el.removeEventListener('click', onClick); if (mine) metro.stop(); };
}

export const ICONS = {
  learn: '<svg viewBox="0 0 24 24"><path d="M4 4h4v16H4zM10 4h4v16h-4zM16 7l4 13"/></svg>',
  rhythm: '<svg viewBox="0 0 24 24"><path d="M7 21h10L13 3h-2zM12 14l5-7"/></svg>',
  tune: '<svg viewBox="0 0 24 24"><path d="M4 18a9 9 0 0 1 16 0M12 18l4-7"/><circle cx="12" cy="18" r="1.5"/></svg>',
  chords: '<svg viewBox="0 0 24 24"><path d="M5 3h14M5 3v18M10 3v18M14 3v18M19 3v18M5 9h14M5 15h14"/><circle cx="14" cy="12" r="2"/></svg>',
  log: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M8 14h3"/></svg>',
};
