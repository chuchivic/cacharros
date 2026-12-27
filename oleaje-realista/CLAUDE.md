# Oleaje realista

La versión de Oleaje con fluido 3D. **Es la misma página que Malla**: interfaz, escenas, cámara, luces y sonido están en `../oleaje/oleaje.js` y `../oleaje/estilo.css`; aquí sólo está el agua (`js/fluido.js` y `js/agua3d.js`). Cómo encaja todo, en el `README.md`. Valen también las reglas de `../oleaje/CLAUDE.md`.

## Reglas
- Interfaz, textos y commits en español. **No hacer push a `main` sin el visto bueno del usuario**: cada push despliega.
- Al terminar cada fase, actualizar la sección «Estado» del `README.md`. No decir que algo funciona sin haberlo medido.
- Las tres escenas tienen que ser las de Malla (misma cámara, mismas rocas): si algo hace falta distinto, engancharlo con `A3` en `oleaje.js`, no copiar la escena.
- WGSL: hashes enteros (PCG), sin senos. Como mucho 8 buffers de almacenamiento por etapa. **Nunca leer la GPU de forma síncrona**: sólo `mapAsync` con el anillo de `Fluido.crear`.
- `gridOld` es la velocidad tras el P2G **antes** de gravedad y fuerzas. Toda fuerza nueva va en `grid_update` sobre `x`, no sobre `v0`.
- Toda mezcla hacia una velocidad objetivo lleva `gdt` en el objetivo; si no, se anula la gravedad y el reposo es inestable.
- El agua no debe pasar de unas 17–20 celdas de fondo: el solver no converge.
- Las partículas se reordenan cada 24 pasos: su número fijo va en `vel.w` (0–4095) y todo lo que escriba un `Part` debe conservarlo, o las gotas parpadean.

## Trampas ya pisadas
- En `FS_CAMPO`, una columna seca sólo cuenta como «orilla» si su suelo está más bajo que el agua. Contar también la roca que asoma hacía cráteres alrededor de las piedras.
- Malla suma en la cala el mar de fondo (más de 1 m) a su simulación y lo corta al tocar la roca: salen picos blancos en la pared. Con `FLUIDO3D` el mar de fondo sólo entra por el borde (`fuera`), porque el fluido ya trae sus olas.
- Las olas empujan agua hacia la cala y junto a la entrada el nivel bajaba medio metro: lo compensa `retorno`.
- Las salpicaduras inventadas de Malla (`emitImpact`) aquí sólo suenan; dibujadas, salían como chorros sueltos.
- La malla del mar de Malla es gruesa a 16 m del centro: `seaGeometry` la reparte de otra forma con `A3`.

## Probar
- Servir desde la raíz de cacharros. `window.AGUA3D` da el estado del fluido (`sim.ms`, `aire`, `retorno`, `Fluido.error`) y `__oleaje`, el resto.
- Sin WebGPU: abrir por la IP de la red en vez de `localhost` (en un contexto no seguro `navigator.gpu` no existe).
- El prototipo y su banco se borraron; sus medidas y notas siguen en `docs/LABORATORIO-notas.md` y la página, en el commit `432921b`.
