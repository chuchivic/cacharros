# Alguien estuvo aquí

Una cueva a oscuras, en siete pasos. Dura unos cinco minutos.

1. **La antorcha.** Se enciende y se mueve por una pared.
2. **El bulto.** De frente es roca. Con la luz de lado aparece un animal que no está pintado, solo esculpido.
3. **El carbón.** Se dibuja encima. El dibujo se queda aunque la luz vuelva al centro.
4. **Las manos.** Más adentro no hay animales. Apoyas la tuya y soplas ocre alrededor: con el dedo, con el botón o con el micrófono.
5. **Se apaga.** No se puede evitar.
6. **Pasan los años.** Negro y gotas.
7. **Otra luz.** Ya no la llevas tú. Pasa junto a tu mano, no la ve, se va y vuelve.

Se maneja con dedo, ratón, lápiz o teclado (flechas y Espacio). Con «reducir movimiento», la luz no tiembla.

## Archivos

- `js/pared.js`: la roca, la luz, la antorcha y las manos en relieve, en WebGL2. Cada pincelada toma una sola luz, la de su centro.
- `js/mano.js`: la forma de la mano y el ocre que cae alrededor.
- `js/cueva.js`: la historia, los botones y los gestos. El final está en `final`: `AÑOS` son los avisos y `RUTA`, por dónde anda la otra luz.
- `js/eco.js`: el sonido, sintetizado. Viene puesto y empieza con el primer toque o tecla.
- `roca/`: altura, centro de la pincelada, color y grosor del óleo de cada pared, en apaisado y en vertical. Las hace `node taller/pared.mjs bulto-ancha` (o `bulto-alta`, `manos-ancha`, `manos-alta`), que necesita ImageMagick.
- `fuentes/`: IM Fell Double Pica y EB Garamond, con licencia SIL Open Font.

## Ojo

- El sitio del bisonte (`bis`) está repetido en `js/pared.js` y en el taller. El bisonte está solo en la altura: si se nota de frente, el borde sube demasiado deprisa.
- `lado()` aplana el relieve de frente y lo exagera de lado. No es física, es un truco.
- Las manos se guardan en `localStorage`, clave `cueva`: las seis últimas, con su sitio, su semilla y dónde se sopló. No salen del aparato.
- Del micrófono solo se mide el volumen. Se suelta al quitar la mano. No se graba ni se envía nada.
- Para mirar por dentro, en la consola: `pruebaC.sala()` pasa a las manos y, con la mano ya puesta, `pruebaC.salta(31)` va a la otra luz.

## Qué es verdad

La cueva y sus manos son inventadas. Lo de María Sanz de Sautuola en Altamira, en 1879, no: tenía ocho años y vio los bisontes del techo mientras su padre buscaba en el suelo. Él murió en 1888 y en 1902 Émile Cartailhac, que no le había creído, rectificó en «Mea culpa d'un sceptique».
