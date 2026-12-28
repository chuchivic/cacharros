# La Gioconda en ASCII

Visores HTML de la Gioconda de Leonardo da Vinci hecha con caracteres. Se abren con doble clic.

| Archivo | Qué es |
|---------|--------|
| `gioconda_color.html` | Visor a color, 200×180. Cada celda usa el carácter que mejor encaja con la forma del cuadro |
| `gioconda.html` | Visor mono 220×164, ámbar sobre negro |
| `gioconda_110.html` | Visor mono de 110 columnas |
| `gioconda_mano.html` | La mano pintada que respira (deforma las celdas del cuadro) |
| `gioconda_anim.html` | Animación a color (bucle de 11 s): la mano sube al pecho y se acaricia en círculos mientras guiña un ojo y sonríe. Espacio = pausa, ← → = fotograma, `F`, `C` |
| `gioconda_dedo.html` | Animación a color (bucle de 12 s): levanta el brazo hacia el espectador, cierra el puño y saca el dedo corazón; luego lo recoge y baja el brazo. Mismas teclas que `gioconda_anim.html` |
| `mona.jpg` | La obra original (Wikimedia Commons) |

Teclas de `gioconda_color.html`: `F` pantalla completa, `C` cubrir todo / ver entero.

Las tres versiones de la portada pintan las letras en un lienzo con `lienzo.js`, sin ninguna imagen detrás. Para que las sombras no se queden en negro, los glifos ralos se cambian por uno denso y el color se sube.

## Regenerar `gioconda_color.html`

```bash
npm install
node tools/gen.js            # escribe gioconda_color.html desde mona.jpg
node tools/gen.js --cols 240 --bg 0.6 --out prueba.html
```

Parámetros de `tools/gen.js` (entre paréntesis, el valor por defecto):

| Opción | Qué hace |
|--------|----------|
| `--cols` (200) | columnas; las filas salen solas para que el cuadro quede 2:3 |
| `--gamma` (0.62) | menor = más textura en las sombras (solo afecta a la forma) |
| `--gk` (1.3) | brillo de la tinta respecto al color real |
| `--dens` / `--dp` (0.6 / 1.35) | densidad máxima y curva de densidad de los glifos |
| `--lc` / `--lcr` (1.4 / 7) | contraste local (detalle) y radio |
| `--cgamma` / `--cwhite` / `--csat` (1 / 238 / 1) | tono del color: gamma, blanco de salida, saturación |

## Cómo funciona

1. Se reescala la foto en luz lineal a una rejilla de celdas y, además, a 4×6 submuestras por celda.
2. `tools/glyphs.json` guarda cuánta tinta tiene cada carácter ASCII en esa misma rejilla 4×6 (medido con `tools/glyphs.html` en Cascadia Mono 600). Para cada celda se elige el carácter cuya tinta se parece más a la forma del cuadro.
3. El color de cada carácter es el de la foto; no hay fondo.
4. `lienzo.js` dibuja cada glifo una vez como máscara y copia sus píxeles en un lienzo de 200×180 celdas de 6×10, que sale en 2:3.

Para volver a medir los glifos con otra fuente: abrir `tools/glyphs.html` en un navegador, copiar el JSON que escribe en pantalla a `tools/glyphs.json` (y cambiar la fuente en el visor para que coincida).

## Regenerar `gioconda_anim.html`

```bash
node tools/gen_anim.js                                       # ~1 min; usa tools/ascii_lib.js (mismo conversor que gen.js)
node tools/gen_anim.js --only 60,100 --frames-png /tmp/png   # solo PNG de prueba de esos fotogramas
```

Se deforma la propia pintura fotograma a fotograma (mano y manga como capas con máscara, codo como pivote, hueco rellenado por difusión, sombra sobre el vestido, ondulación de los dedos, párpado y comisuras) y cada fotograma se convierte a ASCII. En el HTML solo van las celdas que cambian entre fotogramas (deflate + base64). `#f=N` en la URL abre pausado en el fotograma N.

## Regenerar `gioconda_dedo.html`

```bash
node tools/gen_dedo.js        # ~1,5 min; misma técnica que gen_anim.js
```

Usa el contorno de la mano dibujado a mano (`tools/mano_contorno.json`, ajustado a los colores). Para el puño, cada dedo tiene un eje (base, ángulo, semiancho en `FING`) y los cuatro que se pliegan se acortan hacia su nudillo; el corazón se mantiene y da un pequeño latigazo al salir. El codo sube y la mano crece un 22 % para que parezca que viene hacia el espectador.
