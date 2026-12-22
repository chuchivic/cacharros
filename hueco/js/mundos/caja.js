// 1 · Caja de madera con cuadrícula. El mundo que explica el truco.
import { T, Pintor, hornear, repetir, malla, torno, curva, caja, marcoSombra, luzSol, Ojo, Muelle, V, lim, paso, entorno, RUIDO } from '../taller.js';
import { Raton } from '../raton.js';

export const MADERA = /* glsl */`
vec4 capa(vec2 uv){
  float n=4., y=uv.y*n, id=floor(y), fy=fract(y), s=h11(id*7.3+1.7);
  vec2 q=vec2(uv.x+s, uv.y);
  float onda=fbmp(q*vec2(2.,8.),vec2(2.,8.));
  float nudo=0.; vec2 c=vec2(fract(s*5.31),.35+.3*s); vec2 d=vec2((fract(uv.x-c.x+.5)-.5)*7.,(fy-c.y)*2.4); float r=length(d); nudo=exp(-r*r*5.)*step(.45,fract(s*17.3));
  float an=fy*(2.2+2.*s)+onda*2.6+nudo*2.2; float veta=.5+.5*sin(an*6.2831); veta=pow(veta,2.2);
  float fibra=rp(q*vec2(10.,420.),vec2(10.,420.)), fibra2=rp(q*vec2(36.,900.),vec2(36.,900.));
  float poro=smoothstep(.72,.9,rp(q*vec2(26.,512.),vec2(26.,512.)))*(.4+.6*veta);
  float tono=.82+.3*s+.16*(onda-.5);
  vec3 a=vec3(.66,.385,.175), b=vec3(.40,.195,.075);
  vec3 col=mix(a,b,veta*.44+fibra*.24+nudo*.5)*tono; col*=1.-.32*poro; col*=.93+.14*fibra2;
  float junta=smoothstep(.0,.012,fy)*smoothstep(1.,.988,fy); col*=mix(.72,1.,junta);
  return vec4(col, -.02*veta-.03*poro+.012*fibra-.03*(1.-junta));
}`;

export const AMBIENTE_CAJA = /* glsl */`
uniform vec3 uSala; uniform float uLuz; uniform vec3 uVela;
float pared(float d){ return 1.-.62*exp(-d*.55)-.14*exp(-d*3.5); }
vec3 ambiente(vec3 p, vec3 n, vec3 c){
  vec3 d=max(vec3(0.),vec3(uSala.x-abs(p.x),uSala.y-abs(p.y),p.z+uSala.z)); vec3 w=1.-abs(n);
  float dentro=step(abs(p.x),uSala.x+.02);
  float ao=mix(1.,pared(d.x),w.x)*mix(1.,pared(d.y),w.y)*mix(1.,pared(d.z),w.z);
  ao=mix(.55,ao,dentro);
  ao*=mix(.5,1.,smoothstep(-uSala.z*1.05,1.,p.z));
  return c*ao*uLuz;
}`;

const REJILLA = /* glsl */`
vec3 _nn=abs(normalize(vNormal)); vec3 _cel=uCelda; vec3 _g=abs(fract(vPM/_cel+.5)-.5)*_cel; vec3 _fw=fwidth(vPM)+1e-4;
vec3 _ln=(1.-smoothstep(vec3(.022),vec3(.022)+_fw*1.2,_g))*min(vec3(1.),.05/_fw+.25); _ln*=step(_nn,vec3(.5));
float surco=max(_ln.x,max(_ln.y,_ln.z)); diffuseColor.rgb*=mix(1.,.16,surco);
vec3 _h=(1.-smoothstep(vec3(.022),vec3(.022)+_fw*1.2,abs(_g-.045)))*step(_nn,vec3(.5)); diffuseColor.rgb*=1.+.22*max(_h.x,max(_h.y,_h.z))*(1.-surco);
// canto contrachapado: los últimos milímetros junto a la pantalla son el corte de la tabla
float _c=smoothstep(-.34,-.33,vPM.z)*step(_nn.z,.5); float _cp=.5+.5*sin(vPM.z*110.); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.70,.47,.25),vec3(.30,.16,.07),smoothstep(.35,.65,_cp)),_c); diffuseColor.rgb*=1.-.6*smoothstep(-.42,-.335,vPM.z)*(1.-_c);
`;

export function crear({ W, H, sombraMapa }) {
  const esc = new T.Scene(), D = 26, ap = W > H;
  esc.background = new T.Color(0x0a0604);
  const u = { uSala: { value: V(W/2, H/2, D) }, uLuz: { value: 1 }, uVela: { value: V(0, 0, 0) } };
  const P = new Pintor('caja', AMBIENTE_CAJA, u);
  esc.environment = entorno(0x8a8378, 0x4a4038, 0x2a1c12); esc.environmentIntensity = .95;
  const mad = hornear('madera', 1024, 1024, MADERA, .8);
  const celda = V(W / Math.round(W/2), H / Math.round(H/2), 2);
  const rej = { id: 'rej', fPre: 'uniform vec3 uCelda;', color: REJILLA, u: { uCelda: { value: celda } } };
  const pared = (w, h, u1, v1, p, r) => { const m = malla(new T.PlaneGeometry(w, h), P.mat({ ...repetir(mad, u1, v1), roughness: .62, envMapIntensity: .8 }, rej), { p, r, padre: esc }); return m; };
  // vetas hacia el fondo: tiran del ojo hacia dentro
  const pi = Math.PI, r = H / 14, q = W / 14;
  pared(D, W, D/14, q, [0, -H/2, -D/2], [-pi/2, 0, pi/2]);
  pared(D, W, D/14, q, [0, H/2, -D/2], [pi/2, 0, pi/2]);
  pared(D, H, D/14, r, [-W/2, 0, -D/2], [0, pi/2, 0]);
  pared(W, H, q, r, [0, 0, -D], [0, 0, 0]);

  // pared derecha con la ratonera
  const nz = -5.4, na = 2.1, nh = Math.min(4.3, H*.4), ny = -H/2, s = new T.Shape(); s.moveTo(0, 0); s.lineTo(D, 0); s.lineTo(D, H); s.lineTo(0, H); s.closePath();
  const a = new T.Path(), x0 = -nz - na, x1 = -nz + na; a.moveTo(x0, .0001); a.lineTo(x0, nh - na); a.absarc(-nz, nh - na, na, pi, 0, true); a.lineTo(x1, .0001); a.closePath(); s.holes.push(a);
  const g = new T.ShapeGeometry(s, 24), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 14, uv.getY(i) / 14);
  malla(g, P.mat({ ...repetir(mad, 1, 1), roughness: .62, envMapIntensity: .8, side: T.DoubleSide }, rej), { p: [W/2, -H/2, 0], r: [0, pi/2, 0], padre: esc });
  // la casa del ratón
  const hondo = 5.2, casa = new T.Group(); casa.position.set(W/2, ny, nz); esc.add(casa);
  const papel = P.mat({ color: 0x7d2f25, roughness: .95, side: T.DoubleSide }, { id: 'papelpintado', color: 'float _r=step(.5,fract((vPL.x+vPL.y*0.)*1.6)); diffuseColor.rgb*=mix(.72,1.12,_r);' });
  const tunel = new T.Shape(); tunel.moveTo(-na, 0); tunel.lineTo(-na, nh - na); tunel.absarc(0, nh - na, na, pi, 0, true); tunel.lineTo(na, 0);
  const tg = new T.ExtrudeGeometry(tunel, { depth: hondo, bevelEnabled: false, curveSegments: 24 }); malla(tg, [new T.MeshBasicMaterial({ visible: false }), papel], { padre: casa, r: [0, pi/2, 0], sombra: 2 });
  malla(new T.PlaneGeometry(na*2, nh), papel, { padre: casa, p: [hondo, nh/2, 0], r: [0, -pi/2, 0], sombra: 2 });
  malla(new T.PlaneGeometry(hondo, na*2), P.mat({ ...repetir(mad, .5, .3), roughness: .7 }), { padre: casa, p: [hondo/2, .02, 0], r: [-pi/2, 0, 0], sombra: 2 });
  const vela = new T.PointLight(0xffa95a, 26, 11, 1.7); vela.position.set(2.1, 2.5, 1.0); casa.add(vela);
  const nat = c => P.mat({ ...repetir(mad, .3, .3), color: c, roughness: .55 });
  // butaca-carrete, lámpara-dedal, cuadro
  malla(torno([[0, 0], [.75, 0], [.75, .16], [.5, .24], [.5, .62], [.75, .7], [.75, .86], [0, .86]], 28), nat(0xffffff), { padre: casa, p: [2.15, 0, -1.05] });
  malla(torno([[0, 0], [.4, 0], [.42, .05], [.08, .12], [.07, .8], [.5, .86], [.5, .94], [0, .94]], 24), nat(0xc88), { padre: casa, p: [2.7, 0, .65] });
  malla(torno(curva([[.09, 0], [.12, .3], [.05, .5]]), 12), P.mat({ color: 0xcaa24a, metalness: .9, roughness: .3 }), { padre: casa, p: [2.7, .94, .65] });
  malla(torno([[.42, 0], [.22, .5]], 20), new T.MeshBasicMaterial({ color: 0xffc67a, side: T.DoubleSide }), { padre: casa, p: [2.7, 1.45, .65], sombra: 0 });
  malla(caja(.9, .7, .08), nat(0xb87a3a), { padre: casa, p: [2.2, 2.6, -na + .32], r: [0, 0, .04] }); malla(new T.CircleGeometry(.24, 24), P.mat({ color: 0xe8b93a }), { padre: casa, p: [2.2, 2.62, -na + .4], s: [1.2, .8, 1] });
  const raton = new Raton(P); raton.position.set(2.05, .84, -1.0); raton.rotation.y = -.55; casa.add(raton);
  const libro = new T.Group(); raton.add(libro); libro.position.set(0, .62, .62); libro.rotation.x = -.7;
  for (const k of [-1, 1]) malla(caja(.34, .46, .05, .01), P.mat({ color: k < 0 ? 0x2c5a8f : 0x2c5a8f }), { padre: libro, p: [k*.165, 0, .02], r: [0, -k*.35, 0] }), malla(caja(.3, .42, .03, .005), P.mat({ color: 0xf2e7cf }), { padre: libro, p: [k*.165, 0, .05], r: [0, -k*.35, 0] });

  // juguetes
  const pint = c => P.mat({ color: c, roughness: .42, clearcoat: .25, clearcoatRoughness: .5, normalMap: mad.normalMap, normalScale: new T.Vector2(.35, .35) });
  const rojo = pint(0xb23a22), azul = pint(0x24508f), mostaza = pint(0xdb9a22), claro = nat(0xffe6c4), nogal = P.mat({ ...repetir(mad, .4, .4), color: 0x7a4a30, roughness: .4, clearcoat: .3 }), arce = P.mat({ ...repetir(mad, .3, .3), color: 0xffeed2, roughness: .5 });
  const suelo = -H/2, cubo = (c, x, y, z, ry, t = 2) => malla(caja(t, t, t, .09), c, { p: [x, suelo + y + t/2, z], r: [0, ry, 0], padre: esc });
  const bx = ap ? W*.10 : .9, bz = -12.5;
  cubo(azul, bx - 1.15, 0, bz, .12, 2.2); cubo(claro, bx + 1.2, 0, bz + .3, -.18, 2.2); cubo(rojo, bx + .05, 2.2, bz + .1, .3, 2.2);
  if (!ap) cubo(mostaza, bx + .2, 4.4, bz + .1, -.14, 2.2);
  const by = suelo + (ap ? 4.4 : 6.6);
  // arco y columnas
  const ax = ap ? -W*.27 : -2.7, az = ap ? -9 : -8;
  { const f = new T.Shape(); f.moveTo(-1.7, 0); f.lineTo(-1.7, 2); f.lineTo(1.7, 2); f.lineTo(1.7, 0); f.lineTo(.95, 0); f.absarc(0, 0, .95, 0, pi, false); f.closePath();
    const eg = new T.ExtrudeGeometry(f, { depth: 1.3, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 2, curveSegments: 20 }); eg.translate(0, 0, -.65);
    const gr = new T.Group(); gr.position.set(ax, suelo, az); gr.rotation.y = .42; esc.add(gr);
    for (const k of [-1, 1]) malla(new T.CylinderGeometry(.5, .5, 2.6, 28), k < 0 ? mostaza : claro, { padre: gr, p: [k*1.25, 1.3, 0] });
    malla(eg, rojo, { padre: gr, p: [0, 2.66, 0] }); malla(new T.ConeGeometry(.85, 1.7, 36), azul, { padre: gr, p: [0, 5.56, 0] }); }
  malla(new T.SphereGeometry(.95, 36, 24), arce, { p: [ap ? W*.3 : 2.9, suelo + .95, -4.6 - (ap ? 3 : 5)], padre: esc });
  malla(new T.CylinderGeometry(.42, .42, 2.3, 28).rotateZ(pi/2), mostaza, { p: [ap ? -W*.36 : -3.2, suelo + .42, -3.4], r: [0, .7, 0], padre: esc });

  // búho
  const buho = new T.Group(); buho.position.set(bx + .1, by, bz + .1); buho.scale.setScalar(1.25); esc.add(buho);
  malla(torno(curva([[0, 0], [.75, .06], [1.06, .7], [.98, 1.5], [.7, 2.1], [0, 2.3]]), 40), nogal, { padre: buho });
  malla(new T.SphereGeometry(.86, 28, 20), arce, { padre: buho, p: [0, .98, .32], s: [.82, 1.05, .84] });
  const alas = [-1, 1].map(k => { const w = new T.Group(); w.position.set(k*.9, 1.65, 0); buho.add(w); malla(new T.SphereGeometry(.62, 24, 16).translate(0, -.72, 0), nogal, { padre: w, s: [.3, 1.15, .8], r: [.12, 0, k*.1] }); malla(new T.CylinderGeometry(.13, .15, .16, 12), mostaza, { padre: buho, p: [k*.36, .06, .72] }); return w; });
  const cab = new T.Group(); cab.position.set(0, 2.15, .05); buho.add(cab);
  malla(new T.SphereGeometry(1, 36, 24), nogal, { padre: cab, s: [1.04, .84, .94], p: [0, .4, 0] });
  const negro = P.mat({ color: 0x080605, roughness: .08 }), iris = P.mat({ color: 0xe08a12, roughness: .25 }), blanco = P.mat({ color: 0xfff3dc, roughness: .3 });
  const ojos = [-1, 1].map(k => {
    malla(new T.CylinderGeometry(.5, .56, .22, 36).rotateX(pi/2), arce, { padre: cab, p: [k*.45, .46, .74], r: [0, k*.2, 0] });
    malla(new T.ConeGeometry(.2, .62, 20), nogal, { padre: cab, p: [k*.68, 1.12, 0], r: [0, 0, -k*.42] });
    const o = new Ojo(.36, { blanco, iris, pupila: negro, parpado: nogal, tamIris: .95, tamPupila: .56, tope: .6 }); o.position.set(k*.46, .46, .74); cab.add(o); return o; });
  malla(new T.ConeGeometry(.17, .5, 20), mostaza, { padre: cab, p: [0, .2, 1.0], r: [pi*.72, 0, 0] });

  // péndulo: la bola cruza el plano de la pantalla y sale hacia ti
  const anc = V(ap ? -W*.12 : -1.5, H/2, -1.5), largo = H * (ap ? .6 : .4);
  const pend = new T.Group(); pend.position.copy(anc); esc.add(pend); const R = .78;
  malla(new T.CylinderGeometry(.022, .022, 1, 6).translate(0, -.5, 0), P.mat({ color: 0xe8dcc4, roughness: 1 }), { padre: pend, s: [1, largo - R*.9, 1] });
  const bola = new T.Group(); bola.position.y = -largo; pend.add(bola);
  malla(new T.SphereGeometry(R, 40, 28), rojo, { padre: bola }); malla(new T.CylinderGeometry(R*1.004, R*1.004, .24, 48, 1, true), arce, { padre: bola }); malla(torno([[0, 0], [.12, 0], [.1, .16], [0, .2]], 14), P.mat({ color: 0xc79a3c, metalness: .95, roughness: .28 }), { padre: bola, p: [0, R - .03, 0] });
  let fase = 0, tope = 1;

  const sol = luzSol(0xfff0d8, 3.5, [-7.5, 10, 17], [2.5, -3, -9], { W, H, fondo: D, mapa: sombraMapa, radio: 3.5 }); esc.add(sol, sol.target, marcoSombra(W, H));
  const hemi = new T.HemisphereLight(0xfff4e2, 0xb07a48, .8); esc.add(hemi);

  const gx = new Muelle(0, 5), gy = new Muelle(0, 5); let t = 0, sus = 0;
  return {
    esc, D, expo: 1.06, sol,
    fuentes: { reloj: anc.clone().setY(anc.y - largo), secreto: V(W/2 + 2, ny + 1.5, nz), buho: V(bx, by + 3, bz) },
    actualizar(c) {
      const { dt, ojo, ventana, atencion } = c; t += dt; u.uLuz.value = c.luz;
      vela.intensity = 26 * c.luz * (1 + .06 * Math.sin(t*9) + .04 * Math.sin(t*23));
      // péndulo
      fase += dt * Math.sqrt(9.8 / largo) * 1.15; const am = Math.asin(lim(3.1 / largo, 0, .8)), an = Math.sin(fase) * am * c.asoma;
      const z = anc.z + Math.sin(an) * largo, y = anc.y - Math.cos(an) * largo, zm = ventana.asomo(anc.x, y, R, z, ojo);
      tope += ((z > zm ? Math.max(.05, (zm - anc.z) / (z - anc.z)) : 1) - tope) * (1 - Math.exp(-dt * 9));
      pend.rotation.x = -an * (an > 0 ? tope : 1); bola.rotation.y = .5 * Math.sin(fase * .37);
      if (Math.sign(Math.sin(fase)) !== this.lado) { this.lado = Math.sign(Math.sin(fase)); c.suena?.('tic', { fuente: 'reloj', fuerza: .6 }); }
      // búho: gira la cabeza hacia ti; los ojos llegan antes que la cabeza
      const l = V(ojo.x, ojo.y, ojo.z).sub(V(bx, by + 3, bz));
      cab.rotation.y = gx.a(lim(Math.atan2(l.x, l.z) * 1.15, -1.4, 1.4), dt); cab.rotation.x = gy.a(lim(-Math.atan2(l.y, l.z), -.5, .5), dt); cab.rotation.z = .1 * Math.sin(t * .4) * atencion;
      ojos.forEach(o => o.mirar(ojo, dt, 18)); ojos[0].prox = ojos[1].prox;
      sus = Math.max(0, sus - dt * 1.4); alas.forEach((w, i) => w.rotation.z = (i ? 1 : -1) * (.05 + .03*Math.sin(t*1.7) + sus * (.7 + .3*Math.sin(t*26))));
      // ¿se ve al ratón? Desde el ojo, a través de la ratonera
      const m = V(W/2 + 2.1, ny + 1.7, nz - 1), k = (W/2 - ojo.x) / (m.x - ojo.x), pz = ojo.z + (m.z - ojo.z)*k; const ve = k < 1 && Math.abs(pz - nz) < na - .1;
      if (raton.vivir(dt, ojo, ve, r => { r.brazoD.rotation.x = -1.15; r.brazoI.rotation.x = -1.15; })) c.suena?.('hallazgo', { fuente: 'secreto' });
      libro.visible = raton.sal.x < .5;
    },
    toque(c) { sus = 1; c.suena?.('madera', { fuente: 'buho' }); },
  };
}
