import { createClient, randomId } from './net.js';
import { swipe } from './swipe.js';
import { TEAMS, picker } from './teams.js';
import * as audio from './audio.js';
const $ = (id) => document.getElementById(id), body = document.body, room = location.hash.slice(1);
const mem = (s, k, v) => { try { return v === undefined ? s.getItem(k) : s.setItem(k, v); } catch { return null; } };
let cid = mem(sessionStorage, 'sab-cid'); if (!cid) { cid = randomId(12); mem(sessionStorage, 'sab-cid', cid); }
let joined = mem(sessionStorage, 'sab-in') === '1', client, st = null, sentAt = 0, key = '';
let team = mem(localStorage, 'sabelotodo-seleccion'); if (!Object.hasOwn(TEAMS, team || '')) team = 'colombia';
picker($('teams'), team, (t) => { team = t; mem(localStorage, 'sabelotodo-seleccion', t); });
$('nick').value = mem(localStorage, 'sabelotodo-nombre') || '';

function view(v) { body.dataset.view = v; for (const k of ['join', 'msg', 'ask', 'shoot']) $(k).hidden = k !== v; }
function say(h, p = '', btn = '') { $('msg').children[0].textContent = h; $('msg').children[1].textContent = p; $('begin').hidden = !btn; $('begin').textContent = btn; view('msg'); }
function render() {
  if (!joined) return view('join');
  if (!st) return say('Un momento', 'Conectando con la pantalla…');
  $('who').textContent = st.name || ''; $('score').textContent = `${st.score} puntos`;
  const RES = { gol: '¡Gol!', atajada: 'Atajada', palo: 'Al palo', fuera: 'Afuera' };
  if (st.phase === 'lobby') return say('¡Listo!', `${st.n === 1 ? 'Vas a jugar solo. Otros pueden escanear el QR.' : `Hay ${st.n} jugadores en la cancha.`}`, 'Empezar partido');
  if (st.phase === 'final') return st.in ? say(st.title, `Puesto ${st.pos}. ${st.goals} goles y ${st.right} respuestas correctas.`, 'Revancha') : say('Terminó', 'Entra al siguiente partido.', 'Empezar partido');
  if (!st.in) return say('Partido en juego', 'Entras apenas termine este.');
  if (st.phase === 'question' || st.phase === 'reveal') {
    $('ask').children[0].textContent = st.q;
    $('opts').replaceChildren(...st.o.map((t, i) => {
      const b = document.createElement('button'), l = document.createElement('b'); b.type = 'button'; l.textContent = 'ABCD'[i]; b.append(l, t);
      b.className = `opt${st.phase === 'reveal' ? (i === st.ok ? ' ok' : i === st.a ? ' bad' : '') : i === st.a ? ' pick' : ''}`;
      b.disabled = st.a !== null || st.phase === 'reveal'; b.onclick = () => { audio.sfx.tap(); client.send({ t: 'ans', i }); }; return b;
    }));
    return view('ask');
  }
  if (st.phase === 'aim' && st.you) return view('shoot');
  if (st.phase === 'result' && st.you) return say(RES[st.res], st.gain ? `+${st.gain} puntos` : 'A la próxima.');
  say(st.you ? '¡Allá va!' : `Patea ${st.who}`, 'Mira la pantalla.');
}
if (!/^[a-z0-9]{10}$/.test(room)) { joined = true; render(); say('Falta el código', 'Abre el juego en un PC o TV y escanea el QR con la cámara.'); }
else {
  client = createClient({
    room, cid,
    onState(s) { $('link').textContent = { connecting: 'Conectando con la pantalla…', online: 'Conectado', lost: 'No encuentro la pantalla. Revisa que siga abierta; vuelvo a intentar.' }[s]; if (s === 'online' && joined) client.send({ t: 'name', name: $('nick').value || 'Jugador', team }); },
    onMessage(m) {
      if (m.t === 'full') return ($('link').textContent = 'La sala está llena (4 jugadores).');
      if (m.t !== 'st') return; st = m;
      const k = `${m.phase}${m.you}`; if (k !== key) { key = k; if (m.phase === 'aim' && m.you) navigator.vibrate?.(60); if (m.phase === 'result' && m.you && m.res === 'gol') navigator.vibrate?.([60, 50, 160]); }
      render();
    },
  });
  render();
}
$('join').onsubmit = (e) => { e.preventDefault(); const n = $('nick').value.trim(); if (!n) return; audio.unlock(); joined = true; mem(sessionStorage, 'sab-in', '1'); mem(localStorage, 'sabelotodo-nombre', n); $('nick').value = n; client?.send({ t: 'name', name: n, team }); render(); navigator.wakeLock?.request('screen').catch(() => {}); };
$('begin').onclick = () => client?.send({ t: 'start' });
const send = (t, a) => client.send({ t, x: Math.round(a.x * 1e3) / 1e3, y: Math.round(a.y * 1e3) / 1e3 });
swipe($('main'), {
  enabled: () => body.dataset.view === 'shoot', scale: () => ({ x: innerWidth * 0.4, y: innerHeight * 0.42 }),
  aim(a) { const now = performance.now(); if (now - sentAt > client.rate) { sentAt = now; send('a', a); } },
  kick(a) { audio.unlock(); audio.sfx.kick(); navigator.vibrate?.(30); send('k', a); },
});
document.addEventListener('contextmenu', (e) => e.preventDefault());
