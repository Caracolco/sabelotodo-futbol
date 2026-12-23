// Conexión entre pantalla y celulares. Se puede sobrescribir con window.JUEGO_CONFIG.
export const CONFIG = {
  // null = servidor público gratuito de PeerJS. Propio: { host:'peer.midominio.com', port:443, path:'/', secure:true }
  peer: null,
  mqttUrl: 'wss://broker.emqx.io:8084/mqtt', // respaldo si la red bloquea la conexión directa
  fallbackMs: 5000,
  ...(globalThis.JUEGO_CONFIG || {}),
};
export const MAX_PLAYERS = 4;
export const REGLAS = {
  rondas: 7,
  niveles: [1, 2, 1, 2, 3, 3, 3],   // dificultad de la pregunta en cada ronda
  segundosPregunta: 12,
  segundosTiro: 10,
  carrera: 0.55, vuelo: 0.62, // segundos: carrera del pateador y viaje del balón
  puntos: { acierto: 100, rapidez: 50, gol: 150, angulo: 75, racha: 50 },
  titulos: [[2600, 'Sabelotodo'], [1700, 'Figura de la cancha'], [800, 'Titular'], [0, 'Calienta banca']],
};
// Vallas alrededor de la cancha: cambia los textos por los del patrocinador.
export const VALLAS = ['EL PULSO DEL FÚTBOL', 'CARACOL RADIO'];
