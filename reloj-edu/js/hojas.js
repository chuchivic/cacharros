import { DIENTES as D, V } from './calibre.js';
import { DEDUCIDOS } from './letras.js';
const f = (n, t, v) => `<tr><td><b>${n}</b></td><td>${t}</td><td>${v}</td></tr>`;
export const hojaCuentas = () => `<h2>Las cuentas</h2>
<p>El cuarzo está tallado para vibrar 32.768 veces por segundo. Dividido entre dos quince veces seguidas, da exactamente 1.</p>
<p>El rotor da media vuelta por segundo. A partir de ahí solo hay dientes:</p>
<table><thead><tr><th>Eje</th><th>Dientes</th><th>Una vuelta</th></tr></thead><tbody>
${f('Rotor', '', '2 s')}${f('Intermedia', `${D.pRotor} / ${D.inter}`, '12 s')}${f('Segundos', `${D.pInter} / ${D.segundos}`, `${Math.round(-1 / V.segundos)} s`)}
${f('Tercera', `${D.pSegundos} / ${D.tercera}`, '7 min 30 s')}${f('Centro', `${D.pTercera} / ${D.centro}`, '1 h')}${f('Minutería', `${D.canon} / ${D.minuteria}`, '3 h')}
${f('Horas', `${D.pMinuteria} / ${D.horas}`, '12 h')}${f('24 horas y arrastres', `${D.pHoras} / ${D.arrastre}`, '24 h')}${f('Día', `${D.dia} puntas`, '7 días')}${f('Fecha', `${D.fecha} dientes`, '31 días')}
</tbody></table>
<h3>Cuánto se equivoca</h3>
<p>Un reloj de cuarzo normal se va unos 20 segundos al mes. Eso es que el cristal vibre 32.768,25 veces en lugar de 32.768: un cuarto de golpe de más.</p>
<h3>Cuánto gasta</h3>
<p>Una pila SR621SW, habitual en relojes con estas esferillas, guarda unos 20 mAh. Si dura tres años, el reloj entero vive con menos de una millonésima de amperio.</p>
<h3>El otro camino</h3>
<p>En un reloj mecánico, el muelle empuja y el escape frena. Aquí es al revés: nada empuja hasta que el chip lo ordena. Para comparar, abre <a href="../tictac/">Tictac</a>.</p>`;
export const hojaReal = () => `<h2>Qué es real</h2>
<h3>Copiado de las fotos</h3>
<ul><li>Los textos: VICEROY, WR 150FT, las cifras del aro, las 24 horas, los días y la fecha.</li><li>Los colores, la forma de las seis agujas, los índices, las dos coronas y la correa NATO.</li><li>Las proporciones, medidas sobre la foto enderezada. El tamaño en milímetros es una estimación.</li></ul>
<h3>Deducido</h3>
<ul><li>Los textos ${DEDUCIDOS.slice(0, -1).join(', ')} y ${DEDUCIDOS.at(-1)}: en la foto los tapa una aguja.</li><li>Que es de cuarzo, por la distribución de las esferillas.</li><li>El pulsador de las 4: apenas asoma, y no se sabe qué hace.</li></ul>
<h3>El interior no es el de tu reloj</h3>
<p>Sin ver el fondo no se puede saber qué calibre lleva. Este movimiento está inventado: funciona como los de su clase, con sus mismas partes, pero ni los dientes ni la colocación son los del original. El fondo tampoco sale en las fotos.</p>
<h3>Simulado</h3>
<ul><li>El motor: imán, muescas, bobina, roce e inercia, a pasos de una centésima de milisegundo. Por eso el segundero tiembla al parar, y por eso deja de poder cuando cae la tensión.</li><li>Los engranajes, con dientes que encajan de verdad.</li><li>El dedo que empuja el día y la fecha, y el salto a las 0:00.</li></ul>
<h3>Simplificado</h3>
<ul><li>La fuerza del motor y la curva de la pila son verosímiles, no medidas.</li><li>La vibración del cuarzo está muy exagerada.</li><li>El salto de dos en dos segundos con la pila baja lo hacen muchos relojes de cuarzo, no todos.</li><li>El día y la fecha saltan a la vez. En los de verdad suele haber unos minutos de diferencia.</li></ul>
<p>Recreación no oficial. Viceroy es una marca de su propietario.</p>`;
