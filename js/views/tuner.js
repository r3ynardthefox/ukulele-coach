import { unlock, pluck, STRINGS, setSession, keepAwake } from '../audio.js';
import { noteName } from '../../data/chords.js';
import { playString } from '../widgets.js';

// YIN pitch detection on one analyser frame. Returns Hz or -1.
export function detectPitch(buf, sr) {
  let rms = 0;
  for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
  if (Math.sqrt(rms / buf.length) < 0.01) return -1;
  const minLag = Math.floor(sr / 1100), maxLag = Math.min(Math.floor(sr / 180), buf.length >> 1);
  const W = buf.length - maxLag;
  const d = new Float32Array(maxLag + 1);
  for (let tau = 1; tau <= maxLag; tau++) {
    let s = 0;
    for (let i = 0; i < W; i++) { const v = buf[i] - buf[i + tau]; s += v * v; }
    d[tau] = s;
  }
  // Cumulative mean normalised difference.
  let run = 0;
  const c = new Float32Array(maxLag + 1); c[0] = 1;
  for (let tau = 1; tau <= maxLag; tau++) { run += d[tau]; c[tau] = run ? d[tau] * tau / run : 1; }
  let tau = -1;
  for (let t = minLag; t < maxLag; t++) {
    if (c[t] < 0.12) { while (t + 1 < maxLag && c[t + 1] < c[t]) t++; tau = t; break; }
  }
  if (tau < 0) return -1;
  const a = c[tau - 1], b = c[tau], e = c[tau + 1] ?? b;
  const shift = (a - e) / (2 * (a - 2 * b + e)) || 0;
  return sr / (tau + (Math.abs(shift) < 1 ? shift : 0));
}

const centsOff = (f, ref) => 1200 * Math.log2(f / ref);
const PEG = [{ x: 52, y: 70 }, { x: 52, y: 150 }, { x: 188, y: 150 }, { x: 188, y: 70 }]; // G C E A

export function render(main) {
  let target = -1;        // locked string index, -1 = auto
  let loopTimer = null, raf = 0, stream = null, analyser = null, hist = [];
  main.innerHTML = `
  <section class="band tune-stage">
    <div class="wrap tune-grid">
      <div class="tune-head">
        <h1>Tune your ukulele</h1>
        ${headstockSVG()}
        <p class="hint center">Tap a peg to hear its string</p>
      </div>
      <div class="tune-read">
        ${gaugeSVG()}
        <div class="readout"><span id="note" class="note-big">–</span><span id="hz" class="hz">Start the mic, then pluck a string</span></div>
        <p id="advice" class="advice">&nbsp;</p>
        <div class="btnrow center"><button class="btn solid" id="mic">Use microphone</button><label class="toggle"><input type="checkbox" id="repeat"> Repeat note</label></div>
        <p id="mic-msg" class="hint center"></p>
      </div>
    </div>
  </section>
  <section class="band">
    <div class="wrap cols2">
      <div class="panel">
        <h2>How to tune</h2>
        <ol class="steps">
          <li>Pluck one string and let it ring. Pluck it hard enough to hear, but don't strum.</li>
          <li>Needle left = <b>flat</b> (too low): tighten the peg. Needle right = <b>sharp</b> (too high): loosen it.</li>
          <li>Turn in small amounts and wait a moment for the needle to settle.</li>
          <li>When the needle sits in the highlighted zone and it says <b>in tune</b>, you're within 5 cents. Move on to the next string, then check all four again.</li>
        </ol>
      </div>
      <div class="panel">
        <h2>Standard tuning: G C E A</h2>
        <table class="tbl"><thead><tr><th>String</th><th>Note</th><th>Hz</th><th>Remember</th></tr></thead><tbody>
        ${STRINGS.map((s, i) => `<tr><td>${i + 1 === 1 ? '4th (top)' : i === 3 ? '1st (bottom)' : ['', '3rd', '2nd'][i]}</td><td><b>${s.name}${i === 1 ? 4 : 4}</b></td><td>${s.freq.toFixed(1)}</td><td>${['My', 'Dog', 'Has', 'Fleas'][i]}</td></tr>`).join('')}
        </tbody></table>
        <p class="hint">Tuning by ear also works: tap a peg above, then turn your string until the two sounds stop “wobbling” against each other.</p>
      </div>
    </div>
  </section>`;
  const $ = s => main.querySelector(s);
  // Looked up once: show() runs on every animation frame while the mic is on.
  const pegs = [...main.querySelectorAll('.peg')];
  const needleEl = $('#needle'), gaugeEl = $('.gauge'), noteEl = $('#note'), hzEl = $('#hz'), advEl = $('#advice');
  let advHtml = '&nbsp;';
  const setAdvice = h => { if (h !== advHtml) advEl.innerHTML = advHtml = h; };

  function selectPeg(i) {
    target = target === i ? -1 : i;
    pegs.forEach((p, j) => p.classList.toggle('sel', j === target));
    if (target >= 0) playString(i);
    setLoop();
    if (!stream) { $('#note').textContent = target >= 0 ? STRINGS[target].name : '–'; $('#hz').textContent = target >= 0 ? `${STRINGS[target].freq.toFixed(1)} Hz reference` : 'Start the mic, then pluck a string'; }
  }
  pegs.forEach((p, i) => {
    p.addEventListener('click', () => selectPeg(i));
    p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectPeg(i); } });
  });
  function setLoop() {
    clearInterval(loopTimer); loopTimer = null;
    if ($('#repeat').checked && target >= 0) loopTimer = setInterval(() => pluck(STRINGS[target].freq, 0, 0.7), 2200);
  }
  $('#repeat').addEventListener('change', () => { if ($('#repeat').checked && target < 0) selectPeg(0); else setLoop(); });

  $('#mic').addEventListener('click', async () => {
    if (stream) { stopMic(); return; }
    const ctx = unlock();
    if (!window.isSecureContext || !navigator.mediaDevices) { $('#mic-msg').textContent = 'The microphone only works over HTTPS (or on localhost). Open the site from its https:// address.'; return; }
    try {
      setSession('play-and-record');
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      await ctx.resume();
      analyser = ctx.createAnalyser(); analyser.fftSize = 2048;
      ctx.createMediaStreamSource(stream).connect(analyser);
      $('#mic').textContent = 'Stop microphone';
      $('#mic-msg').textContent = 'Listening… pluck one string.';
      keepAwake(true);
      loop();
    } catch (err) {
      setSession('playback'); stream = null;
      $('#mic-msg').textContent = err.name === 'NotAllowedError'
        ? 'Microphone access was blocked. On iPhone: Settings › Safari › Microphone, or tap “aA” in the address bar › Website Settings.'
        : `Couldn't start the microphone (${err.name}).`;
    }
  });

  function stopMic() {
    cancelAnimationFrame(raf);
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null; analyser = null; hist = [];
    setSession('playback'); keepAwake(false);
    $('#mic').textContent = 'Use microphone'; $('#mic-msg').textContent = ''; setAdvice('&nbsp;');
    show(null);
  }

  const buf = new Float32Array(2048);
  let silentFrames = 0;
  function loop() {
    if (!analyser) return;
    analyser.getFloatTimeDomainData(buf);
    const f = detectPitch(buf, analyser.context.sampleRate);
    if (f > 0) {
      silentFrames = 0;
      hist.push(f); if (hist.length > 5) hist.shift();
      const med = [...hist].sort((a, b) => a - b)[hist.length >> 1];
      show(med);
    } else if (++silentFrames > 45) { hist = []; show(null); }
    raf = requestAnimationFrame(loop);
  }

  function show(f) {
    if (!f) {
      needleEl.setAttribute('transform', 'rotate(0 150 150)');
      gaugeEl.classList.remove('good', 'near');
      advEl.classList.remove('good');
      if (stream) { noteEl.textContent = '–'; hzEl.textContent = 'Pluck a string'; setAdvice('&nbsp;'); }
      pegs.forEach(p => p.classList.remove('hear'));
      return;
    }
    const s = target >= 0 ? target : STRINGS.reduce((best, st, i) => Math.abs(centsOff(f, st.freq)) < Math.abs(centsOff(f, STRINGS[best].freq)) ? i : best, 0);
    const c = centsOff(f, STRINGS[s].freq);
    const midi = Math.round(69 + 12 * Math.log2(f / 440));
    noteEl.textContent = noteName(midi);
    hzEl.textContent = `${f.toFixed(1)} Hz, string ${STRINGS[s].name}`;
    const clamped = Math.max(-50, Math.min(50, c));
    needleEl.setAttribute('transform', `rotate(${clamped * 1.4} 150 150)`);
    const good = Math.abs(c) <= 5;
    gaugeEl.classList.toggle('good', good); gaugeEl.classList.toggle('near', !good && Math.abs(c) <= 15);
    advEl.classList.toggle('good', good);
    setAdvice(Math.abs(c) > 300 ? `That's far from ${STRINGS[s].name}. Check which string you plucked.` :
      good ? `<span>✓ ${STRINGS[s].name} is in tune</span>` : c < 0 ? `${Math.round(-c)} cents flat: tighten ${STRINGS[s].name}` : `${Math.round(c)} cents sharp: loosen ${STRINGS[s].name}`);
    pegs.forEach((p, j) => p.classList.toggle('hear', j === s));
  }

  return () => { stopMic(); clearInterval(loopTimer); };
}

function headstockSVG() {
  // Stylised headstock seen from the front: two pegs each side, strings to the nut.
  const strX = [100, 113, 127, 140];
  let s = `<svg class="headstock" viewBox="0 0 240 280" role="group" aria-label="Headstock with four tuning pegs">
    <path class="hs-wood" d="M70 20 Q120 4 170 20 L176 210 Q120 222 64 210 Z"/>
    <rect class="hs-neck" x="88" y="212" width="64" height="68"/>
    <rect class="cd-nut" x="86" y="206" width="68" height="9" rx="2"/>`;
  PEG.forEach((p, i) => {
    const postX = p.x < 120 ? 92 : 148;
    s += `<path class="hs-string" d="M${postX} ${p.y} L${strX[i]} 210 L${strX[i]} 280"/>`;
  });
  PEG.forEach((p, i) => {
    const postX = p.x < 120 ? 92 : 148;
    const bx = p.x < 120 ? p.x - 26 : p.x - 10;
    s += `<g class="peg" tabindex="0" role="button" aria-label="Play ${STRINGS[i].name} string">
      <circle class="post" cx="${postX}" cy="${p.y}" r="7"/>
      <rect class="shaft" x="${Math.min(postX, p.x)}" y="${p.y - 4}" width="${Math.abs(postX - p.x)}" height="8"/>
      <rect class="hit" x="${bx - 10}" y="${p.y - 30}" width="56" height="60" rx="18"/>
      <rect class="button" x="${bx}" y="${p.y - 22}" width="36" height="44" rx="14"/>
      <text x="${bx + 18}" y="${p.y + 7}" class="peg-label">${STRINGS[i].name}</text>
    </g>`;
  });
  return s + '</svg>';
}

function gaugeSVG() {
  // Dial from −50 to +50 cents, 1.4° per cent (±70°).
  const pt = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return [150 + r * Math.cos(a), 150 + r * Math.sin(a)]; };
  let ticks = '';
  for (let cnt = -50; cnt <= 50; cnt += 10) {
    const [x1, y1] = pt(cnt * 1.4, 118), [x2, y2] = pt(cnt * 1.4, cnt === 0 ? 96 : 106);
    ticks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="tick${cnt === 0 ? ' zero' : ''}"/>`;
  }
  const arc = (a0, a1, r) => { const [x0, y0] = pt(a0, r), [x1, y1] = pt(a1, r); return `M${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1}`; };
  const [lx, ly] = pt(-70, 138), [rx, ry] = pt(70, 138);
  return `<svg class="gauge" viewBox="0 0 300 170" role="img" aria-label="Tuning needle">
    <path d="${arc(-70, 70, 118)}" class="arc"/>
    <path d="${arc(-7, 7, 118)}" class="arc-in"/>
    ${ticks}
    <text x="${lx}" y="${ly + 4}" class="lab" text-anchor="middle">flat</text>
    <text x="${rx}" y="${ry + 4}" class="lab" text-anchor="middle">sharp</text>
    <g id="needle" transform="rotate(0 150 150)"><line x1="150" y1="150" x2="150" y2="42" class="needle"/><circle cx="150" cy="150" r="9" class="hub"/></g>
  </svg>`;
}
