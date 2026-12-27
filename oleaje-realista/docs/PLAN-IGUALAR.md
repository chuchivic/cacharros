# Plan: las tres versiones de Oleaje, iguales

**Estado: propuesta, pendiente del visto bueno del usuario. No hay código cambiado.**

Objetivo: que «Realista» entre en el selector junto a «Malla» (`oleaje/`, la referencia) y «Voxels» (`piscina-voxels/`), con los mismos escenarios, ambiente y menú. Solo cambia la técnica del agua.

La tabla sale de leer el código, sin ejecutar las páginas ni comparar capturas. Las cifras de partículas y ms son **estimaciones**, no medidas.

## Diferencias

### Común a todas las escenas

| | Malla (referencia) | Voxels | Realista |
|---|---|---|---|
| Escenas | `mar`, `piscina`, `rocas`; empieza en `mar` | Igual | `presa`, `piscina`, `costa`; empieza en `presa` |
| Cambio de escena | En la misma página | Igual | Recarga la página |
| Luz inicial | Tarde | Igual | Por decidir al portar los ajustes |
| Luces (`LIGHTS`) | 4 | Mismos valores | Mismos nombres. Cenit, horizonte y colores del agua distintos salvo en Tormenta; el sol cambia en Tarde (26° en vez de 18°), Atardecer (6° en vez de 2°) y Tormenta (38° en vez de 35°) |
| Dirección del sol | Cambia con la luz (152° a 200°) | Igual | Fija por escena (−50° en la costa, 50° en el resto) |
| Unidades | Metros, g = 9,81 | Metros | Celdas de unos 6 cm, g = 160 celdas/s² fija |
| Cámara | Campo de visión 50°, distancia de 4 a 80 m | Igual | Campo de visión 45° (visto en el código de la piscina), distancia de 0,45 a 2,4 veces la inicial |
| Viento, mar de fondo, espuma, dirección | Sí | Sí | No; solo «Altura de las olas», en celdas |
| Lluvia | Botón, en cualquier luz | Igual | Solo costa con tormenta, sin botón |
| Sonido | Generado por código | Copia del de Malla | No tiene |
| Calidad | Ligera, Normal, Alta (`q=0,1,2`) | Igual | `q=ligera…enorme`, cinco niveles |
| Dirección compartida | `versiones-oleaje.js` | Igual | No la usa |
| Teclado | 1, 2, 3, O, L, M, Espacio, flechas | Igual, y más | G y R |

### Mar abierto

| | Malla | Voxels | Realista |
|---|---|---|---|
| Existe | Sí | Sí | **No** |
| Olas | 3 trenes de fondo (62, 37 y 24 m) y viento en dos texturas (64 y 9,7 m) | Las mismas | — |
| Cámara | giro −0,6, altura 0,07, 16 m | Igual | — |

### Piscina

| | Malla | Voxels | Realista (Normal) |
|---|---|---|---|
| Vaso | 8 × 4,4 m | 8 × 4 m | unos 4,2 × 2,5 m |
| Profundidad | 1,3 m | unos 1,5 m | unos 0,84 m |
| Suelo bajo el agua en calma | 2,15 m | unos 1,93 m | Otra peana |
| Terraza y materiales | Piedra y revestimiento propios | Terraza de cubos, propia | Propios |
| Movimiento | Se desliza en dos ejes y se inclina | Igual, y más acciones | Solo en un plano vertical, sin girar |
| Agitar | Sí | Sí | No |

### Rocas

| | Malla | Voxels | Realista (`costa`) |
|---|---|---|---|
| Terreno | 40 × 40 m, `terMat` | El mismo | **Otro**: cala propia, ventana de unos 5 m |
| Olas de entrada | 4 trenes (15, 11, 7,6 y 5,2 m) desde +z | Los mismos | 12 ondas propias desde −x |
| Velocidad de las olas | La misma para todas, √(g·2,4) ≈ 4,9 m/s | Igual | Según la longitud de onda |
| Ola gigante | Hasta ×2,2 durante 14 s | Igual | Hasta ×1,8 durante 14 s; el usuario dice que no funciona, sin diagnosticar |
| Cámara | giro 0,55, altura 0,2, 21 m | Igual | Otra |

**Voxels** solo se aparta de la referencia en la piscina: medidas, terraza y materiales.

## Zona de partículas propuesta

El solver no converge con más de 17-20 celdas de agua, y eso fija el tamaño mínimo de celda. Estimación con 8 partículas por celda y los 6,3 ms por millón medidos en la costa con la RTX 2060 (`fase6d-escalera-rtx2060.json`).

| Escena | Zona | Celda | Partículas | Coste estimado |
|---|---|---|---|---|
| Piscina, Ligera | Toda el agua | 16 cm | ~90.000 | ~0,6 ms |
| Piscina, Normal | Toda el agua | 13 cm | ~170.000 | ~1,1 ms |
| Piscina, Alta | Toda el agua | 8 cm | ~715.000 | ~4,5 ms |
| Rocas, Ligera | 12 × 10 m | 20 cm | ~125.000 | ~0,8 ms |
| Rocas, Normal | 18 × 16 m, los farallones y la rompiente | 20 cm | ~300.000 | ~1,9 ms |
| Rocas, Alta | 18 × 16 m | 15 cm | ~700.000 | ~4,4 ms |
| Mar, Normal | 16 × 16 m ante la cámara, 4,25 m de fondo | 25 cm | ~560.000 | ~3,5 ms |

El mar en Ligera y Alta se decide después de un prototipo. Fuera de la zona, el agua sigue las mismas olas de Malla.

### Lo difícil
- **Celdas más grandes:** hoy son de 6 cm. Con 13-25 cm se pierde detalle, y las ondas pequeñas tendrán que salir del relieve dibujado, no de las partículas.
- **Gravedad por escena:** debe ser 9,81 dividido por el tamaño de celda. Con el valor fijo actual, las olas irían demasiado deprisa.
- **Mar abierto:** no tiene fondo ni paredes. Hay que imponer el movimiento de las olas por los cuatro lados y por abajo. Es lo menos seguro del plan.
- **Unión con el resto del mar:** mismo color, altura, movimiento y espuma.

## Fases

Un commit por fase, con capturas de las tres versiones para aprobar.

1. **Base común:** dirección, menú, teclado, cámara en metros, luces, cielo, lluvia, sonido y aviso sin WebGPU. `presa` y `costa` salen del menú, pero siguen con `?scene=`, igual que `?bench=`.
2. **Piscina:** medidas, terraza, materiales, inclinación y agitar.
3. **Rocas:** terreno y olas de Malla, unión con el mar y ola gigante medida antes y después.
4. **Mar abierto:** primero un prototipo de la zona de partículas; si no convence, se decide antes de seguir.
5. **Voxels:** igualar la piscina.
6. **Selector:** activar «Realista» en `versiones-oleaje.js` y poner al día los README y CLAUDE.md.

Tras cada escena hay que pasar el reposo del agua y medir el coste en la RTX 2060.

## Decisiones del usuario

1. **Presupuesto:** la regla actual es 1 ms en Normal y 0,5 ms en Ligera para el fluido. Con estas zonas no se cumple. Propuesta: subirlo a unos 2 ms en Normal para piscina y rocas, y fijar el del mar tras el prototipo.
2. **Calidades Ultra y Enorme:** propuesta, sacarlas del menú y dejarlas solo para `costa` por la dirección.
