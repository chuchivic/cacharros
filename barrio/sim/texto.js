// Del dato a la frase. Nada de esto está escrito de antemano para nadie:
// cada línea sale de un hecho apuntado por la simulación (qué, con quién, dónde, por qué).
const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
export const hora = t => { const m = Math.floor(((t % 1440) + 1440) % 1440); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
export const diaSemana = t => DIAS[Math.floor(t / 1440) % 7];
const o = p => p.g === 'f' ? 'a' : 'o';
const mayus = s => s.charAt(0).toUpperCase() + s.slice(1);
const lista = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + (/^h?i/i.test(l[l.length - 1]) ? ' e ' : ' y ') + l[l.length - 1];
const al = s => s.startsWith('el ') ? 'al ' + s.slice(3) : 'a ' + s;
const en = s => /^(el toldo|la marquesina|los soportales)/.test(s) ? 'bajo ' + s : 'en ' + s;
const de = s => s.startsWith('el ') ? 'del ' + s.slice(3) : 'de ' + s;
export const nombreCompleto = p => p.nombre + ' ' + p.ape;
const SUCESO = { lluvia: 'la lluvia', nevada: 'la nevada', fiesta: 'la fiesta', apagon: 'el apagón', averia: 'la avería del tranvía' };
export const nombreSuceso = t => SUCESO[t];

export class Texto {
  constructor(B) { this.B = B; }
  n(id) { return this.B.gente[id]?.nombre ?? '?'; }
  u(id) { const u = this.B.C.unidades[id]; return !u ? 'por ahí' : u.clase === 'vivienda' ? 'casa' : u.nombre; }
  // artículo según el rótulo: «el Bar Abantos», «la Panadería Sagrario»
  el(id) { const u = this.B.C.unidades[id]; if (!u) return 'el trabajo'; if (u.clase === 'vivienda') return 'casa'; const s = u.nombre; if (/^(la|el|las|los) /i.test(s)) return s; if (/^(Casa|Correos|Estudios|Seguros|Ultramarinos|Flores|Juguetes|Ropa)/.test(s)) return s; return (/^(Panad|Frut|Farm|Libr|Carnic|Ferret|Peluq|Zapat|Cerám|Pastel|Tabern|Cueva|Gestor|Bibliot|Casita)/.test(s) ? 'la ' : 'el ') + s; }
  parentesco(p, q) { // quién es q para p
    const l = p.amigos.get(q.id); if (p.hogar === q.hogar) { const d = q.edad - p.edad, h = this.B.hogares[p.hogar]; if (h.pareja?.includes(p.id) && h.pareja.includes(q.id)) return 'su pareja'; if (h.tipo === 'piso') return 'compañer' + o(q) + ' de piso'; if (h.tipo === 'convento') return 'del convento'; if (d > 45) return q.g === 'f' ? 'su abuela' : 'su abuelo'; if (d < -45) return q.g === 'f' ? 'su nieta' : 'su nieto'; if (d > 16) return h.pareja?.includes(p.id) ? (q.g === 'f' ? 'su madre' : 'su padre') : q.g === 'f' ? 'su madre' : 'su padre'; if (d < -16) return q.g === 'f' ? 'su hija' : 'su hijo'; return q.g === 'f' ? 'su hermana' : 'su hermano'; }
    if (!l) return ''; if (l.t >= 0) return (l.a >= 0.35 ? 'amistad reciente' : 'se conocen') + ' · ' + l.via; return { trabajo: 'del trabajo', vecindad: 'del edificio', colegio: 'del colegio', 'amistad de siempre': 'amistad de siempre' }[l.via] || l.via;
  }
  oficio(p) {
    const f = p.g === 'f', w = p.puesto >= 0 ? this.el(p.puesto) : ''; const en = w ? ' en ' + w : '';
    return { camarería: (f ? 'camarera' : 'camarero') + en, cocina: (f ? 'cocinera' : 'cocinero') + en, cole: p.edad > 11 ? (f ? 'alumna' : 'alumno') + ' de secundaria' : 'va al colegio', jubilación: f ? 'jubilada' : 'jubilado', fraile: 'fraile del convento', teletrabajo: 'trabaja desde casa', paro: 'busca trabajo', estudios: 'prepara oposiciones', casa: 'cuida de la familia', magisterio: f ? 'maestra' : 'maestro', policía: 'policía municipal', tranvía: f ? 'conductora del tranvía' : 'conductor del tranvía', mecánica: f ? 'mecánica municipal' : 'mecánico municipal', electricidad: 'electricista municipal', reparto: f ? 'repartidora' : 'repartidor', cartería: f ? 'cartera' : 'cartero', limpieza: f ? 'barrendera' : 'barrendero', jardinería: f ? 'jardinera' : 'jardinero', medicina: f ? 'médica' : 'médico', enfermería: f ? 'enfermera' : 'enfermero', arquitectura: f ? 'arquitecta' : 'arquitecto', gestoría: f ? 'gestora' : 'gestor', seguros: 'agente de seguros', registro: f ? 'funcionaria' : 'funcionario', urbanismo: 'técnic' + o(p) + ' de urbanismo', alcaldía: f ? 'alcaldesa' : 'alcalde', biblioteca: f ? 'bibliotecaria' : 'bibliotecario', archivo: f ? 'archivera del Monasterio' : 'archivero del Monasterio', guía: 'guía del Monasterio', restauración: f ? 'restauradora' : 'restaurador', teatro: f ? 'actriz' : 'actor', conserjería: 'conserje del colegio', farmacia: f ? 'farmacéutica' : 'farmacéutico', peluquería: f ? 'peluquera' : 'peluquero', librería: f ? 'librera' : 'librero', panadería: f ? 'panadera' : 'panadero', pastelería: f ? 'pastelera' : 'pastelero', floristería: 'florista', frutería: f ? 'frutera' : 'frutero', carnicería: f ? 'carnicera' : 'carnicero', cerámica: 'ceramista', correos: 'atiende en Correos', ferretería: f ? 'ferretera' : 'ferretero', zapatería: f ? 'zapatera' : 'zapatero', juguetería: f ? 'juguetera' : 'juguetero', ultramarinos: f ? 'tendera' : 'tendero', supermercado: 'atiende el supermercado', mercería: f ? 'costurera' : 'costurero' }[p.oficio] || p.oficio;
  }
  causa(k, ev) { const e = this.B.sucesos[ev]; if (k === 'dormido') return e ? 'se quedó durmiendo por ' + SUCESO[e.tipo] : 'se le pegaron las sábanas'; if (k === 'despiste') return 'salió con el tiempo justo'; return { semaforo: 'le pillaron todos los semáforos', tranvia: 'el tranvía no llegaba', averia: 'por la avería del tranvía', apagon: 'el apagón paró el tranvía', lluvia: 'tuvo que guarecerse de la lluvia', nieve: 'con la nieve no se podía ir más deprisa', charla: 'se entretuvo hablando por el camino', trafico: 'el tráfico iba lento' }[k] || ''; }
  destino(d) { return { trabajo: d.u >= 0 ? (this.B.C.unidades[d.u].clase === 'vivienda' ? 'el escritorio' : this.el(d.u)) : 'el trabajo', cole: 'el colegio', llevar: 'el colegio', recoger: 'el colegio', misa: 'la Basílica', teatro: 'el Coliseo', cita: d.donde }[d.a || d.que]; }

  // Una línea de diario, en primera persona
  linea(p, e) {
    const d = e.d, n = i => this.n(i), a = o(p), S = this.B.sucesos[e.ev];
    switch (e.k) {
      case 'despierta': return d.h < 5.5 ? `Me levanto con ${this.horas(d.h)} de sueño. Va a ser largo.` : d.h > 9 ? `He dormido ${this.horas(d.h)}. Como nuev${a}.` : `Arriba. ${mayus(this.horas(d.h))} de sueño.`;
      case 'durmiodemas': return `Me he quedado dormid${a} ${d.min} minutos` + (S ? `, y la culpa es de ${SUCESO[S.tipo]}.` : '.');
      case 'dormir': return S ? `A la cama, por fin. ${mayus(SUCESO[S.tipo])} ha dado de sí.` : 'A dormir.';
      case 'va': return d.a === 'trabajo' ? (this.B.C.unidades[d.u]?.clase === 'vivienda' ? 'Me pongo a trabajar en la mesa del salón.' : `Salgo hacia ${this.el(d.u)}.`) : d.a === 'llevar' ? 'Salimos para el colegio.' : d.a === 'recoger' ? 'Voy a la puerta del colegio.' : d.a === 'cita' ? `Salgo; he quedado con ${n(d.con)}.` : d.a === 'misa' ? 'Camino de la Basílica.' : 'Camino del Coliseo.';
      case 'entra': return this.B.C.unidades[d.u]?.clase === 'vivienda' ? 'Ordenador encendido, a lo mío.' : `Llego a mi hora a ${this.el(d.u)}.`.replace(' a el ', ' al ');
      case 'llega_cole': return 'En clase antes de que cierren la puerta.'; case 'llega_teatro': return 'En mi butaca, con tiempo.';
      case 'tarde': return `Llego ${d.min} minutos tarde ${d.que === 'trabajo' ? 'al trabajo' : d.que === 'cole' ? 'a clase' : d.que === 'teatro' ? 'a la función' : 'a la cita'}: ${this.causa(d.causa, e.ev).replace('le pillaron', 'me pillaron').replace('se quedó durmiendo', 'me quedé durmiendo').replace('se le pegaron', 'se me pegaron').replace('se entretuvo', 'me entretuve').replace('salió', 'salí').replace('tuvo que guarecerse', 'tuve que guarecerme')}.`;
      case 'sale': return this.B.C.unidades[d.u] ? `Termino en ${this.el(d.u)}.` : 'Por hoy ya vale de trabajar.';
      case 'salecole': return 'Suena el timbre. ¡Fuera!'; case 'cole_con': return `Voy al cole con ${n(d.con)}.`; case 'deja_cole': return `Dejo a ${lista(d.n.map(n))} en el colegio.`;
      case 'recoge': return `Recojo a ${lista(d.n.map(n))} a la salida.`; case 'espera_adulto': return `He esperado ${d.min} minutos en la puerta a que viniera ${n(d.con)}.`;
      case 'come': return d.casa ? 'Como en casa.' : `Menú del día en ${this.el(d.u)}.`; case 'cena': return 'Ceno en casa.';
      case 'compra': return `Compra hecha en ${this.el(d.u)}. La despensa pedía auxilio.`; case 'recado': return this.recado(d.u);
      case 'cerrado': return `Me encuentro ${this.el(d.u)} con la persiana echada.`;
      case 'bar': return `${{ cafe: 'Un café', aperitivo: 'El aperitivo', bar: 'Unas cañas' }[d.tipo] || 'Un rato'} en ${d.terraza ? 'la terraza ' + de(this.el(d.u)) : this.el(d.u)}.`;
      case 'queda': return d.propone ? `Llamo a ${n(d.con)}: quedamos a las ${hora(d.h)} en ${d.donde}.` : `Me llama ${n(d.con)}. Quedamos a las ${hora(d.h)} en ${d.donde}.`;
      case 'juntos': return `Estoy con ${n(d.con)} en ${d.donde}.` + (d.espera ? ` Llevaba ${d.espera} minutos esperándome.` : '');
      case 'planton': return `${n(d.con)} no aparece. Me canso de esperar.`; case 'avisa': return `Me escribe ${n(d.con)}: se ha cansado de esperarme.`;
      case 'conoce': { const q = this.B.gente[d.con]; return S && S.tipo === 'lluvia' ? `Conozco a ${q.nombre} esperando a que escampe ${en(d.donde)}.` : S ? `Conozco a ${q.nombre} en ${d.donde}, gracias a ${SUCESO[S.tipo]}.`.replace('gracias a el', 'gracias al') : `Conozco a ${q.nombre} en ${d.donde}.`; }
      case 'amigos': return `${n(d.con)} ya es más que alguien a quien saludo.` + (S ? ` Y todo empezó con ${SUCESO[S.tipo]}.` : ''); case 'charla': return `Me paro a hablar con ${n(d.con)} en ${/^(calle|cuesta)/.test(d.calle) ? 'la ' + d.calle : /^(paseo|camino)/.test(d.calle) ? 'el ' + d.calle : d.calle}.`;
      case 'paraguas': return 'Cojo el paraguas.'; case 'refugio': return `Me resguardo ${en(d.donde)}.`; case 'corre_lluvia': return 'Sin paraguas y diluviando: a correr.'; case 'empapado': return `Llego calad${a} hasta los huesos.`;
      case 'deja_terraza': return `Empieza a llover y recogen la terraza ${de(this.el(d.u))}.` + (d.dentro ? ' Para dentro.' : ''); case 'tiende': return 'Tiendo la ropa.'; case 'recoge_ropa': return d.lluvia ? 'Recojo la ropa a toda prisa, que llueve.' : 'Recojo la ropa, ya seca.'; case 'ropamojada': return 'La colada se ha empapado en el balcón.';
      case 'tranvia': return `Tranvía de ${d.de} a ${d.a}.`; case 'desiste': return `El tranvía no viene. Me voy andando desde ${d.parada}.`; case 'apeado': return S?.tipo === 'apagon' ? 'El tranvía se para sin luz. Nos bajamos en mitad de la calle.' : 'El tranvía se ha roto. Todos abajo, a pie.';
      case 'conduce': return `Al mando del tranvía ${d.num}.`; case 'finturno': return `Dejo el tranvía ${d.num} en su parada.`; case 'sinrelevo': return 'Mi relevo no está en la parada. Otra vuelta.';
      case 'avisan': return d.que === 'apagon' ? 'Me llaman: medio pueblo a oscuras. Voy al transformador.' : 'Me llaman: un tranvía parado en plena calle.'; case 'levantan': return 'Suena el teléfono y me saca de la cama.'; case 'repara': return d.que === 'apagon' ? 'Abro el transformador. Esto está frito.' : 'A ver qué le pasa a este tranvía.'; case 'arregla': return d.que === 'apagon' ? `Vuelve la luz. ${d.min} minutos de apagón.` : `Tranvía en marcha. Ha estado ${d.min} minutos parado.`;
      case 'sinordenador': return 'Se va la luz. Adiós a lo que no había guardado.'; case 'sintele': return 'Se apaga la tele en lo mejor.'; case 'velas': return 'Se va la luz. Busco las velas.'; case 'corrillo': return 'Bajo al portal, a ver si alguien sabe algo.'; case 'funcion': return 'Se apaga el teatro en mitad de la función.';
      case 'fiesta': return 'Hay fiesta en la plaza y no me la pierdo.'; case 'finfiesta': return 'Me voy de la fiesta con los pies molidos.'; case 'toca': return `Subo al templete con ${{ guitarra: 'la guitarra', acordeón: 'el acordeón', clarinete: 'el clarinete', tambor: 'el tambor', trompeta: 'la trompeta', dulzaina: 'la dulzaina', violín: 'el violín' }[d.que]}.`;
      case 'juega_nieve': return '¡Nieve! A la calle.'; case 'muneco': return `Hacemos un muñeco de nieve${d.con.length ? ' con ' + lista(d.con.map(n)) : ''}.`; case 'resbala': return d.ayuda >= 0 ? `Resbalón en la nieve. ${n(d.ayuda)} me ayuda a levantarme.` : 'Resbalón en la nieve. Miro si me ha visto alguien.'; case 'ayuda': return `Ayudo a ${n(d.con)}, que se ha ido al suelo.`;
      case 'leer': return 'Leo un rato.'; case 'biblio': return 'He estado en la biblioteca.'; case 'visita': return 'Visita al Monasterio. Nunca se acaba de ver.'; case 'paseo': return d.silla ? 'Me siento en la Silla de Felipe II, a mirar el pueblo desde fuera.' : `Paseo por ${this.zona(d.zona)}.`; case 'corre': return 'Vuelta al parque corriendo.';
      case 'perro': return `Saco a ${p.perro?.nombre ?? 'pasear'}.`; case 'gatos': return d.n ? `Doy de comer a los gatos. Han venido ${d.n}.` : 'He llevado comida a los gatos, pero hoy no ha venido ninguno.'; case 'juega': return `Juego en ${this.zona(d.zona)}.`; case 'parque': return `Llevo a ${lista(d.n.map(n))} a ${this.zona(d.zona)}.`.replace(' a el ', ' al ');
      case 'misa': return 'Misa en la Basílica.'; case 'teatro': return 'Salgo del Coliseo. Buena función.'; case 'entrada': return 'Saco entrada para el teatro de esta noche.'; case 'encasa_de': return `He pasado un rato en casa de ${n(d.con)}.`;
      case 'cartas': return `${d.n} portales repartidos.`; case 'repartos': return d.n > 1 ? `${d.n} entregas hechas.` : 'Una entrega hecha.';
    } return '';
  }
  horas(h) { const e = Math.floor(h), m = Math.round((h - e) * 2); return m === 1 ? `${e} horas y media` : `${e + (m === 2 ? 1 : 0)} horas`; }
  zona(z) { return { plaza: 'la plaza', parque: 'el parque del Arroyo', jardin: 'el jardín de la Bolera', lonja: 'la Lonja', patio: 'el patio', verja: 'la puerta del colegio', parada: 'la parada' }[z] || 'la calle'; }
  recado(u) { const w = this.B.C.unidades[u]; return ({ pan: 'Pan recién hecho', farmacia: 'Paso por la farmacia', libros: 'Un libro nuevo', ferreteria: 'Compro cuatro tornillos', flores: 'Flores para casa', peluqueria: 'Corte de pelo', correos: 'Recojo un paquete', juguetes: 'Un regalo de cumpleaños', zapatos: 'Me llevo los zapatos arreglados', ceramica: 'Un cuenco de barro', ropa: 'Me arreglan un bajo', comida: 'Cuatro cosas de última hora' }[w?.oficio?.tipo] || 'Un recado') + ` en ${this.el(u)}.`; }

  // Qué hace en este instante
  ahora(p) {
    const B = this.B, a = p.act, V = p.viaje;
    if (p.est === 'sigue' || p.lider >= 0) return `Va con ${this.n(p.lider)}`;
    if (p.est === 'charla') return p.con >= 0 ? `Se ha parado a hablar con ${this.n(p.con)}` : 'Se ha caído en la nieve';
    if (p.est === 'tranvia' && B.tranvias.some(v => v.conductor === p.id)) return 'Conduce el tranvía';
    if (V) {
      const modo = p.est === 'tranvia' ? 'En tranvía, ' : p.est === 'parada' ? 'Espera el tranvía para ir ' : p.est === 'conduce' ? 'Conduce ' : p.est === 'bici' ? 'Pedalea ' : p.b >= 0 ? 'Sale ' : V.prisa ? 'Corre ' : 'Camina ';
      if (a.muda || a.tipo === 'recreo' && p.b < 0) return this.estando(p, a); if (a.tipo === 'correr') return 'Corre por el parque'; if (a.tipo === 'perro') return `Pasea a ${p.perro?.nombre}`; if (p.b >= 0 && p.b === V.s.b && V.n1 < 0) return this.estando(p, a);
      return modo + (p.est === 'tranvia' ? 'camino ' + de(this.adonde(p, a, V)) : al(this.adonde(p, a, V)));
    } return a ? this.estando(p, a) : 'Piensa qué hacer';
  }
  adonde(p, a, V) {
    const s = V.s; if (a.item?.tipo === 'cita') return `${a.donde}, a ver a ${this.n(a.con)}`; if (a.tipo === 'refugio') return a.donde; if (a.tipo === 'reparar') return a.que === 'apagon' ? 'el transformador' : 'el tranvía averiado'; if (a.tipo === 'corrillo') return 'el portal'; if (a.tipo === 'amigo') return 'casa de ' + this.n(a.con); if (a.tipo === 'acude') return 'donde está ' + this.n(a.con); if (a.tipo === 'dormir') return p.b === s.b && p.u === s.u ? 'la cama' : 'casa, a dormir';
    if (a.ronda) return s.b >= 0 ? this.el(s.u) : { carteria: 'el portal siguiente', limpieza: 'la acera siguiente', policia: 'otra calle', jardineria: 'otro parterre' }[a.ronda] || 'la siguiente entrega'; if (s.tipo === 'servir') return 'la terraza, con la bandeja';
    if (s.b >= 0) { const u = this.B.C.unidades[s.u]; if (u.clase === 'vivienda') return u.id === p.casa ? 'casa' : 'casa de unos amigos'; return a.tipo === 'cole' ? 'el colegio' : u.clase === 'basilica' ? 'la Basílica' : this.el(u.id); } return s.tipo === 'silla' ? 'la Silla de Felipe II' : s.tipo === 'terraza' ? 'la terraza ' + de(this.el(s.terraza)) : this.zona(s.zona);
  }
  estando(p, a) {
    const u = p.u >= 0 ? this.B.C.unidades[p.u] : null, z = this.zona(p.sitio?.zona), F = p.g === 'f';
    switch (a.tipo) {
      case 'dormir': return 'Duerme'; case 'trabajo': return a.ronda ? { carteria: 'Reparte el correo', limpieza: 'Barre la calle', policia: 'Hace la ronda', jardineria: 'Arregla el jardín', reparto: 'Descarga un pedido' }[a.ronda] : a.sirve ? 'Atiende la terraza' : p.oficio === 'teletrabajo' ? 'Trabaja en casa' : p.oficio === 'estudios' ? 'Estudia el temario' : p.oficio === 'magisterio' ? 'Da clase' : p.sitio?.tipo === 'escena' ? 'Está en escena' : u && u.id === p.puesto ? `Trabaja en ${this.el(u.id)}` : 'Trabaja';
      case 'cole': return 'En clase'; case 'recreo': return 'En el recreo'; case 'desayuno': return 'Desayuna'; case 'comida': return 'Come en casa'; case 'cena': return 'Cena'; case 'comer': return `Come en ${this.el(a.u)}`; case 'cafe': return 'Toma un café'; case 'aperitivo': return 'Toma el aperitivo'; case 'bar': return 'Toma algo';
      case 'tele': return this.B.luz ? 'Ve la tele' : 'Mira la tele apagada'; case 'leer': return this.B.luz ? 'Lee' : 'Lee a la luz de una vela'; case 'limpiar': return 'Limpia la casa'; case 'cocinar': return 'Cocina'; case 'plantas': return 'Riega las plantas'; case 'deberes': return 'Hace los deberes'; case 'colada': return a.que === 'tender' ? 'Tiende la ropa' : 'Recoge la ropa'; case 'siesta': return 'Se echa la siesta'; case 'casa': return 'En casa, sin prisa';
      case 'paseo': return p.sitio?.tipo === 'banco' ? `Sentad${o(p)} en un banco de ${z}` : p.sitio?.tipo === 'silla' ? 'En la Silla de Felipe II' : `Pasea por ${z}`; case 'juego': return `Juega en ${z}`; case 'parque': return `Vigila a los niños en ${z}`; case 'correr': return 'Recupera el aliento'; case 'perro': return `Pasea a ${p.perro?.nombre}`; case 'gatos': return 'Da de comer a los gatos'; case 'compra': return `Compra en ${this.el(a.u)}`; case 'recado': return `En ${this.el(a.u)}`; case 'biblio': return 'Lee en la biblioteca'; case 'visita': return 'Visita el Monasterio'; case 'amigo': return `De visita en casa de ${this.n(a.con)}`;
      case 'cita': return a.hay ? `Con ${this.n(a.con)} en ${a.donde}` : `Espera a ${this.n(a.con)} en ${a.donde}`; case 'misa': return 'En misa'; case 'teatro': return 'En el teatro'; case 'refugio': return `Espera a que escampe ${en(a.donde)}`; case 'corrillo': return 'Comenta el apagón en el portal'; case 'reparar': return a.que === 'apagon' ? 'Repara el transformador' : 'Repara el tranvía'; case 'fiesta': return 'De fiesta en la plaza'; case 'tocar': return `Toca en el templete`; case 'nieve': return `Juega con la nieve en ${z}`; case 'llevar': return 'En la puerta del colegio'; case 'recoger': return 'Espera a la salida del colegio'; case 'esperan': return 'Espera a que vengan a por ' + (F ? 'ella' : 'él'); case 'relevo': return 'Espera su tranvía para el relevo'; case 'reunir': return 'Reúne a los niños'; case 'conadulto': return 'Va de la mano'; default: return 'Descansa un momento';
    }
  }

  // Lo que le ronda la cabeza: la preocupación más fuerte del momento
  piensa(p) {
    const B = this.B, t = B.t, a = p.act, V = p.viaje, c = B.proximo(p), L = [], di = (w, s) => L.push([w, s]), v = (l) => l[(p.id + Math.floor(t / 45)) % l.length], F = o(p);
    if (p.dormido) return v(['…', 'Mmm… cinco minutos más.', 'El mar… qué cerca está.', 'Ni un ruido.']);
    if (V && V.act.item && !V.act.item.llegado && V.act.item.ini) { const f = V.act.item.ini - t; if (f < 0) di(9, `Tenía que estar allí hace ${Math.max(1, Math.round(-f))} minutos.`); else if (f < 9) di(6, 'Llego por los pelos.'); }
    if (V?.enPaso) di(3.5, v(['Venga, ponte en verde.', 'Cruzo cuando pase este.', 'Este semáforo es eterno.']));
    if (p.est === 'parada') { const e = t - (V.tramos[V.k].t0 || t); di(5, e > 20 ? `Llevo ${Math.round(e)} minutos esperando el tranvía.` : 'A ver si viene pronto.'); }
    if (p.est === 'tranvia') { const w = B.tranvias.find(q => q.id === p.tranvia); if (w?.averia != null) di(9, 'Esto no se mueve. Otra vez el tranvía.'); else if (w?.conductor === p.id) di(4, v(['Suave en la curva.', 'Cuidado con ese, que cruza sin mirar.', 'Próxima parada…'])); else di(3, v(['Me encanta ir pegad' + F + ' a la ventana.', 'Una parada más y me bajo.', 'Cuánta gente hoy.'])); }
    if (B.lluvia > 0.2 && p.b < 0) { if (a?.tipo === 'refugio') di(7, v(['Parece que afloja… no, no afloja.', 'Bueno, no hay mal que por bien no venga.', 'Cinco minutos y salgo.'])); else if (p.paraguas) di(4, 'Menos mal que he cogido el paraguas.'); else di(7, 'Me estoy poniendo perdid' + F + '.'); }
    if (B.nieve > 0.25 && p.b < 0) di(4.5, p.nino ? '¡Está cuajando!' : v(['Con cuidado, que resbala.', 'El Monasterio nevado es otra cosa.', 'Tenía que haberme puesto las botas.']));
    if (!B.luz && p.b >= 0) di(6, v(['¿Será solo mi casa o todo el pueblo?', '¿Dónde guardé las velas?', 'Qué silencio, sin la nevera.']));
    if (a?.tipo === 'cita' && !a.hay && !V) di(8, t - a.item.ini > 8 ? `${this.n(a.con)} llega tarde. Otra vez.` : `¿Vendrá ya ${this.n(a.con)}?`);
    if (a?.tipo === 'cita' && a.hay) di(5, `Qué bien me sienta ver a ${this.n(a.con)}.`);
    if (p.con >= 0 && t < p.conHasta) { const l = p.amigos.get(p.con); di(4.5, l && l.a < 0.3 ? `Parece maj${o(B.gente[p.con])}, ${this.n(p.con)}.` : `${this.n(p.con)} siempre tiene algo que contar.`); }
    if (a?.tipo === 'fiesta') di(6, v(['Una canción más y me voy.', '¡Esta me la sé!', 'Mañana me voy a acordar de esto.'])); if (a?.tipo === 'tocar') di(6, 'Que no se note que esta no la hemos ensayado.');
    if (a?.tipo === 'reparar') di(8, v(['Quién habrá hecho este empalme.', 'Diez minutos, les he dicho. Ja.', 'Esto lleva sin tocarse desde el 63.'])); if (a?.tipo === 'recoger') di(4, '¿Traerá los deberes apuntados?'); if (a?.tipo === 'esperan') di(6, 'Seguro que ya vienen.');
    if (p.durmioDemas?.dia === B.dia && B.hora < 12) di(4, 'Tengo que cambiar ese despertador.'); if ((p.horas ?? 8) < 5.6 && B.hora > 15) di(3.6, 'Hoy me acuesto pronto. Hoy sí.');
    if (B.hogares[p.hogar].despensa < 0.3 && !p.nino) di(3, 'No queda ni leche. Hay que hacer la compra.'); if (p.hambre > 0.82) di(3.4, v(['Me comería un cocido entero.', 'Ya huele a comida en cada portal.']));
    if (B.hogares[p.hogar].colada === 1 && B.lluvia > 0.2 && !p.nino && p.u !== p.casa) di(8, '¡La ropa tendida!'); if (p.ganas > 0.8) di(2.6, 'Hace días que no quedo con nadie.');
    if (c && c.tipo === 'cita' && !V && c.ini - t < 150) di(3.2, `He quedado con ${this.n(c.con)} a las ${hora(c.ini)}.`);
    const nuevo = [...p.amigos].find(([, l]) => l.t > t - 300); if (nuevo) di(2.7, `Me ha caído bien ${this.n(nuevo[0])}.`);
    if (a?.tipo === 'trabajo') di(2, p.oficio === 'camarería' ? v(['Dos cafés y una de churros.', 'La mesa del fondo lleva media hora con un cortado.', '¿Quién ha pedido la tortilla?']) : p.oficio === 'magisterio' ? v(['¿Quién ha tirado esa tiza?', 'Otra vez las tablas.', 'Si llegamos a mayo, llegamos a todo.']) : v([`Quedan ${Math.max(1, Math.round(((a.item?.fin ?? t + 60) - t) / 60))} horas.`, 'A ver si hoy salgo a mi hora.', 'Con lo bien que se estaría en el parque.']));
    if (a?.tipo === 'cole') di(2, v(['¿Cuánto falta para el recreo?', 'Seis por siete… cuarenta y dos.', 'Desde aquí se ve el patio.'])); if (['juego', 'recreo'].includes(a?.tipo)) di(3, v(['¡Pilla, pilla!', '¡No vale, estaba en casa!', 'Una más y ya.']));
    const base = { leer: ['Un capítulo más.', 'Este personaje me recuerda a alguien.'], tele: ['Esto ya lo he visto.', 'Un capítulo y a la cama.'], perro: [`${p.perro?.nombre}, no tires.`], gatos: ['Venid, venid, que hoy hay sardinas.'], teatro: ['Qué bien habla esta mujer.'], misa: ['Qué frío hace siempre aquí dentro.', 'Cuánta piedra, Dios mío.'], visita: ['Felipe II no tenía prisa, desde luego.', 'Y todo esto, en veintiún años.'], correr: ['Una vuelta más. Venga.'], cocinar: ['Le falta sal.'], plantas: ['El geranio está tirando.'], comida: ['Hoy ha salido bueno.'], cena: ['Algo ligero y a dormir.'], desayuno: ['Primero el café. Luego, las personas.', 'Tostada con tomate y ya soy yo.'] }[a?.tipo];
    if (base) di(2.1, v(base)); di(1, B.hora < 9 ? v(['Qué fresco baja de Abantos.', 'Huele a pan.', 'Buen día para no hacer nada.']) : B.hora > 19 ? v(['Qué luz se queda en la piedra a esta hora.', 'Se me ha pasado el día volando.', 'Los vencejos ya están arriba.']) : v(['Hoy tengo el día tranquilo.', 'Tengo que llamar a mi hermana.', 'Aquí se vive bien, la verdad.', 'Un paseo no me vendría mal.']));
    return L.sort((x, y) => y[0] - x[0])[0][1];
  }

  // Consecuencia rastreable de un suceso
  efecto(c, ev) {
    const [i, j] = c.ids, n = this.n(i), m = j !== undefined ? this.n(j) : '', d = c.d, S = SUCESO[ev.tipo];
    switch (c.k) {
      case 'conoce': return `${n} ${/^h?i(?!e)/i.test(m) ? 'e' : 'y'} ${m} se han conocido ${en(d.donde)}`; case 'amigos': return `${n} ${/^h?i(?!e)/i.test(m) ? 'e' : 'y'} ${m} ya son ${this.B.gente[i].g === 'f' && this.B.gente[j].g === 'f' ? 'amigas' : 'amigos'}`; case 'quedan': return `${n} ${/^h?i(?!e)/i.test(m) ? 'e' : 'y'} ${m} han vuelto a quedar, en ${d.donde}`; case 'tarde': return `${n} ha llegado ${d.min} min tarde ${{ trabajo: 'al trabajo', cole: 'a clase', cita: 'a una cita', teatro: 'al teatro' }[d.que]}: ${this.causa(d.causa, ev.id)}`;
      case 'refugio': return `${n} se ha resguardado ${en(d.donde)}`; case 'corre': return `A ${n} le ha pillado sin paraguas`; case 'empapado': return `${n} ha llegado con la ropa chorreando`; case 'terraza': return `${n} ha dejado la terraza ${de(this.el(d.u))}`; case 'colada': return `${n} ha salvado la colada`; case 'ropamojada': return `Se ha empapado la ropa tendida en casa de ${n}`; case 'paraguas': return `${n} va con paraguas`;
      case 'desiste': return `${n} se ha cansado de esperar el tranvía`; case 'apeado': return `${n} se ha bajado del tranvía en mitad de la calle`; case 'arregla': return `${n} lo ha arreglado en ${d.min} minutos`; case 'ordenador': return `${n} se ha quedado sin ordenador`; case 'tele': return `A ${n} se le ha apagado la tele`; case 'velas': return `${n} ha sacado las velas`; case 'corrillo': return `${n} ha bajado al portal a preguntar`; case 'teatro': return `${n} se ha quedado a oscuras en el teatro`;
      case 'fiesta': return `${n} se ha apuntado`; case 'durmio': return `${n} se ha quedado durmiendo ${d.min} min`; case 'nieve': return `${n} ha salido a jugar con la nieve`; case 'muneco': return `${lista(c.ids.map(q => this.n(q)))} han hecho un muñeco de nieve`; case 'resbala': return m ? `${n} ha resbalado y ${m} le ha ayudado a levantarse` : `${n} ha resbalado en la nieve`;
    } return '';
  }
  // orden de interés al contarlas
  static PESO = { conoce: 9, amigos: 10, quedan: 10, tarde: 8, durmio: 8, arregla: 7, muneco: 7, resbala: 5, ropamojada: 6, colada: 5, teatro: 5, desiste: 6, apeado: 6, terraza: 4, corrillo: 3, empapado: 3, corre: 3, refugio: 2, velas: 1, tele: 2, ordenador: 2, nieve: 1, fiesta: 1, paraguas: 0 };
  resumen(ev) {
    const c = ev.cuenta, f = (k, uno, mas) => c[k] ? [c[k] === 1 ? '1 ' + uno : c[k] + ' ' + mas] : [];
    return [...f('conoce', 'pareja se conoció', 'parejas se conocieron'), ...f('tarde', 'llegó tarde', 'llegaron tarde'), ...f('durmio', 'se durmió', 'se durmieron'), ...f('refugio', 'se resguardó', 'se resguardaron'), ...f('paraguas', 'paraguas', 'paraguas'), ...f('corre', 'corrió sin paraguas', 'corrieron sin paraguas'), ...f('terraza', 'dejó la terraza', 'dejaron la terraza'), ...f('colada', 'colada salvada', 'coladas salvadas'), ...f('ropamojada', 'colada empapada', 'coladas empapadas'), ...f('apeado', 'se bajó del tranvía', 'se bajaron del tranvía'), ...f('desiste', 'dejó de esperar', 'dejaron de esperar'), ...f('corrillo', 'bajó al portal', 'bajaron al portal'), ...f('velas', 'encendió velas', 'encendieron velas'), ...f('fiesta', 'en la fiesta', 'en la fiesta'), ...f('muneco', 'muñeco de nieve', 'muñecos de nieve'), ...f('resbala', 'resbalón', 'resbalones'), ...f('nieve', 'jugó con la nieve', 'jugaron con la nieve')];
  }
}
