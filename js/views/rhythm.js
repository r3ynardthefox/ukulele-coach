import { metro, PATTERNS } from '../metronome.js';
import { CHORDS } from '../../data/chords.js';
import { gridHTML, gridMark, replay, STALL_MSG } from '../widgets.js';
import { getCtx, audioGen } from '../audio.js';
import * as store from '../store.js';

// Audio setup the calibration was made with, for this page load only (see audioGen).
let calGen = null;

const LOOPS = ['Am7', 'C', 'C Am', 'Am F', 'C Am F G7', 'C G Am F', 'C F C G7'];

export function render(main, _arg, params) {
  const R = store.get().rhythm;
  const offs = [];
  main.innerHTML = `
  <section class="stage band">
    <div class="wrap stage-grid">
      <div class="stage-left">
        <h1>Rhythm</h1>
        <div class="big-count"><span id="count">1</span><span class="of">/ <span id="beats">${PATTERNS[R.pattern].beats}</span></span></div>
        <div class="stage-chord"><span id="chord-now">${firstChord(R.chord)}</span><span id="chord-next" class="next"></span></div>
      </div>
      <div class="stage-right">
        <div id="dots" class="dots"></div>
        <div id="grid-slot"></div>
        <div class="stage-ctrl">
          <div class="stepper">
            <button class="btn icon" data-bpm="-5" aria-label="Slower by 5">−</button>
            <span class="bpm-big"><output id="bpm-out" aria-live="polite">${R.bpm}</output><span>BPM</span></span>
            <button class="btn icon" data-bpm="5" aria-label="Faster by 5">+</button>
          </div>
          <button class="btn play huge" id="play">Play</button>
        </div>
        <p class="stage-msg" id="stage-msg" role="status"></p>
      </div>
    </div>
  </section>
  <section class="band">
    <div class="wrap ctrl-grid">
      <div class="panel">
        <h2>Tempo</h2>
        <p class="hint">Use − and + next to Play for small steps. Slide for big jumps, or tap the speed you want.</p>
        <input type="range" id="bpm" min="40" max="160" value="${R.bpm}" aria-label="Tempo in BPM">
        <div class="btnrow"><button class="btn ghost" id="tap-tempo">Tap tempo</button><span class="hint" id="tap-hint">Tap 4+ times at the speed you want</span></div>
      </div>
      <div class="panel">
        <h2>Strum pattern</h2>
        <div class="chips" id="patterns">${Object.entries(PATTERNS).map(([k, p]) => `<button class="chip ${k === R.pattern ? 'on' : ''}" data-pat="${k}">${p.name}</button>`).join('')}</div>
      </div>
      <div class="panel">
        <h2>Chords to strum</h2>
        <div class="chips" id="loops">${LOOPS.map(l => `<button class="chip ${l === R.chord ? 'on' : ''}" data-loop="${l}">${l === 'Am7' ? 'Open strings' : l.split(' ').join(' → ')}</button>`).join('')}</div>
        <label class="field" for="custom-loop">Your own loop <input id="custom-loop" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="e.g. C Am Dm G7" value="${LOOPS.includes(R.chord) ? '' : store.escapeHtml(R.chord)}"></label>
        <p class="hint" id="loop-msg">Chord names separated by spaces, one bar each.</p>
        <div class="toggles">
          <label><input type="checkbox" id="opt-strums" ${R.strums ? 'checked' : ''}> Strum along</label>
          <label><input type="checkbox" id="opt-click" ${R.click ? 'checked' : ''}> Click</label>
          <label><input type="checkbox" id="opt-two" ${R.bars2 ? 'checked' : ''}> 2 bars per chord</label>
        </div>
        <p class="hint">No sound on iPhone? Turn up the volume and check the silent switch. The count and grid always flash, so you can follow by eye.</p>
      </div>
    </div>
  </section>
  <section class="band check" id="check">
    <div class="wrap check-grid">
      <div>
        <h2>Timing check</h2>
        <p>After a one-bar count-in, tap the pad on every beat for 4 bars. Each tap is drawn as a mark: left of the line is early (rushing), right is late (dragging). Calibrate first at the same tempo, so the delay of your phone's speaker and screen isn't counted against you.</p>
        <p class="calib" id="calib"></p>
        <div class="btnrow"><button class="btn solid" id="start-check">Start check at <span class="cb">${R.bpm}</span> BPM</button><button class="btn ghost" id="start-cal">Calibrate at <span class="cb">${R.bpm}</span> BPM</button></div>
        <ul class="history" id="history"></ul>
      </div>
      <div>
        <button class="pad" id="pad" aria-label="Tap pad">Tap here on every beat<span id="pad-sub">or press the space bar</span></button>
        <div class="fig strip" id="strip"><svg></svg></div>
        <p class="hint legend"><span>● within 30 ms</span><span>○ within 80 ms</span><span>× further off</span></p>
        <p class="result" id="result"></p>
      </div>
    </div>
  </section>`;

  const $ = s => main.querySelector(s);
  const save = () => store.save();

  function drawGrid() {
    $('#grid-slot').innerHTML = gridHTML(R.pattern);
    const n = PATTERNS[R.pattern].beats;
    $('#beats').textContent = n;
    $('#dots').innerHTML = Array.from({ length: n }, (_, i) => `<span data-b="${i}"></span>`).join('');
  }
  drawGrid();

  function parseLoop(str) {
    const names = str.trim().split(/[\s,]+/).filter(Boolean);
    const fix = n => Object.keys(CHORDS).find(k => k.toLowerCase() === n.toLowerCase());
    const out = names.map(fix);
    return out.every(Boolean) && out.length ? out : null;
  }
  function config() {
    return { bpm: R.bpm, pattern: R.pattern, chords: parseLoop(R.chord) || ['Am7'], barsPerChord: R.bars2 ? 2 : 1, strums: R.strums, click: R.click, countIn: 0, stopAfterBars: 0 };
  }

  let mode = 'free'; // free | check | cal
  let run = 0;       // bumped on every start, so a late 'finished' from an old run is ignored
  let stalls = 0;
  offs.push(metro.on(ev => {
    if (ev.type === 'start') $('#stage-msg').textContent = '';
    if (ev.type === 'stalled') {
      stalls++;
      // One message, next to the button that restarts what stalled.
      const btn = mode === 'cal' ? 'Calibrate' : mode === 'check' ? 'Start check' : 'Play';
      const msg = stalls === 1
        ? (mode === 'free' ? STALL_MSG : `The ${mode === 'cal' ? 'calibration' : 'check'} stopped because the sound didn't start. Tap ${btn} again.`)
        : `Still no sound. Close this tab, open the app again, and tap ${btn} once the page has loaded.`;
      if (mode === 'free') $('#stage-msg').textContent = msg;
      else { mode = 'free'; $('#pad').classList.remove('live'); $('#result').textContent = msg; }
    }
    if (ev.type === 'start' || ev.type === 'stop') {
      const playing = metro.running && mode === 'free';
      $('#play').textContent = playing ? 'Stop' : 'Play';
      $('.stage').classList.toggle('running', playing);
      if (ev.type === 'stop') { gridMark(main, -1); main.querySelectorAll('#dots span').forEach(d => d.className = ''); }
    }
    if (ev.type === 'sched' && mode !== 'free' && ev.isBeat && !ev.counting) targets.push(ev.time);
    if (ev.type === 'finished' && mode !== 'free') { const r = run; setTimeout(() => { if (r === run && mode !== 'free') finishCheck(); }, 400); }
    if (ev.type !== 'step') return;
    gridMark(main, ev.stepInBar);
    if (ev.isBeat) {
      $('#count').textContent = ev.beat + 1;
      main.querySelectorAll('#dots span').forEach(d => d.className = +d.dataset.b === ev.beat ? (ev.beat === 0 ? 'on one' : 'on') : '');
      replay($('.stage'), 'flash');
    }
    if (ev.chord && mode === 'free') {
      $('#chord-now').textContent = ev.chord;
      $('#chord-next').textContent = ev.nextChord && ev.nextChord !== ev.chord ? `next ${ev.nextChord}` : '';
    }
  }));

  const restartIfRunning = () => { if (metro.running && mode === 'free') metro.set(config()); };

  $('#play').addEventListener('click', () => {
    if (metro.running) { metro.stop(); return; }
    run++; mode = 'free'; $('#pad').classList.remove('live'); metro.start(config());
  });
  // `main` outlives this view, so its listener must be removed in cleanup.
  const onMainClick = e => {
    const b = e.target.closest('[data-bpm]'); if (b) setBpm(R.bpm + +b.dataset.bpm);
    const p = e.target.closest('[data-pat]');
    if (p) {
      R.pattern = p.dataset.pat; save(); drawGrid();
      main.querySelectorAll('[data-pat]').forEach(c => c.classList.toggle('on', c === p));
      restartIfRunning();
    }
    const l = e.target.closest('[data-loop]');
    if (l) {
      R.chord = l.dataset.loop; save(); $('#custom-loop').value = '';
      main.querySelectorAll('[data-loop]').forEach(c => c.classList.toggle('on', c === l));
      $('#chord-now').textContent = firstChord(R.chord); $('#chord-next').textContent = '';
      restartIfRunning();
    }
  };
  main.addEventListener('click', onMainClick);
  offs.push(() => main.removeEventListener('click', onMainClick));
  $('#custom-loop').addEventListener('input', e => {
    const v = e.target.value;
    const ok = parseLoop(v);
    $('#loop-msg').textContent = !v.trim() ? 'Chord names separated by spaces, one bar each.' : ok ? `Looping ${ok.join(' → ')}` : `Known chords: ${Object.keys(CHORDS).join(', ')}`;
    $('#loop-msg').classList.toggle('bad', !!v.trim() && !ok);
    if (ok) { R.chord = ok.join(' '); save(); main.querySelectorAll('[data-loop]').forEach(c => c.classList.remove('on')); $('#chord-now').textContent = ok[0]; restartIfRunning(); }
  });
  $('#opt-strums').addEventListener('change', e => { R.strums = e.target.checked; save(); restartIfRunning(); });
  $('#opt-click').addEventListener('change', e => { R.click = e.target.checked; save(); restartIfRunning(); });
  $('#opt-two').addEventListener('change', e => { R.bars2 = e.target.checked; save(); restartIfRunning(); });

  function setBpm(v, persist = true) {
    R.bpm = Math.min(160, Math.max(40, Math.round(v))); if (persist) save();
    $('#bpm').value = R.bpm; $('#bpm-out').textContent = R.bpm; main.querySelectorAll('.cb').forEach(c => c.textContent = R.bpm); showCalib();
    if (metro.running && mode === 'free') metro.set({ bpm: R.bpm });
  }
  // While dragging, only update the screen and the metronome; save once on release.
  $('#bpm').addEventListener('input', e => setBpm(+e.target.value, false));
  $('#bpm').addEventListener('change', save);

  let taps = [];
  $('#tap-tempo').addEventListener('click', () => {
    const now = performance.now();
    taps = taps.filter(t => now - t < 3000); taps.push(now);
    if (taps.length >= 2) {
      const gaps = taps.slice(1).map((t, i) => t - taps[i]);
      setBpm(60000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length));
      $('#tap-hint').textContent = taps.length >= 4 ? `Set to ${R.bpm} BPM` : 'Keep tapping…';
    }
  });

  // ---- Timing check ----
  let targets = [], hits = [];
  const st = store.get();
  const calOk = bpm => st.calibrated && st.calBpm && Math.abs(st.calBpm - bpm) <= 10 && (calGen === null || calGen === audioGen());
  function showCalib() {
    const c = $('#calib'); if (!c) return;
    c.innerHTML = !st.calibrated || !st.calBpm
      ? 'Not calibrated yet. Calibrate once at the tempo you want to check: it measures the delay between the click and your tap on this device, so scores are fair.'
      : Math.abs(st.calBpm - R.bpm) > 10
        ? `Calibrated at ${st.calBpm} BPM. Calibrate again at ${R.bpm} BPM for a fair score at this tempo.`
        : calGen !== null && calGen !== audioGen()
          ? 'The sound restarted since you calibrated (for example after the tuner or the chord-change drill used the microphone). Calibrate again for a fair score.'
          : `Calibrated at ${st.calBpm} BPM: taps are corrected by <b>${Math.round(st.latency)} ms</b>. Calibrate again if you switch to headphones.`;
  }
  function showHistory() {
    const h = st.taps.slice(-5).reverse();
    $('#history').innerHTML = h.length ? h.map(r => `<li><span>${store.escapeHtml(r.date)}</span><span>${r.bpm} BPM</span><b>${r.score}%</b></li>`).join('') : '';
  }
  showCalib(); showHistory();

  function begin(m) {
    run++; mode = m; targets = []; hits = [];
    $('#result').textContent = m === 'cal'
      ? 'Count-in… then tap along with the click, like you are strumming. The first bar is a warm-up.'
      : 'Count-in… then tap every beat.';
    $('#pad').classList.add('live');
    drawStrip([]);
    const beats3 = PATTERNS[R.pattern].beats === 3;
    metro.start({ bpm: R.bpm, pattern: beats3 ? 'beats3' : 'beats', chords: [], strums: false, click: true, countIn: 1, stopAfterBars: m === 'cal' ? 5 : 4 });
  }
  $('#start-check').addEventListener('click', () => begin('check'));
  $('#start-cal').addEventListener('click', () => begin('cal'));

  function tap(e) {
    const ctx = getCtx();
    if (!ctx || mode === 'free' || !metro.running) return;
    // How long ago the finger actually touched; ignored if the browser's timestamp looks wrong.
    const ago = e && e.timeStamp ? (performance.now() - e.timeStamp) / 1000 : 0;
    const lag = ago >= 0 && ago <= 0.15 ? ago : 0;
    hits.push(ctx.currentTime - lag);
    replay($('#pad'), 'hit');
  }
  $('#pad').addEventListener('pointerdown', e => { e.preventDefault(); tap(e); });
  const onKey = e => { if (e.code === 'Space' && mode !== 'free') { e.preventDefault(); tap(e); } };
  window.addEventListener('keydown', onKey);
  offs.push(() => window.removeEventListener('keydown', onKey));

  // Pairs each beat with its nearest unused tap within half a beat of latencyMs + centreMs.
  // Calibration centres the window on the delay the browser reports, so a large delay
  // (e.g. Bluetooth) at a fast tempo isn't paired with the next click.
  function match(latencyMs, centreMs = 0) {
    const beat = 60 / metro.bpm;
    const used = new Set();
    const res = targets.map(t => {
      let best = null;
      hits.forEach((h, i) => {
        if (used.has(i)) return;
        const d = (h - t) * 1000 - latencyMs;
        if (d >= centreMs - beat * 500 && d < centreMs + beat * 500 && (best === null || Math.abs(d) < Math.abs(best.d))) best = { d, i };
      });
      if (best) used.add(best.i);
      return best ? best.d : null;
    });
    return res;
  }

  function finishCheck() {
    const m = mode; mode = 'free';
    $('#pad').classList.remove('live');
    $('#play').textContent = 'Play'; $('.stage').classList.remove('running');
    if (m === 'cal') {
      const perBar = PATTERNS[metro.pattern].beats; // the metre this run used, even if a chip was tapped meanwhile
      const ctx = getCtx();
      const prior = ((ctx && ctx.outputLatency) || 0) * 1000 + ((ctx && ctx.baseLatency) || 0) * 1000 + 60;
      const all = match(0, prior);
      const d = all.slice(perBar).filter(v => v !== null).sort((a, b) => a - b); // the first bar is a warm-up
      if (d.length < 8) { drawStrip(all); $('#result').textContent = 'Not enough taps to calibrate. Try again and tap on every click.'; return; }
      const q = f => d[Math.floor(f * (d.length - 1))];
      const median = (d[Math.floor((d.length - 1) / 2)] + d[Math.ceil((d.length - 1) / 2)]) / 2;
      const spread = (q(0.75) - q(0.25)) / 2; // half the interquartile range: robust to a stray tap
      if (spread > 40) {
        drawStrip(all.map(v => v === null ? null : v - median));
        $('#result').textContent = `Your taps were too uneven to calibrate (about ±${Math.round(spread)} ms). Try again: keep tapping steadily with the click, not after it.`;
        return;
      }
      if (median < -50) {
        drawStrip(all.slice(perBar));
        $('#result').textContent = `Your taps came well before the click (about ${Math.round(-median)} ms). Try again at a slower tempo, tapping together with the click.`;
        return;
      }
      st.latency = median; st.calBpm = metro.bpm; st.calibrated = true; store.save(); calGen = audioGen();
      showCalib(); drawStrip(all.slice(perBar).map(v => v === null ? null : v - median));
      $('#result').textContent = `Done at ${metro.bpm} BPM. Your phone's delay plus your own timing come to about ${Math.round(median)} ms, and your taps were steady to about ±${Math.round(spread)} ms. Now start the check.`;
      return;
    }
    const used = st.calBpm ? st.latency : 0; // pre-tempo-matched calibrations are not trusted
    const d = match(used);
    const got = d.filter(v => v !== null);
    drawStrip(d);
    if (!got.length) { $('#result').textContent = 'No taps landed near the beat. Try again!'; return; }
    const avg = got.reduce((a, b) => a + b, 0) / got.length;
    const spread = Math.sqrt(got.reduce((a, b) => a + (b - avg) ** 2, 0) / got.length);
    const score = Math.round(d.reduce((a, v) => a + (v === null ? 0 : Math.max(0, 1 - Math.abs(v) / 120)), 0) / d.length * 100);
    const missed = d.length - got.length;
    const lean = Math.abs(avg) < 15 ? 'right on the beat on average' : avg < 0 ? `${Math.round(-avg)} ms early on average (rushing)` : `${Math.round(avg)} ms late on average (dragging)`;
    const steady = spread < 25 ? 'very steady' : spread < 50 ? 'fairly steady' : 'a bit uneven';
    const fair = calOk(metro.bpm);
    const raw = Math.round(avg + used);
    showCalib();
    $('#result').innerHTML = `<b class="score">${score}%</b> You were ${lean}, and ${steady} (±${Math.round(spread)} ms).${missed ? ` Missed ${missed} beat${missed > 1 ? 's' : ''}.` : ''}${fair ? '' : ` <i>Calibrate at ${metro.bpm} BPM for a fairer score.</i>`}`
      + `<details class="nums"><summary>Numbers</summary>Average tap ${raw ? `${Math.abs(raw)} ms ${raw > 0 ? 'after' : 'before'} the click` : 'right on the click'}, corrected by ${Math.round(used)} ms${st.calBpm ? ` (calibrated at ${st.calBpm} BPM)` : ''}. Check at ${metro.bpm} BPM.</details>`;
    st.taps.push({ date: store.today(), bpm: metro.bpm, score, avg: Math.round(avg), spread: Math.round(spread) });
    st.taps = st.taps.slice(-50); store.save(); showHistory();
  }

  // Rows top to bottom = beats in order, x = how early or late. Drift shows as a slant.
  const strip = $('#strip');
  let lastD = [];
  function drawStrip(d) {
    lastD = d;
    const svg = strip.querySelector('svg');
    const W = strip.clientWidth, H = strip.clientHeight;
    if (!W) return;
    const L = 16, Rm = 16, top = 26, bot = 30, lim = 150;
    const x = v => L + (Math.max(-lim, Math.min(lim, v)) + lim) / (2 * lim) * (W - L - Rm);
    const n = Math.max(d.length, 1);
    const y = i => top + (i + 0.5) * (H - top - bot) / n;
    let s = `<rect x="${x(-30)}" y="${top - 6}" width="${x(30) - x(-30)}" height="${H - top - bot + 12}" class="zone"/>`;
    s += `<line x1="${x(0)}" x2="${x(0)}" y1="${top - 8}" y2="${H - bot + 8}" class="axis0"/>`;
    s += `<text x="${L}" y="16" class="lab" text-anchor="start">← early</text><text x="${x(0)}" y="16" class="lab" text-anchor="middle">on the beat</text><text x="${W - Rm}" y="16" class="lab" text-anchor="end">late →</text>`;
    [-100, 100].forEach(v => s += `<text x="${x(v)}" y="${H - 8}" class="tick" text-anchor="middle">${v > 0 ? '+' : '−'}${Math.abs(v)} ms</text>`);
    d.forEach((v, i) => {
      if (v === null) { s += `<text x="${x(0)}" y="${y(i) + 4}" class="miss" text-anchor="middle">missed</text>`; return; }
      // Told apart by shape, not colour: ● within 30 ms, ○ within 80 ms, × further off.
      const a = Math.abs(v), cx = x(v), cy = y(i), r = Math.min(7, (H - top - bot) / n / 2.4);
      const title = `<title>Beat ${i + 1}: ${v > 0 ? '+' : ''}${Math.round(v)} ms</title>`;
      s += a <= 30 ? `<circle cx="${cx}" cy="${cy}" r="${r}" class="good">${title}</circle>`
        : a <= 80 ? `<circle cx="${cx}" cy="${cy}" r="${r - 1}" class="ok">${title}</circle>`
        : `<path d="M${cx - r} ${cy - r}L${cx + r} ${cy + r}M${cx + r} ${cy - r}L${cx - r} ${cy + r}" class="off">${title}</path>`;
    });
    if (!d.length) s += `<text x="${W / 2}" y="${H / 2}" class="lab" text-anchor="middle">Your taps will appear here</text>`;
    svg.innerHTML = s;
  }
  const ro = new ResizeObserver(() => drawStrip(lastD));
  ro.observe(strip);
  offs.push(() => ro.disconnect());

  if (params.get('check')) setTimeout(() => $('#check').scrollIntoView({ behavior: 'smooth' }), 50);
  return () => offs.forEach(f => f());
}

function firstChord(loop) { return (loop || 'Am7').split(' ')[0]; }
