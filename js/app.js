import { unlock } from './audio.js';
import { metro } from './metronome.js';
import { ICONS } from './widgets.js';
import * as learn from './views/learn.js';
import * as rhythm from './views/rhythm.js';
import * as tuner from './views/tuner.js';
import * as chords from './views/chords.js';
import * as log from './views/log.js';

const VIEWS = {
  learn: [learn.render, 'Learn'],
  lesson: [learn.renderLesson, 'Lesson'],
  rhythm: [rhythm.render, 'Rhythm'],
  tune: [tuner.render, 'Tune'],
  chords: [chords.render, 'Chords'],
  log: [log.render, 'Log'],
};
const TABS = ['learn', 'rhythm', 'tune', 'chords', 'log'];

const main = document.getElementById('main');
const nav = document.getElementById('tabs');
nav.innerHTML = TABS.map(t => `<a href="#/${t}" data-tab="${t}">${ICONS[t]}<span>${VIEWS[t][1]}</span></a>`).join('');

let cleanup = null;
function route() {
  const raw = location.hash.replace(/^#\/?/, '') || 'learn';
  const [path, query] = raw.split('?');
  const [name, arg] = path.split('/');
  const key = VIEWS[name] ? name : 'learn';
  metro.stop();
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } }
  cleanup = null;
  main.innerHTML = '';
  try {
    cleanup = VIEWS[key][0](main, arg ? decodeURIComponent(arg) : undefined, new URLSearchParams(query || '')) || null;
  } catch (e) {
    console.error(e);
    main.innerHTML = `<section class="band"><div class="wrap"><h1>Something went wrong</h1><p>${String(e.message).replace(/</g, '&lt;')}</p><a class="btn solid" href="#/learn">Back to lessons</a></div></section>`;
  }
  const tab = key === 'lesson' ? 'learn' : key;
  nav.querySelectorAll('a').forEach(a => {
    const on = a.dataset.tab === tab;
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  document.title = `${VIEWS[key][1]} – Ukulele Coach`;
  if (!query || !/check|drill/.test(query)) window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}
window.addEventListener('hashchange', route);
route();

// iOS only allows audio to start inside a user gesture: unlock on any tap.
const kick = () => unlock();
document.addEventListener('pointerdown', kick, { passive: true });
document.addEventListener('keydown', kick);
document.addEventListener('touchend', kick, { passive: true });
document.addEventListener('click', kick);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
