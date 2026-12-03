import { CHORDS, GROUPS } from '../../data/chords.js';
import { chordCard, chordSVG, wireChordButtons, player, playChord } from '../widgets.js';
import * as store from '../store.js';

const PAIRS = ['C-Am', 'Am-F', 'F-C', 'C-G7', 'F-G7', 'G-Em', 'Dm-G7', 'C-G'];

export function render(main, arg, params) {
  let sel = CHORDS[arg] ? arg : 'C';
  const [d0, d1] = (params.get('drill') || 'C-Am').split('-').filter(n => CHORDS[n]);
  let pair = [d0 || 'C', d1 || 'Am'];
  let stopPlayer = null, timer = null;
  const opts = names => Object.keys(CHORDS).map(n => `<option ${n === names ? 'selected' : ''}>${n}</option>`).join('');

  main.innerHTML = `
  <section class="band chord-stage">
    <div class="wrap chord-grid">
      <div class="chord-main">
        <h1>Chords</h1>
        <div id="sel-card">${chordCard(sel, { big: true })}</div>
      </div>
      <div class="chord-lib">
        ${GROUPS.map(([g, label]) => `<h2>${label}</h2><div class="lib-row">${Object.entries(CHORDS).filter(([, c]) => c.group === g).map(([n]) => `
          <button class="lib-chord ${n === sel ? 'on' : ''}" data-pick="${n}" aria-label="Show ${n}">${chordSVG(n, 'mini')}<b>${n}</b></button>`).join('')}</div>`).join('')}
        <p class="hint">Tap a chord to see it large and hear it. Dots show fingers (1 index … 4 pinky); ○ means play the string open.</p>
      </div>
    </div>
  </section>
  <section class="band drill" id="drill">
    <div class="wrap drill-grid">
      <div>
        <h2>Chord-change drill</h2>
        <p>Pick two chords. In the <b>one-minute drill</b>, strum once, switch, strum once, switch back… and tap the counter on every new chord. Aim for 30 clean changes. Use <b>play along</b> to practise the same switch in time.</p>
        <div class="pair-row">
          <label class="field">From <select id="pa">${opts(pair[0])}</select></label>
          <span class="swap" aria-hidden="true">⇄</span>
          <label class="field">To <select id="pb">${opts(pair[1])}</select></label>
        </div>
        <div class="chips" id="pairs">${PAIRS.map(p => `<button class="chip" data-pair="${p}">${p.replace('-', ' ⇄ ')}</button>`).join('')}</div>
        <h3>Your best changes per minute</h3>
        <div id="bests" class="bests"></div>
      </div>
      <div>
        <div class="drill-box">
          <div class="drill-top"><span class="clock" id="clock">1:00</span><span id="drill-pair" class="drill-pair"></span></div>
          <button class="counter" id="counter" disabled><b id="count">0</b><span id="counter-sub">changes</span></button>
          <div class="btnrow"><button class="btn solid" id="go">Start one-minute drill</button></div>
          <p class="hint" id="drill-msg"></p>
        </div>
        <h3>Play along</h3>
        <div id="play-slot"></div>
      </div>
    </div>
  </section>`;

  const $ = s => main.querySelector(s);
  wireChordButtons($('#sel-card'));

  function pick(n) {
    sel = n;
    $('#sel-card').innerHTML = chordCard(n, { big: true });
    main.querySelectorAll('[data-pick]').forEach(b => b.classList.toggle('on', b.dataset.pick === n));
    history.replaceState(null, '', `#/chords/${n}`);
    playChord(n);
  }
  // `main` outlives this view, so its listener must be removed in cleanup.
  const onMainClick = e => {
    const p = e.target.closest('[data-pick]');
    if (p) { pick(p.dataset.pick); if (matchMedia('(max-width: 899px)').matches) $('#sel-card').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    const pr = e.target.closest('[data-pair]');
    if (pr) { const [a, b] = pr.dataset.pair.split('-'); $('#pa').value = a; $('#pb').value = b; setPair(); }
  };
  main.addEventListener('click', onMainClick);

  function setPair() {
    pair = [$('#pa').value, $('#pb').value];
    const key = pair.join('-');
    main.querySelectorAll('[data-pair]').forEach(c => c.classList.toggle('on', c.dataset.pair === key));
    $('#drill-pair').textContent = `${pair[0]} ⇄ ${pair[1]}`;
    if (stopPlayer) stopPlayer();
    stopPlayer = player($('#play-slot'), { pattern: 'down4', bpm: 60, chords: pair, strums: true, quiet: true });
    showBests();
  }
  $('#pa').addEventListener('change', setPair);
  $('#pb').addEventListener('change', setPair);

  function showBests() {
    const b = store.get().drillBest;
    const keys = Object.keys(b);
    const max = Math.max(40, ...Object.values(b));
    $('#bests').innerHTML = keys.length
      ? keys.sort((x, y) => b[y] - b[x]).map(k => `<div class="best-row ${k === pair.join('-') ? 'cur' : ''}"><span class="bl">${k.replace('-', ' ⇄ ')}</span><span class="bt"><span style="width:${b[k] / max * 100}%"></span></span><b>${b[k]}</b></div>`).join('') + '<p class="hint">Goal line: 30 per minute.</p>'
      : '<p class="hint">No scores yet. Your best for each pair appears here after your first drill.</p>';
  }

  let n = 0, endAt = 0;
  $('#go').addEventListener('click', () => {
    if (timer) { finish(true); return; }
    n = 0; $('#count').textContent = 0;
    endAt = performance.now() + 60000;
    $('#counter').disabled = false; $('#counter').classList.add('live');
    $('#go').textContent = 'Stop';
    $('#drill-msg').textContent = `Start on ${pair[0]}. Tap after each strum on a new chord.`;
    timer = setInterval(tick, 100); tick();
  });
  function tick() {
    const left = Math.max(0, endAt - performance.now());
    const s = Math.ceil(left / 1000);
    $('#clock').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (left <= 0) finish(false);
  }
  $('#counter').addEventListener('pointerdown', e => {
    e.preventDefault(); if (!timer) return;
    n++; $('#count').textContent = n;
    $('#counter-sub').textContent = `now on ${pair[n % 2]}`;
  });
  function finish(aborted) {
    clearInterval(timer); timer = null;
    $('#counter').disabled = true; $('#counter').classList.remove('live');
    $('#go').textContent = 'Start one-minute drill'; $('#counter-sub').textContent = 'changes';
    $('#clock').textContent = '1:00';
    if (aborted) { $('#drill-msg').textContent = 'Stopped. Scores only count for a full minute.'; return; }
    const key = pair.join('-');
    const prev = store.get().drillBest[key] || 0;
    if (n > prev) store.update(s => { s.drillBest[key] = n; });
    $('#drill-msg').textContent = n > prev ? `New best for ${pair[0]} ⇄ ${pair[1]}: ${n} changes!` : `${n} changes. Your best is ${prev}.`;
    showBests();
  }

  setPair();
  if (params.get('drill')) setTimeout(() => $('#drill').scrollIntoView({ behavior: 'smooth' }), 50);
  return () => { clearInterval(timer); if (stopPlayer) stopPlayer(); main.removeEventListener('click', onMainClick); };
}
