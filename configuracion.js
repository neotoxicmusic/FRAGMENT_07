/* FRAGMENT_07 — enlaces oficiales y reproducciones (v0.4)
 * artistWebsite: enlace del logo en el encabezado.
 * artistLogo: PNG blanco con transparencia; la web lo muestra sobre fondo oscuro.
 * trackLinks: clave = id de fragment07_v1.json (ejemplo: caos_club).
 * spotify: URL oficial del lanzamiento en Spotify.
 * spotifyEmbed: código seguro del reproductor oficial de Spotify.
 * youtube: URL oficial del video (opcional).
 * Si falta un enlace, queda la búsqueda por nombre de la demo anterior.
 */
window.FRAGMENT07_CONFIG = {
  artistWebsite: "https://linktr.ee/neotoxic",
  artistLogo: "assets/neo-toxic-logo-blanco.png",
  trackLinks: {
    "caos_club": {
      spotify: "https://open.spotify.com/album/6pYIg9qeaPhKhpLgCNDIKq",
      spotifyEmbed: "https://open.spotify.com/embed/album/6pYIg9qeaPhKhpLgCNDIKq?utm_source=generator&si=19a2b46b0fcd4203"
    }
    // Añadí aquí otros lanzamientos en el futuro.
  }
};
