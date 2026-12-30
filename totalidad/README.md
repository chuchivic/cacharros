# Totalidad

El eclipse total de sol del 2 de agosto de 2027, desde un cerro a 300 m sobre Tarifa, con el Estrecho delante y África al otro lado. Llevas en la mano unas gafas de eclipse de cartón: con ellas puestas sólo se ve el sol, mordido y naranja; sin ellas, deslumbra. La luz se vuelve de plata y baja la temperatura, callan los pájaros y empiezan los grillos, y la sombra de la Luna llega por el oeste a 4.600 km/h. Entonces, y sólo entonces, **hay que quitarse las gafas**: la corona, Venus, Júpiter, las estrellas y un atardecer alrededor de todo el horizonte. Realidad virtual para Meta Quest 2 en el navegador de las gafas (WebXR), sentado y sin moverse. También se ve en una pantalla normal.

![La totalidad: la corona, Venus encima del sol y el atardecer en el horizonte](docs/corona.jpg)

Bajo el olivo, la sombra se llena de lunitas: cada hueco entre las hojas hace de cámara oscura y pinta el sol mordido en el suelo.

![La sombra del olivo, llena de lunitas](docs/olivo.jpg)

Web estática, sin compilación ni servidor propio. Three.js r188 va incluido en `vendor/three` (licencia MIT) y la letra es Barlow Condensed (SIL OFL 1.1, en `vendor/fuentes`). El terreno, el cielo, las mallas y el sonido se generan en el momento.

## Estado

| Fase | Contenido | Estado |
|---|---|---|
| 1 | El viaje entero con dos ritmos, las gafas que se ponen y se quitan, las lunitas, la sombra, la totalidad y el sonido | Hecha. Probada en pantalla y con capturas en un navegador sin ventana; **falta probarla en las gafas** |
| 2 | Ajustes después de probarla: fps, la distancia a la que se ponen las gafas, vibración, volumen y si se leen los letreros y se ven las perlas | Pendiente |

En pantalla se dibuja con entre 5 y 12 llamadas y unos 110.000 triángulos. Los fps, el gesto de las gafas en la mano, la vibración y el volumen **no están comprobados en el dispositivo**.

**Abrirlo:** https://cacharros.eu/totalidad/, en el navegador de las gafas o en cualquiera con WebGL2.

## Manejo

| | Gafas | Pantalla |
|---|---|---|
| Mirar | Mover la cabeza | Arrastrar |
| Ponerse las gafas de eclipse | Acercarse a la cara el mando derecho, que las lleva | «Poner gafas», G o Espacio |
| Quitárselas | Apartar la mano de la cara | Lo mismo otra vez |
| Repetir al final | Gatillo | Espacio |
| Centrarse | A o X | |
| Ir a otra experiencia | Mantener B o Y | |
| Empezar otra vez / sonido / salir | | R / M / Esc |

Mirar el sol sin gafas deslumbra (un blanco que sube despacio, sin destellos) y un letrero pide ponérselas, salvo en la totalidad. El reloj de la muñeca izquierda da la hora, la temperatura y cuánto sol queda; en la totalidad, lo que falta. Una vibración suave marca cada 10 % de sol tapado, y una más fuerte, la llegada de la sombra.

| Ritmo | Dura | La totalidad |
|---|---|---|
| Corta | 4 min | 79 s, más deprisa que de verdad |
| Entera | 7 min 24 s | 4 min 38 s, como allí |

Quien llega desde otra experiencia entra siempre en la corta.

### Parámetros de la URL

`?fps` medidor · `?modo=corta` o `entera` entra directamente en pantalla · `?u=118` empieza en ese segundo del viaje · `?gafas` empieza con ellas puestas · `?mira=95,38` mira a ese acimut y altura (grados) · `?escala=0.8` resolución en las gafas.

## El viaje

Segundos de la corta; la hora es la del eclipse de verdad.

| Segundos | Hora | Qué pasa |
|---|---|---|
| 0 - 12 | 10:05 | Ya va mordido un cuarto. Sentado en la silla, con las gafas de cartón en la mano |
| 12 - 26 | 10:20 | Bajo el olivo, las lunitas |
| 26 - 54 | 10:35 | La luz se vuelve de plata y las sombras, demasiado nítidas. El reloj marca cómo baja la temperatura. Callan los pájaros y salen los grillos |
| 54 - 100 | 10:44 | Las bandas de sombra corren por el suelo. La sombra de la Luna asoma por el oeste, detrás a la derecha, y llega como un muro |
| 100 - 118 | 10:45 | Al sol con las gafas: el último hilo se rompe en perlas |
| 118 | 10:45:11 | 2.º contacto: hay que quitárselas. El anillo de diamante y la corona |
| 118 - 197 | 10:47 | La totalidad: corona con serpentinas y protuberancias rosas, Venus, Mercurio, Júpiter, Saturno y las estrellas más brillantes, y el atardecer en todo el horizonte |
| 184 - 197 | 10:49 | Aviso: vuelve el diamante y hay que ponérselas otra vez |
| 197 - 245 | 10:49:49 | 3.er contacto. La sombra se va por el este, vuelven la luz y los pájaros. Letrero final y, en las gafas, el botón para ir a otra experiencia |

En la entera, la totalidad dura lo que en Tarifa y el final llega a los 444 s. Las parciales se comprimen: el reloj del eclipse va a su paso (×1) alrededor de los contactos y mientras llega la sombra, y deprisa en el resto (`js/viaje.js`, con una interpolación monótona entre puntos fijos).

## Los datos

| Dato | Valor | De dónde |
|---|---|---|
| Contactos en Tarifa (hora oficial, UTC+2) | 1.º 09:40:54 · 2.º 10:45:11 · máximo 10:47:29 · 3.º 10:49:49 · 4.º 12:00:47 | IGN, tabla por municipios |
| Totalidad en Tarifa | 4 min 38 s; magnitud 1,07 | IGN |
| El sol en el máximo | Acimut 95°, altura 38° (al este, a media altura) | IGN; 95,3° y 38,2° con astronomy-engine desde el cerro |
| La banda en España | Ceuta y Melilla, casi toda la provincia de Cádiz, parte de la de Málaga y el sur de Granada y Almería. Ceuta tiene la más larga de España, 4 min 48 s | IGN |
| La sombra | Unos 236 km de ancho y 1,29 km/s (4.600 km/h) sobre el suelo al pasar por el Estrecho | Anchura, EclipseWise; velocidad, calculada con astronomy-engine |
| Planetas en el máximo | Venus a 3° del sol (magnitud −4), Mercurio 10° por encima, Júpiter abajo a la izquierda, Saturno al oeste | astronomy-engine |
| El máximo del eclipse | 6 min 23 s, en Egipto | EclipseWise |
| El siguiente total en España | 2053 | IGN |

Fuentes: [IGN, el eclipse del 2 de agosto de 2027](https://astronomia.ign.es/es/web/guest/eclipses-de-sol-y-luna/eclipse-total-sol-de-2-de-agosto-2027) · [IGN, tabla por municipios](https://eclipses.ign.es/eclipse-total-sol-de-2-de-agosto-2027.html) · [EclipseWise](https://eclipsewise.com/solar/SEprime/2001-2100/SE2027Aug02Tprime.html) · [ESA, mapa de la totalidad en España](https://www.esa.int/ESA_Multimedia/Images/2026/05/Total_solar_eclipse_2_August_2027_Map_of_totality_in_Spain) · [astronomy-engine](https://github.com/cosinekitty/astronomy) (sólo para calcular; no va en la página).

**Lo que es cierto:** las horas, la duración, dónde está el sol, por dónde entra la Luna (arriba, algo a la derecha), la velocidad, el rumbo y el ancho de la sombra, los planetas y las estrellas, que la temperatura baje 3 o 4 °C, las lunitas bajo un árbol, las bandas de sombra, las perlas de Baily y el anillo de diamante, y el atardecer alrededor: es la luz de fuera de la sombra, a más de 100 km. **Lo que no:** el sol y la Luna se dibujan tres veces más grandes, para que quepan las perlas; el sol no se mueve (en ese rato subiría unos 8°); la sombra es una elipse con el borde suave; la costa es aproximada y el cerro, inventado; y el sonido de los pájaros no sale de grabaciones.

En un eclipse de verdad, al sol sólo se mira con gafas homologadas (ISO 12312-2), y sin ellas únicamente durante la totalidad.

## Cómo está hecho

- Quien mira está quieto en el origen y la vista nunca gira sola. La escena va en metros, con -Z hacia el sur-sureste (`FRENTE`).
- `js/viaje.js`: el guion, sin gráficos (se mide con `node totalidad/pruebas/viaje.mjs`). Pasa de segundos del viaje a segundos de eclipse, coloca la Luna sobre el sol, calcula cuánto sol queda y dónde está la sombra en el mapa, y de ahí la luz, la plata, la noche, la temperatura (con retraso, como el aire), los pájaros, las chicharras y los grillos y los avisos.
- `js/cielo.js`: el cielo en un solo sombreador. Para cada rayo suma la luz del aire en ocho alturas según lo lejos que quede del borde de la sombra: así salen el muro que llega por el oeste y el anillo de atardecer. Lleva el sol con su oscurecimiento al borde, la Luna con el borde de valles (las perlas), la corona, la cromosfera, las protuberancias y el destello. Con las gafas puestas sólo deja pasar la fotosfera, naranja. Los planetas y las estrellas son puntos que salen con la noche.
- `js/paisaje.js`: la costa son dos polígonos (España y África) en km; el relieve sale de la distancia a la costa, el Peñón, Yebel Musa y el Rif. Un solo anillo de 120 × 400 vértices llega a 160 km; lo lejano se acerca en el sombreador sin cambiar de dirección para caber en el plano lejano, con la curvatura de la Tierra. El agua se decide por píxel con la distancia a la costa interpolada. El olivo es un montón de esferas, y su sombra no es un mapa: el sombreador del suelo corta el rayo hacia el sol con ellas. En los huecos pinta el sol mordido, invertido como en una cámara oscura, y suavizado con `fwidth` para que no parpadee. También están las bandas de sombra, la silla y los molinos.
- `js/main.js`: une todo; los letreros, el gesto de las gafas (en las gafas, la distancia del mando derecho a la cabeza; en pantalla, una animación), el deslumbramiento, la vibración y el paso a otra experiencia con `../virtual/siguiente.js`.
- `js/manos.js`, `js/jugador.js`, `js/obra.js`, `js/mundo.js`, `js/fps.js`: las manos con el reloj y las gafas de cartón, la cabeza y el fundido, las mallas de color liso, las luces y el revelado comunes, y el medidor. `js/sonido.js`: todo el sonido, sintetizado (viento, pájaros, gaviotas, chicharras, grillos, el zumbido de la sombra y el acorde de la totalidad).

**Contra el mareo:** no hay movimiento ni giro, nada cambia de golpe y el deslumbramiento sube y baja despacio.

## Licencia

Three.js (MIT) y Barlow Condensed (SIL Open Font License 1.1), incluidos en `vendor/`. Los datos del eclipse son del Instituto Geográfico Nacional y de EclipseWise, y lo demás se calculó con astronomy-engine (MIT), que no se distribuye. Nada más viene de fuera.
