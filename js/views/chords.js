import { CHORDS, GROUPS, fingerMoves } from '../../data/chords.js';
import { chordCard, chordSVG, wireChordButtons, player, playChord, replay } from '../widgets.js';
import { metro } from '../metronome.js';
import { keepAwake } from '../audio.js';
import { openMic, micError, listenForStrums } from '../mic.js';
import * as store from '../store.js';

const PAIRS = ['C-Am', 'Am-F', 'F-C', 'C-G7', 'F-G7', 'G-Em', 'Dm-G7', 'C-G'];

export function render(main, arg, params) {
  let sel = CHORDS[arg] ? arg : 'C';
  const [d0, d1] = (params.get('drill') || 'C-Am').split('-').filter(n => CHORDS[n]);
  let pair = [d0 || 'C', d1 || 'Am'];
  let stopPlayer = null;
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
        <p>Pick two chords. In the <b>one-minute drill</b>, strum once, switch, strum once, switch back… as fast as you can while keeping it clean. The app listens through the microphone and counts each change, so your hands stay on the ukulele. Stay quiet while you play: talking can count as a strum. Aim for 30 clean changes. Use <b>play along</b> to practise the same switch in time.</p>
        <div class="pair-row">
          <label class="field">From <select id="pa">${opts(pair[0])}</select></label>
          <span class="swap" aria-hidden="true">⇄</span>
          <label class="field">To <select id="pb">${opts(pair[1])}</select></label>
        </div>
        <div class="chips" id="pairs">${PAIRS.map(p => `<button class="chip" data-pair="${p}">${p.replace('-', ' ⇄ ')}</button>`).join('')}</div>
        <h3 id="moves-h">How your fingers move</h3>
        <ul class="moves" id="moves"></ul>
        <h3>Your best changes per minute</h3>
        <div id="bests" class="bests"></div>
      </div>
      <div>
        <div class="drill-box">
          <div class="drill-top"><span class="clock" id="clock">1:00</span><span id="drill-state" class="drill-state"></span></div>
          <p class="hint" id="drill-msg" role="status"></p>
          <div class="pair-shapes" id="shapes"></div>
          <div class="counter" id="counter"><b id="count">0</b><span id="counter-sub">changes</span></div>
          <div class="fix" id="fix" hidden><label id="fix-q" for="fix-in">Miscounted? Fix it:</label>
            <input id="fix-in" class="fix-in" type="number" inputmode="numeric" pattern="[0-9]*" min="0" max="300" hidden>
            <span class="stepper" id="fix-step"><button class="btn icon" data-fix="-1" aria-label="One change fewer">−</button><b id="fix-n" aria-live="polite">0</b><button class="btn icon" data-fix="1" aria-label="One change more">+</button></span></div>
          <div class="btnrow"><button class="btn solid" id="go">Start the drill</button><button class="btn ghost" id="manual" hidden>Count them myself</button></div>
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
    if (D.state !== 'idle') finish('Stopped: you changed the chords.');
    $('#fix').hidden = true;
    pair = [$('#pa').value, $('#pb').value];
    const key = pair.join('-');
    main.querySelectorAll('[data-pair]').forEach(c => c.classList.toggle('on', c.dataset.pair === key));
    $('#shapes').innerHTML = pair.map((n, i) => `<figure class="ps" data-i="${i}">${chordSVG(n)}<figcaption><b>${n}</b></figcaption></figure>`).join('<span class="ps-arrow" aria-hidden="true">⇄</span>');
    markNext(0);
    showMoves();
    if (stopPlayer) stopPlayer();
    stopPlayer = player($('#play-slot'), { pattern: 'down4', bpm: 60, chords: pair, strums: true, quiet: true });
    showBests();
  }
  $('#pa').addEventListener('change', setPair);
  $('#pb').addEventListener('change', setPair);

  // Marks the shape to play next (and, during play-along, the one sounding now).
  function markNext(i) {
    main.querySelectorAll('.ps').forEach(f => f.classList.toggle('now', +f.dataset.i === i));
  }

  function showMoves() {
    const [a, b] = pair;
    $('#moves-h').textContent = a === b ? 'How your fingers move' : `How your fingers move from ${a} to ${b}`;
    if (a === b) { $('#moves').innerHTML = '<li>Pick two different chords.</li>'; return; }
    const m = fingerMoves(a, b);
    $('#moves').innerHTML = (m.length ? m.map(x => `<li class="${x.kind}">${x.text}</li>`).join('') : '<li>Nothing moves.</li>')
      + `<li class="back">Going back to ${a}: the same moves in reverse.</li>`;
  }

  function showBests() {
    const b = store.get().drillBest;
    const keys = Object.keys(b);
    const max = Math.max(40, ...Object.values(b));
    $('#bests').innerHTML = keys.length
      ? keys.sort((x, y) => b[y] - b[x]).map(k => `<div class="best-row ${k === pair.join('-') ? 'cur' : ''}"><span class="bl">${k.replace('-', ' ⇄ ')}</span><span class="bt"><span style="width:${b[k] / max * 100}%"></span></span><b>${b[k]}</b></div>`).join('') + '<p class="hint">Goal line: 30 per minute.</p>'
      : '<p class="hint">No scores yet. Your best for each pair appears here after your first drill.</p>';
  }

  // The drill: 'idle' → 'opening' (asking for the mic) → 'armed' (waiting for the first
  // strum) → 'running' (one minute) → back to 'idle' with the score. Without the mic
  // ('manual'), the minute starts after a 3-second wait and you enter the count at the end.
  const D = { state: 'idle', mode: 'mic', n: 0, startAt: 0, endAt: 0, armedAt: 0, timer: 0, mic: null, stopListen: null, token: 0, key: '', prevBest: 0, hinted: false };
  const LABEL = { idle: '', opening: 'Starting the mic…', armed: 'Listening', running: 'Listening', manual: 'Count out loud' };

  function setState(st) {
    D.state = st;
    $('#drill-state').textContent = LABEL[st === 'running' && D.mode === 'manual' ? 'manual' : st];
    $('#go').textContent = st === 'idle' ? 'Start the drill' : 'Stop';
    $('#counter').classList.toggle('live', st === 'running' && D.mode === 'mic');
    if (st !== 'idle') $('#manual').hidden = true;
  }
  const say = t => { $('#drill-msg').textContent = t; };
  const showCount = () => { $('#count').textContent = D.n; };
  const clock = ms => { const s = Math.ceil(ms / 1000); $('#clock').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  async function start(mode) {
    metro.stop(); // the play-along click would be heard as strums
    const tok = ++D.token;
    D.mode = mode; D.n = 0; D.hinted = false; showCount();
    $('#fix').hidden = true; $('#counter-sub').textContent = 'changes';
    markNext(0);
    if (matchMedia('(max-width: 899px)').matches) $('.drill-box').scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (mode === 'manual') {
      D.startAt = performance.now() + 3000; D.endAt = D.startAt + 60000;
      setState('running');
      keepAwake(true, 'drill'); // hands are on the ukulele, so nothing else stops the screen locking
      $('#count').textContent = '–'; $('#counter-sub').textContent = 'count out loud';
      say(`Get ready on ${pair[0]}…`);
      D.timer = setInterval(tick, 100); tick();
      return;
    }
    setState('opening'); say('Allow the microphone if your phone asks.');
    let mic;
    try { mic = await openMic(1024); } catch (err) {
      if (tok !== D.token) return;
      setState('idle');
      say(`${micError(err)} You can still do the drill and count the changes yourself.`);
      $('#manual').hidden = false;
      return;
    }
    if (tok !== D.token) { mic.close(); return; } // stopped, or left, while the mic was opening
    D.mic = mic;
    D.stopListen = listenForStrums(mic.analyser, onStrum);
    D.armedAt = performance.now();
    setState('armed');
    say(`Strum ${pair[0]} once to start the clock. Stay quiet while you play: talking can count as a strum.`);
    D.timer = setInterval(tick, 100);
  }

  function onStrum() {
    if (D.state === 'armed') {
      if (performance.now() - D.armedAt < 500) return; // the mic can pop as it starts
      D.endAt = performance.now() + 60000;
      setState('running');
      markNext(1); $('#counter-sub').textContent = `next: ${pair[1]}`;
      say('Go! Strum once on each chord.');
      return;
    }
    if (D.state !== 'running') return;
    D.n++; showCount(); replay($('#count'), 'pulse');
    const next = (D.n + 1) % 2;
    markNext(next); $('#counter-sub').textContent = `next: ${pair[next]}`;
  }

  function tick() {
    const now = performance.now();
    if (D.state === 'armed') {
      const waited = now - D.armedAt;
      if (waited > 120000) finish('Stopped listening. Tap Start when you are ready.');
      else if (waited > 10000 && !D.hinted) { D.hinted = true; say(`Not hearing a strum yet. Strum ${pair[0]} firmly, with the phone near the ukulele.`); }
      return;
    }
    if (D.mode === 'manual' && now < D.startAt) { say(`Get ready on ${pair[0]}… ${Math.ceil((D.startAt - now) / 1000)}`); return; }
    if (D.mode === 'manual' && !D.hinted) { D.hinted = true; say('Go! Count each change out loud.'); }
    const left = D.endAt - now;
    clock(Math.max(0, left));
    if (left <= 0) finish();
  }

  // finish(): the minute is up. finish(msg): stopped early; msg says why ('' for silence).
  function finish(stopped) {
    const was = D.state;
    clearInterval(D.timer); D.timer = 0; D.token++;
    if (D.stopListen) D.stopListen();
    if (D.mic) D.mic.close();
    D.stopListen = null; D.mic = null;
    keepAwake(false, 'drill');
    setState('idle');
    if (D.mode === 'manual') $('#manual').hidden = false;
    $('#clock').textContent = '1:00'; $('#counter-sub').textContent = 'changes';
    markNext(0);
    if (stopped !== undefined) {
      showCount();
      say(stopped || (was === 'running' ? 'Stopped. Scores only count for a full minute.' : ''));
      return;
    }
    D.key = pair.join('-');
    D.prevBest = store.get().drillBest[D.key] || 0;
    const manual = D.mode === 'manual';
    $('#fix').hidden = false;
    $('#fix-q').textContent = manual ? 'How many changes did you make?' : 'Miscounted? Fix it:';
    $('#fix-in').hidden = !manual; $('#fix-step').hidden = manual; $('#fix-in').value = '';
    score(D.n);
    if (manual) $('#fix-in').focus();
  }

  // Saves n as this run's score; the best only goes up, and a fix can take it back down
  // to the best from before this run.
  function score(n) {
    D.n = Math.max(0, n); showCount(); $('#fix-n').textContent = D.n;
    const best = Math.max(D.prevBest, D.n);
    // best is 0 only when there was no score before this run: then leave none.
    store.update(s => { if (best) s.drillBest[D.key] = best; else delete s.drillBest[D.key]; });
    const [a, b] = D.key.split('-');
    const ch = k => `${k} ${k === 1 ? 'change' : 'changes'}`;
    say(!D.n ? (D.mode === 'manual' ? 'Time! Type how many changes you made.' : "Time! I didn't hear any changes. If I missed them, set the count with + and −.")
      : D.n > D.prevBest ? `New best for ${a} ⇄ ${b}: ${ch(D.n)}!` : `${ch(D.n)}. Your best is ${D.prevBest}.`);
    showBests();
  }

  $('#go').addEventListener('click', () => { if (D.state !== 'idle') finish(''); else start('mic'); });
  $('#manual').addEventListener('click', () => start('manual'));
  $('#fix').addEventListener('click', e => { const b = e.target.closest('[data-fix]'); if (b) score(D.n + +b.dataset.fix); });
  $('#fix-in').addEventListener('change', e => score(Math.min(300, parseInt(e.target.value, 10) || 0)));
  // Starting the play-along ends a drill first, so the mic is closed before the click plays.
  $('#play-slot').addEventListener('click', e => {
    if (D.state !== 'idle' && e.target.closest('[data-act="toggle"]')) finish('Stopped the drill: the play-along click would be counted as strums.');
  }, true);

  // While the play-along runs, mark the chord sounding now; starting it stops the drill.
  const offMetro = metro.on(ev => {
    if (ev.type === 'start' && D.state !== 'idle') finish('Stopped the drill: the play-along click would be counted as strums.');
    if (D.state !== 'idle') return;
    if (ev.type === 'step' && !ev.counting && ev.chord) markNext(pair.indexOf(ev.chord));
    if (ev.type === 'stop') markNext(0);
  });
  const onHide = () => { if (document.hidden && D.state !== 'idle') finish('Stopped: the app went into the background.'); };
  document.addEventListener('visibilitychange', onHide);

  setPair();
  if (params.get('drill')) setTimeout(() => $('#drill').scrollIntoView({ behavior: 'smooth' }), 50);
  return () => {
    finish('');
    offMetro(); document.removeEventListener('visibilitychange', onHide);
    if (stopPlayer) stopPlayer();
    main.removeEventListener('click', onMainClick);
  };
}
