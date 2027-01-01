# Crac

Un tornillo de banco sujeta una cosa por abajo y tu dedo la coge por arriba. Hay seis, y cada una responde a su manera: se parte, se cansa, se endurece, se estira, se ablanda o se acuerda.

https://cacharros.eu/crac/

Falta probarlo en un móvil de verdad.

## Cómo se toca

- **Espagueti**: se dobla hasta que salta. Entonces el tiempo se frena y se ve el latigazo, en blanco, que parte los demás trozos. Después, arrastrar de lado rebobina.
- **Clip**: poco doblado, vuelve; más, se queda torcido. A un lado y a otro, el doblez se calienta y acaba partiéndose.
- **Alambre de cobre**: lo doblado se endurece y, al enderezarlo, cede al lado. Arriba salen los grados que le quedan de torcido. El mechero lo ablanda.
- **Plastilina de silicona**: despacio se hace un hilo; de un tirón se parte en seco. Si se deja sola, se va cayendo.
- **Chocolate**: de la nevera se parte por la raya. Con el mechero se ablanda y se dobla.
- **Cuchara de nitinol**: se deja hecha un ocho, se le acerca el mechero y se endereza sola.
- **El mechero** está en la mesa y se arrastra con el dedo. Solo sale donde hace algo.
- El dibujo del material que está puesto pone otro igual («Otro»).
- **«¿Por qué?»** sale cuando ya ha pasado lo suyo: qué ocurre por dentro, dibujado, y las curvas de todo lo que se ha doblado. Las que faltan se tocan y llevan a su material.
- Con teclado: flechas (con Mayúsculas, de un tirón), espacio suelta, F acerca el mechero e Intro pone otra.

Se recuerda en `localStorage` (`crac`): en cuántos trozos ha salido cada espagueti, lo que más ha aguantado un clip, lo que más se ha estirado la plastilina, y una curva de cada material.

## Archivos

| Archivo | Qué hace |
|---|---|
| `js/materiales.js` | Los números de cada material. Aquí se ajusta casi todo |
| `js/varilla.js` | El motor. No sabe nada de la pantalla |
| `js/palo.js` | Los trozos ya sueltos: caen, botan y se pueden coger |
| `js/piel.js` | La malla, que se puede partir por cualquier tramo. Redonda, o con `forma` (la barrita y la cuchara) |
| `js/escena.js` | El tornillo, el mechero, la luz, la cámara y el color de cada material |
| `js/curva.js` | La curva de fuerza que se dibuja detrás |
| `js/porque.js` | «¿Por qué?»: los textos, los dibujos de dentro y las seis gráficas |
| `js/sonido.js` | Todo el sonido, calculado |
| `js/main.js` | El dedo, las fases, las frases y la película que se rebobina |

## Cómo funciona

Una varilla son unos 25-40 puntos en un plano, con tramos que casi no se estiran y que se resisten a doblarse. Se avanza con pasos muy cortos (cientos por cuadro), sin atajos, porque la onda que recorre el espagueti es justo lo que hay que ver.

1. **El espagueti.** Cada punto se parte si pasa un rato por encima de su curvatura límite. **La cascada no está guionizada**: al partirse, la punta libre se endereza, manda una onda que dobla más lo que aún estaba entero y salta otra vez. Es lo que explicaron Audoly y Neukirch en 2005. El número de trozos depende de `tarda`: con menos, salen más.
2. **El clip.** Pasado `kCede`, el doblez se queda. Cada punto se endurece al principio, se cansa con todo lo que se dobla y, al gastar su `aguante`, se parte. Lo que se gasta doblando se convierte en calor.
3. **El cobre.** Lo mismo que el clip, pero cede antes y se endurece mucho más (`dura`, `acritud`). Que no se pueda enderezar sale solo: lo ya doblado aguanta más que lo de al lado.
4. **La plastilina.** Cada tramo es un muelle que olvida lo que medía en `tau` segundos: si se tira más deprisa, no le da tiempo y se parte. El hilo sale solo, porque lo fino se estira más deprisa que lo gordo.
5. **El chocolate.** Se parte como el espagueti, pero las rayas son más finas y aguantan menos (`forma.limite`).
6. **El nitinol.** Se queda doblado como el cobre, pero con calor lo doblado vuelve a cero.

**El calor.** Cada punto tiene su temperatura, de 0 a 1. El mechero calienta lo que tiene cerca, el calor se reparte y se va en `guarda` segundos. Entre 0,3 y 0,7 hace efecto, y cuál lo dice `fuego`: `recuece` borra lo endurecido, `funde` quita rigidez y deja que fluya, y `recuerda` devuelve la forma.

**La curva.** Arriba va la fuerza del punto que más hace. A la derecha, el doblez que multiplicado por esa fuerza da el trabajo que se pone: así el área de dentro es la energía gastada, aunque se doble por varios sitios. Por eso el clip y el cobre dibujan bucles, y los del cobre crecen.

Mientras está en la mano, el espagueti usa una onda más lenta (`cMano`): la forma es la misma y cuesta la mitad. Al partirse pasa a la de verdad. Cuando acaba la cámara lenta, los trozos dejan de ser varillas y pasan a ser palos rígidos.

## Qué es truco

- Todo se dibuja más gordo de lo que es, para que se vea en un móvil.
- El espagueti se coge como con dos dedos, que también lo giran: así se dobla en arco. Lo demás se coge por un punto.
- El cronómetro cuenta el tiempo de la simulación, hecha para un espagueti de 25 cm. No es una medida.
- El rojo del doblez del clip no se ve en uno de verdad; el calor sí se nota con el dedo.
- Un mechero no calienta tan deprisa un alambre, y el chocolate no aguantaría la llama sin quemarse.
- Los números están puestos a ojo para que cada cosa quepa en la pantalla y en un minuto. Las curvas enseñan la forma, no valores: cada gráfica va a su escala.
- Los dibujos de dentro son esquemas. El del espagueti no: es la rotura que acabas de hacer.

## Pruebas

- `node crac/pruebas/fisica.mjs [espagueti|clip|cobre|plastilina|chocolate|nitinol]`: la física sin pantalla.
- `node crac/pruebas/gestos.cjs [dirección] [carpeta de fotos] [espagueti|clip|cobre|plastilina|chocolate|nitinol|porque|raton]`: los gestos en un navegador. Necesita Playwright; el navegador, en `CHROME`. Mejor de dos en dos: con más a la vez, se agota la tarjeta gráfica. Con `portada` hace la foto de la portada y sus recortes.
