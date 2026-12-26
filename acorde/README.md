# Acorde

App instalable (PWA) para tocar la guitarra con lo que suena en tu Spotify.

- **Suena ahora**: conecta con Spotify, muestra la canción actual con carátula, controles y letra sincronizada (LRCLIB).
- **Acordes con auto‑scroll** sincronizado con la posición de la canción, transposición, cejilla y diagramas.
- **Escuchar**: detector de acordes en directo por micrófono (sirve para cualquier canción).
- **Afinador** cromático con las 6 cuerdas.
- **Diccionario** de acordes y **biblioteca** propia (pega ChordPro o "acordes sobre la letra").

## Desarrollo
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # genera dist/ (PWA con service worker)
```

## Conectar Spotify (una vez)
1. Crea una app en https://developer.spotify.com/dashboard (gratis).
2. Añade como *Redirect URI* la dirección que te muestra la pestaña **Spotify** de la app.
3. Pega el *Client ID* en esa pestaña y pulsa Conectar. Login PKCE, sin servidor ni secretos.

## Instalar en el móvil
Publica `dist/` en cualquier hosting HTTPS (GitHub Pages, Netlify, Cloudflare Pages…), ábrelo en el móvil
y usa «Añadir a pantalla de inicio». Spotify exige HTTPS (o 127.0.0.1) para el Redirect URI.
