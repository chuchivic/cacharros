# Pon la Luna en su sitio

A qué distancia está la Luna de verdad. Se coloca a ojo, se mide con Tierras en fila y se ve cómo sería la noche si estuviera donde la has puesto.

**Pruébalo:** https://chuchivic.github.io/cacharros/luna/

## Cómo va

1. **Poner la Luna.** Se arrastra. Al llegar cerca del borde el espacio se agranda, así que cabe la distancia de verdad: no hay trampa. «Ahí está» la deja.
2. **Medir.** Salen Tierras de una en una, se paran donde la pusiste y siguen hasta la de verdad. Caben 29 y media: la treinta rebota. Un toque acelera la cuenta. Después, un destello va y viene a la velocidad de la luz.
3. **La noche.** Un pueblo de costa, con la Luna a la distancia que elegiste. «Devuélvela» la aleja y baja el mar.
4. **Al acabar**, tirando hacia abajo la Luna se acerca otra vez, y con ella el agua.

Si se acierta (12 % de margen), se salta la noche cambiada. Con teclado: arriba y abajo alejan y acercan, e Intro sigue.

## Cómo funciona

- `js/cuentas.js`: los números. Una unidad es una Tierra de lado a lado.
- `js/espacio.js`: la Tierra, la Luna y el tren de Tierras, con cámara sin perspectiva. En vertical la Luna queda arriba; en apaisado, a la derecha.
- `js/noche.js`: el cielo, el mar, el pueblo, las barcas, el gato y los anillos.
- `js/sonido.js`: todo calculado.
- `js/main.js`: el dedo, las fases (`pon`, `cuenta`, `luz`, `noche`, `suya`, `vuelve`, `fin`), la cámara y las frases.
- `mapas/`: la Tierra (de `orbita/mapas`, con las nubes ya puestas: `herramientas/mapas.py`), la Luna y su relieve. Son imágenes de la NASA que traen los paquetes de npm three-globe y globe.gl (MIT).

Usa [three.js](../vendor/three-0.180.0/).

### Lo que es de verdad

- **Los tamaños** de la Tierra y la Luna, y la distancia media: 384.400 km de centro a centro. Entre las dos superficies caben 29,5 Tierras; por eso «dejaste sitio para» cuenta lo mismo, el hueco.
- **La Luna en el cielo** mide lo que mediría vista desde el suelo a esa distancia. La vista es de 23 grados de ancho en vertical, como un objetivo largo, para que la real no sea un punto.
- **La marea** crece con el cubo de la cercanía. El agua sube lo que subiría en mar abierto, 27 cm por esa cuenta.
- **La luz** tarda 1,26 segundos, los mismos que en la realidad de suelo a suelo.
- **Los anillos** salen por debajo del límite de Roche, 1,44 Tierras de centro a centro.

### Lo que no lo es

- El mar se para en 21 metros (`TOPE`), para que quede algo de pueblo y la torre. A tres o cuatro Tierras ya subiría mucho más.
- El cielo se aclara menos de lo que tocaría con una Luna tan grande.
- La Luna no se mueve: tan cerca cruzaría el cielo mucho más deprisa.

## Pruebas

- `node luna/pruebas/cuentas.mjs`: los números contra los conocidos.
- `node luna/pruebas/fotos.cjs [carpeta] [escenas]`: con la raíz del repo servida en el puerto 8000, partidas enteras con capturas y gestos de verdad. Las escenas se pueden lanzar a la vez en varias órdenes.
- En la dirección, `?fps` enseña los cuadros por segundo y `?para` no arranca el reloj (se adelanta con `luna.haz(segundos)`).
