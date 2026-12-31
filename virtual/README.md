# El cuarto y pasar de una experiencia a otra

## El cuarto

`index.html`, `cuarto.css` y `cuarto.js`: la entrada a las experiencias virtuales. Una habitación de noche con una estantería y un objeto por experiencia; se coge uno, se sujeta hasta que se llena el aro y se va allí. Primera versión, probada con emulador; **falta en las gafas**. Todavía no se puede volver al cuarto desde dentro de una experiencia.

- **Los objetos salen de `DEMOS`**, en `siguiente.js`: arriba las tranquilas y debajo las rápidas, hasta cinco por balda (`POR_BALDA`) y repartidas por igual. Una nueva aparece sola; caben cuatro baldas (`ALTURAS`) y están las cuatro puestas, con sitio para cuatro tranquilas más y una rápida. Después hará falta una quinta altura.
- Coger, el aro y el viaje son los de `Siguiente`, con `sitios`: cada objeto fijo en su balda y siempre abierto.
- Brillan los que no se han abierto (`cacharros.abiertos`, lo mismo que usa la portada).
- La estantería se pone delante y a la altura de los ojos al entrar, y otra vez con A o X. Sus patas se hunden en el suelo para valer a cualquier altura.
- No hay luces de three: la lámpara y la luna se calculan en el sombreador, con todo el cuarto en una malla. Nada de las experiencias se descarga hasta acercar la mano a su objeto.
- Sin gafas: el ratón señala y entra; con el dedo, el primer toque enseña la ficha. Con teclado, el tabulador recorre los objetos.

## Pasar de una a otra

`siguiente.js` pone delante unos objetos, uno por experiencia: se coge uno, se sujeta hasta que se llena el aro y se va allí sin quitarse las gafas. Salen solos al acabar o manteniendo B o Y (sin mandos, un dedo en la otra muñeca). Se ven tres y «Más».

**Cómo se entera quien va dentro.** A los dos segundos de entrar sale delante, abajo, un letrero con el mando dibujado y «Mantén B o Y para ir a otra experiencia», y se va solo a los siete. Vuelve si se suelta el botón antes de tiempo, con una barra que se llena mientras se mantiene. Sin mandos dice lo de la muñeca. Lo pone `Siguiente`, sin hacer nada en cada experiencia; con `pista: false` no sale (Remolino, que ya lo dice en su cartel).

**Cada experiencia virtual nueva entra en esta interacción y obliga a revisarla** (pedido por Jesús, 27 de diciembre de 2026).

## Añadir una

1. En la portada, va en el cajón «Virtual»: así, al cogerla, pone «Experiencia VR» antes de entrar. Ponle también `data-min`.

   En su `index.html`, justo bajo el enlace de volver, `<p class="aviso-vr">Experiencia VR. Aquí la ves en esta pantalla, sin gafas.</p>` (con `../volver.css`); sale cuando `main.js` pone `data-vr` a `no`. Tiene que verse sin bajar en el móvil.

   Y antes de cualquier módulo: `<script src="../virtual/llega.js"></script>`. En el texto de ayuda: «Para ir a otra experiencia, mantén B o Y».
2. En `siguiente.js`: su objeto en `FORMAS` y su entrada en `DEMOS` (`nombre`, `forma`, `min`, `frase`, `tranquila` si no marea, `tambien` con los datos que convenga traer antes).
3. En su `main.js`:
   - `new Siguiente({ yo, padre, vibra, alIr, lleva, sonido })`; `padre` es lo que viaja con quien mira.
   - En cada fotograma, con las gafas puestas: `saca({ …, fin: true })` si ha acabado y `actualiza(dt, manos, cabeza, frente)`. Las manos se dan con `aMandos` o `deMano`.
   - Mientras `sig.abierto && !sig.fin`, el viaje se para (`frena`, o lo que pare su reloj) y lo que hagan las manos no cuenta para nada más.
   - Pásale `renderer`: con el menú de las gafas delante (`sig.tapada`), el viaje también espera. Mientras frena o arranca (`sig.tira`), cierra la vista con la viñeta aunque el modo no la lleve.
   - En los sombreadores, `projectionMatrix * (viewMatrix * p)`, con ese paréntesis: sin él, lejos del origen se pierde precisión y lo que está muy junto parpadea.
   - Si sin mandos también se puede repetir, `otraConManos` dice cómo en el letrero del final (Objetos perdidos: un pellizco al aire). Sin él, sale lo del gatillo.
   - El gatillo no repite si `sig.suyo(manos)`. `guarda(true)` al repetir y al salir.
   - Al cargar: `await viene(yo)`; si devuelve algo, entrar en las gafas, y si falla, `botonSeguir`.

## Revisar

- ¿Se ve y se alcanza en el cuarto?
- ¿Tapa algo importante el letrero de B o Y al entrar?
- ¿Caben todas en páginas de tres? ¿Tras una rápida sigue habiendo una tranquila a la vista?
- ¿Usa ya B o Y para otra cosa? Como en Parquesol: el toque corto hace lo suyo al soltar.
- ¿Coger con el gatillo dispara algo más dentro de la experiencia?
- ¿Se ven los objetos, o algo de la escena los tapa?
- Probar el viaje de ida y el de llegada.

`prueba/` es la página con la que se comprobó que cambiar de página no saca de la realidad virtual.
