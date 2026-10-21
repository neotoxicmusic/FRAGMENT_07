/* FRAGMENT_07 v0.7 — exportar las cinco canciones EXACTAS a Spotify.
 * YouTube sigue disponible SOLO como reproductor (con segmentos del continuous mix).
 * No se almacenan contraseñas ni tokens en el navegador.
 */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const node = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  const links = (window.FRAGMENT07_CONFIG || {}).trackLinks || {};
  const PARAMS = ['f07_playlist', 'f07_provider', 'f07_url', 'f07_error'];
  let selection = null;

  function spotifyId(track) {
    const raw = links[track.track_id]?.spotify;
    if (!raw) return null;
    try {
      const url = new URL(raw);
      const match = url.hostname === 'open.spotify.com' && url.protocol === 'https:' &&
        url.pathname.match(/^\/(?:intl-[a-z]{2}\/)?track\/([A-Za-z0-9]{22})\/?$/);
      return match ? match[1] : null;
    } catch (_) { return null; }
  }
  function status(message) {
    const host = $('export-message');
    if (host) host.textContent = message;
  }
  function readableError(code) {
    if (code === 'denied') return 'La autorización fue cancelada. No se guardó ninguna playlist.';
    if (code === 'failed') return 'Spotify no pudo completar la autorización o la creación. Probá nuevamente o revisá la configuración de la app.';
    return 'Revisá los permisos de Spotify e intentá otra vez.';
  }
  function safePlaylistUrl(raw) {
    if (!raw) return null;
    try {
      const url = new URL(raw);
      return url.protocol === 'https:' && url.hostname === 'open.spotify.com' &&
        /^\/playlist\/[A-Za-z0-9]+\/?$/.test(url.pathname) ? url.href : null;
    } catch (_) { return null; }
  }
  async function exportSpotify() {
    if (!selection?.playlist || selection.playlist.length !== 5) return;
    const missing = selection.playlist.filter(track => !spotifyId(track));
    if (missing.length) {
      status('Faltan enlaces individuales de Spotify: ' + missing.map(track => track.title).join(', '));
      return;
    }
    if (location.protocol === 'file:') {
      status('Para guardar la playlist, probá la versión alojada en Vercel con OAuth de Spotify configurado.');
      return;
    }
    if (location.protocol !== 'https:' && location.hostname !== '127.0.0.1') {
      status('Para conectar Spotify necesitás HTTPS (o 127.0.0.1 para pruebas locales).');
      return;
    }
    const button = $('export-spotify-btn');
    if (button) button.disabled = true;
    try {
      const response = await fetch('/api/playlist-status', { cache:'no-store' });
      if (!response.ok) throw new Error('status unavailable');
      const enabled = await response.json();
      if (!enabled.spotify) {
        status('La conexión de Spotify aún no está habilitada. Hay que registrar la aplicación y cargar sus credenciales privadas en Vercel.');
        return;
      }
      const query = new URLSearchParams({ provider:'spotify', ids:selection.playlist.map(track => track.track_id).join(',') });
      const saved = location.hash.match(/^#fragment=([abcd]{7})$/);
      if (saved) query.set('fragment',saved[1]);
      location.assign('/api/playlist-start?' + query);
    } catch (_) {
      status('No pude consultar la función de Spotify. Comprobá la configuración de Vercel y probá de nuevo.');
    } finally { if (button) button.disabled = false; }
  }
  function returned() {
    const params = new URLSearchParams(location.search);
    const result = params.get('f07_playlist');
    if (!['ok','partial','error'].includes(result)) return;
    const target = $('export-result');
    if (!target) return;
    const descriptions = {
      ok:'¡Tu fragmento se guardó como playlist en Spotify!',
      partial:'Spotify creó la playlist, pero no pudo agregar alguna canción. Revisá su contenido.',
      error:'No se pudo crear la playlist en Spotify. ' + readableError(params.get('f07_error'))
    };
    target.replaceChildren(node('span','',descriptions[result]));
    const url = safePlaylistUrl(params.get('f07_url'));
    if (url && result !== 'error') {
      const link = node('a', '', 'ABRIR MI PLAYLIST EN SPOTIFY ↗');
      link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer';
      target.append(link);
    }
    target.hidden = false;
    const clean = new URL(location.href);
    for (const key of PARAMS) clean.searchParams.delete(key);
    try { history.replaceState(null, '', clean.pathname + clean.search + clean.hash); } catch (_) { /* file previews */ }
  }
  function render(result) {
    selection = result;
    const host = $('playlist-export');
    if (!host || !Array.isArray(result?.playlist)) return;
    const unavailable = result.playlist.filter(track => !spotifyId(track));
    host.replaceChildren();
    host.append(
      node('p','export-kicker','04 / GUARDAR · ACCESO LIMITADO'),
      node('h2','export-title','Guardá tu fragmento en Spotify · BETA'),
      node('p','export-description','Convertí estas cinco canciones en una playlist privada de Spotify, en el mismo orden de tu selección.')
    );
    const outcome = node('div','export-result'); outcome.id='export-result'; outcome.hidden=true; outcome.setAttribute('role','status');
    host.append(outcome);
    const actions = node('div','export-actions');
    const button = node('button','export-button','+ CREAR PLAYLIST EN SPOTIFY ↗');
    button.type='button'; button.id='export-spotify-btn';
    button.disabled=unavailable.length>0;
    button.append(node('span','export-beta-badge','BETA'));
    button.append(node('small','',''+(5-unavailable.length)+'/5 canciones enlazadas')); 
    if (unavailable.length) button.title='Faltan: '+unavailable.map(t=>t.title).join(', ');
    button.addEventListener('click', exportSpotify);
    actions.append(button);host.append(actions);
    const msg = node('p','export-message',''); msg.id='export-message'; msg.setAttribute('role','status');host.append(msg);
    if (unavailable.length) status('Hay temas que todavía no tienen enlace de canción individual en Spotify.');
    host.append(node('p','export-hint','BETA · Spotify limita la creación automática de playlists a cinco cuentas autorizadas por el desarrollador. El cuestionario, la reproducción y las tarjetas funcionan para todos.'));
    returned();
  }
  window.FRAGMENT07_EXPORT = { render };
})();
