# Oleaje realista

La versión de Oleaje con fluido 3D. **Es la misma página que Malla**: interfaz, escenas, cámara, luces y sonido están en `../oleaje.js` y `../estilo.css`; aquí sólo está el agua (`js/fluido.js` y `js/agua3d.js`). Cómo encaja todo, en el `README.md`. Valen también las reglas de `../CLAUDE.md`.

## Reglas
- Interfaz, textos y commits en español. Publicar directamente: push a `main` en cuanto el cambio esté hecho y probado (cada push despliega).
- Al terminar cada fase, actualizar la sección «Estado» del `README.md`. No decir que algo funciona sin haberlo medido.
- Las tres escenas tienen que ser las de Malla (misma cámara, mismas rocas): si algo hace falta distinto, engancharlo con `A3` en `oleaje.js`, no copiar la escena.
- WGSL: hashes enteros (PCG), sin senos. Como mucho 8 buffers de almacenamiento por etapa. **Nunca leer la GPU de forma síncrona**: sólo `mapAsync` con el anillo de `Fluido.crear`.
- `gridOld` es la velocidad tras el P2G **antes** de gravedad y fuerzas. Toda fuerza nueva va en `grid_update` sobre `x`, no sobre `v0`.
- Toda mezcla hacia una velocidad objetivo lleva `gdt` en el objetivo; si no, se anula la gravedad y el reposo es inestable.
- El agua no debe pasar de unas 17–20 celdas de fondo: el solver no converge.
- Las partículas se reordenan cada 24 pasos: su número fijo va en `vel.w` (0–4095) y todo lo que escriba un `Part` debe conservarlo, o las gotas parpadean.

## Trampas ya pisadas
- En `FS_CAMPO`, una columna seca sólo cuenta como «orilla» si su suelo está más bajo que el agua. Contar también la roca que asoma hacía cráteres alrededor de las piedras.
- Malla suma en la cala el mar de fondo (más de 1 m) a su simulación y lo corta al tocar la roca: salen picos blancos en la pared. Con `FLUIDO3D` el mar de fondo largo sólo aparece mar adentro (`lejos`); junto a la cala, el mar de fuera son los mismos trenes que entran en el fluido (`trenes`, uniforme `uTr`).
- Los trenes de Realista son `TRENES` (`agua3d.js`); `WM` es sólo de Malla. El tope de altura (1,35 m) y el bajío (z de −9 a 2) están escritos dos veces, en `ola` (WGSL) y en `trenes` (GLSL): si no coinciden, vuelve la costura.
- Las olas empujan agua hacia la cala y el nivel se descompensa: `olasRocas` resta en la entrada el 65 % de la corriente que arrastra cada tren (medido: con el 100 % la esquina abierta sube 0,17 m) y `retorno` corrige lo que falta, un valor por lado.
- Las partículas pegadas a los bordes de entrada salían como una línea de gotas: se apagan con `dentro`.
- Las salpicaduras inventadas de Malla (`emitImpact`) aquí sólo suenan; dibujadas, salían como chorros sueltos.
- La malla del mar de Malla es gruesa a 16 m del centro: `seaGeometry` la reparte de otra forma con `A3`.

## Probar
- Servir desde la raíz de cacharros. `window.AGUA3D` da el estado del fluido (`sim.ms`, `aire`, `retorno`, `Fluido.error`) y `__oleaje`, el resto.
- Sin WebGPU: abrir por la IP de la red en vez de `localhost` (en un contexto no seguro `navigator.gpu` no existe).
- El prototipo y su banco se borraron; sus notas siguen en `LABORATORIO-notas.md`. La página está en el commit `432921b`; las medidas y capturas (`docs/`), en `31ac3cc:oleaje-realista/docs/`.
