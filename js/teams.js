// Selecciones: c camiseta, c2 detalle, s pantaloneta, m medias, n número. Uniformes genéricos, sin escudos.
export const TEAMS = {
  colombia: { name: 'Colombia', c: '#ffd400', c2: '#10203a', s: '#1f4fd8', m: '#e8274b' },
  argentina: { name: 'Argentina', c: '#ffffff', c2: '#6cb8ee', s: '#10203a', m: '#ffffff', rayas: true },
  brasil: { name: 'Brasil', c: '#ffe13a', c2: '#0a7c3b', s: '#1f4fd8', m: '#ffffff' },
  francia: { name: 'Francia', c: '#1d2f7d', c2: '#ffffff', s: '#ffffff', m: '#e8274b' },
  espana: { name: 'España', c: '#d3182f', c2: '#ffc61a', s: '#1b2b63', m: '#d3182f' },
  alemania: { name: 'Alemania', c: '#ffffff', c2: '#10203a', s: '#10203a', m: '#ffffff' },
  inglaterra: { name: 'Inglaterra', c: '#ffffff', c2: '#d3182f', s: '#1b2b63', m: '#ffffff' },
  portugal: { name: 'Portugal', c: '#b3132b', c2: '#ffd34d', s: '#0a6b38', m: '#b3132b' },
};
export const shirt = (t) => `<svg viewBox="0 0 60 54" aria-hidden="true"><path d="M20 4L4 12l5 15 7-3v27h28V24l7 3 5-15-16-8c-3 6-17 6-20 0z" fill="${t.c}" stroke="#10203a" stroke-width="3" stroke-linejoin="round"/>${t.rayas ? `<path fill="${t.c2}" d="M20 9h5v40h-5zM35 9h5v40h-5z"/>` : `<path d="M20 5c3 6 17 6 20 0" fill="none" stroke="${t.c2}" stroke-width="4"/>`}<text x="30" y="38" text-anchor="middle" font-family="Bowlby" font-size="16" fill="${t.c2}" ${t.rayas ? 'stroke="#fff" stroke-width="4" paint-order="stroke" style="fill:#10203a"' : ''}>10</text></svg>`;
/** Selector accesible (radios) dentro de un contenedor. */
export function picker(box, value, onChange) {
  box.replaceChildren(...Object.entries(TEAMS).map(([k, t]) => {
    const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span');
    i.type = 'radio'; i.name = 'team'; i.value = k; i.checked = k === value; i.onchange = () => onChange(k); s.textContent = t.name;
    l.innerHTML = shirt(t); l.prepend(i); l.append(s); return l;
  }));
}
