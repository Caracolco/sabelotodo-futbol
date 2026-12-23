// Dibujo de la cancha en canvas. Colores planos de afiche; todo se mide en "g", el ancho del arco.
import { VALLAS, REGLAS } from './config.js';
import { TEAMS } from './teams.js';
const RUN = REGLAS.carrera, FLY = REGLAS.vuelo;
const C = { sky: '#ffd400', skyLow: '#ffb800', ink: '#10203a', grass: '#0c8a43', grass2: '#0a7c3b', line: '#ffffff', red: '#e8274b', blue: '#1f4fd8', skin: '#a8663f' };
const FANS = ['#1f4fd8', '#e8274b', '#ffffff', '#10203a', '#ff9d00', '#ffe777'];
const ease = (t) => 1 - Math.pow(1 - t, 3), lerp = (a, b, t) => a + (b - a) * t;

export class Scene {
  constructor(cv) { this.cv = cv; this.g = cv.getContext('2d'); this.t = 0; this.conf = []; this.cheer = 0; this.shot = null; }
  resize(w, h) {
    const d = Math.min(2, devicePixelRatio || 1);
    this.w = w; this.h = h; this.cv.width = w * d; this.cv.height = h * d; this.g.setTransform(d, 0, 0, d, 0, 0);
    const tall = h > w;
    this.gw = Math.min(w * 0.84, h * (tall ? 0.6 : 0.86)); this.gh = this.gw * 0.36;
    this.gy = h * (tall ? 0.4 : 0.5); // línea de gol
    this.cx = w / 2; this.spot = { x: w / 2, y: h * (tall ? 0.8 : 0.86), r: this.gw * 0.052 };
    this.paintBack(d);
  }
  at(x, y) { return { x: this.cx + (x * this.gw) / 2, y: this.gy - y * this.gh }; }
  paintBack(d) {
    const c = (this.back = document.createElement('canvas')), { w, h, gw, gy } = this; c.width = w * d; c.height = h * d;
    const g = c.getContext('2d'); g.scale(d, d);
    g.fillStyle = C.sky; g.fillRect(0, 0, w, gy);
    // tribuna: hinchas como puntos de color por filas
    const vall = this.gh * 0.24, bottom = gy - vall - this.gh * 0.04, r = Math.max(4, gw * 0.017), top = Math.max(0, bottom - this.gh * 1.75);
    g.fillStyle = C.ink; g.fillRect(0, top, w, gy - top);
    let seed = 9; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    this.fans = [];
    for (let y = bottom - r, row = 0; y > top + r; y -= r * 2.15, row++) for (let x = (row % 2) * r * 1.2; x < w + r; x += r * 2.4) {
      if (rnd() < 0.08) continue;
      this.fans.push({ x, y, r, c: FANS[Math.floor(rnd() * FANS.length)], s: ['#6b3f28', '#a8663f', '#d99a6c'][Math.floor(rnd() * 3)], p: rnd() * 6.28 });
    }
    // césped con franjas de corte
    const vy = gy - this.gh * 1.5; // punto de fuga
    g.fillStyle = C.grass; g.fillRect(0, gy - this.gh * 0.04, w, h);
    g.save(); g.beginPath(); g.rect(0, gy - this.gh * 0.04, w, h); g.clip(); g.fillStyle = C.grass2;
    for (let i = -9; i < 9; i += 2) { const k = (h - vy) / (gy - vy), a = this.cx + i * gw * 0.2, b = a + gw * 0.2; g.beginPath(); g.moveTo(a, gy); g.lineTo(b, gy); g.lineTo(this.cx + (b - this.cx) * k, h); g.lineTo(this.cx + (a - this.cx) * k, h); g.fill(); }
    g.restore();
    // vallas
    const vy0 = gy - vall - this.gh * 0.04, vw = Math.max(gw * 0.62, 200); g.font = `${vall * 0.56}px Bowlby, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = -Math.ceil(w / vw); i <= Math.ceil(w / vw); i++) { const x = this.cx + i * vw - vw / 2, k = Math.abs(i) % 2; g.fillStyle = k ? C.red : C.blue; g.fillRect(x, vy0, vw + 1, vall); g.fillStyle = '#fff'; g.fillText(VALLAS[Math.abs(i) % VALLAS.length], x + vw / 2, vy0 + vall * 0.54, vw * 0.9); }
    // líneas
    g.strokeStyle = g.fillStyle = C.line; g.lineWidth = Math.max(2, gw * 0.008);
    g.beginPath(); g.moveTo(0, gy); g.lineTo(w, gy); g.stroke();
    const y6 = lerp(gy, this.spot.y, 0.42); g.beginPath(); g.moveTo(this.cx - gw * 0.72, gy); g.lineTo(this.cx - gw * 0.95, y6); g.lineTo(this.cx + gw * 0.95, y6); g.lineTo(this.cx + gw * 0.72, gy); g.stroke();
    g.beginPath(); g.ellipse(this.spot.x, this.spot.y + this.spot.r * 0.9, this.spot.r * 0.75, this.spot.r * 0.24, 0, 0, 7); g.fill();
  }
  kick(shot) { this.shot = { ...shot, t: -RUN }; }
  reset() { this.shot = null; }
  celebrate() {
    this.cheer = 1;
    for (let i = 0; i < 90; i++) this.conf.push({ x: Math.random() * this.w, y: -20 - Math.random() * this.h * 0.4, v: 160 + Math.random() * 200, s: 5 + Math.random() * 7, a: Math.random() * 6, c: FANS[Math.floor(Math.random() * 6)] });
  }
  update(dt) {
    this.t += dt; this.cheer = Math.max(0, this.cheer - dt * 0.45);
    if (this.shot) this.shot.t += dt;
    this.conf = this.conf.filter((c) => { c.y += c.v * dt; c.a += dt * 6; return c.y < this.h + 20; });
  }
  /** aim: punto al que apunta, o null. color: del jugador en turno */
  draw(aim, color, team) {
    const { g, w, h, gh, gw } = this; g.drawImage(this.back, 0, 0, w, h);
    const amp = 0.12 + this.cheer * 1.1;
    for (const f of this.fans) { const y = f.y - Math.abs(Math.sin(this.t * (3 + this.cheer * 6) + f.p)) * f.r * amp; g.fillStyle = f.c; g.fillRect(f.x - f.r * 0.95, y, f.r * 1.9, f.r * 1.5); g.fillStyle = f.s; g.beginPath(); g.arc(f.x, y - f.r * 0.3, f.r * 0.72, 0, 7); g.fill(); }
    // La tribuna se oscurece para que arquero, arco y letreros manden.
    if (this.fans.length) { const ys = this.fans.map((f) => f.y), top = Math.min(...ys) - this.fans[0].r * 2; g.fillStyle = 'rgba(16,32,58,.42)'; g.fillRect(0, top, w, Math.max(...ys) + this.fans[0].r * 1.6 - top); }
    const s = this.shot, T = FLY, p = s ? Math.max(0, Math.min(1, s.t / T)) : 0, after = s ? Math.max(0, s.t - T) : 0;
    this.net(s && s.res === 'gol' ? s : null, after);
    const inFront = !s || p < 1 || s.res !== 'gol';
    if (!inFront) this.ball(p, after);
    this.posts(s?.res === 'palo' && after < 0.4 ? Math.sin(after * 60) * 2 * (1 - after / 0.4) : 0);
    this.keeper(p, after);
    if (aim) this.reticle(aim, color);
    if (inFront) this.ball(p, after);
    this.kicker(TEAMS[team] || TEAMS.colombia);
    for (const c of this.conf) { g.save(); g.translate(c.x, c.y); g.rotate(c.a); g.fillStyle = c.c; g.fillRect(-c.s / 2, -c.s / 4, c.s, c.s / 2 + 1); g.restore(); }
  }
  net(s, after) {
    const { g } = this, hit = s ? this.at(s.at.x, s.at.y) : null, push = s ? Math.sin(Math.min(1, after / 0.35) * Math.PI) * this.gh * 0.12 + Math.min(1, after / 0.35) * this.gh * 0.03 : 0;
    const L = this.at(-1, 0), R = this.at(1, 1), d = this.gh * 0.09;
    const pt = (u, v) => { let x = lerp(L.x + d, R.x - d, u), y = lerp(R.y + d * 0.7, L.y - d * 0.5, v); if (hit) { const q = Math.exp(-((x - hit.x) ** 2 + (y - hit.y) ** 2) / (this.gh * 0.3) ** 2); y -= push * q; x += (hit.x - x) * 0.25 * q; } return [x, y]; };
    g.fillStyle = 'rgba(16,32,58,.35)'; g.fillRect(L.x, R.y, R.x - L.x, L.y - R.y);
    g.strokeStyle = 'rgba(255,255,255,.62)'; g.lineWidth = 1; g.beginPath();
    for (let i = 0; i <= 26; i++) for (let j = 0; j <= 10; j++) { const [x, y] = pt(i / 26, j / 10); j ? g.lineTo(x, y) : g.moveTo(x, y); }
    for (let j = 0; j <= 10; j++) for (let i = 0; i <= 26; i++) { const [x, y] = pt(i / 26, j / 10); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    [[0, 0, L.x, R.y], [1, 0, R.x, R.y], [0, 1, L.x, L.y], [1, 1, R.x, L.y]].forEach(([u, v, x, y]) => { g.moveTo(x, y); g.lineTo(...pt(u, v)); }); g.stroke();
  }
  posts(shake) {
    const { g } = this, a = this.at(-1, 0), b = this.at(1, 1), lw = Math.max(5, this.gw * 0.02);
    g.lineJoin = 'miter'; for (const [c, k] of [[C.ink, 1.5], ['#fff', 1]]) { g.strokeStyle = c; g.lineWidth = lw * k; g.beginPath(); g.moveTo(a.x - lw / 2 + shake, a.y); g.lineTo(a.x - lw / 2 + shake, b.y - lw / 2); g.lineTo(b.x + lw / 2 + shake, b.y - lw / 2); g.lineTo(b.x + lw / 2 + shake, a.y); g.stroke(); }
  }
  keeper(p, after) {
    const { g, gh, shot: s } = this, H = gh * 0.7, k = s ? ease(Math.max(0, Math.min(1, (p - 0.22) / 0.78))) : 0, d = s ? s.dive : 0;
    const land = Math.min(1, after / 0.45), bounce = s ? 0 : Math.abs(Math.sin(this.t * 4)) * gh * 0.03;
    const saved = s?.res === 'atajada', reachY = s ? Math.min(0.75, Math.max(0.12, saved ? s.at.y : 0.45)) : 0;
    let x = this.cx + (s ? 0 : Math.sin(this.t * 1.7) * this.gw * 0.03), y = this.gy - bounce, rot = 0;
    if (d) { const hands = this.gw * 0.5 * (saved ? Math.min(0.8, Math.abs(s.at.x)) : 0.72); x += d * k * Math.max(0, hands - H * 0.98); rot = d * k * (1.32 - reachY * 0.55) + d * land * 0.2; y -= Math.sin(k * Math.PI * 0.5) * gh * reachY * 0.42 * (1 - land); }
    g.fillStyle = 'rgba(16,32,58,.28)'; g.beginPath(); g.ellipse(x + d * k * H * 0.5, this.gy + 2, H * (0.26 + k * Math.abs(d) * 0.3), H * 0.05, 0, 0, 7); g.fill();
    g.save(); g.translate(x, y); g.rotate(rot); g.lineCap = 'round'; g.lineJoin = 'round';
    const limb = (pts, lw, c) => { g.strokeStyle = c; g.lineWidth = H * lw; g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a * H, -b * H) : g.moveTo(a * H, -b * H))); g.stroke(); };
    const up = d ? k : s ? k * 0.8 : 0, L = s ? 0.12 : 0.2;
    limb([[-0.08, 0.45], [-L, 0.24], [-L * 0.95, 0.05]], 0.1, C.skin); limb([[0.08, 0.45], [L + up * 0.05, 0.24], [L * 0.95, 0.05 + up * 0.08]], 0.1, C.skin);
    limb([[-L * 0.98, 0.17], [-L * 0.95, 0.06]], 0.11, C.ink); limb([[L * 0.98, 0.17], [L * 0.95, 0.06 + up * 0.08]], 0.11, C.ink);
    limb([[-0.07, 0.48], [-0.11, 0.37]], 0.16, C.ink); limb([[0.07, 0.48], [0.11, 0.37]], 0.16, C.ink);
    const arm = (m) => { const e = [m * lerp(0.3, 0.17, up), lerp(0.6, 0.98, up)], hnd = [m * lerp(0.36, 0.1, up), lerp(0.76, 1.22, up)]; limb([[m * 0.13, 0.76], e, hnd], 0.1, C.red); g.fillStyle = '#fff'; g.strokeStyle = C.ink; g.lineWidth = H * 0.02; g.beginPath(); g.arc(hnd[0] * H, -hnd[1] * H, H * 0.075, 0, 7); g.fill(); g.stroke(); };
    limb([[-0.07, 0.55], [-0.08, 0.76], [0.08, 0.76], [0.07, 0.55], [-0.05, 0.6]], 0.17, C.red);
    g.fillStyle = '#fff'; g.font = `${H * 0.17}px Bowlby, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1', 0, -H * 0.65);
    g.fillStyle = C.skin; g.fillRect(-H * 0.045, -H * 0.92, H * 0.09, H * 0.1); g.beginPath(); g.arc(0, -H * 0.99, H * 0.115, 0, 7); g.fill();
    g.fillStyle = C.ink; g.beginPath(); g.arc(0, -H * 1.02, H * 0.122, Math.PI * 1.02, Math.PI * 1.98); g.fill();
    g.beginPath(); g.arc(-H * 0.042, -H * 0.975, H * 0.016, 0, 7); g.arc(H * 0.042, -H * 0.975, H * 0.016, 0, 7); g.fill();
    g.strokeStyle = C.ink; g.lineWidth = H * 0.016; g.beginPath(); if (saved && after > 0) g.arc(0, -H * 0.95, H * 0.035, 0.2, 2.9); else { g.moveTo(-H * 0.03, -H * 0.93); g.lineTo(H * 0.03, -H * 0.93); } g.stroke();
    arm(-1); arm(1); g.restore();
  }
  /** Pateador de espaldas: espera, toma carrera y remata. */
  kicker(t) {
    const { g, spot, shot: s } = this, H = Math.min(this.h * 0.3, this.gw * 0.52), L = (a, b, k) => lerp(a, b, Math.max(0, Math.min(1, k)));
    const run = s ? (s.t + RUN) / RUN : 0, swing = s ? L(0, 1, (s.t + 0.13) / 0.13) : 0, follow = s ? L(0, 1, s.t / 0.3) : 0;
    const win = s && s.t > FLY && s.res === 'gol', sad = s && s.t > FLY + 0.15 && !win;
    const x0 = spot.x - this.gw * 0.27, y0 = Math.min(this.h - 4, spot.y + this.gh * 0.42), x1 = spot.x - H * 0.19, y1 = spot.y + spot.r * 1.2;
    const x = L(x0, x1, run), hop = win ? Math.abs(Math.sin((s.t - FLY) * 7)) * H * 0.12 : 0, y = L(y0, y1, run) - (run > 0 && run < 1 ? Math.abs(Math.sin(run * 9)) * H * 0.035 : 0) - hop, z = L(1.06, 0.98, run), st = run > 0 && run < 0.8 ? Math.sin(run * 15) : 0;
    g.fillStyle = 'rgba(16,32,58,.3)'; g.beginPath(); g.ellipse(x, y + hop, H * 0.2, H * 0.035, 0, 0, 7); g.fill();
    g.save(); g.translate(x, y); g.scale(z, z); g.rotate((swing - follow * 0.6) * -0.12 + (run > 0 && run < 1 ? 0.05 : 0)); g.lineCap = g.lineJoin = 'round';
    const path = (pts) => { g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a * H, -b * H) : g.moveTo(a * H, -b * H))); };
    const limb = (pts, w, c) => { for (const [col, k] of [[C.ink, w + 0.024], [c, w]]) { path(pts); g.strokeStyle = col; g.lineWidth = k * H; g.stroke(); } };
    const br = Math.sin(this.t * 2.2) * 0.006, leg = (m, foot, knee) => { limb([[m * 0.06, 0.47], knee, foot], 0.085, C.skin); const mid = [(knee[0] + foot[0]) / 2, (knee[1] + foot[1]) / 2]; limb([mid, foot], 0.09, t.m); limb([[foot[0] - 0.012 * m, foot[1] - 0.02], [foot[0] + 0.03 * m, foot[1] - 0.02]], 0.06, C.ink); };
    leg(-1, [-0.085, 0.045 + Math.max(0, st) * 0.14], [-0.085, 0.27 + Math.max(0, st) * 0.05]);
    const back = L(0, 1, (run - 0.72) / 0.2) * (1 - swing), kf = [L(0.085, 0.19, back) + swing * 0.1 * (1 - follow) + follow * 0.02, 0.045 + Math.max(0, -st) * 0.14 + back * 0.2 + swing * 0.06 + follow * (sad || win ? 0 : 0.14)];
    if (sad || win) { kf[0] = 0.085; kf[1] = 0.045; } leg(1, kf, [L(0.085, 0.13, back + swing * 0.5), 0.27 + back * 0.05 + (sad || win ? 0 : swing * 0.05)]);
    limb([[-0.06, 0.5], [-0.085, 0.36]], 0.14, t.s); limb([[0.06, 0.5], [L(0.085, 0.115, back + swing * 0.5), 0.36]], 0.14, t.s);
    const arm = (m) => { let e = [m * 0.215, 0.62], q = [m * 0.225, 0.47 + br]; if (run > 0 && run < 1) { e = [m * 0.23, 0.65]; q = [m * 0.26, 0.54 + st * m * 0.07]; } if (swing && !win && !sad) { e = [m * 0.26, 0.72]; q = [m * 0.36, m < 0 ? 0.82 : 0.6]; } if (win) { e = [m * 0.24, 0.9]; q = [m * 0.2, 1.07]; } if (sad) { e = [m * 0.24, 0.86]; q = [m * 0.09, 0.97]; } limb([[m * 0.135, 0.775], e, q], 0.07, C.skin); limb([[m * 0.135, 0.775], [m * 0.135 + (e[0] - m * 0.135) * 0.62, 0.775 + (e[1] - 0.775) * 0.62]], 0.1, t.c); return q; };
    if (!sad) { arm(-1); arm(1); }
    const torso = [[-0.13, 0.8], [-0.045, 0.835], [0.045, 0.835], [0.13, 0.8], [0.125, 0.5], [-0.125, 0.5]];
    path(torso); g.closePath(); g.strokeStyle = C.ink; g.lineWidth = H * 0.05; g.stroke(); g.fillStyle = t.c; g.fill(); g.strokeStyle = t.c; g.lineWidth = H * 0.026; g.stroke();
    if (t.rayas) { g.fillStyle = t.c2; g.fillRect(-H * 0.105, -H * 0.815, H * 0.06, H * 0.32); g.fillRect(H * 0.045, -H * 0.815, H * 0.06, H * 0.32); }
    g.font = `${H * 0.155}px Bowlby, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const nc = t.rayas ? C.ink : t.c2; if (t.rayas) { g.strokeStyle = '#fff'; g.lineWidth = H * 0.03; g.strokeText('10', 0, -H * 0.65); } g.fillStyle = nc; g.fillText('10', 0, -H * 0.65);
    g.fillStyle = C.skin; g.fillRect(-H * 0.035, -H * 0.88, H * 0.07, H * 0.06);
    g.beginPath(); g.arc(-H * 0.083, -H * 0.925, H * 0.02, 0, 7); g.arc(H * 0.083, -H * 0.925, H * 0.02, 0, 7); g.fill();
    g.fillStyle = C.ink; g.beginPath(); g.ellipse(0, -H * 0.94, H * 0.082, H * 0.092, 0, 0, 7); g.fill(); g.fillStyle = C.skin; g.fillRect(-H * 0.045, -H * 0.872, H * 0.09, H * 0.02);
    if (sad) { arm(-1); arm(1); }
    g.restore();
  }
  ball(p, after) {
    const { g, spot, shot: s } = this; let x = spot.x, y = spot.y, r = spot.r, spin = 0, ground = spot.y + r * 0.9;
    if (s) {
      const T = this.at(s.at.x, s.at.y), e = p; spin = (s.t < FLY ? Math.max(0, s.t) : FLY + after * 0.3) * 16;
      x = lerp(spot.x, T.x, e); y = lerp(spot.y, T.y, e) - Math.sin(e * Math.PI) * this.gh * 0.16; r = lerp(spot.r, this.gw * 0.026, ease(e)); ground = lerp(ground, this.gy, e);
      if (after > 0) {
        const fall = (y0, t) => { const G = this.gh * 5, floor = this.gy - r * 0.6, y1 = y0 + 0.5 * G * t * t; if (y1 < floor) return y1; const t0 = Math.sqrt((2 * (floor - y0)) / G), u = t - t0, v = G * t0 * 0.45; return Math.min(floor, floor - v * u + 0.5 * G * u * u); };
        if (s.res === 'gol') y = fall(T.y, after);
        else if (s.res === 'fuera') { r = Math.max(2, r * (1 - after * 0.7)); x += (T.x - spot.x) * after * 0.5; y = T.y - after * this.gh * 0.5; if (after > 0.9) return; }
        else { const dir = Math.sign(s.at.x) || 1, m = s.res === 'palo' ? -0.35 : 0.42; x += dir * m * this.gw * Math.min(after, 1.1); y = fall(T.y, after) + Math.min(1, after) * this.gh * 0.5; r *= 1 + Math.min(1, after) * 0.6; ground = this.gy + Math.min(1, after) * this.gh * 0.5; }
      }
    }
    g.fillStyle = 'rgba(16,32,58,.3)'; if (s?.res !== 'fuera' || p < 1) { g.beginPath(); g.ellipse(x, ground, r * 0.95, r * 0.26, 0, 0, 7); g.fill(); }
    g.save(); g.translate(x, y); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.save(); g.clip(); g.rotate(spin); g.fillStyle = C.ink; g.strokeStyle = C.ink; g.lineWidth = r * 0.09;
    const pent = (cx, cy, q, a0) => { g.beginPath(); for (let i = 0; i < 5; i++) { const a = a0 + (i * Math.PI * 2) / 5; g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.closePath(); g.fill(); };
    pent(0, 0, r * 0.38, -Math.PI / 2);
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * Math.PI * 2) / 5; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.38, Math.sin(a) * r * 0.38); g.lineTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72); g.stroke(); pent(Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98, r * 0.32, a + Math.PI); }
    g.restore(); g.strokeStyle = C.ink; g.lineWidth = Math.max(1.5, r * 0.09); g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.restore();
  }
  reticle(a, color) {
    const { g, spot } = this, T = this.at(a.x, a.y), r = this.gw * 0.045;
    g.fillStyle = '#fff'; for (let i = 1; i < 9; i++) { const t = i / 9; g.beginPath(); g.arc(lerp(spot.x, T.x, t), lerp(spot.y, T.y, t) - Math.sin(t * Math.PI) * this.gh * 0.16, lerp(6, 3, t), 0, 7); g.fill(); }
    for (const [c, k] of [[C.ink, 9], ['#fff', 5]]) { g.strokeStyle = c; g.lineWidth = k; g.beginPath(); g.arc(T.x, T.y, r, 0, 7); g.moveTo(T.x - r * 1.5, T.y); g.lineTo(T.x - r * 0.6, T.y); g.moveTo(T.x + r * 0.6, T.y); g.lineTo(T.x + r * 1.5, T.y); g.moveTo(T.x, T.y - r * 1.5); g.lineTo(T.x, T.y - r * 0.6); g.moveTo(T.x, T.y + r * 0.6); g.lineTo(T.x, T.y + r * 1.5); g.stroke(); }
    g.fillStyle = color || C.red; g.beginPath(); g.arc(T.x, T.y, r * 0.3, 0, 7); g.fill();
  }
}
