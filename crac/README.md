# Crac

Un tornillo de banco sujeta una cosa por abajo y tu dedo la coge por arriba. Se dobla o se estira hasta que se parte, y cada material lo hace a su manera.

https://cacharros.eu/crac/

**Versión de prueba.** No sale en la portada ni en la lista. Faltan probarla en un móvil de verdad, el cobre, el chocolate y el nitinol, las curvas de fuerza, «¿Por qué?», compartir, contar visitas y la foto.

## Cómo se toca

- **Espagueti**: se dobla hasta que salta. Entonces el tiempo se frena y se ve el latigazo, en blanco, que parte los demás trozos. Después, arrastrar de lado rebobina.
- **Clip**: poco doblado, vuelve; más, se queda torcido. A un lado y a otro, el doblez se calienta y acaba partiéndose.
- **Plastilina de silicona**: despacio se hace un hilo; de un tirón se parte en seco. Si se deja sola, se va cayendo.
- El botón del material que está puesto pone otro igual.
- Con teclado: flechas (con Mayúsculas, de un tirón), espacio suelta e Intro pone otra.

Se recuerda en `localStorage` (`crac`) en cuántos trozos ha salido cada espagueti, lo que más ha aguantado un clip y lo que más se ha estirado la plastilina.

## Archivos

| Archivo | Qué hace |
|---|---|
| `js/materiales.js` | Los números de cada material. Aquí se ajusta casi todo |
| `js/varilla.js` | El motor. No sabe nada de la pantalla |
| `js/palo.js` | Los trozos ya sueltos: caen, botan y se pueden coger |
| `js/piel.js` | La malla, que se puede partir por cualquier tramo |
| `js/escena.js` | El tornillo, la luz, la cámara y el color de cada material |
| `js/sonido.js` | Todo el sonido, calculado |
| `js/main.js` | El dedo, las fases, las frases y la película que se rebobina |

## Cómo funciona

Una varilla son unos 25-40 puntos en un plano, con tramos que casi no se estiran y que se resisten a doblarse. Se avanza con pasos muy cortos (cientos por cuadro), sin atajos, porque la onda que recorre el espagueti es justo lo que hay que ver.

1. **El espagueti.** Cada punto se parte si pasa un rato por encima de su curvatura límite. **La cascada no está guionizada**: al partirse, la punta libre se endereza, manda una onda que dobla más lo que aún estaba entero y salta otra vez. Es lo que explicaron Audoly y Neukirch en 2005. El número de trozos depende de `tarda`: con menos, salen más.
2. **El clip.** Pasado `kCede`, el doblez se queda. Cada punto se endurece al principio, se cansa con todo lo que se dobla y, al gastar su `aguante`, se parte. Lo que se gasta doblando se convierte en calor.
3. **La plastilina.** Cada tramo es un muelle que olvida lo que medía en `tau` segundos: si se tira más deprisa, no le da tiempo y se parte. El hilo sale solo, porque lo fino se estira más deprisa que lo gordo.

Mientras está en la mano, el espagueti usa una onda más lenta (`cMano`): la forma es la misma y cuesta la mitad. Al partirse pasa a la de verdad. Cuando acaba la cámara lenta, los trozos dejan de ser varillas y pasan a ser palos rígidos.

## Qué es truco

- Todo se dibuja más gordo de lo que es, para que se vea en un móvil.
- El espagueti se coge como con dos dedos, que también lo giran: así se dobla en arco. El clip y la plastilina se cogen por un punto.
- El cronómetro cuenta el tiempo de la simulación, hecha para un espagueti de 25 cm. No es una medida.
- El rojo del doblez del clip no se ve en uno de verdad; el calor sí se nota con el dedo.
- Los números de la plastilina están puestos a ojo para que quepa en la pantalla.

## Pruebas

- `node crac/pruebas/fisica.mjs [espagueti|clip|plastilina]`: la física sin pantalla.
- `node crac/pruebas/gestos.cjs [dirección] [carpeta de fotos] [espagueti|clip|plastilina|raton]`: los gestos en un navegador. Necesita Playwright; el navegador, en `CHROME`.
