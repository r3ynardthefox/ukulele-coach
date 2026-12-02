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
