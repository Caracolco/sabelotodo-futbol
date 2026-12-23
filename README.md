# El Sabelotodo del Fútbol

Siete preguntas de fútbol, siete penaltis. Si aciertas, engañas al arquero; si fallas, casi siempre te lee el tiro.
Es una página estática: no necesita compilación ni servidor propio.

## Jugar

- **En un solo aparato** (celular o PC): elige tu selección, toca «Jugar», responde y arrastra desde el balón para apuntar. Suelta para patear.
- **En pantalla grande**: abre la página en un PC o TV y escanea el QR. Hasta 4 celulares responden y patean por turnos.
- **Teclado**: `1` a `4` para responder, flechas para apuntar, espacio para patear.

## Puntajes

| Qué | Puntos |
|---|---|
| Respuesta correcta | 100, más hasta 50 por rapidez |
| Gol | 150 |
| Gol al ángulo | 75 más |
| Racha de respuesta y gol | 50 más por cada penalti seguido |

Los niveles son fácil, media, fácil, media y tres difíciles. La tabla guarda los 10 mejores **solo en ese aparato**; no hay ranking en línea.

## Publicar

En GitHub: Settings → Pages → Deploy from a branch → `main` / `(root)`. Para un dominio propio, escríbelo en «Custom domain» de esa misma página. El QR se arma solo con la dirección donde esté la página.

## Cambiar cosas

- `js/preguntas.js`: preguntas. `n` es el nivel (1 a 3), la primera opción de `o` es la correcta y `d` es el dato que se muestra.
- `js/config.js`: rondas, tiempos, puntos, vallas y servidores de conexión.
- `js/teams.js`: selecciones y colores.

## Antes de usarlo en público

- Las 65 preguntas necesitan revisión editorial.
- La conexión con celulares usa servidores públicos gratuitos (PeerJS y un broker MQTT de respaldo). Para un evento, pon unos propios en `js/config.js`.
- El puntaje se calcula en el navegador, así que no sirve para repartir premios.
