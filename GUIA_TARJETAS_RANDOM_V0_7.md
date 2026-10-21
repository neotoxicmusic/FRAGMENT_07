# FRAGMENT_07 v0.7 — Parche: tarjetas + RANDOM FRAGMENT + Spotify BETA

**Estado:** versión de prueba lista para subir a GitHub cuando decidas publicarla. No modifica automáticamente el sitio de Vercel ni las claves OAuth.

## Qué incorpora

1. **Spotify BETA.** El botón para crear playlists sigue funcionando con OAuth y muestra su disponibilidad limitada a cinco cuentas autorizadas en Spotify Development Mode. No se modificaron las funciones de `api/` ni las variables de entorno.
2. **Tarjetas personalizadas.** Al obtener las cinco canciones aparece una tarjeta con un nombre emocional, una frase y la tracklist. Se puede elegir Archivo, Terminal CRT o Póster; las tres variantes incluyen una textura de monitor CRT, paleta gris/negro/blanco con rojo de acento y se descargan como PNG en 1080×1920 (historia) o 1080×1080 (cuadrado). Se generan *localmente en Canvas*, sin subir las respuestas a ningún servidor.
3. **RANDOM FRAGMENT.** Nuevo botón junto a ACERCA DE en el encabezado. Elige al azar una entrada del mismo conjunto de 48 pistas `scored` autorizadas para la encuesta (respetando las exclusiones), muestra sus tres puntuaciones emocionales más altas —tomadas literalmente de `catalogo.js`— y las previews oficiales de Spotify y YouTube. En siete temas de SC II DELUXE, el iframe de YouTube recibe `start` y `end` del continuous mix proporcionado por Neo Toxic, únicamente para este video. AIRE oficial se mantiene separado de AIRE DEMO, excluida.

### Los 10 nombres

INTERFERENCIA, LATENCIA, SOBRECARGA, DERIVA, UMBRAL, FRACTURA, ECO, PULSO, ALIVIO PARCIAL y VÉRTICE.

El perfil descriptivo surge de las siete respuestas, combinado con el perfil emocional de los cinco temas recomendados, y se compara con diez arquetipos artísticos. **No** modifica el algoritmo que elige las canciones y **no** constituye una evaluación psicológica.

## Publicación desde GitHub

- Si tu repositorio ya está actualizado a la última **v0.7 Spotify-only**, usá el ZIP **parche**. Incluye exactamente: `index.html`, `app.js`, `estilos.css`, `playlist-export.js`, `tarjetas.js`, `random-fragment.js`.
- Si preferís subir una versión completa en una rama de prueba, usá el ZIP **GitHub completo**. Incluye el sitio, `assets/`, `api/`, todos los enlaces oficiales y los dos nuevos scripts.
- Respetá las carpetas al descomprimir. No subas el ZIP como un solo archivo: subí su contenido.
- No incluyas tu `SPOTIFY_CLIENT_SECRET` en ningún archivo: permanece configurado en Vercel como variable de entorno.
- Los scripts nuevos se cargan antes de `app.js`; eso ya está resuelto en el nuevo `index.html`.
- Si GitHub está conectado con Vercel, los commits en `main` dispararán un despliegue. Probá primero en local o en una rama de prueba si querés conservar producción intacta.

## Comprobaciones ya realizadas (automatizadas)

- Cinco canciones y enlace de reproducción existentes siguen sin alterarse.
- Código del resultado y archivos PNG generados a 1080×1920 y 1080×1080, con opciones de estilo.
- RANDOM FRAGMENT devuelve pistas válidas, dos reproductores y sus tres emociones predominantes.
- IMPERFECT DEMO usa `03:24–05:30` del continuous mix; AIRE usa la URL del single oficial, no el mix.
- Se preserva el resultado al visitar ACERCA DE y regresar.
- Pruebas en Chromium para anchos de 1440, 390 y 320 píxeles; sin desbordamiento horizontal ni errores JavaScript. Para evitar solicitudes externas, las pruebas usaron iframes simulados, **no** verificaron la reproducción real de Spotify/YouTube ni realizaron una creación OAuth nueva.

## Notas

- Las tarjetas son una interpretación artística y no miden la personalidad del oyente.
- El reproductor de Spotify puede tener limitaciones para oyentes sin cuenta Premium; YouTube puede rechazar la incrustación según sus políticas o el video concreto.
- La exportación automática en Spotify sigue limitada a usuarios autorizados durante Development Mode. Este parche no elude esa limitación.
- **Seguimos llamando a esta entrega FRAGMENT_07 v0.7**, sin cambiar el número de versión.
