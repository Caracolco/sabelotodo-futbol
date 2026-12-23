// Reglas del partido, sin nada de dibujo ni de red. Fases:
// lobby > question > reveal > (aim > flight > result) por jugador > ... > final
import { REGLAS } from './config.js';
import { PREGUNTAS } from './preguntas.js';

const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const clampAim = (a) => ({ x: Math.max(-1.4, Math.min(1.4, a.x)), y: Math.max(0.05, Math.min(1.5, a.y)) });

/** Decide el tiro. x: -1..1 entre palos; y: 0..1 del piso al travesaño. */
export function resolveShot({ x, y }, knew, rnd = Math.random) {
  const side = (v) => (v < -0.3 ? -1 : v > 0.3 ? 1 : 0), zone = side(x);
  // El que sabe engaña al arquero: solo falla si le pega al palo o la bota. El que no, casi siempre es leído.
  const reads = knew ? false : rnd() < 0.85;
  const others = [-1, 0, 1].filter((z) => z !== zone);
  const dive = reads ? zone : others[Math.floor(rnd() * 2)];
  const reach = { x: 0.84, y: 0.86 };
  let res;
  if (Math.abs(x) > 1.03 || y > 1.05) res = 'fuera';
  else if (Math.abs(x) > 0.965 || y > 0.965) res = 'palo';
  else if (dive === zone && y <= reach.y && Math.abs(x) <= (zone ? reach.x : 1)) res = 'atajada';
  else res = 'gol';
  return { res, dive, angulo: res === 'gol' && Math.abs(x) > 0.66 && y > 0.6 };
}

export class Match {
  constructor(emit) { this.emit = emit; this.phase = 'lobby'; this.round = 0; this.players = []; this.used = new Set(); }
  start(players) {
    this.players = players; this.round = 0;
    players.forEach((p) => Object.assign(p, { score: 0, goals: 0, right: 0, streak: 0, shots: [], answer: null }));
    this.nextRound();
  }
  set(phase, time) { this.phase = phase; this.time = this.total = time; this.emit(phase); }
  nextRound() {
    if (this.round >= REGLAS.rondas) return this.set('final', Infinity);
    const n = REGLAS.niveles[this.round++];
    let pool = PREGUNTAS.filter((p) => p.n === n && !this.used.has(p));
    if (!pool.length) { PREGUNTAS.forEach((p) => p.n === n && this.used.delete(p)); pool = PREGUNTAS.filter((p) => p.n === n); }
    const p = pool[Math.floor(Math.random() * pool.length)]; this.used.add(p);
    const o = shuffle(p.o);
    this.q = { q: p.q, o, ok: o.indexOf(p.o[0]), d: p.d };
    this.players.forEach((x) => { x.answer = null; x.gain = 0; });
    this.set('question', REGLAS.segundosPregunta);
  }
  answer(p, i) {
    if (this.phase !== 'question' || p.answer !== null || !(i >= 0 && i < 4)) return;
    p.answer = i; p.left = this.time / this.total;
    this.emit('answered', p);
    if (this.players.every((x) => x.answer !== null || !x.on)) this.reveal();
  }
  reveal() {
    const P = REGLAS.puntos;
    for (const p of this.players) {
      p.knew = p.answer === this.q.ok;
      if (p.knew) { p.right++; p.gain = P.acierto + Math.round(P.rapidez * p.left); p.score += p.gain; }
    }
    this.turn = -1; this.set('reveal', 3.2);
  }
  nextTurn() {
    do this.turn++; while (this.turn < this.players.length && !this.players[this.turn].on);
    if (this.turn >= this.players.length) return this.nextRound();
    this.shooter = this.players[this.turn]; this.aim = null; this.held = 0;
    this.set('aim', REGLAS.segundosTiro);
  }
  setAim(p, a) { if (this.phase === 'aim' && p === this.shooter) { if (!this.aim) this.held = 0; this.aim = clampAim(a); } }
  /** La mira tiembla más mientras más esperes, y más si fallaste la pregunta. */
  get target() {
    const a = this.aim || { x: 0, y: 0.35 }, k = (this.shooter?.knew ? 0.05 : 0.09) + Math.min(0.14, this.held * 0.03), t = this.held;
    return { x: a.x + Math.sin(t * 3.1) * k, y: Math.max(0.05, a.y + Math.sin(t * 4.3 + 1) * k * 0.8) };
  }
  kick(p, a) {
    if (this.phase !== 'aim' || p !== this.shooter) return;
    if (a) this.setAim(p, a);
    const P = REGLAS.puntos, at = this.target;
    this.shot = { at, ...resolveShot(at, p.knew) };
    p.shots.push(this.shot.res === 'gol' ? 'gol' : 'no');
    let g = 0; const why = [];
    if (this.shot.res === 'gol') {
      p.goals++; g += P.gol;
      if (this.shot.angulo) { g += P.angulo; why.push('al ángulo'); }
    }
    p.streak = this.shot.res === 'gol' && p.knew ? p.streak + 1 : 0;
    if (p.streak > 1) { g += P.racha * (p.streak - 1); why.push(`racha de ${p.streak}`); }
    this.shot.gain = g; this.shot.why = why; p.score += g;
    this.set('flight', REGLAS.carrera + REGLAS.vuelo);
  }
  update(dt) {
    if (this.phase === 'lobby' || this.phase === 'final') return;
    this.time -= dt; if (this.phase === 'aim' && this.aim) this.held += dt;
    if (this.phase === 'aim' && !this.shooter.on) return this.nextTurn();
    if (this.time > 0) return;
    if (this.phase === 'question') this.reveal();
    else if (this.phase === 'reveal' || this.phase === 'result') this.nextTurn();
    else if (this.phase === 'aim') this.kick(this.shooter);
    else if (this.phase === 'flight') this.set('result', 2.1);
  }
}
export const titulo = (s) => REGLAS.titulos.find(([min]) => s >= min)[1];
