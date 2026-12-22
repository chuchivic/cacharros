# Tictac

Un reloj de pulsera mecánico en 3D que funciona de verdad. Cada pieza se mueve porque la empuja la anterior: el muelle tira del barrilete, el tren multiplica, el escape frena y suelta diente a diente, y el volante decide cuánto dura un segundo.

**Pruébalo:** https://chuchivic.github.io/cacharros/tictac/

- **Dar cuerda**: arrastra la corona o mantén el botón. Si no se la das, el reloj acaba parándose.
- **Un solo tic**: el escape cientos de veces más despacio, con cada fase explicada y una barra para ir adelante y atrás.
- **Desmontar**: las piezas salen en el orden en que las sacaría un relojero, y el reloj anda hasta que se va el puente del volante.
- **Regular**: alarga o acorta la espiral y lee los segundos al día en un cronocomparador.
- Toca cualquier pieza para saber qué hace, de quién recibe la fuerza y a quién se la pasa. Quítala y mira qué ocurre.

## Las cuentas

21.600 alternancias por hora son 6 por segundo. La rueda de escape tiene 15 dientes y gasta dos alternancias en cada uno: 5 s por vuelta.

| Engrane | Dientes | Vuelta del eje |
|---|---|---|
| Segundos → escape | 84 / 7 | 60 s |
| Tercera → segundos | 75 / 10 | 7 min 30 s |
| Centro → tercera | 80 / 10 | 60 min |
| Barrilete → centro | 84 / 12 | 7 h |
| Cañón → minutería → horas | 36 / 12 · 40 / 10 | 12 h |

El muelle admite 6,4 vueltas: 44,8 horas de marcha.

## Pruebas

Node sin dependencias, con los mismos perfiles y la misma física que usa la página:

```
node pruebas/engranes.mjs         # relaciones y choques entre dientes
node pruebas/escape.mjs           # fases del escape y choques diente-rubí
node pruebas/marcha.mjs 24 4.6    # 24 h golpe a golpe (unos 4 minutos)
```

| Medida | Resultado |
|---|---|
| Relaciones | exactas: 60 s, 60 min y 12 h |
| Penetración entre dientes, vuelta completa de los 7 engranes | 0,00 µm |
| Separación máxima de los flancos que empujan | 0,23 µm |
| Penetración diente-rubí, vuelta completa de la rueda de escape | 0,01 µm |
| Desfase en 24 h, desde 4,6 vueltas de cuerda | +0,75 s |
| Desfase en 24 h, desde el muelle lleno | −0,78 s |
| Regulación pedida de +60 y −60 s/día, medida durante 3 h | +59,5 y −60,6 s/día |

El error propio del escape, unos 5 s al día, está compensado con la longitud de la espiral (`KCAL` en `js/fisica.js`), como se regula un reloj en el taller.

## Simulado y simplificado

**Simulado**: inercia y rozamiento de volante, áncora y tren; contactos diente-rubí sacados de sus perfiles reales; amplitud del volante como equilibrio entre muelle y rozamiento; marcha medida sobre los golpes; el tren partido en dos cuando falta una rueda; la forma de los dos muelles. El sonido se sintetiza en cada choque, según su energía.

**Simplificado**: el tren es un solo cuerpo rígido, sin golpeteo del juego entre dientes. La puesta en hora la hace un botón, no la corona, y también recoloca el segundero. El piñón de la corona es recto. Inercias, rozamientos y par del muelle son verosímiles, no medidos en un calibre existente. No hay gravedad, temperatura ni golpes. Las ruedas sin puente se ladean sin calcular su caída. Al acelerar el tiempo o con la pestaña oculta se saltan alternancias enteras.

## Por dentro

`js/perfiles.js` dentado cicloidal · `js/escape.js` geometría y tabla de contacto · `js/calibre.js` dientes y posiciones · `js/fisica.js` simulación · `js/piezas.js` y `js/formas.js` modelos · `js/materiales.js` acabados en el sombreador · `js/estudio.js` luz, sombras, profundidad de campo y calidad automática · `js/sonido.js` síntesis.

Sin compilación. Three.js 0.180 (MIT) y las tipografías Alegreya y Alegreya Sans (OFL) van incluidas en `lib/` y `fuentes/`.
