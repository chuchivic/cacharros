# Nevada

Una ladera de noche y un pueblo abajo. La nieve se toca con el dedo. Es una **prueba**: no sale en la portada ni en la lista, y lleva `noindex`.

WebGL2 y módulos, sin bibliotecas ni nada de fuera: mallas, texturas y sonido se calculan al cargar.

## Qué se hace

Decide lo que hay bajo el dedo:

- **Arrastrar** abre un surco. Lo apartado va a los lados y lo pisado queda más denso.
- **Empezar en un montoncito** hace una bola, que crece con lo que recoge y deja rastro. Al soltarla, sigue sola.
- **Insistir en lo alto** (unos 2 s) agrieta la placa, la parte y baja un alud, distinto según dónde se rompa. Lo que queda sin caer se puede soltar después, o con el primero aún bajando.
- Después salen los vecinos con la pala (20 s), nieva (66 s) y la ladera vuelve a su sitio.

Si nadie toca, a la segunda rueda un montoncito solo (no con «reducir movimiento»). Con teclado: flechas para mover, espacio para apretar.

## Archivos

| Archivo | Qué lleva |
| --- | --- |
| `js/terreno.js` | La forma de la ladera y dónde está cada cosa |
| `js/fisica.js` | La nieve. No sabe nada de la pantalla y corre en node |
| `js/escena.js` | Mallas: casas, iglesia, árboles, coches, vecinos |
| `js/sombras.js` | Todos los sombreadores |
| `js/sonido.js` | El sonido, calculado |
| `js/gl.js` | Ayudas de WebGL2, las de `mar-de-niebla` con un arreglo para listas de uniformes |
| `js/main.js` | Bucle, cámara, dedos, frases, calidad y dibujo |

## Cómo funciona la nieve

`nevada(semilla)` da el estado y `paso(dt)` lo adelanta. Metros, kilos y segundos; +x a la derecha, +y arriba, la cresta en z ≈ −195 y el pueblo en z ≈ 0.

**Manto.** Rejilla de 256×320 celdas de 62 cm con masa, altura, cohesión, nieve removida y grieta. La densidad es masa entre altura. Donde la pendiente pasa del ángulo de reposo (unos 41°, más si está pisada), la nieve resbala a las vecinas. Solo se calculan los cuadros de 16×16 con algo en marcha.

**Lo que se mueve.** Partículas con masa que comparten velocidad en una rejilla de 128×160, con rozamiento seco y turbulento. Al pararse devuelven su masa al manto. Las nubes de polvo son aparte: no pesan.

**La placa.** Bajo la parte alta hay una capa débil. Insistir la daña hasta que cede: primero corre la grieta (algo más de un segundo), luego se suelta por bloques de unos 5 m, y cada bloque se deshace en terrones, nieve suelta y polvo.

**Según dónde se rompa.** Tres cosas cambian de un sitio a otro de la placa:

- *La altura* decide hasta dónde corre la grieta (`lim`). Abajo cae una bolsa de unas 200 t que se queda en el prado; arriba, un costado entero (de 400 a 1.000 t); arriba y en el centro, casi toda la placa (unas 1.600 t).
- *El lado.* El viento de cada ladera (`viento`, según la semilla) carga un costado. Ahí la placa es dura y gruesa (`DU` cerca de 1): tarda más en ceder y baja en bloques, con poco polvo. En el otro es blanda y baja hecha una nube. Cada partícula recuerda su dureza (`pK`).
- *Los lomos.* En x ≈ ±17 la placa es más fina y a la grieta le cuesta cruzar: por eso quedan paños sin caer.

El golpe de la placa suena más grave cuanta más cede, y la dura baja a golpes.

**La masa.** `masa()` lleva la cuenta: lo que hay, menos lo nevado, más lo retirado con las palas, no cambia.

## Lo que no se ve a primera vista

- `sucesos` es la cola por la que la física avisa al dibujo y al sonido (`cruje`, `whumpf`, `rompe`, `ventana`…).
- La masa de cada partícula se decide al romperse la placa, según las que quepan. Si se llena el cupo, la nieve no debe caer de golpe en un punto: salían cúpulas.
- La nevada no suma nieve sin más: lleva cada celda hacia su altura de calma (`Zb`), por eso también se come los restos.
- El relieve (pendiente, sombra de la luna y rincones) se calcula en una textura y solo en las filas que han cambiado.
- El polvo del alud es un volumen de 64×16×96 que se llena en la CPU y se recorre a baja resolución; las ventanas lo tiñen de naranja.
- Hay cuatro calidades (`CAL`). Baja sola por debajo de 38 cuadros por segundo y nunca sube, para que no baile.
- Por debajo de 24 cuadros por segundo la nieve va a cámara lenta en vez de dar saltos.
- El sonido acaba en un tope: el alud encima no satura.

## Pruebas

En la dirección: `?fps`, `?q=0` a `3` (calidad fija), `?semilla=7`, `?para` (no corre solo; se mueve con `nevada.corre()` y `nevada.pinta()`).

```sh
node nevada/pruebas/fisica.mjs              # masa, reposo, surco, bola, alud y milisegundos
python3 -m http.server 8123                 # en la raíz, para las dos de abajo
node nevada/pruebas/gestos.cjs              # toques de verdad sobre la página en marcha
node nevada/pruebas/captura.cjs carpeta movil inicio surco bola alud7 blando5 duro5 abajo26
```

`fisica.mjs` admite `basico`, `sitios` (un alud por sitio) o números de semilla para repartir el trabajo; los milisegundos solo se juzgan entera y sin nada más en marcha.
