// Everything the app remembers lives in one localStorage object.
const KEY = 'uke-coach-v1';

const blank = () => ({
  done: {},            // lessonId -> timestamp
  sessions: [],        // {id, date:'YYYY-MM-DD', minutes, note, sample?}
  timer: null,         // {start: epoch ms} while the practice timer runs
  latency: 0,          // tap latency correction in ms (from calibration)
  calibrated: false,
  calBpm: 0,           // tempo the calibration was made at (0 = before calibration was tempo-matched)
  taps: [],            // timing-check results {date, bpm, score, avg, spread}
  drillBest: {},       // 'C-Am' -> changes per minute
  rhythm: { bpm: 70, beats: 4, pattern: 'down4', chord: 'C', strums: true, click: true },
});

let state = load();

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && typeof s === 'object') return { ...blank(), ...s, rhythm: { ...blank().rhythm, ...(s.rhythm || {}) } };
  } catch (e) { /* fall through */ }
  return seed(blank());
}

// First launch: a few example sessions so the log isn't empty. They are marked
// sample:true and removed automatically when the first real session is saved.
function seed(s) {
  const notes = ['Tuning + C chord', 'Down-strums at 60', '', 'Am and F changes', 'Island strum, slow', '', 'C–Am–F–G7 loop'];
  const days = [1, 2, 3, 5, 6, 9, 10];
  s.sessions = days.map((ago, i) => ({
    id: 'sample' + i, date: ymd(addDays(new Date(), -ago)),
    minutes: [10, 15, 12, 20, 15, 10, 25][i], note: notes[i], sample: true,
  }));
  s.seeded = true;
  localStorage.setItem(KEY, JSON.stringify(s));
  return s;
}

export const get = () => state;
export function update(fn) { fn(state); save(); }
export function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
export function replaceAll(obj) { state = { ...blank(), ...obj }; save(); }
export function resetAll() { state = blank(); save(); }

// Local-date helpers (never toISOString, which is UTC).
export function ymd(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function parseYmd(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
export function addDays(d, n) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
export const today = () => ymd(new Date());

export function addSession(sess) {
  update(s => {
    if (!sess.sample) s.sessions = s.sessions.filter(x => !x.sample);
    s.sessions.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ...sess });
  });
}

export const escapeHtml = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
