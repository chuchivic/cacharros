# Oleaje

Simulador de agua en WebGL (three.js r128, copiado en `../vendor/three-r128/`). La página es `index.html`, el estilo `estilo.css` y el motor `oleaje.js`, sin compilación. Cada push a `main` se despliega solo en GitHub Pages (https://chuchivic.github.io/cacharros/oleaje/) junto con el resto del repo cacharros.

Aquí está todo Oleaje: Malla en esta carpeta, Voxels en `voxels/` y Realista en `realista/`; el selector es `versiones.js`.

## Reglas
- Interfaz, textos y mensajes de commit en español.
- Publicar directamente: push a `main` en cuanto el cambio esté hecho y probado (cada push despliega).
- GLSL: solo literales float en constructores (`vec3(0.0,1.0,0.0)`, nunca `vec3(0,1,0)`). En Windows (ANGLE/D3D) los enteros rompen la compilación, provocan pérdida de contexto y Chrome bloquea WebGL para el dominio.
- GLSL: nada de hashes con `sin()` (dibujan rayas). Usar `hash1`/`hash2` sin seno.
- Objetivo de rendimiento: 60 fps en un portátil con gráfica integrada; calidad "Ligera" en móvil.
- **`oleaje.js` lo comparten Malla y Realista** (`realista/`). `A3` es el fluido 3D y vale `null` en Malla y donde no hay WebGPU: todo lo que cuelgue de `A3` sólo afecta a Realista. Tras cambiar algo aquí, mirar las dos versiones.

## Probar
- Servidor en WSL: `python3 -m http.server 8000` en la carpeta del repo; se abre desde Windows en `http://localhost:8000/`.
- En el equipo hay Edge (no Chrome) y una RTX 2060, unas 4-6 veces más rápida que una gráfica integrada: presupuesto de GPU de 1 ms por fotograma en Normal y 0,5 ms en Ligera, medidos en la RTX.
- Medir el tiempo de GPU siempre sin sincronía vertical (`--disable-gpu-vsync --disable-frame-rate-limit`) y a 1600×1000. A 60 fps la GPU baja el reloj y todos los ms salen inflados unas cinco veces y casi iguales entre calidades.
- `waterMat.defines.DBG_FLAT = 1` (y `needsUpdate`) deja el agua con un color plano: sirve para separar el coste de la geometría del de los píxeles.
- Parámetros de URL para pruebas reproducibles: ver la cabecera del bloque principal de `oleaje.js` (`?scene=`, `?light=`, `?t=`…). `?nosim` desactiva la simulación.
- Depuración en vivo: `window.__oleaje`.

## Reparto de trabajo
Coordina en Opus. Los cambios mecánicos (interfaz, parámetros, variantes por calidad, partículas) se pueden delegar en el subagente `oleaje-mecanico` (Sonnet). El trabajo de sombreadores, física y juicio visual lo hace el coordinador. Revisa siempre lo que devuelva el subagente antes de hacer commit.
