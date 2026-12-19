# Sonora

PWA de streaming musical (React + Vite + Tailwind). Marca, interfaz y música son originales.

- **30 canciones generadas en el navegador** (Web Audio): lo-fi, synthwave, ambient, house y chiptune. Sin archivos de audio.
- Inicio, búsqueda, biblioteca, álbumes, artistas, mixes, playlists propias y «Canciones que te gustan».
- Reproductor completo: cola, aleatorio, repetir, volumen, seek, visualizador, atajos de teclado y Media Session.
- **Importa tus propios MP3/M4A/WAV** (se guardan en IndexedDB, funcionan sin conexión).
- Instalable y offline (service worker).

```bash
cd sonora && npm install && npm run dev
npm run build   # tsc + vite build → dist/
```
