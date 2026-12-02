import { UNITS, ALL, byId } from '../../data/lessons.js';
import * as store from '../store.js';
import { chordCard, wireChordButtons, player } from '../widgets.js';
import { unlock, pluck, STRINGS } from '../audio.js';

const isDone = id => !!store.get().done[id];
const unitDone = u => u.lessons.every(l => isDone(l.id));
const unitOpen = ui => ui === 0 || UNITS.slice(0, ui).every(unitDone);
const nextLesson = () => ALL.find(l => !isDone(l.id));

export function render(main) {
  const doneCount = ALL.filter(l => isDone(l.id)).length;
  const next = nextLesson();
  const pct = Math.round(doneCount / ALL.length * 100);
  main.innerHTML = `
  <section class="band learn-head">
    <div class="wrap learn-grid">
      <div class="learn-side">
        <h1>Learn ukulele</h1>
        <p class="lede">Short lessons in order: first the beat, then chords, then songs. A little theory appears only when it helps.</p>
        <div class="progress"><div class="bar"><span style="width:${pct}%"></span></div><p><b>${doneCount}</b> of ${ALL.length} lessons done</p></div>
        ${next ? `<a class="continue" href="#/lesson/${next.id}">
            <span class="c-unit">${doneCount ? 'Up next' : 'Begin with'}: lesson ${ALL.indexOf(next) + 1}, in ${next.unit.title}</span>
            <span class="c-title"><span class="hl">${next.title}</span></span>
            <span class="c-goal">${next.goal}</span>
            <span class="btn solid">${doneCount ? 'Continue' : 'Start here'}</span>
          </a>` : `<div class="continue"><span class="c-title">Every lesson done!</span><span class="c-goal">Keep logging practice and revisit the timing check now and then.</span></div>`}
      </div>
      <ol class="neck" aria-label="Lessons">
        ${UNITS.map((u, ui) => {
          const open = unitOpen(ui);
          const n = u.lessons.filter(l => isDone(l.id)).length;
          return `<li class="unit ${open ? '' : 'locked'}">
            <div class="fret-head"><h2><span class="unum">Unit ${ui + 1}</span> ${u.title}</h2><span class="ucount">${n} of ${u.lessons.length}</span></div>
            <p class="ublurb">${open ? u.blurb : `Unlocks after Unit ${ui}. You can still peek.`}</p>
            <ol class="lessons">
              ${u.lessons.map(l => {
                const done = isDone(l.id), isNext = next && next.id === l.id;
                return `<li><a class="lesson-row ${done ? 'done' : ''} ${isNext ? 'next' : ''}" href="#/lesson/${l.id}">
                <span class="marker" aria-hidden="true">${ALL.findIndex(a => a.id === l.id) + 1}</span>
                <span class="ltxt"><b>${l.title}</b><span>${l.goal}</span></span>
                <span class="sr-only">${done ? 'Done.' : isNext ? 'Up next.' : ''}</span>
              </a></li>`;
              }).join('')}
            </ol>
          </li>`;
        }).join('')}
      </ol>
    </div>
  </section>`;
}

export function renderLesson(main, id) {
  const l = byId(id);
  if (!l) { location.hash = '#/learn'; return; }
  const idx = ALL.indexOf(l);
  const nxt = ALL[idx + 1];
  const cleanups = [];
  main.innerHTML = `
  <section class="band lesson">
    <div class="wrap">
      <a class="back" href="#/learn">← All lessons</a>
      <h1><span class="lnum">Lesson ${idx + 1}, in ${l.unit.title}</span>${l.title}</h1>
      ${unitOpen(l.ui) ? '' : `<p class="note">You haven't finished Unit ${l.ui} yet. Peeking ahead is fine, but the earlier lessons make this one easier.</p>`}
      <div class="lesson-grid">
        <div class="lesson-tool">${toolHTML(l.tool)}</div>
        <div class="lesson-text">
          <p class="goal"><b>Goal:</b> ${l.goal}</p>
          <ol class="steps">${l.steps.map(s => `<li>${s}</li>`).join('')}</ol>
          <aside class="why"><h3>Why it works</h3><p>${l.why}</p></aside>
          <p class="tip"><b>Tip:</b> ${l.tip}</p>
          <div class="done-row">
            <button class="btn ${isDone(l.id) ? 'ghost' : 'solid'}" id="mark-done">${isDone(l.id) ? 'Done ✓ (tap to undo)' : 'Mark lesson done'}</button>
            ${nxt ? `<a class="btn ghost" href="#/lesson/${nxt.id}">Next lesson: ${nxt.title}</a>` : `<a class="btn ghost" href="#/learn">Back to all lessons</a>`}
          </div>
        </div>
      </div>
    </div>
  </section>`;

  const tool = main.querySelector('.lesson-tool');
  const t = l.tool;
  if (t && t.type === 'play') cleanups.push(player(tool.querySelector('.player-slot'), t));
  if (t && t.type === 'chord') {
    wireChordButtons(tool);
    if (t.play) cleanups.push(player(tool.querySelector('.player-slot'), { strums: true, ...t.play }));
  }
  if (t && t.type === 'tuner') tool.addEventListener('click', e => {
    const b = e.target.closest('[data-ref]'); if (!b) return;
    unlock(); pluck(STRINGS[+b.dataset.ref].freq, 0, 0.7);
  });
  if (!t) tool.remove();

  main.querySelector('#mark-done').addEventListener('click', () => {
    store.update(s => { if (s.done[l.id]) delete s.done[l.id]; else s.done[l.id] = Date.now(); });
    const done = isDone(l.id);
    if (done && nxt) { location.hash = `#/lesson/${nxt.id}`; return; }
    window.dispatchEvent(new HashChangeEvent('hashchange')); // re-render through the router
  });
  return () => cleanups.forEach(f => f && f());
}

function toolHTML(t) {
  if (!t) return '';
  if (t.type === 'play') return '<div class="player-slot"></div>';
  if (t.type === 'chord') return `<div class="chord-row n${t.names.length}">${t.names.map(n => chordCard(n, { big: t.names.length === 1 })).join('')}</div>${t.play ? '<div class="player-slot"></div>' : ''}`;
  if (t.type === 'tuner') return `<div class="ref-card">
      <p class="ref-title">Tap a string to hear its note</p>
      <div class="ref-row">${STRINGS.map((s, i) => `<button class="ref-btn" data-ref="${i}"><b>${s.name}</b><span>${s.freq.toFixed(0)} Hz</span></button>`).join('')}</div>
      <a class="btn solid" href="#/tune">Open the tuner (with microphone)</a>
    </div>`;
  if (t.type === 'link') return `<div class="link-card"><p>${t.text}</p><a class="btn solid" href="${t.href}">${t.label}</a></div>`;
  return '';
}
