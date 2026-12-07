# FRAGMENT_07 v0.7 — Spotify para playlists / YouTube para reproducción

## Resumen de la decisión del 21/10/2026

- **Reproducción:** Spotify (embeds de canciones individuales) y YouTube (IFrame Player y timestamps del continuous mix) siguen disponibles.
- **Exportación de playlists:** **solo Spotify**. Se retiraron los botones y las funciones OAuth de Google/YouTube; no se requiere Google Cloud.
- **CAOS (CLUB):** `https://open.spotify.com/track/7mnLji6JWIwMT11Br91plN`
- **TEXTURAS (CLUB):** `https://open.spotify.com/track/7fvZbj3q30pmOt7AJ3cIEy`
- **ALIVIO (CLUB):** `https://open.spotify.com/track/3pabA5lfpWfC1eca2WF9wG`
- **AIRE (DEMO)** en el continuous mix de SC II DELUXE ocupa **09:20–11:54**. **No es** la versión final **AIRE** de SC II, que conserva sus propios enlaces. AIRE DEMO y VIERNES 3.3.23 DEMO siguen excluidas del motor de recomendaciones; sus tramos están documentados para evitar confusiones futuras.
- Los segmentos usados para las siete canciones de SC II DELUXE siguen con sus timestamps y sus enlaces de Spotify. **Los timestamps no son duraciones oficiales de las grabaciones**.

## 1. Activar Spotify OAuth

1. Ingresar a https://developer.spotify.com/dashboard con una cuenta **Spotify Premium activa** (del creador de la app).
2. Crear una aplicación **FRAGMENT_07**, tipo Web API, con el Redirect URI exacto:
   `https://fragment07.vercel.app/api/playlist-callback`
3. En el dashboard de Spotify, guardar el **Client ID** y **Client Secret**. **No subirlos a GitHub ni enviarlos por chat.**
4. Ir a Vercel → proyecto **fragment_07** → Settings → Environment Variables. Crear las cuatro variables **para Production**:

   - `SPOTIFY_CLIENT_ID` = Client ID de tu app.
   - `SPOTIFY_CLIENT_SECRET` = Client Secret de tu app.
   - `FRAGMENT07_BASE_URL` = `https://fragment07.vercel.app`
   - `FRAGMENT07_STATE_SECRET` = cadena aleatoria de al menos 32 caracteres, única y privada.

5. Hacer un **redeploy** en Vercel después de guardar variables (un despliegue previo no incorpora automáticamente nuevas variables).
6. En Spotify Developers, añadir a tu cuenta de Spotify y a tus testers en la lista de usuarios permitidos (hasta **cinco** en modo desarrollo, contando al creador cuando corresponda).
7. Abrir la web, completar el test, generar cinco temas y pulsar **CREAR PLAYLIST EN SPOTIFY**. Aceptar únicamente el permiso `playlist-modify-private` y verificar la lista guardada.

## 2. Lo que hace el código

- Vercel valida del lado del servidor que las cinco canciones estén en el catálogo y tengan URLs individuales `open.spotify.com/track/{id}`.
- Se firma el estado OAuth con HMAC, se valida una cookie HttpOnly de sesión y no se guardan tokens en bases de datos ni en localStorage.
- Tras autorizar, usa `POST /v1/me/playlists` para crear una playlist `public:false`; luego `POST /v1/playlists/{id}/items` para añadir cinco URI en el orden generado.
- Se redirige al resultado original por `#fragment=...`; la URL de la nueva playlist aparece si Spotify confirmó su creación.
- Se informa si la playlist se creó pero alguna pista no pudo agregarse. Se puede reintentar, pero eso podría crear otra playlist.
- Al regresar desde Spotify, el botón muestra éxito, parcial o error. No promete éxito si la plataforma falla.

## 3. Restricción fundamental para noviembre de 2026

**Tener Premium resuelve el requisito del propietario de la aplicación, pero NO permite que todos los visitantes guarden playlists.**

Según las normas publicadas en febrero de 2026, el modo desarrollo de Spotify permite **un Client ID y hasta cinco usuarios autorizados**. Cada usuario debe ser añadido expresamente a la allowlist del proyecto. Hasta que Spotify permita acceso ampliado, esta función debe considerarse una **beta privada**.

La modalidad de cuota extendida está destinada a entidades registradas con un servicio ya lanzado y al menos **250.000 usuarios activos mensuales**, según la documentación de Spotify. Por tanto, no podemos prometer un botón de creación OAuth funcional para todo el público en el lanzamiento de noviembre solo por contar con Premium.

**Alternativa para el lanzamiento público:** mantener el cuestionario, los reproductores y los enlaces directos a los cinco tracks. Si se quiere, agregar en una fase siguiente un botón “Abrir mis 5 canciones en Spotify” con instrucciones para crear una playlist manualmente, sin OAuth; eso no equivale a crearla automáticamente.

Fuentes oficiales:
- https://developer.spotify.com/blog/2026-02-06-update-on-developer-access-and-platform-security
- https://developer.spotify.com/documentation/web-api/concepts/quota-modes
- https://developer.spotify.com/documentation/web-api/reference/create-playlist
- https://developer.spotify.com/documentation/web-api/reference/add-items-to-playlist

## 4. Aplicación en GitHub

- `ZIP completo`: subir todos los archivos conservando la estructura de carpetas; reemplaza los antiguos. **Borrar** en GitHub los archivos de Google que ya no correspondan si habían sido añadidos de otras versiones (en esta app solo se usaba lógica de Google compartida dentro de `api/`, ahora sobrescrita).
- `Parche`: reemplazar/añadir `configuracion.js`, `enlaces_musicales_v0_7.json`, `playlist-export.js`, `api/_lib.js`, `api/playlist-start.js`, `api/playlist-callback.js`, `api/playlist-status.js`, `SEGMENTOS_SC_II_DELUXE.json` y esta guía.
- Los archivos de la web **no se publicaron automáticamente**. Probar primero en una copia local o deployment preview. No hace falta configurar Google.
