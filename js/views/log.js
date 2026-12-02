import * as store from '../store.js';
import { keepAwake } from '../audio.js';
const { ymd, addDays, parseYmd, today, escapeHtml: esc } = store;

const WEEKS = 10;
const DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function stats(sessions) {
  const mins = {};
  sessions.forEach(s => { mins[s.date] = (mins[s.date] || 0) + s.minutes; });
  const days = Object.keys(mins).sort();
  let cur = 0, d = new Date();
  if (!mins[ymd(d)]) d = addDays(d, -1); // today not practised yet: the streak is still alive
  while (mins[ymd(d)]) { cur++; d = addDays(d, -1); }
  let best = 0, run = 0, prev = null;
  days.forEach(k => { run = prev && ymd(addDays(parseYmd(prev), 1)) === k ? run + 1 : 1; best = Math.max(best, run); prev = k; });
  const weekStart = addDays(new Date(), -6);
  const week = sessions.filter(s => parseYmd(s.date) >= weekStart).reduce((a, s) => a + s.minutes, 0);
  const total = sessions.reduce((a, s) => a + s.minutes, 0);
  return { mins, cur, best, week, total, practisedToday: !!mins[today()] };
}

export function render(main) {
  const st = store.get();
  let tick = null, lastCells = null;
  main.innerHTML = `
  <section class="band log-stage">
    <div class="wrap log-grid">
      <div class="log-side">
        <h1>Practice log</h1>
        <div class="streak"><b id="streak">0</b><span id="streak-lab">day streak</span></div>
        <div class="figs" id="figs"></div>
        <p id="sample-note" class="note" hidden>These are example sessions so you can see how the log looks. They disappear when you save your first real session.</p>
      </div>
      <div>
        <div class="fig cal" id="cal"><svg role="img" aria-label="Practice calendar, last ${WEEKS} weeks"></svg></div>
        <p class="hint" id="cal-cap">Each square is a day. Darker means longer practice; days in a row join into a ribbon.</p>
      </div>
    </div>
  </section>
  <section class="band">
    <div class="wrap cols3">
      <div class="panel timer-panel">
        <h2>Practice timer</h2>
        <div class="timer" id="timer">0:00</div>
        <button class="btn solid huge" id="timer-btn">Start practising</button>
        <form id="timer-save" class="stack-form" hidden>
          <label class="field" for="t-note">What did you practise?<input id="t-note" type="text" maxlength="120" placeholder="e.g. C–Am changes, island strum at 70"></label>
          <div class="btnrow"><button class="btn solid" type="submit">Save <span id="t-min"></span></button><button class="btn ghost" type="button" id="t-discard">Discard</button></div>
        </form>
      </div>
      <div class="panel">
        <h2>Last 7 days</h2>
        <div id="week" class="week"></div>
      </div>
      <div class="panel">
        <h2>Add a session</h2>
        <form id="manual" class="stack-form">
          <div class="two"><label class="field" for="m-date">Date<input id="m-date" type="date" required></label>
          <label class="field" for="m-min">Minutes<input id="m-min" type="number" inputmode="numeric" min="1" max="600" value="15" required></label></div>
          <label class="field" for="m-note">Note<input id="m-note" type="text" maxlength="120" placeholder="optional"></label>
          <button class="btn solid" type="submit">Add session</button>
        </form>
      </div>
    </div>
  </section>
  <section class="band">
    <div class="wrap cols2">
      <div class="panel">
        <h2>Recent sessions</h2>
        <ul class="sessions" id="sessions"></ul>
      </div>
      <div class="panel">
        <h2>Back up your progress</h2>
        <p>Everything is stored in this browser only. Export a backup file now and then, especially before clearing Safari data.</p>
        <div class="btnrow"><button class="btn ghost" id="export">Export backup</button><button class="btn ghost" id="import-btn" type="button">Import backup</button><input id="import" type="file" accept="application/json,.json" hidden></div>
        <p class="hint" id="backup-msg"></p>
        <details><summary>Reset everything</summary><p>Deletes all lessons done, sessions, scores and settings on this device.</p><button class="btn danger" id="reset">Delete all my data</button></details>
      </div>
    </div>
  </section>`;

  const $ = s => main.querySelector(s);
  $('#m-date').value = today(); $('#m-date').max = today();

  function refresh() {
    const s = stats(st.sessions);
    $('#streak').textContent = s.cur;
    $('#streak-lab').innerHTML = `${s.cur === 1 ? 'day' : 'days'} in a row${s.cur && !s.practisedToday ? '<small>Practise today to keep it going.</small>' : ''}`;
    $('#figs').innerHTML = [
      ['This week', fmtMin(s.week)], ['Best streak', `${s.best} ${s.best === 1 ? 'day' : 'days'}`],
      ['Total', fmtMin(s.total)], ['Sessions', st.sessions.length],
    ].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
    $('#sample-note').hidden = !st.sessions.some(x => x.sample);
    drawWeek(s.mins); drawSessions(); drawCal(s.mins);
  }

  function drawWeek(mins) {
    const days = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i - 6));
    const max = Math.max(30, ...days.map(d => mins[ymd(d)] || 0));
    $('#week').innerHTML = days.map(d => {
      const m = mins[ymd(d)] || 0;
      const label = ymd(d) === today() ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' });
      return `<div class="wrow" title="${ymd(d)}: ${m} min"><span class="wl">${label}</span><span class="wt"><span style="width:${m / max * 100}%"></span></span><span class="wv">${m ? m + ' min' : '–'}</span></div>`;
    }).join('');
  }

  function drawSessions() {
    const list = [...st.sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15);
    $('#sessions').innerHTML = list.length ? list.map(x => `<li>
      <span class="sd">${esc(parseYmd(x.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }))}</span>
      <span class="sn">${x.note ? esc(x.note) : '<i>No note</i>'}${x.sample ? ' <em class="tag">example</em>' : ''}</span>
      <b class="sm">${esc(x.minutes)} min</b>
      <button class="btn icon small" data-del="${esc(x.id)}" aria-label="Delete session">×</button></li>`).join('')
      : '<li class="empty">No sessions yet. Start the timer when you pick up your uke.</li>';
  }

  // Calendar: weeks as rows (oldest at top), Monday-first columns.
  const cal = $('#cal');
  function drawCal(mins) {
    lastCells = mins;
    const W = cal.clientWidth, H = cal.clientHeight;
    if (!W) return;
    const top = 22, left = 54;
    const cw = (W - left) / 7, ch = (H - top) / WEEKS;
    const size = Math.min(cw, ch) * 0.78;
    const now = new Date();
    const mondayOffset = (now.getDay() + 6) % 7;
    const start = addDays(now, -mondayOffset - (WEEKS - 1) * 7);
    const lvl = m => !m ? 0 : m <= 10 ? 1 : m <= 20 ? 2 : m <= 30 ? 3 : 4;
    let s = DOW.map((d, i) => `<text x="${left + (i + 0.5) * cw}" y="14" class="lab" text-anchor="middle">${d}</text>`).join('');
    let ribbons = '', cells = '';
    for (let w = 0; w < WEEKS; w++) {
      const rowDate = addDays(start, w * 7);
      if (w % 2 === 0 || WEEKS <= 6) s += `<text x="${left - 8}" y="${top + (w + 0.5) * ch + 5}" class="lab" text-anchor="end">${rowDate.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</text>`;
      for (let d = 0; d < 7; d++) {
        const date = addDays(start, w * 7 + d);
        const key = ymd(date);
        const cx = left + (d + 0.5) * cw, cy = top + (w + 0.5) * ch;
        const future = date > now;
        const m = mins[key] || 0;
        if (m && d > 0 && mins[ymd(addDays(date, -1))]) ribbons += `<rect x="${cx - cw}" y="${cy - size * 0.22}" width="${cw}" height="${size * 0.44}" class="ribbon"/>`;
        const isToday = key === today();
        if (isToday) cells += `<rect x="${cx - size / 2 - 5}" y="${cy - size / 2 - 5}" width="${size + 10}" height="${size + 10}" rx="${size * 0.28 + 4}" class="today-ring"/>`;
        cells += future ? '' : `<rect x="${cx - size / 2}" y="${cy - size / 2}" width="${size}" height="${size}" rx="${size * 0.28}" class="c${lvl(m)}${isToday ? ' today' : ''}" data-d="${key}" data-m="${m}"><title>${key}${isToday ? ' (today)' : ''}: ${m ? m + ' min' : 'no practice'}</title></rect>`;
      }
    }
    cal.querySelector('svg').innerHTML = s + ribbons + cells;
  }
  cal.addEventListener('click', e => {
    const r = e.target.closest('[data-d]'); if (!r) return;
    const m = +r.dataset.m;
    $('#cal-cap').textContent = `${parseYmd(r.dataset.d).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}: ${m ? m + ' minutes' : 'no practice'}`;
  });
  const ro = new ResizeObserver(() => lastCells && drawCal(lastCells));
  ro.observe(cal);

  // Timer: the start time is stored, so it survives switching tabs or reloading.
  function elapsedMin() { return st.timer ? Math.max(1, Math.round((Date.now() - st.timer.start) / 60000)) : 0; }
  function showTimer() {
    if (!st.timer) { $('#timer').textContent = '0:00'; return; }
    const sec = Math.floor((Date.now() - st.timer.start) / 1000);
    const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, ss = sec % 60;
    $('#timer').textContent = `${h ? h + ':' + String(m).padStart(2, '0') : m}:${String(ss).padStart(2, '0')}`;
  }
  function timerUI() {
    const running = !!st.timer && !st.timer.stopped;
    $('#timer-btn').textContent = running ? 'Stop' : 'Start practising';
    $('#timer-btn').hidden = !!(st.timer && st.timer.stopped);
    $('#timer-save').hidden = !(st.timer && st.timer.stopped);
    $('#timer').classList.toggle('running', running);
    clearInterval(tick);
    if (running) { tick = setInterval(showTimer, 500); keepAwake(true); }
    if (st.timer && st.timer.stopped) $('#t-min').textContent = `${Math.max(1, Math.round((st.timer.stopped - st.timer.start) / 60000))} min`;
    showTimer();
  }
  $('#timer-btn').addEventListener('click', () => {
    if (!st.timer) store.update(s => { s.timer = { start: Date.now() }; });
    else store.update(s => { s.timer.stopped = Date.now(); });
    if (st.timer.stopped) keepAwake(false);
    timerUI();
  });
  $('#timer-save').addEventListener('submit', e => {
    e.preventDefault();
    const minutes = Math.max(1, Math.round((st.timer.stopped - st.timer.start) / 60000));
    const date = ymd(new Date(st.timer.start));
    store.update(s => { s.timer = null; });
    store.addSession({ date, minutes, note: $('#t-note').value.trim() });
    $('#t-note').value = '';
    timerUI(); refresh();
  });
  $('#t-discard').addEventListener('click', () => { store.update(s => { s.timer = null; }); timerUI(); });

  $('#manual').addEventListener('submit', e => {
    e.preventDefault();
    const date = $('#m-date').value, minutes = Math.round(+$('#m-min').value);
    if (!date || !(minutes > 0)) return;
    store.addSession({ date, minutes, note: $('#m-note').value.trim() });
    $('#m-note').value = '';
    refresh();
  });
  $('#sessions').addEventListener('click', e => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    store.update(s => { s.sessions = s.sessions.filter(x => x.id !== b.dataset.del); });
    refresh();
  });

  $('#export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(store.get(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `ukulele-coach-backup-${today()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    $('#backup-msg').textContent = 'Backup downloaded.';
  });
  $('#import-btn').addEventListener('click', () => $('#import').click());
  $('#import').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!data || !Array.isArray(data.sessions) || typeof data.done !== 'object') throw new Error('bad');
      data.sessions = data.sessions.filter(x => x && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && x.minutes > 0).map(x => ({ ...x, minutes: Math.round(+x.minutes), note: String(x.note || '') }));
      store.replaceAll(data);
      $('#backup-msg').textContent = 'Backup restored. Reloading…';
      setTimeout(() => location.reload(), 600);
    } catch (err) { $('#backup-msg').textContent = "That file isn't a Ukulele Coach backup."; }
  });
  $('#reset').addEventListener('click', () => {
    if (!confirm('Delete all lessons done, sessions and scores on this device?')) return;
    store.resetAll(); location.hash = '#/learn'; location.reload();
  });

  timerUI(); refresh();
  return () => { clearInterval(tick); ro.disconnect(); };
}

function fmtMin(m) { return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; }
