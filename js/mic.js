// The microphone, shared by the tuner and the chord-change drill.
import { unlock, markStale, setSession, keepAwake } from './audio.js';

// Mics that are open or still opening. The audio session goes back to 'playback' only
// when the last one goes away, so a cancelled open that finishes late can't switch the
// session under a mic that is in use.
let live = 0;
function release() { if (--live === 0) { setSession('playback'); keepAwake(false, 'mic'); } }

// Opens the mic into an analyser. Call it straight from a tap: unlock() must run
// inside the gesture (iOS). Throws on failure; pass the error to micError().
export async function openMic(fftSize = 2048) {
  const ctx = unlock();
  if (!ctx) throw Object.assign(new Error('Web Audio unavailable'), { name: 'NoAudio' });
  if (!window.isSecureContext || !navigator.mediaDevices) throw Object.assign(new Error('Not HTTPS'), { name: 'Insecure' });
  live++;
  setSession('play-and-record');
  let stream = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    // iOS can leave the audio clock stuck; don't wait forever for it.
    if (ctx.state !== 'running') await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 3000))]);
    if (ctx.state !== 'running') { markStale(); throw Object.assign(new Error('Audio did not start'), { name: 'AudioStuck' }); }
  } catch (err) {
    if (stream) stream.getTracks().forEach(t => t.stop());
    release();
    throw err;
  }
  const analyser = ctx.createAnalyser(); analyser.fftSize = fftSize;
  const src = ctx.createMediaStreamSource(stream);
  src.connect(analyser);
  keepAwake(true, 'mic');
  let open = true;
  return {
    analyser,
    close() {
      if (!open) return;
      open = false;
      src.disconnect();
      stream.getTracks().forEach(t => t.stop());
      release();
    },
  };
}

export function micError(err) {
  if (err.name === 'Insecure') return 'The microphone only works over HTTPS (or on localhost). Open the site from its https:// address.';
  if (err.name === 'NotAllowedError') return 'Microphone access was blocked. On iPhone: Settings › Safari › Microphone, or tap “aA” in the address bar › Website Settings.';
  if (err.name === 'NotFoundError') return 'No microphone was found.';
  if (err.name === 'AudioStuck') return 'The sound on your phone didn’t start. Tap the button again.';
  return `Couldn't start the microphone (${err.name}).`;
}

// Strum detection from loudness alone: a strum is a sudden jump in level, well above
// the quiet just before it and not tiny next to the last strums. Feed it the RMS of
// each mic frame with its time in seconds; it returns true on the frame a strum starts.
// `gap` is the shortest time between two counted strums, so the ringing (or a quick
// down-up) of one strum isn't counted twice. Pure, so tools/check.mjs can test it.
export function onsetDetector({ gap = 0.45, minLevel = 0.012, jump = 1.8, share = 0.25 } = {}) {
  const recent = [];        // the last ~100 ms of levels, before this frame
  let last = -Infinity;     // when the last strum started
  let peak = 0;             // typical strum loudness so far
  let rising = 0, until = 0;
  return (rms, t) => {
    peak *= 0.997; // fades (half-life ~4 s) so one loud knock can't hide the strums after it
    const low = recent.length ? Math.min(...recent) : rms;
    recent.push(rms); if (recent.length > 6) recent.shift();
    // Follow each strum for 200 ms to learn how loud it got.
    if (t < until) rising = Math.max(rising, rms);
    else if (rising) { peak = peak ? (peak + rising) / 2 : rising; rising = 0; }
    if (t - last < gap || rms < minLevel || rms < low * jump || rms < peak * share) return false;
    last = t; until = t + 0.2; rising = rms;
    return true;
  };
}

// Polls the analyser every 20 ms and calls onStrum() for each strum it hears.
// onLevel(rms) gets every frame's level. Returns a stop function.
export function listenForStrums(analyser, onStrum, onLevel) {
  const buf = new Float32Array(analyser.fftSize);
  const hit = onsetDetector();
  const id = setInterval(() => {
    analyser.getFloatTimeDomainData(buf);
    let s = 0;
    for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
    const rms = Math.sqrt(s / buf.length);
    if (onLevel) onLevel(rms);
    if (hit(rms, performance.now() / 1000)) onStrum();
  }, 20);
  return () => clearInterval(id);
}
