# Vidrio

Un taller al anochecer y una bola de vidrio al rojo en la punta de una caña. Si no se le da vueltas, se descuelga. Se sopla, se le hace un cuello con la pinza y una base con la paleta y, ya fría, se guarda en una estantería delante de la ventana, donde el sol la atraviesa.

https://chuchivic.github.io/cacharros/vidrio/

**Versión de prueba.** No sale en la portada ni en la lista. Faltan probarla en un móvil, el estallido por enfriarla deprisa, compartir, contar visitas y la foto de portada.

WebGL2 sin bibliotecas ni archivos de fuera: la imagen y el sonido se calculan.

| Archivo | Qué hace |
|---|---|
| `js/fisica.js` | El vidrio. No sabe nada de la pantalla |
| `js/estante.js` | La estantería: guardar, poner de pie y colocar las piezas |
| `js/sombras.js` | Los sombreadores: el taller, la estantería y el vidrio, que es el mismo en los dos |
| `js/pinta.js` | Texturas, cámara y orden del dibujo |
| `js/main.js` | Dedo, teclado, micrófono, frases, caída, cascos y cambio de vista |
| `js/sonido.js` | Horno, soplido, roce de la caña y vidrio |

## Cómo se toca

Arrastrar arriba o abajo gira la caña, que sigue sola un par de segundos. A la derecha la mete en el horno y a la izquierda la saca. «Soplar», mientras se mantiene. En Ajustes se puede soplar al micrófono. Con teclado, flechas, espacio, P (pinza) y B (paleta).

**Las herramientas** salen al dejar el dedo quieto sobre el vidrio caliente: en la punta, la paleta; en el resto, la pinza. La caña sigue girando mientras tanto, para poder hacerlo con una mano; con dos dedos, uno gira y otro aprieta. Tirando hacia fuera, la pieza se alarga.

**La estantería** tiene doce sitios. Una pieza se puede guardar por debajo de `FRIA` grados. Allí se tocan (cada una da su nota), se giran arrastrándolas y se rompen con «Romperla». Arrastrar el cielo mueve el sol.

## Cómo funciona el vidrio

Son 80 anillos de material, de la caña a la punta. Cada uno guarda su vidrio, su temperatura y su grosor, y todo va en el sistema de la caña: la caña no gira, es la gravedad la que da vueltas a su alrededor. Por eso girar compensa el peso sin ningún truco.

1. **Calor.** Se pierde por la superficie, con la cuarta potencia de la temperatura, así que lo fino se enfría antes.
2. **Viscosidad.** La del vidrio de ventana (ley de Vogel-Fulcher-Tammann), algo rebajada. De 1100 a 700 °C se hace miles de veces más duro.
3. **La piel.** La presión de dentro empuja y la tensión de la superficie redondea, cada anillo según lo blando y fino que esté. Sin soplar, el volumen se conserva. Lo caliente y fino se hincha más, pero también se enfría antes, y eso frena la burbuja.
4. **El eje.** Una viga que cede: en cada tramo se suma el peso de lo que cuelga, y se dobla más donde es delgada y está caliente. Si cuelga, además se estira y el cuello adelgaza hasta soltarse.
5. **Lo que no es redondo.** Sin girar, la burbuja sube, la pared queda desigual y al soplar sale panza por el lado fino. Girando muy deprisa se aplana en disco.

6. **Las herramientas** (`herramienta`). La pinza baja el radio alrededor de un anillo, reparte el vidrio a los lados y tensa la piel. Girando sale redondo; parada, solo aprieta por dos lados y queda aplastado. Si se tira de ella, estira los tramos entre la caña y la pinza, y si el vidrio no cede, resbala. La paleta es un plano que empuja la punta. Las dos enfrían lo que tocan.

Se rompe de dos maneras: `cae`, con el cuello demasiado fino, o `revienta`, si se sopla con la pared por debajo de `MIN`. Los mandos del tacto son las constantes del principio: `PESO`, `TENSION`, `SOPLO` y `CENTRIFUGA`.

## Cómo se dibuja

- **La sala** se pinta una sola vez, en una textura que rodea la escena. El horno, los rodillos y la caña se calculan en cada cuadro con sus rayos, porque también se ven a través del vidrio.
- **El vidrio** se dibuja cuatro veces a texturas: fuera cerca, dentro cerca, dentro lejos y fuera lejos. Luego cada rayo se dobla en las cuatro caras buscando en ellas dónde sale. Si es macizo, solo en dos.
- **El brillo del calor** depende de cuánto vidrio atraviesa el rayo: lo grueso luce y lo fino se transparenta. El color de la pieza se ve al enfriarse, también según el grosor.
- **La estantería** usa el mismo sombreador de vidrio con otro `fondo()`. Todas las piezas van juntas en las cuatro texturas, cada una con su número, así que doce cuestan casi lo mismo que una. No se ven unas a través de otras.
- **Las sombras de color** salen de lanzar un rayo de la balda al sol y ver qué parte de cada pieza cruza, con su perfil guardado en una textura (`uPerf`).
- **Límite**: solo cuenta la cara más cercana y la más lejana. Si la pieza se dobla sobre sí misma, lo de en medio no se ve.
- **Calidad**: baja sola la resolución si no llega a 40 fps, y no vuelve a subir.

## Lo que se guarda

En `localStorage`, `cacharros.vidrio`: la forma de cada pieza (unas 5.000 letras), su color y sus hilos. No sale del aparato. La pieza se corta pegada a la caña y `estante.js` la pone de pie sobre la punta; si no tiene base plana, sobre un aro de corcho. Torcida se guarda, torcida se queda.

Las notas se ajustan a una escala de cinco sonidos (`toque`, en `sonido.js`) para que tocar varias seguidas suene bien.

## Para probar

- `?fps` enseña fps, tamaño, temperatura y pared más fina. `?q=0` es la calidad ligera.
- `?para` detiene el bucle y `vidrio.haz(segundos, t => ({ w, soplo, meta, pin: ['pinza', altura, tirón] }))` adelanta el tiempo.
- `node vidrio/pruebas/fisica.mjs` comprueba la física (`-v`, con números). `node vidrio/pruebas/gestos.cjs` hace una pieza entera con el ratón y los botones. `node vidrio/pruebas/fotos.cjs CARPETA [cuáles]` hace las capturas.
