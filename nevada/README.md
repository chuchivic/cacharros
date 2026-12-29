# Nevada

Un juego de diez segundos: bajas con esquís y un farol, tus huellas cortan la placa y el alud te persigue. Entre bajada y bajada, la nieve se toca con el dedo. Es una **prueba**: no sale en la portada ni en la lista, y lleva `noindex`.

WebGL2 y módulos, sin bibliotecas ni nada de fuera: mallas, texturas y sonido se calculan al cargar.

## La bajada

Un toque corto y sale, por donde se haya tocado. Con el dedo, apartarlo de donde se apoyó gira; soltar es ir recto. Con ratón, el puntero; con teclado, Intro y las flechas.

- **Recto** se salva con unos 15 m y casi sin puntos. **Cada curva frena**, y se puntúa por ir a menos de 14 m del alud: cuanto más cerca, mucho más.
- **Los montoncitos** son rampas (dos, sobre la placa): en el aire, puntos dobles y casi no se gira. **Los árboles** frenan en seco. La valla del prado se salta sola.
- **El sitio decide el alud:** por el lado blando, polvo; por el duro, bloques; por el centro, la ladera entera.
- **Si llega,** frena en la plaza y se dice lo que ha faltado: lo más cerca que ha estado el alud desde poco después del corte. **Si lo pilla,** rueda, asoman los esquís, sale y se sacude. Los puntos se pierden.
- La mejor puntuación se guarda en el aparato (`nevada-mejor`).

## La nieve, cuando no se baja

Decide lo que hay bajo el dedo:

- **Arrastrar** abre un surco. Lo apartado va a los lados y lo pisado queda más denso.
- **Empezar en un montoncito** hace una bola, que crece con lo que recoge y deja rastro. Al soltarla, sigue sola.
- **Insistir en lo alto** (unos 2 s) agrieta la placa, la parte y baja un alud, distinto según dónde se rompa. Lo que queda sin caer se puede soltar después, o con el primero aún bajando.
- Después salen los vecinos con la pala (20 s), nieva (66 s) y la ladera vuelve a su sitio.

Si nadie toca, a los nueve segundos rueda un montoncito solo (no con «reducir movimiento»). Con teclado: flechas para mover, espacio para apretar.

## Archivos

| Archivo | Qué lleva |
| --- | --- |
| `js/terreno.js` | La forma de la ladera y dónde está cada cosa |
| `js/fisica.js` | La nieve. No sabe nada de la pantalla y corre en node |
| `js/esquiador.js` | El esquiador y las reglas de la bajada. Tampoco sabe nada de la pantalla |
| `js/escena.js` | Mallas: casas, iglesia, árboles, coches, vecinos, el esquiador |
| `js/sombras.js` | Todos los sombreadores |
| `js/sonido.js` | El sonido, calculado |
| `js/gl.js` | Ayudas de WebGL2, las de `lo-que-nada` con un arreglo para listas de uniformes |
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

## Cómo funciona la bajada

`esquiador(s, arboles)` va sobre una `nevada` y se adelanta con `paso(dt)`, después del de la nieve. Estados: `arriba`, `baja`, `llega` y `pillado` (`rueda`, `hundido`, `sale`).

**Velocidad.** La pendiente en la dirección en que va, menos 0,5, menos 0,0095·v², menos 0,22·v·giro. Sale de z = −172 a 6 m/s; al pasar de −164 llama a `s.corta()`, que rompe la placa por ahí.

**La ola.** Al insistir con el dedo, la placa cae casi de golpe. En la bajada se desmorona de arriba abajo: `s.ola` es la z por la que va, empieza 12 m detrás del esquiador y suelta los bloques al pasar. Así se juega desde el primer segundo. En la placa, el hueco se mide hasta la ola; si lo adelanta, se le hunde el suelo.

**El paso del alud.** Con la física sola, quien va recto lo deja a 50 m. Por eso la nieve en marcha tiende a su propia velocidad, `s.ritmo`: unos 16,5 m/s, algo menos arriba y algo más si se queda atrás. A menos de 6,5 m se acopla a la del esquiador: si va recto, un poco menos, y se escapa; si va en curva, un poco más, y se lo come. Con `ritmo` 0 y `brio` 1 la nieve es la de siempre.

**Pillado** es estar un momento en nieve honda que va más deprisa que él; si va más despacio, solo frena.

**El hueco del final.** `s.refugio` es un círculo donde la nieve no entra: el radio es lo que ha faltado, con 3 m como poco para que se le vea.

**La cámara** va delante, ladera abajo, y sube al llegar para verlo por encima de los tejados. Entre ella y el esquiador el polvo se aparta (`claro`), los pedruscos no se dibujan (`estorba`) y los árboles se transparentan. El farol (`uFarol`) alumbra la nieve y enciende la nube por dentro.

**Otra.** Cada bajada estrena la misma ladera detrás de una racha blanca (`velo`). A los nueve segundos de acabar, la cámara vuelve atrás.

## Lo que no se ve a primera vista

- El toque corto se mide con la hora del propio toque, no con la del cuadro: en un móvil lento también vale. Más de 0,26 s o 9 px ya es tocar la nieve.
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
python3 -m http.server 8123                 # en la raíz, para las que abren la página
node nevada/pruebas/bajada.mjs              # reglas de la bajada, con jugadores de mentira
node nevada/pruebas/gestos.cjs              # tocar la nieve, con toques de verdad
node nevada/pruebas/partidas.cjs dedo       # partidas enteras: dedo, raton o teclas
node nevada/pruebas/captura.cjs carpeta movil inicio surco bola alud7 blando5 duro5 abajo26
```

`fisica.mjs` admite `basico`, `sitios` (un alud por sitio) o números de semilla para repartir el trabajo; los milisegundos solo se juzgan entera y sin nada más en marcha.
