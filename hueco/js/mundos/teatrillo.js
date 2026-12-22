// 2 · Teatrillo de papel. Una función de 72 segundos en bucle: travesía, ballena, tormenta y noche.
// Todo son recortes con grosor, canto blanco y trasera de cartón: si te asomas, ves cómo está hecho.
import { T, Pintor, hornear, repetir, malla, torno, curva, caja, marcoSombra, luzSol, Muelle, V, lim, paso, mezcla, fundir, entorno } from '../taller.js';
import { Raton } from '../raton.js';

const PAPEL = /* glsl */`
vec4 capa(vec2 uv){
  float a=fbmp(uv*vec2(8.),vec2(8.)), f=rp(uv*vec2(210.,60.),vec2(210.,60.))*.5+rp(uv*vec2(60.,230.),vec2(60.,230.))*.5, g=rp(uv*vec2(380.),vec2(380.));
  float t=.93+.10*(a-.5)+.13*(f-.5)+.05*(g-.5); return vec4(vec3(t),.09*a+.05*f+.02*g);
}`;
const AMB = /* glsl */`
uniform vec3 uSala; uniform float uLuz; uniform vec3 uTinte; uniform float uRayo; uniform vec3 uFaro;
vec3 ambiente(vec3 p, vec3 n, vec3 c){
  float bast=smoothstep(uSala.x+.2,uSala.x+3.,abs(p.x));                 // entre bastidores no llega la función
  float arriba=smoothstep(uSala.y-.5,uSala.y+3.,p.y);
  float suelo=mix(.45,1.,smoothstep(0.,2.6,p.y+uSala.y+.4));
  float esc=smoothstep(-1.5,-3.5,p.z);
  float pie=exp(-max(0.,p.y+uSala.y-.3)*.75)*smoothstep(-7.,-1.,p.z);
  vec3 t=mix(vec3(1.),uTinte,esc); t+=uRayo*vec3(.75,.85,1.1)*esc;
  float fondo=mix(1.,.82,smoothstep(-3.,-17.,p.z));
  vec3 lamp=vec3(1.,.62,.3)*1.1/(1.+.32*dot(p-uFaro,p-uFaro));
  return c*(vec3(1.,.55,.2)*pie*1.1+t*mix(1.,1.28,esc)*mix(1.,.16,max(bast,arriba*.8))*suelo*fondo+lamp)*uLuz;
}`;

export function crear({ W, H, sombraMapa }) {
  const esc = new T.Scene(), D = 18, ap = W > H, pi = Math.PI; esc.background = new T.Color(0x07060a);
  const mx = W/2 + (ap ? 3.0 : 1.75), mz = -8.6, my = -H/2 + (ap ? 2.5 : 4.2) + 1.5;                                   // el ratón, entre bastidores a la derecha
  const u = { uSala: { value: V(W/2, H/2, D) }, uLuz: { value: 1 }, uTinte: { value: new T.Color(1, 1, 1) }, uRayo: { value: 0 }, uFaro: { value: V(mx + .3, my + 3.6, mz + 1) }, uHora: { value: 0 }, uNoche: { value: 0 }, uTorm: { value: 0 } };
  const P = new Pintor('teatrillo', AMB, u); esc.environment = entorno(0xb8b0a4, 0x9a8f84, 0x5a4a40, 0); esc.environmentIntensity = .75;
  const tex = hornear('papel', 1024, 1024, PAPEL, .55), pap = repetir(tex, .16, .16);
  // cartulina: por delante su color; por detrás, cartón; el canto, blanco. Va en los vértices para poder fundir piezas.
  const cartulina = P.mat({ ...pap, color: 0xffffff, vertexColors: true, roughness: .95 }), kr = new T.Color(0xa1754a), bl = new T.Color(0xf6efe2);
  const canto = P.mat({ color: 0xf6efe2, roughness: 1 }), madera = P.mat({ color: 0xb98a55, roughness: .8 }), cuerda = P.mat({ color: 0xcbb590, roughness: 1 }), oscuro = P.mat({ color: 0x15110f, roughness: 1 });
  const recorte = (forma, color, op = {}, esp = .09) => { const g = new T.ExtrudeGeometry(forma, { depth: esp, bevelEnabled: false, curveSegments: op.seg || 14 }), n = g.attributes.normal, c = new Float32Array(n.count*3), q = new T.Color(color); for (let i = 0; i < n.count; i++) (n.getZ(i) > .5 ? q : n.getZ(i) < -.5 ? kr : bl).toArray(c, i*3); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.clearGroups(); const m = malla(g, cartulina, { padre: esc, ...op }); m.userData.suelto = !!op.suelto; return m; };
  const lisos = new Map(), liso = c => { if (!lisos.has(c)) lisos.set(c, P.mat({ ...pap, color: c, roughness: .93 })); return lisos.get(c); };
  const F = (pts, cerrar = true) => { const s = new T.Shape(); pts.forEach((p, i) => i ? (p.length === 2 ? s.lineTo(...p) : p.length === 4 ? s.quadraticCurveTo(...p) : s.bezierCurveTo(...p)) : s.moveTo(...p)); if (cerrar) s.closePath(); return s; };
  const disco = (r, a = r) => { const s = new T.Shape(); s.absellipse(0, 0, r, a, 0, pi*2); return s; };
  const cilindro = (r, l, mat, op) => malla(new T.CylinderGeometry(r, r, l, 10), mat, { padre: esc, ...op });
  const suelo = -H/2, mar = -H/2 + (ap ? 2.5 : 4.2);

  // ── borde del hueco: cartón ondulado cortado a cuchilla
  const ond = P.mat({ color: 0xffffff, roughness: 1, side: T.DoubleSide }, { id: 'ondulado', color: `float _u=(abs(vPM.x)>uSala.x-.01?vPM.y:vPM.x), _z=-vPM.z; float _l=min(min(abs(_z-.03),abs(_z-.40)),abs(_z-.77)); float _s=min(abs(_z-.215-.155*sin(_u*15.)),abs(_z-.585-.155*sin(_u*15.+1.7))); float _t=max(1.-smoothstep(.022,.05,_l),(1.-smoothstep(.02,.045,_s))*.92); diffuseColor.rgb=mix(vec3(.085,.045,.02),vec3(.60,.41,.235),_t)*(.88+.2*rv(vec2(_u*30.,_z*60.)));` });
  for (const [w, p, r] of [[H, [-W/2, 0, -.4], [0, pi/2, pi/2]], [H, [W/2, 0, -.4], [0, -pi/2, pi/2]], [W, [0, H/2, -.4], [pi/2, 0, 0]], [W, [0, -H/2, -.4], [-pi/2, 0, 0]]]) malla(new T.PlaneGeometry(w, .8), ond, { p, r, padre: esc, sombra: 2 });
  // caja del teatro, mucho más ancha que la pantalla
  const kraft = P.mat({ ...repetir(tex, 1, 1), color: 0xa9794a, roughness: 1, side: T.DoubleSide }), L = 7;
  malla(new T.PlaneGeometry(W + 2*L, D), kraft, { p: [0, suelo - .02, -D/2 - .8], r: [-pi/2, 0, 0], padre: esc, sombra: 2 });
  for (const s of [-1, 1]) malla(new T.PlaneGeometry(D, H + 2*L), kraft, { p: [s*(W/2 + L), 0, -D/2 - .8], r: [0, -s*pi/2, 0], padre: esc, sombra: 0 });

  // ── embocadura
  const bw = W/2 - (ap ? 1.15 : .62), b0 = suelo + (ap ? 1.0 : 1.35), tp = H/2 - (ap ? 1.0 : 1.5), fl = ap ? 1.5 : 2.3;
  const boca = (q, z, color, fest) => { const s = new T.Shape(), g = L - .5; s.moveTo(-W/2-g, suelo); s.lineTo(W/2+g, suelo); s.lineTo(W/2+g, H/2+g); s.lineTo(-W/2-g, H/2+g); s.closePath();
    const a = new T.Path(), w = bw + q, n = fest || 40; a.moveTo(-w, b0 - q); const top = tp + q - fl; 
    const ptsL = []; for (let i = 0; i <= n; i++) { const t = pi - pi*i/n, c = Math.cos(t), si = Math.sin(t); ptsL.push([Math.sign(c)*Math.pow(Math.abs(c), .8)*w, top + Math.pow(si, .9)*fl]); }
    if (fest) { a.lineTo(-w, top); for (let i = 1; i <= n; i++) { const [x0, y0] = ptsL[i-1], [x1, y1] = ptsL[i], mxx = (x0+x1)/2, my = (y0+y1)/2, dx = x1-x0, dy = y1-y0, l = Math.hypot(dx, dy) || 1; a.quadraticCurveTo(mxx + dy/l*.42, my - dx/l*.42, x1, y1); } }
    else ptsL.forEach(p => a.lineTo(...p));
    a.lineTo(w, b0 - q); a.closePath(); s.holes.push(a); return recorte(s, color, { p: [0, 0, z], seg: 6 }, .12); };
  // no dan sombra sobre el escenario: en un teatro la luz de escena sale de detrás de la embocadura
  boca(.0, -2.25, 0x8e1f24, ap ? 22 : 17).castShadow = false; boca(.24, -1.95, 0xe0a63a).castShadow = false; boca(.42, -1.7, 0xa3252a).castShadow = false;
  // cenefa del faldón y candilejas
  const nf = ap ? 9 : 5; const bomb = new T.MeshBasicMaterial({ color: 0xffd48a, toneMapped: false });
  for (let i = 0; i < nf; i++) { const x = (i + .5) / nf * (W - .9) - (W - .9)/2, s = new T.Shape(); s.moveTo(-.55, 0); s.absarc(0, 0, .55, pi, 0, true); s.closePath(); for (let k = 0; k < 1; k++) recorte(s, 0xe0a63a, { p: [x, suelo + .06, -.98], r: [-.12, 0, 0] }, .08); malla(new T.SphereGeometry(.15, 14, 10), bomb, { p: [x, suelo + .2, -1.2], padre: esc, sombra: 0 }); }
  { const s = new T.Shape(), n = ap ? 16 : 9, w = W/2 + 1; s.moveTo(-w, H/2 + 3); s.lineTo(-w, tp - fl*.35); for (let i = 0; i < n; i++) { const x0 = -w + 2*w*i/n, x1 = -w + 2*w*(i+1)/n; s.quadraticCurveTo((x0+x1)/2, tp - fl*.35 - (ap ? 1.1 : 1.7), x1, tp - fl*.35); } s.lineTo(w, H/2 + 3); s.closePath(); recorte(s, 0x7a1a26, { p: [0, 0, -3.1] }).castShadow = false; }

  // ── telón plisado
  const telaG = () => { const g = new T.PlaneGeometry(W/2 + .5, H + 1, 90, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i); a.setZ(i, .16 * Math.sin(x * 9) + .05 * Math.sin(x * 23)); } g.translate(-(W/2 + .5)/2, 0, 0); g.computeVertexNormals(); return g; };
  const telaM = P.mat({ ...pap, color: 0xb3262b, roughness: .85, side: T.DoubleSide }), telon = [-1, 1].map(s => { const m = malla(telaG(), telaM, { padre: esc, p: [s*(W/2 + .5), 0, -3.6] }); if (s < 0) { m.scale.x = -1; } return m; });

  // ── mar: cuatro filas de olas de cartulina que van y vienen
  const ola = (paso_, alto, ancho, base) => { const s = new T.Shape(), n = Math.ceil(ancho / paso_); s.moveTo(-ancho/2, -base); s.lineTo(-ancho/2, 0); for (let i = 0; i < n; i++) { const x = -ancho/2 + i*paso_, q = paso_; s.bezierCurveTo(x + q*.42, alto*.02, x + q*.56, alto*.55, x + q*.66, alto); s.bezierCurveTo(x + q*.95, alto*1.06, x + q*1.02, alto*.60, x + q*.86, alto*.50); s.bezierCurveTo(x + q*.93, alto*.74, x + q*.76, alto*.80, x + q*.745, alto*.52); s.bezierCurveTo(x + q*.73, alto*.2, x + q*.86, 0, x + q, 0); } s.lineTo(ancho/2, -base); s.closePath(); return s; };
  const filas = [[-5, 2.7, 1.25, 0x123a63, 0], [-7.3, 2.4, 1.1, 0x1b5a86, .5], [-10, 2.15, .95, 0x2b7fa0, .95], [-12.6, 1.9, .8, 0x57a9b4, 1.35]].map(([z, p, a, c, y], i) => {
    const g = new T.Group(); g.position.set(0, mar + y - .7, z); esc.add(g); const an = W + 9, s = ola(p, a, an, 7);
    recorte(s, c, { padre: g }); recorte(s, 0xf4f1e6, { padre: g, p: [.1, .13, -.12] });
    recorte(ola(p, a*.8, an, 7), new T.Color(c).multiplyScalar(.72).getHex(), { padre: g, p: [p*.45, -.75, .28] });
    return { g, z, y: mar + y - .7, i }; });

  // ── cuerda, contrapeso y polea para todo lo que cuelga
  const colgar = (g, dx, peso) => { const lado = peso; const r = [-dx, dx].map(x => { const c = malla(new T.CylinderGeometry(.018, .018, 1, 5).translate(0, .5, 0), cuerda, { padre: g, p: [x, 0, -.02] }); return c; });
    const saco = malla(torno(curva([[0, 0], [.42, .08], [.5, .5], [.3, .95], [.09, 1.1], [.14, 1.25]]), 16), madera, { padre: esc }); saco.material = P.mat({ color: 0x9a7f5b, roughness: 1 }); const cs = malla(new T.CylinderGeometry(.018, .018, 1, 5).translate(0, .5, 0), cuerda, { padre: esc });
    return y => { r.forEach(c => c.scale.y = Math.max(.1, H/2 + 5 - g.position.y)); saco.position.set(lado*(W/2 + 1.5 + Math.abs(g.position.z)*.03), lim(-y*.55 - 1, suelo + .5, H/2 + 1), g.position.z); cs.position.copy(saco.position); cs.position.y += 1.2; cs.scale.y = H/2 + 5 - cs.position.y; }; };

  // ojo de papel: disco blanco y pupila que se desplaza hacia ti
  const ojos = []; const negro = P.mat({ color: 0x0d0c10, roughness: .4 });
  const ojoP = (padre, x, y, z, r, op = {}) => { const g = new T.Group(); g.position.set(x, y, z); padre.add(g); malla(new T.CylinderGeometry(r, r, .05, 28).rotateX(pi/2), canto, { padre: g, sombra: 2 }); const q = malla(new T.CylinderGeometry(r*.55, r*.55, .05, 24).rotateX(pi/2), negro, { padre: g, p: [0, 0, .04], sombra: 0 }); malla(new T.CircleGeometry(r*.17, 12), new T.MeshBasicMaterial({ color: 0xffffff }), { padre: q, p: [r*.17, r*.2, .03], sombra: 0 });
    const par = malla(new T.CylinderGeometry(r*1.07, r*1.07, .06, 28, 1, false, -pi/2, pi).rotateX(pi/2), liso(op.piel || 0xf0c9a0), { padre: g, p: [0, 0, .07], sombra: 0 }); const o = { g, q, r, par, mx: new Muelle(0, 11), my: new Muelle(0, 11), prox: 2 + Math.random()*3, sueno: 0 }; ojos.push(o); return o; };

  // ── sol y luna
  const sol = new T.Group(); esc.add(sol); sol.position.set(ap ? W*.24 : 1.7, 0, -15.6); const Rs = 1.75;
  { const rayos = new T.Shape(), n = 16; for (let i = 0; i <= n*2; i++) { const a = i*pi/n, r = i % 2 ? Rs*1.55 : Rs*1.1; i ? rayos.lineTo(Math.cos(a)*r, Math.sin(a)*r) : rayos.moveTo(r, 0); } sol.r1 = recorte(rayos, 0xf08a24, { padre: sol, suelto: 1 }); sol.r2 = recorte(rayos, 0xf7b733, { padre: sol, suelto: 1, p: [0, 0, .25], r: [0, 0, pi/n], s: [.9, .9, 1] }); recorte(disco(Rs), 0xffd257, { padre: sol, p: [0, 0, .5], seg: 40 });
    ojoP(sol, -.58, .25, .64, .34, { piel: 0xffd257 }); ojoP(sol, .58, .25, .64, .34, { piel: 0xffd257 }); recorte(F([[-.6, 0], [0, -.75, .6, 0], [0, -.42, -.6, 0]]), 0xb84a18, { padre: sol, p: [0, -.42, .6] }, .05); for (const s of [-1, 1]) recorte(disco(.27), 0xf5963c, { padre: sol, p: [s*1.12, -.35, .59] }, .04); }
  const luna = new T.Group(); esc.add(luna); luna.position.set(ap ? -W*.2 : -1.2, 0, -14.6);
  { const s = new T.Shape(); s.absarc(0, 0, 2, pi*.42, -pi*.42, false); s.absarc(1.25, 0, 1.92, -pi*.70, pi*.70, true); s.closePath(); recorte(s, 0xf3e7c0, { padre: luna, seg: 48 }); recorte(F([[0, .3], [.55, .1, .62, -.25], [.3, -.3, 0, -.35]]), 0xf3e7c0, { padre: luna, p: [-.78, 0, .1], s: [1, 1.2, 1] }, .08); luna.ojo = ojoP(luna, -1.28, .48, .14, .3, { piel: 0xe2cf96 }); recorte(F([[0, 0], [.3, -.28, .62, -.05], [.3, -.12, 0, 0]]), 0xb0793a, { padre: luna, p: [-1.3, -.72, .1] }, .04); recorte(F([[-.62, -.1], [-.1, 1.7, .95, 1.5], [.55, .75, .8, .2], [.1, .3, -.62, -.1]]), 0x3a4f9a, { padre: luna, p: [-.55, 1.52, .16], r: [0, 0, .3] }); recorte(disco(.24), 0xf4f1e6, { padre: luna, p: [.02, 3.15, .24] }); }

  // ── nubes
  const nube = (w, c) => { const s = new T.Shape(); s.moveTo(-w/2, 0); s.absarc(-w*.32, .12*w, w*.17, pi*1.1, pi*.35, true); s.absarc(-.02*w, .26*w, w*.22, pi*.85, pi*.15, true); s.absarc(w*.29, .13*w, w*.18, pi*.6, -pi*.15, true); s.lineTo(w/2, 0); s.closePath(); return s; };
  const nubes = [[-W*.30, .30, -11.4, 4.2, 1], [W*.34, .22, -13.4, 3.5, -1], [W*.12, .40, -9, 3.8, 1], [-W*.12, .13, -14.0, 3.0, -1]].map(([x, y, z, w, s], i) => { const g = new T.Group(); esc.add(g); g.position.set(x, 0, z); recorte(nube(w), 0xf4f1e8, { padre: g }); recorte(nube(w*.8), 0xcfdbe0, { padre: g, p: [w*.14, -.18, -.35] }); return { g, y, x, i, cuelga: colgar(g, w*.24, s) }; });
  const cSol = colgar(sol, .9, -1), cLuna = colgar(luna, .4, 1);
  const rayo = recorte(F([[0, 0], [-1, -2.2], [-.25, -2.1], [-1.1, -4.6], [.7, -1.6], [-.05, -1.7], [.7, 0]]), 0xffe45c, { suelto: 1, p: [W*.2, 0, -10.6] });

  // ── faro sobre un peñasco
  const faro = new T.Group(); faro.position.set(ap ? W*.36 : W*.33, mar + .9, -11.4); esc.add(faro);
  recorte(F([[-2.3, -3], [-1.9, -.2], [-1.2, .5], [-.4, .35], [.5, .8], [1.3, .1], [2.6, -3]]), 0x39434f, { padre: faro }); recorte(F([[-1.9, -3], [-1.4, -.5], [-.3, -.15], [1.5, -.7], [2.6, -3]]), 0x59626b, { padre: faro, p: [0, 0, .35] });
  recorte(F([[-.62, .4], [-.42, 4], [.42, 4], [.62, .4]]), 0xf4efe3, { padre: faro, p: [.1, 0, .12] }); for (const k of [0, 1]) recorte(F([[-.6 + k*.09, 0], [-.55 + k*.09, .8], [.55 - k*.09, .8], [.6 - k*.09, 0]]), 0xc2352b, { padre: faro, p: [.1, 1.05 + k*1.6, .22] }, .05);
  recorte(F([[-.6, 4], [-.6, 4.18], [.6, 4.18], [.6, 4]]), 0x2b2f38, { padre: faro, p: [.1, 0, .16] }); recorte(F([[-.58, 4.95], [0, 5.6], [.58, 4.95]]), 0xc2352b, { padre: faro, p: [.1, 0, .14] });
  const lampara = malla(new T.PlaneGeometry(.66, .78), new T.MeshBasicMaterial({ color: 0xffe9a8 }), { padre: faro, p: [.1, 4.56, .16], sombra: 0 });
  const haz = malla((() => { const g = new T.PlaneGeometry(1, 1, 24, 1); g.translate(.5, 0, 0); const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i)*11, a.getY(i)*(.5 + a.getX(i)*3.4), 0); return g; })(), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float k; void main(){ float e=smoothstep(0.,.45,v.y)*smoothstep(1.,.55,v.y); gl_FragColor=vec4(vec3(1.,.86,.5)*k*e*pow(1.-v.x,1.4),1.); }' }), { padre: faro, p: [.1, 4.56, .5], sombra: 0 });

  // ── barco y capitán
  const barco = new T.Group(); esc.add(barco); barco.position.set(0, mar + .9, -8.7); barco.scale.setScalar(ap ? 1.02 : .98);
  cilindro(.05, 7, madera, { padre: barco, p: [0, -4, -.15] });
  recorte(F([[-2.6, 1.1], [-2.05, -.65], [-1.6, -1.2, -.8, -1.2], [1.1, -1.2], [2.1, -1.1, 2.7, 1.35], [1.5, 1.05], [1.4, .8], [-1.3, .72], [-1.45, 1.15]]), 0x7a3b22, { padre: barco }); recorte(F([[-2.42, .5], [-2.3, .16], [2.25, .24], [2.4, .62]]), 0xe0a63a, { padre: barco, p: [0, 0, .11] }, .05); recorte(F([[-2.05, -.62], [-1.6, -1.2, -.8, -1.2], [1.1, -1.2], [1.65, -1.16, 2.02, -.62]]), 0x4c2114, { padre: barco, p: [0, 0, .11] }, .05);
  for (const x of [-1.25, -.35, .55]) recorte(disco(.2), 0x1a1a22, { padre: barco, p: [x, -.12, .11] }, .06);
  cilindro(.055, 5, madera, { padre: barco, p: [.1, 3.1, -.1] }); 
  recorte(F([[-1.35, 0], [-1.05, 1.1, -1.3, 2.3], [0, 2.05, 1.35, 2.3], [1.7, 1.15, 1.45, 0], [0, .3, -1.35, 0]]), 0xf4ead3, { padre: barco, p: [.2, 1.75, .02] }); for (const k of [0, 1]) recorte(F([[-1.2, 0], [-1.16, .35], [0, .24, 1.52, .35], [1.5, 0], [0, -.08, -1.2, 0]]), 0xc2352b, { padre: barco, p: [.2, 2.35 + k*.78, .12] }, .04);
  recorte(F([[-.85, 0], [-.7, .55, -.82, 1.15], [0, 1.0, .85, 1.15], [1.02, .55, .9, 0], [0, .16, -.85, 0]]), 0xf4ead3, { padre: barco, p: [.15, 4.2, 0] }); const band = recorte(F([[0, 0], [.6, .3, 1.15, .02], [.9, .3, 1.15, .62], [.5, .75, 0, .5]]), 0xc2352b, { padre: barco, suelto: 1, p: [.12, 5.35, -.05] });
  const capi = new T.Group(); capi.position.set(-1.72, 1.75, .16); barco.add(capi); recorte(F([[-.55, -1], [-.45, 0], [.45, 0], [.55, -1]]), 0x24407e, { padre: capi }); recorte(disco(.52), 0xf0c9a0, { padre: capi, p: [0, .42, .06] }); recorte(F([[-.55, .45], [-.62, -.45, 0, -.55], [.62, -.45, .55, .45], [.3, .12, 0, .16], [-.3, .12, -.55, .45]]), 0xf4f1e8, { padre: capi, p: [0, .2, .13] }, .05); ojoP(capi, -.2, .56, .17, .155); ojoP(capi, .2, .56, .17, .155); recorte(disco(.11), 0xe08a6a, { padre: capi, p: [0, .37, .2] }, .06);
  const gorra = new T.Group(); gorra.position.set(0, .82, .16); capi.add(gorra); recorte(F([[-.62, 0], [-.7, .5, 0, .52], [.7, .5, .62, 0]]), 0x1b2f63, { padre: gorra }); recorte(F([[-.6, -.08], [0, -.26, .6, -.08], [.6, .06], [-.6, .06]]), 0x0f1a38, { padre: gorra, p: [0, 0, .1] }, .05); recorte(disco(.11), 0xe0a63a, { padre: gorra, p: [0, .24, .1] }, .05);

  // ── ballena
  const bal = new T.Group(); esc.add(bal); bal.position.z = -11.2; bal.scale.setScalar(ap ? .84 : 1); cilindro(.05, 7, madera, { padre: bal, p: [0, -4, -.15] });
  recorte(F([[-3.2, -.2], [-3.3, 1.9, -.9, 2.0], [1.5, 2.05, 2.9, .3], [2.6, -1.4, .2, -1.5], [-2.9, -1.6, -3.2, -.2]]), 0x27467c, { padre: bal, seg: 30 }); recorte(F([[-3.12, -.5], [-1.4, .05, .9, -.72], [1.6, -.98, 1.9, -1.05], [.4, -1.6, -1.2, -1.45], [-2.85, -1.4, -3.12, -.5]]), 0xe9ecea, { padre: bal, p: [0, 0, .12], seg: 20 }, .06); for (let i = 0; i < 4; i++) recorte(F([[-2.6 + i*.75, -.6 - i*.03], [-2.4 + i*.7, -1, -2.2 + i*.72, -1.28], [-2.3 + i*.72, -1, -2.5 + i*.75, -.58 - i*.03]]), 0xb7c4cc, { padre: bal, p: [0, 0, .18] }, .03);
  ojoP(bal, -1.9, .38, .16, .27, { piel: 0x27467c }); const aleta = recorte(F([[0, 0], [.4, -1.3, 1.3, -1.5], [1.2, -.6, .8, .1]]), 0x1b3563, { padre: bal, suelto: 1, p: [-.6, -.55, .25] });
  const cola = new T.Group(); cola.position.set(2.45, .1, -.12); bal.add(cola); recorte(F([[-.5, -.7], [1.2, -.2, 1.5, 1.6], [.6, 1.9, .3, 2.9], [1.5, 2.9, 1.9, 2.1], [2.5, 2.9, 3.5, 2.6], [3.0, 1.7, 2.1, 1.5], [1.9, -.4, .3, -1.2]]), 0x27467c, { padre: cola, seg: 18 });
  const chorro = new T.Group(); chorro.position.set(-1.1, 1.9, -.15); bal.add(chorro); for (const [dx, a, c] of [[-1, 0, 0x9fd3dc], [1, .1, 0xcfe9ea], [-.45, .2, 0xeaf5f1], [.5, .3, 0x9fd3dc]]) recorte(F([[0, 0], [dx*.2, 2.4, dx*1.5, 2.2], [dx*2.1, 2.0, dx*1.75, 1.5], [dx*1.7, 2.0, dx*1.1, 1.7], [dx*.55, 1.3, dx*.28, 0]]), c, { padre: chorro, p: [0, 0, a] });

  // ── gaviota: es la que sale por el hueco hacia ti
  const gav = new T.Group(); esc.add(gav); gav.scale.setScalar(ap ? .74 : 1); recorte(F([[-.95, .06], [-.55, .4, .1, .22], [.9, .3, 1.15, .02], [.3, -.38, -.45, -.18], [-.7, -.14, -.95, .06]]), 0xf7f4ea, { padre: gav, p: [0, 0, -.05] }, .1); recorte(F([[-1.28, .06], [-.9, .16], [-.9, -.02]]), 0xe8972c, { padre: gav, p: [.02, .04, -.03] }, .06); ojoP(gav, -.62, .17, .075, .09, { piel: 0xf7f4ea }); ojoP(gav, -.62, .17, -.075, .09, { piel: 0xf7f4ea }).g.rotation.y = pi;
  const alaS = F([[-.4, 0], [-.35, .9, .35, 1.75], [.75, 1.2, .6, 0]]), alas = [1, -1].map(s => { const g = new T.Group(); g.position.set(0, .14, s*.05); gav.add(g); const m = recorte(alaS, 0xcfd6d8, { padre: g }, .05); m.rotation.x = s > 0 ? pi/2 : -pi/2; return g; }); const varilla = malla(new T.CylinderGeometry(.02, .02, 1, 5).translate(0, .5, 0), oscuro, { padre: esc, sombra: 0 });

  // ── cielo de fondo, con estrellas agujereadas y luz detrás
  malla(new T.PlaneGeometry(W + 2*L, H + 2*L), P.mat({ ...repetir(tex, 1.4, 2), color: 0xffffff, roughness: 1 }, { id: 'cielo', fPre: 'uniform float uHora,uNoche,uTorm;', color: `float _y=clamp((vPM.y+uSala.y)/(2.*uSala.y),0.,1.); vec3 _d=mix(vec3(.93,.66,.42),vec3(.20,.50,.68),smoothstep(.12,.8,_y)); vec3 _n=mix(vec3(.10,.15,.36),vec3(.018,.025,.10),smoothstep(.1,.8,_y)); vec3 _t=mix(vec3(.20,.24,.28),vec3(.05,.06,.09),_y); diffuseColor.rgb*=mix(mix(_d,_n,uNoche),_t,uTorm); float _b=floor((_y+.012*sin(vPM.x*1.3))*13.); diffuseColor.rgb*=.93+.12*fract(_b*.5);`,
    fin: `outgoingLight=max(outgoingLight,diffuseColor.rgb*uLuz*(.62+.9*uRayo)); vec2 _q=vPM.xy*.85; vec2 _i=floor(_q); vec2 _o=h22(_i+7.); float _r=length(fract(_q)-.2-.6*_o); float _s=1.-smoothstep(.035+.05*_o.x,.055+.06*_o.x,_r); outgoingLight+=_s*step(.45,h21(_i+3.))*step(-uSala.y*.25,vPM.y)*uNoche*(1.-uTorm)*vec3(2.6,2.2,1.4)*uLuz*(.7+.3*sin(uHora*2.+_o.x*40.));` }), { p: [0, 0, -D], padre: esc, sombra: 2 });

  // ── entre bastidores, a la izquierda: plancha de truenos y apliques; a la derecha: la máquina del mar
  for (const s of [-1, 1]) for (const z of [-6.2, -13.4]) { const g = new T.Group(); g.position.set(s*(W/2 + (z < -10 ? .5 : 1.05)), 0, z); if (s > 0 && z > -10) continue; esc.add(g); const f = F([[-.8, -H/2], [-1, -H*.2, -.55, -.1*H], [-1.1, .1*H, -.45, .22*H], [-.9, .4*H, -.4, H/2 + 1], [2.2, H/2 + 1], [2.2, -H/2]]); const m = recorte(f, z < -10 ? 0x4d6f7a : 0x20485e, { padre: g }); if (s > 0) m.scale.x = -1; for (const y of [-H*.3, H*.1]) malla(new T.BoxGeometry(2.2, .16, .12), madera, { padre: g, p: [s*1, y, -.12] }); malla(new T.BoxGeometry(.14, H*.55, .12), madera, { padre: g, p: [s*1.2, -H*.18, -.25], r: [.12, 0, .18*s] }); }
  const chapa = malla(new T.PlaneGeometry(2.4, 4.6, 12, 1), P.mat({ color: 0xaab4bb, metalness: .85, roughness: .38, side: T.DoubleSide }), { padre: esc, p: [-W/2 - 3, suelo + 5.4, -8.8], r: [0, .7, 0] });
  const maq = new T.Group(); maq.position.set(mx + 1.3, my - 1.3, mz - 1.3); esc.add(maq); const rueda = new T.Group(); rueda.position.set(0, 2.5, 0); maq.add(rueda);
  malla(new T.TorusGeometry(1.5, .13, 10, 40), madera, { padre: rueda }); for (let i = 0; i < 4; i++) malla(new T.BoxGeometry(3, .14, .12), madera, { padre: rueda, r: [0, 0, i*pi/4] }); malla(new T.CylinderGeometry(.3, .3, .4, 20).rotateX(pi/2), P.mat({ color: 0xe0a63a, metalness: .8, roughness: .35 }), { padre: rueda }); malla(new T.CylinderGeometry(.08, .08, .8, 10).rotateX(pi/2), P.mat({ color: 0xc2352b }), { padre: rueda, p: [1.05, 0, .45] });
  for (const x of [-.8, .8]) malla(new T.BoxGeometry(.18, 3, .18), madera, { padre: maq, p: [x*.9, 1.2, -.35], r: [0, 0, x*.35] });
  for (const f of filas) malla(new T.CylinderGeometry(.03, .03, 1, 6).rotateZ(pi/2), madera, { padre: f.g, p: [W/2 + 3, -.8, .1], s: [6, 1, 1] });
  const raton = new Raton(P, { pelo: 0x8d8378 }); raton.scale.setScalar(1.18); raton.position.set(mx, my, mz); raton.rotation.y = .35; esc.add(raton); malla(caja(1.8, .2, 1.6, .04), madera, { padre: esc, p: [mx, my - .1, mz] }); for (const x of [-.7, .7]) malla(new T.BoxGeometry(.16, my - suelo, .16), madera, { padre: esc, p: [mx + x, (my + suelo)/2 - .1, mz] });
  { const g = new T.Group(); raton.cabeza.add(g); g.position.set(0, .28, 0); malla(new T.SphereGeometry(.31, 20, 8, 0, pi*2, 0, pi/2), P.mat({ color: 0x39507a, roughness: .95 }), { padre: g, s: [1.02, .55, 1.02] }); malla(new T.CylinderGeometry(.2, .2, .03, 18), P.mat({ color: 0x2b3d60 }), { padre: g, p: [0, .02, .26], r: [.15, 0, 0] }); }
  malla(torno([[.4, 0], [.12, .34], [.05, .4]], 18), P.mat({ color: 0x2f5a44, side: T.DoubleSide, roughness: .5 }), { padre: esc, p: [mx + .3, my + 3.95, mz + 1], sombra: 0 }); malla(new T.SphereGeometry(.15, 12, 8), bomb, { padre: esc, p: [mx + .3, my + 3.9, mz + 1], sombra: 0 }); malla(new T.CylinderGeometry(.015, .015, H, 5), oscuro, { padre: esc, p: [mx + .3, my + 4.3 + H/2, mz + 1], sombra: 0 });

  const luzS = luzSol(0xffffff, 3.3, [-6.5, 8.5, 15], [1.5, -1.5, -9], { W: W + 3, H: H + 1, fondo: D, mapa: sombraMapa, radio: 3 }); esc.add(luzS, luzS.target);
  const hemi = new T.HemisphereLight(0xdfe9ff, 0x9a7a60, 1.0); esc.add(hemi);
  esc.children.filter(o => o.isGroup && o !== raton).forEach(g => { fundir(g, cartulina); g.children.filter(o => o.isGroup).forEach(q => fundir(q, cartulina)); }); fundir(esc, cartulina);
  const DUR = 72; let t = +(new URLSearchParams(location.search).get('t') || 0), ang = 0, asp = { z: 0 }, acto = -1, flash = 0, proxR = 0, agita = 0; const cDia = new T.Color(1.05, 1, .93), cNoche = new T.Color(.34, .42, .78), cTorm = new T.Color(.55, .62, .74), tmp = new T.Color();
  const tr = (a, b, x) => paso(a, b, x);
  return {
    esc, D, expo: 1.02, fuentes: { musica: V(0, suelo, -3), mar: V(-W*.2, mar, -8), secreto: V(mx, my + 1.3, mz), trueno: V(-W/2 - 3, 0, -9), gaviota: gav.position },
    get info() { return { acto, tormenta: u.uTorm.value, noche: u.uNoche.value }; },
    actualizar(c) {
      const { dt, ojo, ventana } = c; t = (t + dt) % DUR; ang += dt; u.uLuz.value = c.luz; u.uHora.value = ang;
      const abre = tr(.8, 4.2, t) * (1 - tr(67, 70.5, t)), torm = tr(34, 38, t) * (1 - tr(48, 53, t)), noche = tr(47, 54, t) * (1 - tr(70.5, 71.5, t));
      const nuevo = t < 5 ? 0 : t < 21 ? 1 : t < 35 ? 2 : t < 50 ? 3 : t < 67 ? 4 : 5; if (nuevo !== acto) { acto = nuevo; c.suena?.('acto', { n: acto, fuente: 'musica' }); if (acto === 5) c.suena?.('aplauso', { fuente: 'musica' }); }
      u.uNoche.value = noche; u.uTorm.value = torm; tmp.copy(cDia).lerp(cNoche, noche).lerp(cTorm, torm); u.uTinte.value.copy(tmp);
      flash *= Math.exp(-dt * 7); proxR -= dt; if (torm > .6 && proxR < 0) { proxR = 2.2 + Math.random() * 3; flash = 1; agita = 1; rayo.position.x = (Math.random() - .5) * W * .6; rayo.scale.x = Math.random() < .5 ? -1 : 1; c.suena?.('trueno', { fuente: 'trueno' }); } u.uRayo.value = flash * (.6 + .4 * Math.sin(ang * 60)); rayo.visible = flash > .12; rayo.position.y = H*.30;
      luzS.intensity = 3.3 * mezcla(1, .75, noche);
      telon.forEach((m, i) => { const s = i ? 1 : -1, e = mezcla(1, .13, abre); m.scale.x = s * e; m.position.x = s*(W/2 + .5); m.position.z = -3.6 + .05 * Math.sin(ang * 1.3 + i); });
      const br = 1 + torm * 1.4, vel = 1 + torm * .8; asp.z += dt * vel;
      filas.forEach((f, i) => { const s = i % 2 ? -1 : 1; f.g.position.x = s * Math.sin(asp.z * .9 + i * .8) * .9 * br * .8; f.g.position.y = f.y + Math.sin(asp.z * 1.1 + i * 1.7) * .13 * br; });
      const alto = (g, y0, y1, k) => { g.position.y = mezcla(y0, y1, k); return g.position.y; }, fuera = H/2 + 4;
      const vs = (1 - torm) * (1 - noche); cSol(alto(sol, fuera, H*(ap ? .17 : .26), tr(0, 1, vs) * (t > 71.5 ? 0 : 1))); sol.r1.rotation.z = ang * .12; sol.r2.rotation.z = -ang * .09; sol.rotation.z = Math.sin(ang * .7) * .05;
      cLuna(alto(luna, fuera + 2, H*(ap ? .12 : .20), tr(0, 1, noche))); luna.rotation.z = Math.sin(ang * .6) * .06 - .1; luna.ojo.sueno = 1 - tr(55, 57, t);
      nubes.forEach(n => { const y = H * mezcla(n.y, n.y - .13, torm) - (n.i === 2 ? 0 : 0); n.g.position.y = y + .1 * Math.sin(ang * .5 + n.i * 2); n.g.position.x = n.x + .5 * Math.sin(ang * .11 + n.i); n.cuelga(n.g.position.y); });
      // barco
      const sale = W/2 + 5; barco.position.x = mezcla(mezcla(-sale, ap ? -2.6 : -1.2, tr(5, 17, t)), sale, tr(58, 68, t)); barco.position.y = mar + (ap ? 1.05 : 1.15) + Math.sin(asp.z * 1.3) * .16 * br; barco.rotation.z = Math.sin(asp.z * 1.05 + .6) * .055 * br * br; band.scale.x = 1 + .12 * Math.sin(ang * 7); gorra.position.y = .82 + .55 * tr(17, 18, t) * (1 - tr(19.5, 20.5, t)); gorra.rotation.z = -.4 * tr(17, 18, t) * (1 - tr(19.5, 20.5, t));
      // ballena
      const em = tr(21, 25, t) * (1 - tr(33, 36, t)) + tr(56, 60, t) * (1 - tr(65, 68, t)); bal.position.x = (ap ? 3.6 : 2.6) + Math.sin(ang * .23) * .4; bal.position.y = mar - 3.4 + em * (ap ? 4.4 : 5.6) + Math.sin(asp.z) * .12; bal.rotation.z = -.06 + Math.sin(asp.z * .8) * .04 - (1 - em) * .25; cola.rotation.z = Math.sin(ang * 1.7) * .16; aleta.rotation.z = Math.sin(ang * 1.4) * .2; const ch = tr(26, 26.6, t) * (1 - tr(31, 32, t)); chorro.visible = ch > .01; chorro.scale.set(.6 + .4*ch, Math.max(.01, ch) * (1 + .06 * Math.sin(ang * 12)), 1); if (t > 26 && t < 26.1) c.suena?.('chorro', { fuente: 'mar' });
      // faro
      const kf = Math.max(noche, torm); haz.material.uniforms.k.value = kf * .85 * c.luz * Math.abs(Math.cos(ang * .8)); haz.scale.x = Math.cos(ang * .8); haz.rotation.z = .06; lampara.material.color.setRGB(1, .9, .62).multiplyScalar(mezcla(.55, 1.6, kf) * c.luz);
      // gaviota: da vueltas y en cada una se asoma fuera del hueco
      const g = ang * .55, vuela = 1 - torm; const gx = Math.cos(g) * W * .30, gz0 = -3.9 + Math.sin(g) * 6.2, gy = H*(ap ? .16 : .10) + Math.sin(g * 2.3) * .7 + torm * H * .7; const gz = ventana.asomo(gx, gy, 1.35, mezcla(-4.6, gz0, c.asoma), ojo, -4.6, .3); gav.position.set(gx, gy, lim(gz, gav.position.z - dt*9, gav.position.z + dt*9)); gav.rotation.y = -g - pi/2 + pi; gav.rotation.order = 'YXZ'; gav.rotation.x = .55; gav.rotation.z = .1 * Math.sin(g * 2.3 + 1); const al = Math.sin(ang * 6.5) * .62 * (.55 + .45 * Math.sin(ang * .9)) + .12; alas[0].rotation.x = -al; alas[1].rotation.x = al; gav.visible = vuela > .02 || gy < H; if (Math.random() < dt * .09 && vuela > .8 && abre > .5) c.suena?.('gaviota', { fuente: 'gaviota' });
      varilla.position.copy(gav.position); const dv = V(gx * .25, gy + 1.2, -15).sub(gav.position), lv = dv.length(); varilla.quaternion.setFromUnitVectors(V(0, 1, 0), dv.divideScalar(lv)); varilla.scale.y = lv;
      // miradas
      for (const o of ojos) { o.g.updateWorldMatrix(true, false); const l = o.g.worldToLocal(V(ojo.x, ojo.y, ojo.z)), d = l.length(), mxo = o.r * .42; const f = Math.min(1, 1.5 * Math.hypot(l.x, l.y) / d) / (Math.hypot(l.x, l.y) || 1); o.q.position.x = o.mx.a(l.x * f * mxo, dt); o.q.position.y = o.my.a(l.y * f * mxo, dt); o.prox -= dt; if (o.prox < 0) o.prox = 2 + Math.random() * 4; const ce = Math.max(o.sueno, o.prox < .15 ? Math.sin(o.prox / .15 * pi) : 0); o.par.scale.y = .001 + ce * 1; o.par.position.y = 0; o.par.visible = ce > .05; o.par.scale.set(1, .2 + ce * .8, 1); }
      agita *= Math.exp(-dt * 1.2); chapa.rotation.z = Math.sin(ang * 34) * .05 * agita; chapa.rotation.y = .7 + Math.sin(ang * 21) * .12 * agita;
      // ratón a la manivela
      const am = asp.z * 1.8; const m = V(mx, my + 1.3, mz), k1 = (0 - ojo.z) / (m.z - ojo.z), xb = ojo.x + (m.x - ojo.x) * (ojo.z + 2.2) / (ojo.z - m.z); const ve = xb < bw - .15 && k1 > 0; rueda.rotation.z = -am * 1; 
      if (raton.vivir(dt, ojo, ve, (r, o) => { r.brazoD.rotation.x = -1.6 + .5 * Math.sin(am); r.brazoD.rotation.z = .2 + .4 * Math.cos(am); r.brazoI.rotation.x = -1.6 + .5 * Math.sin(am + 1); r.cuerpo.rotation.z = .08 * Math.cos(am) * o; })) c.suena?.('hallazgo', { fuente: 'secreto' });
      if (ve && Math.random() < dt * 5) c.suena?.('carraca', { fuente: 'secreto', fuerza: .4 });
    },
    toque(c) { c.suena?.('aplauso', { fuente: 'musica', corto: true }); },
  };
}
