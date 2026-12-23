// Pantalla: vídeo, mano calculada y agua. Todo en WebGPU.
import { DIBUJO } from './dibujo.wgsl.js';
import { NCAP } from './mano.js';
import { rota, rotaT } from './util.js';
const FMT = 'rgba8unorm';
export class Dibujo {
  static async crea(dev, lienzo, err = console.error) { const d = new Dibujo(); await d.prepara(dev, lienzo, err); return d; }
  async prepara(dev, lienzo, err) {
    this.dev = dev; this.lienzo = lienzo; this.ctx = lienzo.getContext('webgpu'); this.fmt = navigator.gpu.getPreferredCanvasFormat(); this.ctx.configure({ device: dev, format: this.fmt, alphaMode: 'opaque', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC });
    const m = this.mod = dev.createShaderModule({ code: DIBUJO, label: 'dibujo' }); (await m.getCompilationInfo()).messages.forEach(x => x.type === 'error' && err(`WGSL dibujo:${x.lineNum} ${x.message}`));
    const V = GPUShaderStage.VERTEX, F = GPUShaderStage.FRAGMENT, C = GPUShaderStage.COMPUTE, L = e => dev.createBindGroupLayout({ entries: e }), lay = b => dev.createPipelineLayout({ bindGroupLayouts: [b] }), nf = { sampleType: 'unfilterable-float' }, tira = { topology: 'triangle-strip' };
    this.lMano = L([{ binding: 0, visibility: V | F, buffer: {} }, { binding: 3, visibility: V | F, buffer: {} }]);
    this.lPart = L([{ binding: 0, visibility: V | F, buffer: {} }, { binding: 1, visibility: V, buffer: { type: 'read-only-storage' } }, { binding: 2, visibility: V, buffer: { type: 'read-only-storage' } }, { binding: 4, visibility: F, texture: nf }]);
    this.lBlur = L([{ binding: 0, visibility: C, texture: nf }, { binding: 1, visibility: C, storageTexture: { access: 'write-only', format: 'r32float' } }, { binding: 2, visibility: C, buffer: {} }]);
    this.lFin = L([{ binding: 0, visibility: F, texture: nf }, { binding: 1, visibility: F, texture: {} }, { binding: 2, visibility: F, buffer: {} }, { binding: 3, visibility: F, sampler: {} }, { binding: 5, visibility: F, texture: {} }, { binding: 6, visibility: F, texture: {} }, { binding: 7, visibility: F, texture: nf }]);
    this.lMini = L([{ binding: 3, visibility: F, sampler: {} }, { binding: 5, visibility: F, texture: {} }]); this.lFalsa = L([{ binding: 2, visibility: F, buffer: {} }, { binding: 7, visibility: F, texture: nf }]);
    const dz = c => ({ format: 'depth24plus', depthWriteEnabled: true, depthCompare: c }), rp = (bl, vs, fs, fmt, o = {}) => dev.createRenderPipelineAsync({ layout: lay(bl), vertex: { module: m, entryPoint: vs }, fragment: { module: m, entryPoint: fs, targets: [{ format: fmt, ...(o.mez ? { blend: o.mez } : {}) }] }, primitive: o.prim || { topology: 'triangle-list' }, ...(o.z ? { depthStencil: dz('less') } : {}) });
    const suma = { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'one', dstFactor: 'one' } };
    [this.pMano, this.pProf, this.pGros, this.pFin, this.pMini, this.pFalsa, this.pBlur] = await Promise.all([rp(this.lMano, 'vs_mano', 'fs_mano', 'rgba16float', { prim: tira, z: 1 }), rp(this.lPart, 'vs_surf', 'fs_prof', 'r32float', { prim: tira, z: 1 }), rp(this.lPart, 'vs_todas', 'fs_grosor', 'r16float', { prim: tira, mez: suma }), rp(this.lFin, 'vs_full', 'fs_final', this.fmt), rp(this.lMini, 'vs_full', 'fs_mini', FMT), rp(this.lFalsa, 'vs_full', 'fs_falsa', FMT), dev.createComputePipelineAsync({ layout: lay(this.lBlur), compute: { module: m, entryPoint: 'blur' } })]);
    const U = GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST, ub = n => dev.createBuffer({ size: n, usage: U }); this.bCam = ub(160); this.bCamF = ub(160); this.bCaps = ub(NCAP * 64); this.bCapsF = ub(NCAP * 64); this.bH = ub(16); this.bV = ub(16); this.smp = dev.createSampler({ magFilter: 'linear', minFilter: 'linear' });
    this.mini = dev.createTexture({ size: [24, 24], format: FMT, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING }); this.anillo = []; this.vw = 0; this.vh = 0; this.esc = .5; this.verVol = 0; this.verAgua = true; this.luz = [.25, .82, .5, .9]; this.bgP = new Map(); this.tam();
  }
  tam(dpr = this.dpr || Math.min(devicePixelRatio || 1, 2)) {
    this.dpr = dpr; const W = Math.max(2, Math.round(this.lienzo.clientWidth * dpr)), H = Math.max(2, Math.round(this.lienzo.clientHeight * dpr)); if (W === this.W && H === this.H && this.escR === this.esc) return; this.W = this.lienzo.width = W; this.H = this.lienzo.height = H; this.escR = this.esc;
    this.rt?.forEach(t => t.destroy()); this.rt = []; const T = GPUTextureUsage, t = (w, h, format, usage) => { const x = this.dev.createTexture({ size: [Math.max(1, w), Math.max(1, h)], format, usage }); this.rt.push(x); return x.createView(); }, w = Math.round(W * this.esc), h = Math.round(H * this.esc), A = T.RENDER_ATTACHMENT | T.TEXTURE_BINDING, S = T.STORAGE_BINDING | T.TEXTURE_BINDING;
    this.w = w; this.h = h; this.vMano = t(W, H, 'rgba16float', A); this.vManoZ = t(W, H, 'depth24plus', T.RENDER_ATTACHMENT); this.vProf = t(w, h, 'r32float', A); this.vProfZ = t(w, h, 'depth24plus', T.RENDER_ATTACHMENT); const a = t(w, h, 'r32float', S), b = this.vSup = t(w, h, 'r32float', S); this.vGros = t(W >> 2, H >> 2, 'r16float', A);
    const bl = (x, y, u) => this.dev.createBindGroup({ layout: this.lBlur, entries: [{ binding: 0, resource: x }, { binding: 1, resource: y }, { binding: 2, resource: { buffer: u } }] }); this.bg1 = bl(this.vProf, a, this.bH); this.bg2 = bl(a, b, this.bV); this.bg3 = bl(b, a, this.bH); this.bgMano = this.dev.createBindGroup({ layout: this.lMano, entries: [{ binding: 0, resource: { buffer: this.bCam } }, { binding: 3, resource: { buffer: this.bCaps } }] }); this.bgP.clear(); this.anillo.forEach(q => q.bg = null);
  }
  // ---- vídeo: varios fotogramas guardados, para enseñar siempre uno cuya mano ya se conoce ----
  video(w, h, n = 14) { if (w === this.vw && h === this.vh) return; this.anillo.forEach(q => q.t.destroy()); this.vw = w; this.vh = h; this.sig = 0; this.anillo = Array.from({ length: n }, () => { const t = this.dev.createTexture({ size: [w, h], format: FMT, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC }); return { t, v: t.createView(), ts: -1e9, bg: null }; }); }
  hueco(ts) { const q = this.anillo[this.sig]; this.sig = (this.sig + 1) % this.anillo.length; q.ts = ts; q.nuevo = true; return q; }
  sube(fuente, ts) { const q = this.hueco(ts); this.dev.queue.copyExternalImageToTexture({ source: fuente }, { texture: q.t }, [this.vw, this.vh]); return q; }
  elige(ts) { let r = null; for (const q of this.anillo) if (q.ts > -1e8 && (!r || Math.abs(q.ts - ts) < Math.abs(r.ts - ts))) r = q; return r; }
  // focal en alturas de vídeo; vídeo recortado para llenar la pantalla
  encuadre(focal, W = this.W, H = this.H) { const k = Math.max(W / this.vw, H / this.vh), dw = this.vw * k, dh = this.vh * k; return { dw, dh, fx: 2 * focal * dh / W, fy: 2 * focal * dh / H }; }
  camara(buf, { fx, fy, dw, dh }, { h, R, o, espejo, W, H, esc, zMano, hayMano, des = [0, 0, 0], op = [0, 1, 0, 0] }) {
    const f = new Float32Array(40), T = rotaT(R, o).map((v, i) => v + des[i]); // cámara = Rᵀ·(rejilla·h + o), y todo entre h
    f.set([R[0][0], R[0][1], R[0][2], 0, R[1][0], R[1][1], R[1][2], 0, R[2][0], R[2][1], R[2][2], 0, T[0] / h, T[1] / h, T[2] / h, 1, fx, fy, 6 / h, 260 / h, .74, esc, W, H, dw, dh, espejo ? 1 : 0, h, ...this.luz, ...op, zMano / h, hayMano ? 1 : 0, 0, 0]); this.dev.queue.writeBuffer(buf, 0, f);
  }
  capsulas(buf, manos, h) { const f = new Float32Array(NCAP * 16); manos.forEach((M, m) => { for (let i = 0; i < NCAP * 8; i++) f[m * NCAP * 8 + i] = M.caps[i] / h; }); this.dev.queue.writeBuffer(buf, 0, f); }
  pasaMano(enc, v, z, bg, n) { const p = enc.beginRenderPass({ colorAttachments: [{ view: v, clearValue: [0, 0, 0, 0], loadOp: 'clear', storeOp: 'store' }], depthStencilAttachment: { view: z, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'discard' } }); if (n) { p.setPipeline(this.pMano); p.setBindGroup(0, bg); p.draw(4, n * NCAP); } p.end(); }
  // Pinta una mano de mentira en un fotograma de «vídeo»
  falsa(manos, focal, ts) {
    if (!this.falsoRT || this.falsoRT.w !== this.vw || this.falsoRT.h !== this.vh) { const T = GPUTextureUsage, a = this.dev.createTexture({ size: [this.vw, this.vh], format: 'rgba16float', usage: T.RENDER_ATTACHMENT | T.TEXTURE_BINDING }).createView(), z = this.dev.createTexture({ size: [this.vw, this.vh], format: 'depth24plus', usage: T.RENDER_ATTACHMENT }).createView(); this.falsoRT = { a, z, w: this.vw, h: this.vh, bg: this.dev.createBindGroup({ layout: this.lMano, entries: [{ binding: 0, resource: { buffer: this.bCamF } }, { binding: 3, resource: { buffer: this.bCapsF } }] }), bf: this.dev.createBindGroup({ layout: this.lFalsa, entries: [{ binding: 2, resource: { buffer: this.bCamF } }, { binding: 7, resource: a }] }) }; }
    const q = this.hueco(ts), F = this.falsoRT, h = .5, z = manos[0] ? -manos[0].c[2] : 40; this.camara(this.bCamF, { fx: 2 * focal * this.vh / this.vw, fy: 2 * focal, dw: this.vw, dh: this.vh }, { h, R: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], o: [0, 0, 0], espejo: false, W: this.vw, H: this.vh, esc: 1, zMano: z, hayMano: 1 }); this.capsulas(this.bCapsF, manos, h);
    const e = this.dev.createCommandEncoder(); this.pasaMano(e, F.a, F.z, F.bg, manos.length); const p = e.beginRenderPass({ colorAttachments: [{ view: q.v, loadOp: 'clear', storeOp: 'store' }] }); p.setPipeline(this.pFalsa); p.setBindGroup(0, F.bf); p.draw(3); p.end(); this.dev.queue.submit([e.finish()]); return q;
  }
  // des: cuánto se ha movido la mano entre el instante simulado y el del fotograma que se enseña; el agua se corre con ella
  pinta(enc, { fl, mundo, manos, q, focal, espejo, tw, des }) {
    const h = fl.h, E = this.encuadre(focal), z = manos[0] ? -manos[0].c[2] : mundo.c ? -rotaT(mundo.R, mundo.c)[2] : 40; this.E = E;
    this.camara(this.bCam, E, { h, R: mundo.R, o: mundo.o, espejo, W: this.W, H: this.H, esc: this.esc, zMano: z, hayMano: manos.length, des, op: [this.verVol, this.verAgua ? 1 : 0, 0, 4] }); this.capsulas(this.bCaps, manos, h);
    const rp = .74 / h * h / (z / h) * E.fy * this.h / 2, R = Math.max(2, Math.min(14, Math.round(rp * 1.15))); this.rFiltro = R; this.dev.queue.writeBuffer(this.bH, 0, new Float32Array([1, 0, R, 1.6])); this.dev.queue.writeBuffer(this.bV, 0, new Float32Array([0, 1, R, 1.6]));
    this.pasaMano(enc, this.vMano, this.vManoZ, this.bgMano, manos.length);
    let g = this.bgP.get(fl); if (!g) { this.bgP.clear(); g = this.dev.createBindGroup({ layout: this.lPart, entries: [{ binding: 0, resource: { buffer: this.bCam } }, { binding: 1, resource: { buffer: fl.B.parts } }, { binding: 2, resource: { buffer: fl.B.surf } }, { binding: 4, resource: this.vMano }] }); this.bgP.set(fl, g); }
    if (this.verAgua) {
      let p = enc.beginRenderPass({ colorAttachments: [{ view: this.vProf, clearValue: [0, 0, 0, 0], loadOp: 'clear', storeOp: 'store' }], depthStencilAttachment: { view: this.vProfZ, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'discard' } }); p.setPipeline(this.pProf); p.setBindGroup(0, g); p.drawIndirect(fl.B.ind, 0); p.end();
      p = enc.beginRenderPass({ colorAttachments: [{ view: this.vGros, clearValue: [0, 0, 0, 0], loadOp: 'clear', storeOp: 'store' }] }); p.setPipeline(this.pGros); p.setBindGroup(0, g); p.draw(4, fl.n); p.end();
      const c = enc.beginComputePass(), a = Math.ceil(this.w / 8), b = Math.ceil(this.h / 8); c.setPipeline(this.pBlur); for (const g of [this.bg1, this.bg2, this.bg3, this.bg2]) { c.setBindGroup(0, g); c.dispatchWorkgroups(a, b); } c.end();
    }
    if (!q.bg) { q.bg = this.dev.createBindGroup({ layout: this.lFin, entries: [{ binding: 0, resource: this.vSup }, { binding: 1, resource: this.vGros }, { binding: 2, resource: { buffer: this.bCam } }, { binding: 3, resource: this.smp }, { binding: 5, resource: q.v }, { binding: 6, resource: this.mini.createView() }, { binding: 7, resource: this.vMano }] }); q.bm = this.dev.createBindGroup({ layout: this.lMini, entries: [{ binding: 3, resource: this.smp }, { binding: 5, resource: q.v }] }); }
    let p; if (q.nuevo) { q.nuevo = false; p = enc.beginRenderPass({ colorAttachments: [{ view: this.mini.createView(), loadOp: 'clear', storeOp: 'store' }] }); p.setPipeline(this.pMini); p.setBindGroup(0, q.bm); p.draw(3); p.end(); }
    p = enc.beginRenderPass({ colorAttachments: [{ view: this.ctx.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store' }], ...(tw ? { timestampWrites: { querySet: tw, beginningOfPassWriteIndex: 2, endOfPassWriteIndex: 3 } } : {}) }); p.setPipeline(this.pFin); p.setBindGroup(0, q.bg); p.draw(3); p.end();
  }
  // punto en cm (cámara) → píxel CSS
  aPantalla(P) { const E = this.E; return E ? [(P[0] / -P[2] * E.fx * .5 + .5) * this.W / this.dpr, (.5 - P[1] / -P[2] * E.fy * .5) * this.H / this.dpr] : [0, 0]; }
}
