// Contenido de las dos hojas de texto. Las cifras salen de calibre.js; las medidas, de pruebas/.
import { DIENTES as D, REL, VUELTAS_CUERDA, S_VUELTA_ESCAPE } from './calibre.js';
const n = (x, d = 0) => x.toLocaleString('es-ES', { maximumFractionDigits: d });

export const hojaCuentas = () => {
  const e = S_VUELTA_ESCAPE, s = e * REL[3], t = s * REL[2], c = t * REL[1], b = c * REL[0];
  const f = (a, x, y, z, w) => `<tr><td>${a}</td><td>${x}</td><td>${y}</td><td><b>${z}</b>${w ? '<br>' + w : ''}</td></tr>`;
  return `<h2>Las cuentas</h2>
<p>Un muelle no sabe la hora. Solo empuja. Quien cuenta el tiempo es el volante, que tarda siempre lo mismo en ir y volver, y el escape, que por cada ida y cada vuelta deja pasar medio diente. Lo demás es dividir.</p>
<p>El volante hace 21 600 alternancias por hora: 6 por segundo. Cada diente de la rueda de escape gasta dos, así que ${D.escape} dientes son 30 alternancias, y 30 ÷ 6 = <b>5 segundos por vuelta</b>.</p>
<h3>Del escape al muelle</h3>
<table><thead><tr><th>Eje</th><th>Dientes</th><th>Relación</th><th>Una vuelta</th></tr></thead><tbody>
${f('Escape', D.escape + ' dientes', '30 ÷ 6', n(e) + ' s')}
${f('Segundos', D.cuarta + ' contra ' + D.pEscape, '× ' + n(REL[3], 1), n(s) + ' s', 'el segundero')}
${f('Tercera', D.tercera + ' contra ' + D.pCuarta, '× ' + n(REL[2], 1), n(t) + ' s', '7 min 30 s')}
${f('Centro', D.centro + ' contra ' + D.pTercera, '× ' + n(REL[1], 1), n(c / 60) + ' min', 'el minutero')}
${f('Barrilete', D.barrilete + ' contra ' + D.pCentro, '× ' + n(REL[0], 1), n(b / 3600) + ' h', '')}
</tbody></table>
<p style="margin-top:14px">El muelle admite ${n(VUELTAS_CUERDA, 1)} vueltas: ${n(VUELTAS_CUERDA, 1)} × 7 = <b>${n(VUELTAS_CUERDA * 7, 1)} horas</b> de marcha.</p>
<h3>Del minutero a las horas</h3>
<table><tbody>
${f('Rueda de minutería', D.minuteria + ' contra ' + D.canon, '÷ ' + D.minuteria / D.canon, '3 h')}
${f('Rueda de horas', D.horas + ' contra ' + D.pMinuteria, '÷ ' + D.horas / D.pMinuteria, '12 h', 'la aguja corta')}
</tbody></table>
<h3>De tus dedos al muelle</h3>
<p>El piñón de la corona tiene ${D.piñonCorona} dientes; la rueda de corona, ${D.ruedaCorona}; el rochete, ${D.rochete}. Una vuelta de muelle son ${n(D.rochete / D.piñonCorona, 2)} vueltas de corona, y llenarlo desde cero, ${n(VUELTAS_CUERDA * D.rochete / D.piñonCorona)}.</p>
<h3>Comprobado</h3>
<ul>
<li>24 horas simuladas golpe a golpe, sin atajos: el reloj acaba con +0,75 s si parte de 32 horas de cuerda, y con −0,78 s si parte del muelle lleno.</li>
<li>Los siete engranes, durante una vuelta completa de su rueda grande y con 40 posiciones por diente: ningún diente se mete en otro, y los flancos que empujan nunca se separan más de 0,23 milésimas de milímetro.</li>
<li>El escape, durante una vuelta de su rueda: el diente y el rubí se solapan como mucho 0,01 milésimas de milímetro, y las fases salen siempre en el mismo orden.</li>
<li>Cada golpe dura unas 11 milésimas de segundo y le repone al volante el 1,6 % de su energía.</li>
</ul>
<p style="margin-top:12px">Las pruebas están en la carpeta <i>pruebas</i> y usan los mismos perfiles y la misma física que ves.</p>`;
};

export const hojaReal = () => `<h2>Qué es real</h2>
<p>Nada está animado a mano. Un programa calcula fuerzas y choques hasta 50 000 veces por segundo, y las piezas se colocan donde dice ese cálculo.</p>
<h3>Mecánica simulada</h3>
<ul>
<li>El escape. Volante, áncora y tren tienen inercia propia, y los contactos salen de cortar el perfil del diente con el del rubí. El reposo, el retroceso, los dos impulsos, la caída y el tiro aparecen solos, con rozamiento.</li>
<li>La amplitud del volante. Nadie la fija: es el equilibrio entre lo que empuja el muelle y lo que frena el aire. Por eso cae al perder cuerda, y por eso el reloj arranca solo al dársela.</li>
<li>La marcha. Los segundos al día se miden cronometrando los golpes, como hace un cronocomparador.</li>
<li>Los engranajes. Dientes cicloidales con su número real; cada rueda gira por la relación de sus dientes.</li>
<li>Las consecuencias de quitar una pieza. El tren se parte donde falta la rueda y cada mitad sigue su propia física.</li>
<li>La forma de los dos muelles. El real conserva su longitud al enrollarse; la espiral se curva como una lámina que no se estira.</li>
<li>El tictac. Cada golpe suena cuando ocurre el choque, con el volumen que le da su energía.</li>
</ul>
<h3>Simplificado</h3>
<ul>
<li>El tren se calcula como un solo cuerpo rígido: el juego entre dientes se dibuja, pero no se simula golpe a golpe.</li>
<li>La corona no tiene posiciones. En un reloj real se tira de ella para poner la hora; aquí lo hace un botón, que también recoloca el segundero.</li>
<li>El piñón de la corona engrana con dientes rectos; los de verdad van tallados para trabajar en ángulo.</li>
<li>Las inercias, los rozamientos y el par del muelle son valores verosímiles, no medidos en un calibre existente.</li>
<li>No hay gravedad, temperatura, golpes ni magnetismo, que en la muñeca suman segundos cada día.</li>
<li>Al quitar un puente, las ruedas que sujeta se ladean y dejan de engranar. No se calcula cómo caen.</li>
<li>Con una hora por segundo se saltan alternancias enteras de dos en dos. Si dejas la pestaña oculta, igual.</li>
<li>Un tic a cámara lenta es una grabación de la simulación, para poder ir adelante y atrás.</li>
<li>El orden al desmontar es el de un relojero, pero los tornillos salen con su puente.</li>
</ul>`;
