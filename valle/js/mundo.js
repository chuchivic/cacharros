// Del calendario a la tarjeta gráfica. reloj guarda lo único que no depende de la fecha: el movimiento ambiental.
import { estado, mez, lim, sua, ANIO } from './tiempo.js';
import { color } from './calendario.js';

const TAU = Math.PI * 2;
/** De dónde viene el viento: de las montañas y hacia el río. Es el mismo todo el año; cambia la fuerza. */
export const RUMBO = [.83, .5577];

/** El movimiento ambiental: relojes que sólo avanzan. calma (0..1) los frena para quien pide menos movimiento. */
export class Reloj {
  constructor() { this.t = 20; this.racha = [0, 0]; this.vaiven = 0; this.agua = 0; this.cae = [0, 0, 0]; this.copo = [0, 0, 0]; this.nubes = [0, 0]; this.humo = 0; }
  avanza(dt, e, calma) {
    const q = 1 - .72 * calma, v = e.viento.fuerza, d = dt * q; this.t += dt * (1 - .5 * calma);
    const r = d * (4.5 + 11 * v); this.racha[0] += RUMBO[0] * r; this.racha[1] += RUMBO[1] * r;
    this.vaiven += d * (.75 + 1.15 * v); this.agua += d * (.35 + 1.5 * e.rio.caudal); this.humo += d;
    const l = dt * (1 - .4 * calma); this.cae[0] += RUMBO[0] * v * 7 * l; this.cae[1] += 15 * l; this.cae[2] += RUMBO[1] * v * 7 * l;
    this.copo[0] += RUMBO[0] * v * 3.4 * d; this.copo[1] += 1.25 * d; this.copo[2] += RUMBO[1] * v * 3.4 * d;
    this.nubes[0] += RUMBO[0] * d * (7 + 26 * v); this.nubes[1] += RUMBO[1] * d * (7 + 26 * v);
  }
  /** Lo deja en un instante fijo: para comparar capturas. */
  fija(t = 20) { Object.assign(this, new Reloj(), { t, vaiven: t, agua: t * .6, humo: t, racha: [t * 6, t * 4], cae: [t * 2, t * 15, t], copo: [t * .8, t * 1.25, t * .5], nubes: [t * 9, t * 6] }); }
}

export function vuelcaMundo(B, e, r, x) {
  const p = e.pal, L = e.luz, k = p.kLuz * L.fuerza, c = (v, m = 1) => [v[0] * m, v[1] * m, v[2] * m], mezcla = (a, b, t) => a.map((v, i) => mez(v, b[i], t));
  // con el sol tapado o la lluvia encima, el cielo se vuelve gris del color de la hora
  const gris = Math.max(e.tapado * .82, 0), plomo = 1 - .42 * e.tormenta.encima, lum = (a) => a[0] * .3 + a[1] * .5 + a[2] * .2, apaga = (a, q = gris, o = .72) => { const g = lum(a) * o * plomo; return [mez(a[0], g * .90, q), mez(a[1], g * 1.0, q), mez(a[2], g * 1.10, q)]; };
  const sombra = apaga(p.sombra, gris * .8, .92), noche = e.noche, ks = p.kSombra * (1 + .22 * L.luna);
  const nv = sua(-2, 26, 6 - e.nieve.cota), prado = color('prado', e.dia).slice(0, 3), suelo = mezcla(prado, [.8, .84, .92], nv);
  B.pon('mTiempo', e.dia, e.hora, r.t, x.movimiento ?? 1);
  B.pon('mSol', ...e.sol.dir, e.sol.alt); B.pon('mLuna', ...e.luna.dir, e.luna.fase);
  B.pon('mLuz', ...L.dir, L.deSol ? 1 : 0); B.pon('mLuzC', ...c(p.luz, k), L.fuerza);
  B.pon('mSombraC', ...c(sombra, ks), noche);
  const reb = L.deSol ? k * Math.max(.12, e.sol.dir[1]) * .34 : k * .1; B.pon('mSueloC', ...suelo.map((s, i) => s * (p.luz[i] * reb + sombra[i] * ks * .62) + sombra[i] * ks * .10), 0);
  B.pon('mCenit', ...apaga(p.cenit), 0); B.pon('mMedio', ...apaga(p.medio), 0); B.pon('mHoriz', ...apaga(p.horizonte, gris * .85, .8), 0);
  B.pon('mHalo', ...p.halo, (1 - .92 * e.tapado) * (e.sol.alt > 0 ? 1 : 1 - .15 * lim(-e.sol.alt / 6)));
  const aire = apaga(p.aire, gris * .9, .82); B.pon('mAire', ...aire, (p.bruma / 1000) * (1 + 1.2 * e.bruma));
  const alba = sua(-6, 0, e.sol.alt) * (1 - sua(3, 9, e.sol.alt)) * (1 - gris);
  const nie = mezcla(mezcla(aire, apaga(p.horizonte, gris * .85, .8), .35 + .3 * alba), p.nubeLuz, .22 * (1 - gris)).map((v, i) => mez(v, p.luz[i] * .92, .24 * L.sol)); B.pon('mNieblaC', ...c(nie, 1 + .16 * Math.max(L.sol, alba)), .021 * e.niebla);
  B.pon('mNiebla', 0, 6.4, -r.nubes[0] * .22 + 900 * Math.cos(TAU * e.hora / 24), -r.nubes[1] * .22 + 900 * Math.sin(TAU * e.hora / 24));
  B.pon('mNubeL', ...apaga(p.nubeLuz, gris * .7, .9), e.nubes.cubierto); B.pon('mNubeS', ...apaga(p.nubeSombra, gris * .7, .8), e.nubes.oscuro);
  // las nubes pasan solas y también con la fecha y la hora: dos vueltas cerradas, para que el año y el día enlacen
  const a = TAU * e.hora / 24, b = TAU * e.dia / ANIO;
  B.pon('mNube', e.nubes.alto, -r.nubes[0] + 3000 * Math.cos(a) + 35000 * Math.cos(b), r.t * 1.6 + 1500 * Math.sin(a), -r.nubes[1] + 3000 * Math.sin(a) + 35000 * Math.sin(b));
  B.pon('mTor', e.tormenta.fuerza, e.tormenta.frente, x.relampago ?? 0, x.acimutRayo ?? 0);
  B.pon('mViento', ...RUMBO, e.viento.fuerza * (x.empuje ?? 1), e.viento.racha); B.pon('mVientoF', ...r.racha, r.vaiven, r.humo);
  B.pon('mNieve', e.nieve.cota, e.nieve.espesor, e.nieve.parcheo, e.nieve.ramas); B.pon('mNieve2', e.nieve.tejado, e.escarcha, nv, 0);
  B.pon('mRio', e.rio.nivel, e.rio.caudal, e.rio.hielo, r.agua); B.pon('mRioC', ...e.rio.color, e.rio.turbio);
  B.pon('mHierba', e.hierba.alto, e.hierba.espigas, 0, 0); B.pon('mClima', e.lluvia, e.nevada, e.tormenta.encima, e.bruma);
  B.pon('mVida', e.vida.luciernagas, e.vida.pajaros, e.vida.humo, e.vida.grullas); B.pon('mVentana', e.vida.ventana, 0, 0, 0);
  B.pon('mSacude', x.sacude ?? 0, x.sacudeF ?? 0, 0, 0);
  B.pon('mGrado', x.expo ?? 1, 1, 1, 0);
  B.pon('mResol', ...c(p.halo, .46 * sua(-8.5, 1, e.sol.alt) * (1 - sua(8, 24, e.sol.alt)) * (1 - .9 * e.tapado)), 0);
}
