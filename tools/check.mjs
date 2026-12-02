// Headless sanity check (no browser): loads every module, tests pitch detection,
// streak maths and lesson/chord data. Run from anywhere:  gjs -m tools/check.mjs
const mem = {};
globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); } };

const root = import.meta.url.replace(/tools\/check\.mjs$/, ''); // project root, as a file:// URL
const mods = ['data/chords.js','data/lessons.js','js/store.js','js/audio.js','js/metronome.js','js/widgets.js','js/views/learn.js','js/views/rhythm.js','js/views/tuner.js','js/views/chords.js','js/views/log.js'];
const M = {};
for (const m of mods) { try { M[m] = await import(root + m); print('ok   ' + m); } catch (e) { print('FAIL ' + m + ': ' + e); } }

// Pitch detection on synthetic plucks (fundamental + harmonics), 48 kHz.
const { detectPitch } = M['js/views/tuner.js'];
for (const f of [392, 261.63, 329.63, 440, 445, 255]) {
  const buf = new Float32Array(2048);
  for (let i = 0; i < buf.length; i++) { const t = i / 48000; buf[i] = 0.5*Math.sin(2*Math.PI*f*t) + 0.3*Math.sin(2*Math.PI*2*f*t) + 0.15*Math.sin(2*Math.PI*3*f*t); }
  const got = detectPitch(buf, 48000);
  print(`pitch ${f} -> ${got.toFixed(2)} (${(1200*Math.log2(got/f)).toFixed(2)} cents)`);
}
print('silence -> ' + detectPitch(new Float32Array(2048), 48000));

// Streak maths.
const S = M['js/store.js']; const { stats } = M['js/views/log.js'];
const d = n => S.ymd(S.addDays(new Date(), -n));
const t = (label, sessions) => { const r = stats(sessions); print(`${label}: cur=${r.cur} best=${r.best} today=${r.practisedToday}`); };
t('today+yesterday+2', [0,1,2].map(n => ({date:d(n),minutes:10})));
t('yesterday only, run of 3', [1,2,3].map(n => ({date:d(n),minutes:10})));
t('gap 2 days ago', [0,1,3,4,5,6].map(n => ({date:d(n),minutes:10})));
t('two sessions same day', [{date:d(0),minutes:5},{date:d(0),minutes:5}]);
t('across month (40 day run ending 10 days ago)', Array.from({length:40},(_,i)=>({date:d(10+i),minutes:5})));
print('seeded sample sessions: ' + S.get().sessions.length);
S.addSession({date:d(0),minutes:12,note:'real'});
print('after first real session: ' + S.get().sessions.length + ' (samples removed)');
const L = M['data/lessons.js']; print('lessons: ' + L.ALL.length + ', ids unique: ' + (new Set(L.ALL.map(l=>l.id)).size === L.ALL.length));
const C = M['data/chords.js']; print('C notes ' + C.chordNotes('C') + ' | G7 ' + C.chordNotes('G7') + ' | Bb ' + C.chordNotes('Bb'));
const bad = L.ALL.flatMap(l => [...(l.tool?.names||[]), ...(l.tool?.chords||[]), ...(l.tool?.play?.chords||[])]).filter(n => !C.CHORDS[n]);
print('unknown chords in lessons: ' + JSON.stringify(bad));
const P = M['js/metronome.js'].PATTERNS; print('bad patterns: ' + JSON.stringify(L.ALL.map(l=>l.tool?.pattern||l.tool?.play?.pattern).filter(p=>p&&!P[p])));
