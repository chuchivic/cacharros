// El ratón. Vive escondido en los cuatro mundos; solo se le ve asomándose mucho. Cuando lo pillas, saluda.
import { T, malla, torno, curva, Ojo, Muelle, V } from './taller.js';

export class Raton extends T.Group {
  constructor(P, { pelo = 0x9a8573, tripa = 0xe6d3bd } = {}) {
    super();
    const m = P.mat({ color: pelo, roughness: .95 }), t = P.mat({ color: tripa, roughness: .95 }), rosa = P.mat({ color: 0xd98f86, roughness: .7 }), negro = P.mat({ color: 0x0b0908, roughness: .15 });
    this.pelo = m;
    this.cuerpo = new T.Group(); this.add(this.cuerpo);
    malla(torno(curva([[0, 0], [.42, .04], [.52, .3], [.42, .72], [.2, 1], [0, 1.06]]), 24), m, { padre: this.cuerpo });
    malla(new T.SphereGeometry(.4, 20, 14), t, { padre: this.cuerpo, p: [0, .42, .2], s: [.85, .95, .85] });
    this.cabeza = new T.Group(); this.cabeza.position.set(0, 1.12, .06); this.add(this.cabeza);
    malla(new T.SphereGeometry(.36, 22, 16), m, { padre: this.cabeza, s: [1, .92, 1] });
    malla(torno(curva([[.27, 0], [.2, .22], [.09, .4], [0, .45]]), 20), m, { padre: this.cabeza, p: [0, -.07, .14], r: [Math.PI/2, 0, 0] });
    malla(new T.SphereGeometry(.07, 12, 8), rosa, { padre: this.cabeza, p: [0, -.06, .6] });
    for (const s of [-1, 1]) {
      const o = malla(new T.SphereGeometry(.27, 20, 12), m, { padre: this.cabeza, p: [s*.31, .33, -.08], s: [1, 1, .22], r: [-.1, s*.35, 0] });
      malla(new T.SphereGeometry(.2, 16, 10), rosa, { padre: this.cabeza, p: [s*.305, .325, -.03], s: [1, 1, .2], r: [-.1, s*.35, 0] });
      this['oreja' + s] = o;
      malla(new T.SphereGeometry(.072, 14, 10), negro, { padre: this.cabeza, p: [s*.165, .1, .3] });
      malla(new T.SphereGeometry(.02, 6, 5), Ojo.brillo, { padre: this.cabeza, p: [s*.165 - .02, .135, .36], sombra: 0 });
      for (const k of [-1, 0, 1]) malla(new T.CylinderGeometry(.004, .004, .42, 4).rotateZ(Math.PI/2).translate(s*.21, 0, 0), t, { padre: this.cabeza, p: [s*.07, -.1, .5], r: [0, s*.35, k*.22*s], sombra: 0 });
      const b = new T.Group(); b.position.set(s*.33, .74, .12); this.add(b); this[s < 0 ? 'brazoI' : 'brazoD'] = b;
      malla(new T.CapsuleGeometry(.075, .34, 4, 10).translate(0, -.2, 0), m, { padre: b }); malla(new T.SphereGeometry(.09, 10, 8), rosa, { padre: b, p: [0, -.43, 0] });
      b.rotation.set(-.7, 0, s*.25);
      malla(new T.SphereGeometry(.17, 12, 8), rosa, { padre: this, p: [s*.22, .07, .38], s: [.7, .45, 1.3] });
    }
    malla(new T.TubeGeometry(new T.CatmullRomCurve3([V(0, .1, -.4), V(.3, .06, -.8), V(.8, .1, -.8), V(1, .35, -.5)]), 24, .035, 6), rosa, { padre: this });
    this.gx = new Muelle(0, 7); this.gy = new Muelle(0, 7); this.sal = new Muelle(0, 9); this.visto = 0; this.t = Math.random() * 9;
  }
  // visible: ¿se le ve ahora? Devuelve true en el instante en que lo descubres.
  vivir(dt, ojo, visible, oficio) {
    this.t += dt; let pillado = false;
    if (visible) { this.visto += dt; if (this.visto > .35 && !this.sabe) { this.sabe = true; pillado = true; } } else { this.visto = Math.max(0, this.visto - dt * .4); if (!this.visto) this.sabe = false; }
    this.updateWorldMatrix(true, false); const l = this.worldToLocal(V(ojo.x, ojo.y, ojo.z)).sub(this.cabeza.position);
    const quiere = this.sabe ? 1 : 0;
    this.cabeza.rotation.y = this.gx.a(quiere * Math.max(-1.25, Math.min(1.25, Math.atan2(l.x, l.z))), dt);
    this.cabeza.rotation.x = this.gy.a(quiere * Math.max(-.6, Math.min(.6, -Math.atan2(l.y, Math.hypot(l.x, l.z)))) + (1 - quiere) * .22, dt);
    const s = this.sal.a(quiere, dt);
    oficio?.(this, 1 - s);
    // saludo
    this.brazoD.rotation.x += (-2.9 - this.brazoD.rotation.x) * s; this.brazoD.rotation.z = .25 + s * (.25 + .4 * Math.sin(this.t * 11));
    this.cuerpo.scale.y = 1 + .015 * Math.sin(this.t * 5); this.cabeza.position.y = 1.12 + .012 * Math.sin(this.t * 5) + .05 * s;
    return pillado;
  }
}
