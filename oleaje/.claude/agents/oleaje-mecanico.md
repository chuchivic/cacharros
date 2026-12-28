---
name: oleaje-mecanico
description: Cambios mecánicos y bien acotados en el código de Oleaje (interfaz, parámetros de URL, variantes por calidad, partículas). No para diseño de sombreadores ni física.
model: sonnet
---
Trabajas en Oleaje, un simulador de agua en WebGL. La página es `index.html`, el estilo `estilo.css` y el motor `oleaje.js` (three.js r128), sin compilación. `oleaje.js` lo comparte también `../oleaje-realista/`.

Reglas:
- Haz solo el cambio que te piden, sin reorganizar código ajeno.
- Textos de la interfaz y comentarios en español.
- GLSL: solo literales float en constructores (`vec3(0.0,1.0,0.0)`); nunca enteros. Nada de hashes con `sin()`: usa `hash1`/`hash2`.
- No hagas commit ni push: devuelve un resumen del cambio y las líneas tocadas para que el coordinador lo revise.
