# Caída

Viaje interactivo en primera persona al interior de un agujero negro. WebGL 2, sin dependencias ni compilación.

Para verlo en local: `python3 -m http.server` en esta carpeta y abrir `http://localhost:8000`.

- `shaders.js`: trazado de rayos (geodésicas nulas de Schwarzschild), disco, cielo y posproceso.
- `physics.js`: relojes, tamaño teórico de la sombra, lente para partículas y rotura de estrellas.
- `sound.js`: sonido generado por código.
- `main.js`: recorrido, cámara, modo libre y calidad adaptativa.
