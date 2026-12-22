// La pared: una losa de yeso pintada, clavada en el plano de la pantalla. En la portada lleva la palabra HUECO
// calada (se ve el mundo por las letras); entre mundo y mundo pasa lisa, como un tabique corredero.
import { T, Pintor, hornear, malla, V, marcoSombra } from './taller.js';

const YESO = /* glsl */`
vec4 capa(vec2 uv){
  float a=fbmp(uv*vec2(4.,3.),vec2(4.,3.)), b=fbmp(uv*vec2(6.,14.)+a*2.,vec2(6.,14.)), c=rp(uv*vec2(300.),vec2(300.)), d=rp(uv*vec2(120.,34.),vec2(120.,34.));
  float poro=smoothstep(.86,.98,rp(uv*vec2(90.),vec2(90.)));
  float h=.42*a+.13*b+.018*d+.006*c-.035*poro;
  float t=.90+.22*(a-.5)+.16*(b-.5)-.18*poro+.05*(c-.5);
  return vec4(vec3(t)*.98,h);
}`;
const GROSOR = 1.15;

// Letras de plantilla: la O lleva puentes porque, si no, su centro se caería al suelo.
function letra(l, w, h, g) {
  const p = pts => { const s = new T.Path(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return [s]; };
  const m = (h - g) / 2, r = Math.min(w * .42, h * .3), ri = Math.max(.01, r - g);
  if (l === 'H') return p([[0,0],[0,h],[g,h],[g,m+g],[w-g,m+g],[w-g,h],[w,h],[w,0],[w-g,0],[w-g,m],[g,m],[g,0]]);
  if (l === 'E') return p([[0,0],[0,h],[w,h],[w,h-g],[g,h-g],[g,m+g],[w*.86,m+g],[w*.86,m],[g,m],[g,g],[w,g],[w,0]]);
  if (l === 'U') { const s = new T.Path(); s.moveTo(0, h); s.lineTo(g, h); s.lineTo(g, g+ri); s.absarc(g+ri, g+ri, ri, Math.PI, Math.PI*1.5, false); s.lineTo(w-g-ri, g); s.absarc(w-g-ri, g+ri, ri, -Math.PI/2, 0, false); s.lineTo(w-g, h); s.lineTo(w, h); s.lineTo(w, r); s.absarc(w-r, r, r, 0, -Math.PI/2, true); s.lineTo(r, 0); s.absarc(r, r, r, -Math.PI/2, -Math.PI, true); s.closePath(); return [s]; }
  if (l === 'C') { const s = new T.Path(), b = h * .27; s.moveTo(w, h-b); s.lineTo(w-g, h-b); s.lineTo(w-g, h-g-ri); s.absarc(w-g-ri, h-g-ri, ri, 0, Math.PI/2, false); s.lineTo(g+ri, h-g); s.absarc(g+ri, h-g-ri, ri, Math.PI/2, Math.PI, false); s.lineTo(g, g+ri); s.absarc(g+ri, g+ri, ri, Math.PI, Math.PI*1.5, false); s.lineTo(w-g-ri, g); s.absarc(w-g-ri, g+ri, ri, -Math.PI/2, 0, false); s.lineTo(w-g, b); s.lineTo(w, b); s.lineTo(w, r); s.absarc(w-r, r, r, 0, -Math.PI/2, true); s.lineTo(r, 0); s.absarc(r, r, r, -Math.PI/2, -Math.PI, true); s.lineTo(0, h-r); s.absarc(r, h-r, r, Math.PI, Math.PI/2, true); s.lineTo(w-r, h); s.absarc(w-r, h-r, r, Math.PI/2, 0, true); s.closePath(); return [s]; }
  // O: dos medias letras
  const k = g * .26, c = w / 2, lado = q => { const X = x => q > 0 ? x : w - x, A = a => q > 0 ? a : Math.PI - a, s = new T.Path(); const arc = (x, y, rr, a, b) => s.absarc(X(x), y, rr, A(a), A(b), q > 0 ? b < a : b > a);
    s.moveTo(X(c-k), h); s.lineTo(X(r), h); arc(r, h-r, r, Math.PI/2, Math.PI); s.lineTo(X(0), r); arc(r, r, r, Math.PI, Math.PI*1.5); s.lineTo(X(c-k), 0); s.lineTo(X(c-k), g); s.lineTo(X(g+ri), g); arc(g+ri, g+ri, ri, Math.PI*1.5, Math.PI); s.lineTo(X(g), h-g-ri); arc(g+ri, h-g-ri, ri, Math.PI, Math.PI/2); s.lineTo(X(c-k), h-g); s.closePath(); return s; };
  return [lado(1), lado(-1)];
}

export class Pared {
  constructor() {
    this.esc = new T.Scene(); this.yeso = hornear('yeso', 1024, 1024, YESO, 1.5);
    this.u = { uCanto: { value: 0 } };
    const P = this.P = new Pintor('pared', 'vec3 ambiente(vec3 p, vec3 n, vec3 c){ return c*mix(1.,mix(.5,1.,smoothstep(-1.15,0.,p.z)),step(abs(n.z),.5)); }', this.u);
    const tex = c => P.mat({ map: this.yeso.map, normalMap: this.yeso.normalMap, normalScale: new T.Vector2(1, 1), color: c, roughness: .88 });
    this.azul = tex(0x2347b8); this.corte = tex(0xf1ece0); this.corte.normalScale.set(.4, .4);
    this.sol = new T.DirectionalLight(0xfff1dd, 2.7); this.sol.position.set(-9, 11, 9); this.sol.castShadow = true; this.sol.shadow.mapSize.set(1024, 1024); this.sol.shadow.radius = 2; this.sol.shadow.bias = -.0008;
    this.esc.add(this.sol, this.sol.target, new T.HemisphereLight(0xdfe8ff, 0x6a6470, 1.25));
    this.grupo = new T.Group(); this.esc.add(this.grupo);
  }
  medir(W, H) {
    this.W = W; this.H = H; const c = this.sol.shadow.camera; c.left = -W; c.right = W; c.top = H; c.bottom = -H; c.near = 1; c.far = 40; c.updateProjectionMatrix();
    this.grupo.clear(); this.calada?.geometry.dispose(); this.lisa?.geometry.dispose();
    const M = 3.5, losa = huecos => {
      const s = new T.Shape(); s.moveTo(-W/2-M, -H/2-M); s.lineTo(W/2+M, -H/2-M); s.lineTo(W/2+M, H/2+M); s.lineTo(-W/2-M, H/2+M); s.closePath(); s.holes.push(...huecos);
      const g = new T.ExtrudeGeometry(s, { depth: GROSOR, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -GROSOR);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 11, uv.getY(i) / 11);
      return malla(g, [this.azul, this.corte], { padre: this.grupo });
    };
    const ap = W > H, hs = []; const mx = ap ? W * .055 : .75, tot = W - 2*mx, gap = tot * .042, w = (tot - 4*gap) / 5, h = ap ? H * .52 : Math.min(H * .43, w * 5.4), y0 = ap ? H*.5 - H*.09 - h : H*.5 - H*.085 - h, g = Math.min(w * .345, h * .2);
    this.caja = { y0, h };
    'HUECO'.split('').forEach((l, i) => letra(l, w, h, g).forEach(p => { p.curves.forEach(c => { for (const k of ['v1', 'v2']) if (c[k]) { c[k].x += -tot/2 + i*(w+gap); c[k].y += y0; } if (c.aX !== undefined) { c.aX += -tot/2 + i*(w+gap); c.aY += y0; } }); hs.push(p); }));
    this.calada = losa(hs); this.lisa = losa([]); this.poner(this.modo || 'calada', this.x || 0);
  }
  poner(modo, x) { this.modo = modo; this.x = x; this.calada.visible = modo === 'calada'; this.lisa.visible = modo === 'lisa'; this.grupo.position.x = x; this.visible = Math.abs(x) < this.W + 2.9; }
}
