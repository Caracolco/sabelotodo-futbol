// Arrastrar hacia arriba = apuntar; soltar = patear. Lo usan la pantalla y el celular.
export function swipe(el, { enabled, aim, kick, scale }) {
  let s = null;
  const calc = (e) => { const k = scale(); return { x: (e.clientX - s.x) / k.x, y: (s.y - e.clientY) / k.y }; };
  el.addEventListener('pointerdown', (e) => { if (s || !enabled() || e.target.closest('button,a,input')) return; s = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { el.setPointerCapture(e.pointerId); } catch {} });
  el.addEventListener('pointermove', (e) => { if (!s || e.pointerId !== s.id || !enabled()) return; const a = calc(e); if (a.y > 0.06) aim(a); });
  const end = (ok) => (e) => { if (!s || e.pointerId !== s.id) return; const a = calc(e); s = null; if (ok && enabled() && a.y > 0.1) kick(a); };
  el.addEventListener('pointerup', end(true)); el.addEventListener('pointercancel', end(false));
}
