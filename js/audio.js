// Sonido sintetizado: sin archivos ni licencias.
let ctx, out, buf, crowd, muted = false;
export function unlock() {
  if (!ctx) {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
    ctx = new AC(); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.6; out.connect(ctx.destination);
    buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
export function setMuted(v) { muted = v; if (out) out.gain.value = v ? 0 : 0.6; }
/** Murmullo de tribuna, solo en la pantalla del juego. */
export function ambience() {
  if (!ctx || crowd) return;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); crowd = ctx.createGain();
  s.buffer = buf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = 0.5; crowd.gain.value = 0.035;
  s.connect(f).connect(crowd).connect(out); s.start();
}
function swell(v, up, down) {
  if (!crowd) return; const t = ctx.currentTime, g = crowd.gain;
  g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.01, g.value), t); g.linearRampToValueAtTime(v, t + up); g.exponentialRampToValueAtTime(0.035, t + up + down);
}
function env(t, v, dur) { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); g.connect(out); return g; }
function tone(f0, f1, dur, vol, at = 0, type = 'triangle') {
  if (ctx?.state !== 'running') return; const t = ctx.currentTime + at, o = ctx.createOscillator();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); o.connect(env(t, vol, dur)); o.start(t); o.stop(t + dur + 0.02);
}
function hiss(f, dur, vol, at = 0) {
  if (ctx?.state !== 'running') return; const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter();
  s.buffer = buf; b.type = 'bandpass'; b.frequency.value = f; s.connect(b).connect(env(t, vol, dur)); s.start(t); s.stop(t + dur + 0.02);
}
const whistle = (at, d) => { tone(2300, 2250, d, 0.14, at, 'square'); tone(2420, 2380, d, 0.1, at, 'square'); };
export const sfx = {
  tap() { tone(520, 640, 0.07, 0.25); },
  tick() { tone(1100, 1100, 0.04, 0.12, 0, 'square'); },
  right() { tone(660, 660, 0.12, 0.3); tone(990, 990, 0.22, 0.3, 0.11); },
  wrong() { tone(240, 170, 0.35, 0.3, 0, 'sawtooth'); },
  whistle() { whistle(0, 0.35); },
  end() { whistle(0, 0.2); whistle(0.28, 0.2); whistle(0.56, 0.7); },
  kick() { tone(170, 45, 0.16, 0.9, 0, 'sine'); hiss(1500, 0.06, 0.6); },
  gol() { hiss(3800, 0.25, 0.4); swell(0.5, 0.15, 2.4); },
  atajada() { tone(130, 70, 0.12, 0.6, 0, 'sine'); swell(0.14, 0.2, 1.2); },
  palo() { tone(880, 860, 0.5, 0.4); tone(1320, 1300, 0.35, 0.2); swell(0.2, 0.15, 1.2); },
  fuera() { swell(0.13, 0.25, 1.1); },
};
