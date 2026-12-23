import { Match, titulo } from './match.js';
import { Scene } from './scene.js';
import { swipe } from './swipe.js';
import { createHost, randomId } from './net.js';
import { MAX_PLAYERS, REGLAS } from './config.js';
import { TEAMS, picker } from './teams.js';
import * as audio from './audio.js';

const $ = (id) => document.getElementById(id), body = document.body, { sfx } = audio;
const COLORS = ['#1f4fd8', '#ff5a78', '#2fd673', '#ff9d00'];
const people = new Map(); // celulares conectados
const scene = new Scene($('field'));
const local = { id: 'local', name: 'Tú', color: COLORS[0], team: 'colombia', on: true, score: 0, shots: [] };
const live = () => !['lobby', 'final'].includes(match.phase);
const isLocal = () => match.players[0] === local;
const store = {
  get() { try { const a = JSON.parse(localStorage.getItem('sabelotodo-puntajes')); return Array.isArray(a) ? a.filter((r) => r && typeof r.n === 'string' && Number.isFinite(r.s)) : []; } catch { return []; } },
  add(rows) { const all = [...this.get(), ...rows].sort((a, b) => b.s - a.s).slice(0, 10); try { localStorage.setItem('sabelotodo-puntajes', JSON.stringify(all)); } catch {} return all; },
};
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

/* ---------- partido ---------- */
const SHOUT = { gol: '¡Gol!', atajada: '¡Atajada!', palo: '¡Al palo!', fuera: '¡Afuera!' };
const match = new Match((ev) => {
  if (ev === 'question') { scene.reset(); $('shout').hidden = true; showQuiz(); }
  if (ev === 'answered') { sfx.tap(); if (isLocal()) mark(); }
  if (ev === 'reveal') { mark(true); (match.players.some((p) => p.knew) ? sfx.right : sfx.wrong)(); }
  if (ev === 'aim') { $('quiz').hidden = true; $('shout').hidden = true; scene.reset(); sfx.whistle(); }
  if (ev === 'flight') { scene.kick(match.shot); setTimeout(sfx.kick, REGLAS.carrera * 1000); }
  if (ev === 'result') {
    const s = match.shot; sfx[s.res](); if (s.res === 'gol') scene.celebrate();
    const b = $('shout'); b.children[0].textContent = SHOUT[s.res]; b.children[1].textContent = s.gain ? `+${s.gain}${s.why.length ? `, ${s.why.join(' y ')}` : ''}` : '';
    b.hidden = false; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
  }
  if (ev === 'final') { sfx.end(); showFinal(); }
  refresh();
});
function begin() {
  audio.unlock(); audio.ambience();
  for (const [id, p] of people) if (!p.on) people.delete(id);
  const list = [...people.values()].filter((p) => p.name);
  $('final').hidden = true;
  match.start(list.length ? list : [local]);
}
function showQuiz() {
  $('quiz').hidden = false; $('q').textContent = match.q.q; $('fact').textContent = '';
  $('opts').replaceChildren(...match.q.o.map((t, i) => {
    const b = el('button', 'opt'); b.type = 'button'; b.append(el('b', '', 'ABCD'[i]), t); b.disabled = !isLocal();
    b.onclick = () => match.answer(local, i); return b;
  }));
}
function mark(reveal) {
  [...$('opts').children].forEach((b, i) => {
    b.disabled = true;
    if (!reveal) return b.classList.toggle('pick', local.answer === i);
    b.className = `opt${i === match.q.ok ? ' ok' : isLocal() && local.answer === i ? ' bad' : ''}`;
  });
  if (reveal) $('fact').textContent = match.q.d;
}
function refresh() {
  body.dataset.phase = match.phase;
  const show = match.phase === 'lobby' ? [] : match.players;
  $('board').replaceChildren(...show.map((p) => {
    const turn = ['aim', 'flight', 'result'].includes(match.phase) && match.shooter === p && show.length > 1;
    const e = el('div', `pl${turn ? ' turn' : ''}${p.on ? '' : ' off'}`); e.style.setProperty('--c', p.color);
    const d = el('span', 'dots'); d.setAttribute('role', 'img'); d.setAttribute('aria-label', `${p.goals} goles`);
    for (let i = 0; i < REGLAS.rondas; i++) d.append(el('i', p.shots[i] || ''));
    const done = match.phase === 'question' && p.answer !== null && show.length > 1;
    e.append(el('span', '', p.name), el('span', '', `${p.score}`), done ? el('span', '', 'respondió') : d); return e;
  }));
  const h = $('hint'), p = match.shooter; h.hidden = match.phase !== 'aim';
  if (!h.hidden) h.textContent = isLocal() ? `${p.knew ? '¡Bien! Engañaste al arquero.' : 'El arquero te lee: busca el ángulo.'} Arrastra desde el balón y suelta.` : `Patea ${p.name}`;
  updateNet(); people.forEach(tell);
}

/* ---------- final y puntajes ---------- */
function drawTable(rows, mine = []) {
  $('table').replaceChildren(...rows.map((r, i) => { const li = el('li', mine.includes(r) ? 'me' : ''); li.append(el('span', '', i + 1), el('span', '', r.n), el('span', '', r.s)); return li; }));
  $('table').hidden = !rows.length;
}
function showFinal() {
  const top = [...match.players].sort((a, b) => b.score - a.score || b.goals - a.goals);
  $('quiz').hidden = $('shout').hidden = true; $('final').hidden = false; $('final').scrollTop = 0;
  $('again').textContent = 'Revancha'; $('share').hidden = false;
  if (isLocal()) {
    $('ftitle').textContent = titulo(local.score);
    $('fsub').textContent = `${local.score} puntos, ${local.goals} de ${REGLAS.rondas} goles y ${local.right} de ${REGLAS.rondas} respuestas`;
    $('fname').hidden = false; try { $('name').value = localStorage.getItem('sabelotodo-nombre') || ''; } catch {}
    drawTable(store.get());
  } else {
    const tie = top[1] && top[1].score === top[0].score && top[1].goals === top[0].goals;
    $('ftitle').textContent = tie ? '¡Empate!' : top.length > 1 ? `Gana ${top[0].name}` : titulo(top[0].score);
    $('fsub').textContent = top.map((p) => `${p.name}: ${p.score}`).join(' · '); $('fname').hidden = true;
    const mine = match.players.map((p) => ({ n: p.name, s: p.score })); drawTable(store.add(mine), mine);
  }
}
$('fname').onsubmit = (e) => {
  e.preventDefault(); const n = $('name').value.trim(); if (!n) return;
  try { localStorage.setItem('sabelotodo-nombre', n); } catch {}
  const me = { n, s: local.score }; drawTable(store.add([me]), [me]); $('fname').hidden = true;
};
$('play').onclick = begin;
$('again').onclick = begin;
$('ranking').onclick = () => {
  const rows = store.get(); $('final').hidden = false; $('fname').hidden = true; $('share').hidden = true; $('again').textContent = 'Jugar';
  $('ftitle').textContent = 'Puntajes'; $('fsub').textContent = rows.length ? 'Los 10 mejores en este equipo' : 'Todavía no hay puntajes. Estrena la tabla.'; drawTable(rows);
};
$('share').onclick = async () => {
  const best = Math.max(...match.players.map((p) => p.score));
  const text = `Hice ${best} puntos en El Sabelotodo del Fútbol. ¿Me ganas?`, url = location.href.split('#')[0];
  try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); $('share').textContent = 'Copiado'; setTimeout(() => { $('share').textContent = 'Compartir puntaje'; }, 1500); } } catch {}
};
try { const t = localStorage.getItem('sabelotodo-seleccion'); if (Object.hasOwn(TEAMS, t)) local.team = t; } catch {}
picker($('teams'), local.team, (t) => { local.team = t; try { localStorage.setItem('sabelotodo-seleccion', t); } catch {} });
let muted = false;
$('mute').onclick = () => { muted = !muted; audio.unlock(); audio.setMuted(muted); $('mute').textContent = muted ? 'Activar sonido' : 'Silenciar'; $('mute').setAttribute('aria-pressed', muted); };

/* ---------- control en esta pantalla ---------- */
const mine = () => match.phase === 'aim' && match.shooter === local;
swipe($('stage'), { enabled: mine, scale: () => ({ x: scene.gw * 0.5, y: Math.min(scene.h * 0.38, scene.gh * 1.35) }), aim: (a) => match.setAim(local, a), kick: (a) => match.kick(local, a) });
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input')) return;
  const i = '1234'.indexOf(e.key) >= 0 ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase());
  if (match.phase === 'question' && isLocal() && i >= 0 && e.key.length === 1) return match.answer(local, i);
  if (!mine()) return;
  const a = match.aim || { x: 0, y: 0.35 }, d = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
  if (d) { e.preventDefault(); match.setAim(local, { x: a.x + d[0], y: a.y + d[1] }); } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); match.kick(local); }
});

/* ---------- celulares ---------- */
let net = { peer: false, relay: false };
function tell(p) {
  const m = match, in_ = m.players.includes(p), msg = { t: 'st', phase: m.phase, name: p.name, color: p.color, score: p.score || 0, in: in_, n: people.size };
  if (in_ && m.phase === 'question') { msg.q = m.q.q; msg.o = m.q.o; msg.a = p.answer; }
  if (in_ && m.phase === 'reveal') { msg.q = m.q.q; msg.o = m.q.o; msg.a = p.answer; msg.ok = m.q.ok; }
  if (['aim', 'flight', 'result'].includes(m.phase)) { msg.you = m.shooter === p; msg.who = m.shooter.name; }
  if (m.phase === 'result') { msg.res = m.shot.res; msg.gain = m.shot.gain; }
  if (m.phase === 'final' && in_) { msg.title = titulo(p.score); msg.goals = p.goals; msg.right = p.right; msg.pos = 1 + m.players.filter((x) => x.score > p.score).length; }
  p.link.send(msg);
}
function updateNet() {
  const on = [...people.values()].filter((p) => p.on), alone = live() && !isLocal() && !match.players.some((p) => p.on);
  body.classList.toggle('alone', alone);
  $('net').textContent = ['localhost', '127.0.0.1'].includes(location.hostname) ? 'En localhost el celular no puede entrar' : alone ? 'Se desconectaron los celulares. Escanea para seguir.' : !(net.peer || net.relay) ? 'Conectando la sala…' : on.length >= MAX_PLAYERS ? 'Sala llena' : 'Escanea para jugar con tu celular, hasta 4';
  $('joined').replaceChildren(...on.filter((p) => p.name).map((p) => el('li', '', p.name)));
}
let room; try { room = sessionStorage.getItem('sabelotodo-sala'); } catch {}
if (!/^[a-z0-9]{10}$/.test(room || '')) room = randomId();
function saveRoom(r) {
  try { sessionStorage.setItem('sabelotodo-sala', r); } catch {}
  const u = new URL('control.html', location.href); u.search = ''; u.hash = r;
  const q = qrcode(0, 'M'); q.addData(u.href); q.make(); $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 12, scalable: true }); $('qr').dataset.url = u.href;
}
saveRoom(room);
createHost({
  room, onRoom: saveRoom, onStatus: (s) => { net = s; updateNet(); },
  onMessage(id, m, link) {
    let p = people.get(id);
    if (m.t === 'hi') {
      if (!p) {
        if (people.size >= MAX_PLAYERS) { const gone = [...people.values()].find((x) => !x.on && !(live() && match.players.includes(x))); if (!gone) return link.send({ t: 'full' }); people.delete(gone.id); }
        const used = [...people.values()].map((x) => x.color);
        p = { id, name: '', team: 'colombia', color: COLORS.find((c) => !used.includes(c)), score: 0, shots: [] }; people.set(id, p);
      }
      p.link = link; p.on = true; p.seen = performance.now(); link.send({ t: 'welcome' }); return refresh();
    }
    if (!p || p.link !== link) return;
    p.seen = performance.now(); if (!p.on) { p.on = true; refresh(); }
    if (m.t === 'ping') return link.send({ t: 'pong' });
    if (m.t === 'name' && typeof m.name === 'string') { p.name = m.name.replace(/\s+/g, ' ').trim().slice(0, 12) || 'Jugador'; if (Object.hasOwn(TEAMS, m.team)) p.team = m.team; sfx.tap(); return refresh(); }
    if (m.t === 'start' && p.name && !live()) return begin();
    if (m.t === 'ans' && match.players.includes(p)) return match.answer(p, m.i | 0);
    if ((m.t === 'a' || m.t === 'k') && Number.isFinite(m.x) && Number.isFinite(m.y)) m.t === 'a' ? match.setAim(p, m) : match.kick(p, m);
  },
});
setInterval(() => { let c = false; for (const p of people.values()) if (p.on && performance.now() - p.seen > 6000) { p.on = false; c = true; if (match.phase === 'lobby' || match.phase === 'final') people.delete(p.id); } if (c) refresh(); }, 1000);

/* ---------- ciclo ---------- */
const fit = () => scene.resize(innerWidth, innerHeight);
addEventListener('resize', fit); fit(); document.fonts?.load('20px Bowlby').then(fit).catch(() => {});
refresh();
let last = performance.now(), sec = 0;
function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
  if (!body.classList.contains('alone')) match.update(dt);
  scene.update(dt);
  scene.draw(match.phase === 'aim' && match.aim ? match.target : null, match.shooter?.color, match.phase === 'lobby' ? local.team : (match.shooter || match.players[0])?.team);
  if (match.phase === 'question') {
    const s = Math.ceil(match.time); $('bar').style.transform = `scaleX(${Math.max(0, match.time / match.total)})`; $('bar').classList.toggle('low', s <= 5);
    if (s !== sec && s <= 5 && s > 0) sfx.tick(); sec = s;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
