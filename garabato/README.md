# Garabato

Dibujas un bicho en un papel, le haces una foto y el dibujo parpadea, se estira, tira del pie que se le ha quedado pegado y sale de la hoja. Luego vive en un cuaderno con los demás dibujos.

https://chuchivic.github.io/cacharros/garabato/

Sin cámara, o sin permiso, se dibuja en la pantalla con el dedo o el ratón. También trae cuatro fotos de ejemplo y se puede elegir una foto guardada.

## Privacidad

Las fotos se analizan en el aparato y no se envían ni se guardan. Se guardan los dibujos recortados y los vídeos del despertar, en la memoria del navegador (IndexedDB). La política de seguridad de `index.html` impide que la página y su Worker conecten con otros servidores. La única excepción es el contador de visitas ([`visitas.js`](../visitas.js)), que recibe la dirección y el título de la página, de dónde vienes y el ancho de la pantalla, nunca imágenes.

Safari puede borrar esa memoria si pasas siete días sin abrir la página. Al añadirla a la pantalla de inicio, no.

## Cómo entiende el dibujo

No usa ningún modelo entrenado: el seguimiento de la hoja y la lectura del dibujo son código propio, así que no hay modelo que guardar ni licencia que acompañarlo.

- `js/hoja.js`: busca las cuatro esquinas, endereza la perspectiva y quita la sombra, el color del papel y las cuadrículas o renglones.
- `js/forma.js`: silueta, esqueleto, patas, brazos, orejas, cola, ojos y boca según la forma. También la malla, los pesos y el hueco que queda en la hoja.
  Si el contorno no se cierra, une cada cabo con el que tiene enfrente o con la línea a la que apunta, y solo se queda con las uniones que encierran un cuerpo grande para el hueco que tapan. Así no rellena el aire entre las piernas o bajo un brazo.
- `js/analisis.js` y `js/analista.worker.js`: unen esos pasos en un Worker. Si no se puede, en el hilo principal.
- `js/puntos.js`: cuando duda, enseña lo que cree y deja corregirlo. Si se equivoca sin dudar, el último dibujo tiene «Corregir» en su ficha.

El bicho es siempre el recorte de la foto. Los párpados, las pupilas, la boca y las ruedas se mueven deformando sus propios píxeles. Solo se añaden dos ojos cuando el dibujo no tiene.

## Cómo se mueve y dónde vive

- `js/cuerpo.js`: huesos con muelles, gravedad y topes en las articulaciones, dentro de una malla que procura girar sin estirarse.
- `js/bicho.js`: el carácter y el nombre, que salen de la forma.
- `js/mundo.js`: qué hacen entre ellos y qué pasa al tocarlos.
- `js/despertar.js`: la secuencia del despertar.
- `js/escena.js`: el dibujo en WebGL 2. Las piezas del cuaderno están en `mundo/` y se generan con `pruebas/generar-mundo.cjs`.
- `js/sonido.js`: voces y ruidos, generados por código.
- `js/peli.js`: el vídeo del despertar. `js/memoria.js`: lo que se guarda.
- `js/calidad.js`: ajusta la resolución y las sombras para mantener la fluidez.

## Opciones de la dirección

| Opción | Qué hace |
|---|---|
| `?debug` | Muestra la hoja detectada, los huesos y la malla, el retardo, el temblor y los fps |

## Medidas

Tomadas en Chromium, en un servidor sin GPU, con una hoja simulada de trayectoria conocida (vídeo de 1080×1920 a 30 imágenes por segundo). En un móvil serán distintas: míralas con `?debug`.

| | |
|---|---|
| Análisis de cada imagen de la cámara | 22 ms (95 %: 35 ms), 20 por segundo |
| Retardo del marco sobre la hoja | 68 ms, con 1,8 px de error |
| Temblor con la hoja quieta | 0,02 px |
| De la foto al dibujo listo | 1,1 s |
| Fotos bien entendidas a la primera (tres ejemplos, 40 variaciones de cada uno) | 115 de 120 |
| Contornos con trozos borrados que se cierran bien (diez dibujos, de uno a tres huecos por dibujo) | huecos del 4 % del ancho de la hoja: 70 de 70; 8 %: 66 de 70; 12 %: 57 de 70; 17 %: 35 de 70 |
| Física con seis dibujos | 1,0 ms por fotograma (4,3 ms con la CPU frenada ×4) |
| Triángulos de la malla vueltos | hasta el 2,3 % un instante al despertar y el 4,8 % al sacudirlo con fuerza |

## Pruebas

Con Playwright instalado y `python3 -m http.server 8123` en la raíz del repositorio:

```
node garabato/pruebas/flujo.cjs       # cámara, permiso negado, dedo, puntos, coger, lanzar, cosquillas, vídeo y memoria
node garabato/pruebas/medir.cjs       # retardo, error y temblor del seguimiento
node garabato/pruebas/variaciones.cjs # el mismo dibujo con otro pulso, giro, luz y ruido
node garabato/pruebas/abiertos.cjs    # contornos sin cerrar, comparados con el dibujo entero
node garabato/pruebas/roturas.cjs     # estado de la malla en gestos, sacudidas y lanzamientos
node garabato/pruebas/captura.cjs portada/garabato.jpg
node garabato/pruebas/generar.cjs garabato/ejemplos perro monstruo patata casa   # vuelve a crear los ejemplos
```

Las fotos de ejemplo y de prueba no son fotos reales: las dibuja y las compone `pruebas/dibujos.js`.

## Lo que viene de fuera

La letra Grandstander, con licencia OFL, en `vendor/fuente/` junto a su licencia.
