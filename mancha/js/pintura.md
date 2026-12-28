# El motor de óleo (`pintura.js`)

Copia sin cambios de `color/pintura.js` de [Aprender a mirar](https://github.com/chuchivic/aprender-a-mirar). Lo usan Mancha (`cuadro.js`) y Desconchón. Lo propio de cada uno va en sus archivos, heredando de `Superficie`, no aquí.

Se carga como script clásico y deja todo en `window.Pintura`.

## Color

- Cada punto guarda **ocho bandas** (420 a 700 nm) de absorción y una de dispersión (cuánto tapa): teoría de Kubelka-Munk. Por eso amarillo y azul dan verde, y no el promedio de sus RGB.
- `mezcla({amarillo: 1, ultramar: .5})` suma pigmentos; `css()` y `lineal()` pasan de bandas a pantalla con luz D65.

## Superficie

- Por punto: color, grosor de pintura fresca (`h`), relieve ya seco (`hs`) y el fondo seco (`sec`). Donde la pintura es fina, se transparenta el fondo.
- La física y el color se calculan en la CPU. **WebGL2 solo ilumina el relieve** (luz, sombra propia, brillo y trama de la tela). Sin WebGL se ve en 2D, sin relieve.
- Solo se recalcula y se sube lo tocado (`sucio`); `pinta()` no hace nada si no ha cambiado nada.
- `zona` es una máscara: el pincel solo pinta donde vale 1. `seca()` convierte lo pintado en fondo. `monton`, `raspa`, `reserva` y `limpia` cambian la pintura sin pincel.

## Pincel

- 96 cerdas, cada una con su carga y su color. Al pasar **sueltan pintura y recogen la que pisan**, así se arrastran y ensucian los colores.
- Cada cerda abre surco apartando pintura a los lados, que es lo que da el relieve.
- `moja(color)` lo carga; `baja`, `mueve` y `sube` trazan.

## Deshacer

`Vuelta` guarda, antes de tocarlos, los trozos de 64×64 que van a cambiar (veinte pasos como mucho).

## Trampas

- `Lienzo`, en `cuadro.js`, sustituye `sucio`, `colorea` y `pinta` para repintar cuadritos sueltos: un cambio en esas tres funciones del motor no le llega.
