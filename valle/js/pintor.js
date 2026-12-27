// El pintor: hace las texturas y las mallas al arrancar y, en cada cuadro, da las pasadas en orden:
// sombras → nubes → reflejo del río → escena → halo → acabado.
import { crearGL, Programas, Bloque, malla, dibuja, textura, pon, Lienzo } from './gl.js';
import { MUNDO, VISTA, cabecera } from './glsl.js';
import { creaTerreno, creaHorizontes, creaAlturas, CERCA } from './terreno.js';
import { creaTrazos, creaRuido, creaToques } from './pincel.js';
import { creaCalendario } from './calendario.js';
import { RUIDO3, NUBES, CIELO } from './cielo.js';
import { TERRENO } from './suelo.js';
import { BAJA, SUBE, ACABADO } from './acabado.js';
import { vuelcaMundo, Reloj } from './mundo.js';
import { estado } from './tiempo.js';
import { por, orto, hacia, inversa } from './mat.js';

/** Calidades. px: píxeles de trabajo como mucho; las demás son tamaños de lienzo y fracciones de lo que se dibuja. */
export const NIVELES = {
  ligera: { px: 1.0e6, msaa: 2, sombra: 1024, reflejo: .34, nubes: [512, 188, 22], terreno: .55, hierba: .28, hojas: .5, bosque: .45, clima: .4 },
  media:  { px: 1.9e6, msaa: 4, sombra: 1536, reflejo: .42, nubes: [768, 282, 30], terreno: .8, hierba: .55, hojas: .75, bosque: .75, clima: .7 },
  alta:   { px: 3.7e6, msaa: 4, sombra: 2048, reflejo: .5, nubes: [1024, 376, 38], terreno: 1, hierba: 1, hojas: 1, bosque: 1, clima: 1 },
};
const respira = () => new Promise((r) => setTimeout(r, 0));

export class Pintor {
  /** Cambia de calidad, también en marcha: lo que se dibuja se lee de q en cada cuadro y los lienzos se rehacen. */
  cambia(nivel) { Object.assign(this.q, NIVELES[nivel]); this.nivel = nivel; if (this.lNubes) this.lienzosFijos(); }
  constructor(lienzo, nivel = 'alta') {
    this.lienzo = lienzo; this.gl = crearGL(lienzo); this.q = { ...NIVELES[nivel] }; this.nivel = nivel; this.actores = []; this.escala = 1; this.tiempos = {};
  }

  async prepara(avisa = () => {}) {
    const gl = this.gl, q = this.q; this.t0 = performance.now(); this.pasos = {};
    const mide = (n) => { const t = performance.now(); this.pasos[n] = Math.round(t - this.t0); this.t0 = t; };
    this.mundo = new Bloque(gl, 'Mundo', 0, MUNDO); this.vista = new Bloque(gl, 'Vista', 1, VISTA);
    const cab = cabecera(this.mundo, this.vista), P = (this.prog = new Programas(gl, { Mundo: 0, Vista: 1 }));
    const pr = (n, d, defs) => P.crea(n, cab + d.vs, cab + d.fs, defs);
    this.p = { ruido3: P.crea('ruido3', 'precision highp float;' + RUIDO3.vs, RUIDO3.fs), nubes: pr('nubes', NUBES), cielo: pr('cielo', CIELO), terreno: pr('terreno', TERRENO), baja: P.crea('baja', 'precision highp float;' + BAJA.vs, BAJA.fs), sube: P.crea('sube', 'precision highp float;' + SUBE.vs, SUBE.fs), acabado: pr('acabado', ACABADO) };
    this.pr = pr; mide('programas pedidos'); avisa(.05); await respira();

    this.tex = {}; const t = this.tex;
    t.uTrazos = creaTrazos(gl); mide('trazos'); await respira();
    const ru = creaRuido(gl); t.uRuido = ru.tex; this.ruido = ru; t.uToques = creaToques(gl); t.uCalendario = creaCalendario(gl); mide('ruido y toques'); avisa(.2); await respira();
    const te = (this.terreno = creaTerreno(q.terreno)); mide('terreno'); avisa(.45); await respira();
    const ho = creaHorizontes(te.rapida); t.uHorizonte = textura(gl, { tipo: gl.TEXTURE_2D_ARRAY, w: ho.w, h: ho.h, capas: ho.capas, datos: ho.d }); mide('horizontes'); avisa(.6); await respira();
    const al = creaAlturas(); t.uAltura = textura(gl, { w: al.n, h: al.n, fmt: gl.R16F, datos: al.d }); this.alturas = al; mide('alturas'); await respira();
    this.mTerreno = malla(gl, { atr: [[0, 3, te.pos], [1, 4, te.nor, 0, true], [2, 4, te.mas, 0, true]], idx: te.idx });
    const pie = te.pie; this.mPie = malla(gl, { atr: [[0, 3, pie.pos], [1, 4, pie.nor, 0, true], [2, 4, pie.mas, 0, true]], idx: pie.idx });
    this.vacio = gl.createVertexArray();
    for (const crea of this.actoresPorCrear || []) { this.actores.push(await crea(this)); await respira(); }
    mide('actores'); avisa(.8);
    await P.listos((k) => avisa(.8 + .18 * k)); mide('compilar');
    this.haceRuido3(); this.lienzosFijos(); this.haceTecho(); mide('lienzos');
  }

  haceRuido3() {
    const gl = this.gl, N = 96, t = (this.tex.uRuido3 = textura(gl, { tipo: gl.TEXTURE_3D, w: N, h: N, capas: N, niveles: 5, repite: true })), fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, N, N); gl.useProgram(this.p.ruido3.id); gl.bindVertexArray(this.vacio);
    for (let i = 0; i < N; i++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t.id, 0, i); gl.uniform1f(this.p.ruido3.u.z, (i + .5) / N); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.deleteFramebuffer(fb); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_3D, t.id); gl.generateMipmap(gl.TEXTURE_3D);
  }
  lienzosFijos() {
    const gl = this.gl, q = this.q;
    if (this.lNubes) this.lNubes.borra(); this.lNubes = new Lienzo(gl, q.nubes[0], q.nubes[1]); this.tex.uNubes = this.lNubes.tex[0];
    if (this.fbSombra) { gl.deleteFramebuffer(this.fbSombra); gl.deleteTexture(this.tex.uSombra.id); }
    [this.tex.uSombra, this.fbSombra] = this.fondo(q.sombra);
  }
  /** Un lienzo que sólo guarda distancias, para comparar con ellas. */
  fondo(n) {
    const gl = this.gl, id = gl.createTexture(), fb = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, id); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n, n);
    for (const [k, v] of [[gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, id, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); return [{ id, tipo: gl.TEXTURE_2D }, fb];
  }
  /** El primer término visto desde arriba, una sola vez y sin hojas: dice qué suelo tiene algo encima y no recibe nieve. */
  haceTecho() {
    const gl = this.gl, n = 1024, { x0, z0, lado: l } = CERCA, v = this.vista, r = new Reloj(); r.fija(20); this.e = estado(12, 12); vuelcaMundo(this.mundo, this.e, r, { empuje: 0 }); this.mundo.sube();
    const [t, fb] = this.fondo(n); for (const k of ['uRuido', 'uTrazos', 'uCalendario', 'uHorizonte', 'uAltura', 'uToques']) pon(gl, k, this.tex[k]);
    v.pon('vVP', new Float32Array([2 / l, 0, 0, 0, 0, 0, -2 / 45, 0, 0, 2 / l, 0, 0, (-2 * x0) / l - 1, (-2 * z0) / l - 1, 1 - 10 / 45, 1])); v.pon('vOjo', 3, 4000, -40, 0); v.pon('vPlano', 2, -99, 0, 0); v.pon('vRes', n, n, .001, 0); v.sube();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, n, n); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.clear(gl.DEPTH_BUFFER_BIT); for (const a of this.actores) a.sombra?.(this);
    gl.deleteFramebuffer(fb); this.tex.uTecho = t;
  }
  /** Tamaño de salida (píxeles del lienzo) y escala interna. */
  tamano(w, h, escala = this.escala) {
    const gl = this.gl, q = this.q, k = Math.min(1, Math.sqrt(q.px / (w * h))) * escala, iw = Math.max(64, Math.round(w * k)), ih = Math.max(64, Math.round(h * k)); this.escala = escala;
    if (this.lienzo.width !== w || this.lienzo.height !== h) { this.lienzo.width = w; this.lienzo.height = h; }
    if (this.lEscena && this.lEscena.w === iw && this.lEscena.h === ih && this.lEscena.msaa === q.msaa) return;
    for (const l of [this.lEscena, this.lReflejo, ...(this.halos || [])]) if (l) l.borra();
    this.lEscena = new Lienzo(gl, iw, ih, { msaa: q.msaa, fondo: true }); this.tex.uEscena = this.lEscena.tex[0];
    this.lReflejo = new Lienzo(gl, Math.round(iw * q.reflejo), Math.round(ih * q.reflejo), { fondo: true }); this.tex.uReflejo = this.lReflejo.tex[0];
    this.halos = []; let a = iw, b = ih; for (let i = 0; i < 5; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.halos.push(new Lienzo(gl, a, b, { fmt: gl.R11F_G11F_B10F })); }
    this.subidas?.forEach((l) => l.borra()); this.subidas = this.halos.slice(0, 4).map((l) => new Lienzo(gl, l.w, l.h, { fmt: gl.R11F_G11F_B10F })); this.tex.uBrillo = this.subidas[0].tex[0];
  }

  /** Caja de sombras: el árbol, el puente, la cabaña y el río que se ve entre ellos, tan ajustada como deje el sol. */
  cajaSombra(L) {
    const V = hacia([0, 0, 0], [-L[0], -L[1], -L[2]], Math.abs(L[1]) > .98 ? [0, 0, -1] : [0, 1, 0]), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
    for (const x of [-30, 40]) for (const y of [-1, 19]) for (const z of [-3, -96]) for (let i = 0; i < 3; i++) { const v = V[i] * x + V[4 + i] * y + V[8 + i] * z; a[i] = Math.min(a[i], v); b[i] = Math.max(b[i], v); }
    return por(orto(a[0], b[0], a[1], b[1], -b[2] - 60, -a[2] + 5), V);
  }

  pinta(e, reloj, cam, x = {}) {
    const gl = this.gl, m = this.mundo, v = this.vista, q = this.q, t = this.tex; Object.assign(this, { e, reloj, cam, vuela: x.vuela ?? 0, suelta: x.suelta });
    vuelcaMundo(m, e, reloj, x); const S = this.cajaSombra(e.luz.fuerza > .001 ? e.luz.dir : [-.4, .8, -.3]); m.pon('mSombraVP', S); m.sube();
    for (const k in t) if (k !== 'uSombra' && k !== 'uReflejo' && k !== 'uEscena' && k !== 'uNubes' && k !== 'uBrillo') pon(gl, k, t[k]);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.frontFace(gl.CCW); gl.disable(gl.CULL_FACE);

    // sombras
    this.crono('sombra', () => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbSombra); gl.viewport(0, 0, q.sombra, q.sombra); gl.clear(gl.DEPTH_BUFFER_BIT); if (e.luz.fuerza <= .001) return;
      v.pon('vVP', S); v.pon('vOjo', ...cam.ojo, 0); v.pon('vPlano', 2, -99, 0, 0); v.pon('vRes', this.lEscena.w, this.lEscena.h, cam.fy / this.lEscena.h, 0); v.sube();   // vRes tambien aqui: si no, se heredaria la del cuadro anterior gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3);
      for (const a of this.actores) a.sombra?.(this); gl.disable(gl.POLYGON_OFFSET_FILL);
    });
    pon(gl, 'uSombra', t.uSombra);

    // nubes
    gl.disable(gl.DEPTH_TEST);
    this.crono('nubes', () => { this.lNubes.usa(); this.usa('nubes'); gl.uniform4f(this.p.nubes.u.pasos, q.nubes[2], 0, 0, 0); this.plano(); }); pon(gl, 'uNubes', t.uNubes);
    gl.enable(gl.DEPTH_TEST);

    // reflejo: la misma escena desde el otro lado del agua
    const y = e.rio.nivel, M = new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 2 * y, 0, 1]), VPr = por(cam.VP, M);
    this.crono('reflejo', () => {
      this.lReflejo.usa(); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); gl.frontFace(gl.CW);
      v.pon('vVP', VPr); v.pon('vInv', inversa(VPr)); v.pon('vOjo', cam.ojo[0], 2 * y - cam.ojo[1], cam.ojo[2], 0); v.pon('vPlano', 1, y, 0, 0); v.pon('vRes', this.lReflejo.w, this.lReflejo.h, cam.fy / this.lReflejo.h, 0); v.sube();
      this.escena(true); gl.frontFace(gl.CCW);
    }); pon(gl, 'uReflejo', t.uReflejo);

    // escena
    this.crono('escena', () => {
      const l = this.lEscena; l.usa(); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
      v.pon('vVP', cam.VP); v.pon('vInv', cam.inv); v.pon('vOjo', ...cam.ojo, 0); v.pon('vPlano', 0, -99, 0, 0); v.pon('vRes', l.w, l.h, cam.fy / l.h, 0); v.sube();
      this.escena(false); l.resuelve();
    }); pon(gl, 'uEscena', t.uEscena);

    // halo
    gl.disable(gl.DEPTH_TEST);
    this.crono('halo', () => {
      this.usa('baja'); let a = t.uEscena; this.halos.forEach((h, i) => { h.usa(); pon(gl, 'uA', a); gl.uniform4f(this.p.baja.u.paso, .75 / a.w * (a.w / h.w) * .5, .75 / a.h * (a.h / h.h) * .5, i ? 0 : .72, 0); this.plano(); a = h.tex[0]; });
      this.usa('sube'); for (let i = 3; i >= 0; i--) { const h = this.subidas[i]; h.usa(); pon(gl, 'uA', a); pon(gl, 'uB', this.halos[i].tex[0]); gl.uniform4f(this.p.sube.u.paso, .5 / a.w, .5 / a.h, .9, 0); this.plano(); a = h.tex[0]; }
    }); pon(gl, 'uBrillo', t.uBrillo);

    this.crono('acabado', () => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.lienzo.width, this.lienzo.height); this.usa('acabado');
      gl.uniform4f(this.p.acabado.u.lienzo, this.lienzo.width, this.lienzo.height, 0, 0); gl.uniform4f(this.p.acabado.u.mano, x.mano?.[0] ?? .0034, x.mano?.[1] ?? .0026, x.mano?.[2] ?? 1, x.mano?.[3] ?? 1); this.plano();
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); for (const a of this.actores) a.delante?.(this); gl.disable(gl.BLEND);
    });
  }
  usa(n) { const p = this.p[n]; this.gl.useProgram(p.id); return p; }
  plano() { this.gl.bindVertexArray(this.vacio); this.gl.drawArrays(this.gl.TRIANGLES, 0, 3); }

  escena(reflejo) {
    const gl = this.gl;
    for (const a of this.actores) a.dibuja?.(this, reflejo);
    this.usa('terreno'); dibuja(gl, this.mTerreno); if (this.cam.aspecto < 1.3) dibuja(gl, this.mPie);
    for (const a of this.actores) a.agua?.(this, reflejo);
    gl.depthMask(false); this.usa('cielo'); this.plano(); gl.depthMask(true);
    for (const a of this.actores) a.encima?.(this, reflejo);
    gl.disable(gl.BLEND); gl.depthMask(true);
  }

  // ---------- cronómetro de la GPU (sólo en pruebas) ----------
  crono(n, hace) {
    const gl = this.gl, c = gl.crono; if (!this.midiendo || !c) return hace();
    const q = gl.createQuery(); gl.beginQuery(c.TIME_ELAPSED_EXT, q); hace(); gl.endQuery(c.TIME_ELAPSED_EXT); (this.colaT ||= []).push([n, q]);
  }
  recoge() {
    const gl = this.gl, c = gl.crono; if (!c || !this.colaT) return;
    this.colaT = this.colaT.filter(([n, q]) => { if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) return true; if (!gl.getParameter(c.GPU_DISJOINT_EXT)) (this.tiempos[n] ||= []).push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(q); return false; });
  }
}
