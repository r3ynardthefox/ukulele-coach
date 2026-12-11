// frets: [G, C, E, A] strings, 0 = open. fingers: 1 index … 4 pinky, 0 = none.
export const CHORDS = {
  C:   { frets: [0, 0, 0, 3], fingers: [0, 0, 0, 3], group: 'first', tip: 'Ring finger only. Arch it so the E string can ring.' },
  Am:  { frets: [2, 0, 0, 0], fingers: [2, 0, 0, 0], group: 'first', tip: 'Middle finger on the G string, second fret.' },
  F:   { frets: [2, 0, 1, 0], fingers: [2, 0, 1, 0], group: 'first', tip: 'It is Am plus your index finger. Keep the middle finger planted when you switch.' },
  G7:  { frets: [0, 2, 1, 2], fingers: [0, 2, 1, 3], group: 'first', tip: 'A small triangle. Put the index finger down first.' },
  G:   { frets: [0, 2, 3, 2], fingers: [0, 1, 3, 2], group: 'next', tip: 'A triangle that points the other way from G7.' },
  Em:  { frets: [0, 4, 3, 2], fingers: [0, 3, 2, 1], group: 'next', tip: 'A diagonal line of three fingers. Easier than it looks.' },
  Dm:  { frets: [2, 2, 1, 0], fingers: [2, 3, 1, 0], group: 'next', tip: 'Like F with one extra finger on the C string.' },
  D:   { frets: [2, 2, 2, 0], fingers: [1, 2, 3, 0], group: 'next', tip: 'Three fingers squeezed into the second fret.' },
  A:   { frets: [2, 1, 0, 0], fingers: [2, 1, 0, 0], group: 'next', tip: 'Two fingers, staggered. Keep the E and A strings open.' },
  Am7: { frets: [0, 0, 0, 0], fingers: [0, 0, 0, 0], group: 'next', tip: 'No fingers at all. Every open string is part of it.' },
  C7:  { frets: [0, 0, 0, 1], fingers: [0, 0, 0, 1], group: 'next', tip: 'Index finger on the A string, first fret.' },
  A7:  { frets: [0, 1, 0, 0], fingers: [0, 1, 0, 0], group: 'next', tip: 'One finger, on the C string.' },
  E7:  { frets: [1, 2, 0, 2], fingers: [1, 2, 0, 3], group: 'stretch', tip: 'Three fingers spread over two frets.' },
  D7:  { frets: [2, 2, 2, 3], fingers: [1, 1, 1, 2], group: 'stretch', tip: 'Index finger lies flat across fret 2 (a small barre).' },
  Bb:  { frets: [3, 2, 1, 1], fingers: [3, 2, 1, 1], group: 'stretch', tip: 'The famous hard one: the index finger barres the E and A strings.' },
};

export const GROUPS = [
  ['first', 'First four'],
  ['next', 'Next up'],
  ['stretch', 'Stretch'],
];

const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const OPEN = [7, 0, 4, 9]; // G C E A as pitch classes
export const noteName = pc => NAMES[((pc % 12) + 12) % 12];

// The distinct note names a chord shape actually sounds.
export function chordNotes(name) {
  const seen = [];
  CHORDS[name].frets.forEach((f, i) => { const n = noteName(OPEN[i] + f); if (!seen.includes(n)) seen.push(n); });
  return seen;
}

// How each finger gets from one chord shape to the next, in plain words, anchors first.
const FINGER = ['', 'index', 'middle', 'ring', 'little'];
const STRING = ['G', 'C', 'E', 'A'];
function spots(name) { // finger -> { fret, strings } (one finger can lie across strings)
  const c = CHORDS[name], m = new Map();
  c.fingers.forEach((f, s) => {
    if (!f) return;
    const p = m.get(f) || { fret: c.frets[s], strings: [] };
    p.strings.push(s); m.set(f, p);
  });
  return m;
}
const spot = p => p.strings.length > 1
  ? `fret ${p.fret}, lying flat across the ${p.strings.map(s => STRING[s]).join(', ')} strings`
  : `the ${STRING[p.strings[0]]} string, fret ${p.fret}`;
const fname = f => `${FINGER[f]} finger (${f})`;
const ORDER = { stay: 0, slide: 1, move: 2, add: 3, lift: 4 };

export function fingerMoves(a, b) {
  const A = spots(a), B = spots(b), out = [];
  for (const [f, p] of B) {
    const q = A.get(f);
    const sameStrings = q && q.strings.join() === p.strings.join();
    if (!q) out.push({ kind: 'add', text: `Put your ${fname(f)} on ${spot(p)}.` });
    else if (sameStrings && q.fret === p.fret) out.push({ kind: 'stay', text: `Your ${fname(f)} stays where it is: keep it pressed down.` });
    else if (sameStrings) out.push({ kind: 'slide', text: `Slide your ${fname(f)} along the string to fret ${p.fret}, without lifting it.` });
    else if (q.fret === p.fret && p.strings.some(s => q.strings.includes(s))) {
      // Same fret, and it already covers part of the new spot: a barre grows or shrinks.
      const off = q.strings.filter(s => !p.strings.includes(s)).map(s => STRING[s]);
      out.push({ kind: 'stay', text: p.strings.length > 1 && !off.length
        ? `Keep your ${fname(f)} down at fret ${p.fret} and lay it flat across the ${p.strings.map(s => STRING[s]).join(', ')} strings.`
        : `Keep your ${fname(f)} down on ${spot(p)}${off.length ? `, and lift it off the ${off.join(', ')} string${off.length > 1 ? 's' : ''}` : ''}.` });
    }
    else out.push({ kind: 'move', text: `Move your ${fname(f)} to ${spot(p)}.` });
  }
  const lift = [...A.keys()].filter(f => !B.has(f)).sort();
  if (lift.length) out.push({ kind: 'lift', text: lift.length > 1
    ? `Lift your ${lift.map(f => `${FINGER[f]} (${f})`).join(' and ')} fingers off.`
    : `Lift your ${fname(lift[0])} off.` });
  return out.sort((x, y) => ORDER[x.kind] - ORDER[y.kind]);
}
