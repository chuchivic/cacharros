// El palco: mesa vestida, tablero, treinta y dos piezas y el aire de la sala. El decorado está en teatro.js.
import * as T from '../lib/three.min.js';
import { hazPiezas, PIE, APOYO } from './piezas.js';
import { hornea } from './materia.js';
import { pose, suave } from './partida.js';
import { crearTeatro } from './teatro.js';

export const MESA = -0.42;
const V = (x, y, z) => new T.Vector3(x, y, z), lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mez = (a, b, t) => a + (b - a) * t;
const ORO = [1, 0.62, 0.22], CARDENILLO = [0.16, 0.62, 0.52];

// La sombra de three toma 5 muestras y deja una trama visible; aquí se sube según la calidad
const sombraFina = (n) => { const c = 'shadowmap_pars_fragment', a = T.ShaderChunk[c], b = a.replace(/shadow = \(\s*texture\([\s\S]*?\) \* 0\.2;/, `shadow = 0.; for (int q = 0; q < ${n}; q ++) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( q, ${n}, phi ) * radius, shadowCoord.z ) ); shadow /= ${n}.;`); if (a === b) console.warn('sombra sin afinar'); T.ShaderChunk[c] = b; };

export function crearEscena(lienzo, calidad) {
  sombraFina([6, 9, 14][calidad]);
  const r = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false;
  r.setClearColor(0x120204, 1);
  const fino = calidad > 0, tex = hornea(r, fino), esc = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, 0.3, 140);
  const reloj = { value: 0 }, malla = (g, m, p, sombra = true) => { const o = new T.Mesh(g, m); if (p) o.position.copy(p); o.castShadow = sombra; o.receiveShadow = true; esc.add(o); return o; };

  // ---------- reflejos: sala roja, dos globos de gas y la boca encendida del escenario ----------
  {
    const s = new T.Scene(), caja = (x, y, z, a, b, c, col, k) => { const m = new T.Mesh(new T.BoxGeometry(a, b, c), new T.MeshBasicMaterial({ color: new T.Color(...col).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); s.add(m); };
    caja(0, 4, 0, 30, 18, 30, [0.16, 0.03, 0.025], 1); caja(-8, 6, -12, 1.4, 1.8, 1.4, [1, 0.66, 0.32], 42); caja(8, 6, -12, 1.4, 1.8, 1.4, [1, 0.66, 0.32], 42);
    caja(0, 3.4, 14, 15, 7, 0.2, [0.5, 0.78, 0.8], 2.1); caja(0, -0.6, 13.8, 14, 0.9, 0.2, [1, 0.62, 0.28], 9); caja(0, -2.8, 0, 30, 0.2, 30, [0.09, 0.01, 0.012], 1);
    const p = new T.PMREMGenerator(r); esc.environment = p.fromScene(s, 0.02).texture; p.dispose();
  }

  // ---------- luces: el gas a la espalda de las negras y el resplandor del escenario enfrente ----------
  const foco = (tam, ang) => { const l = new T.SpotLight(0xffffff, 0, 0, ang, 0.6, 1.1); l.castShadow = true; l.shadow.mapSize.set(tam, tam); l.shadow.radius = fino ? 4.5 : 2.6; l.shadow.bias = -0.0012; l.shadow.normalBias = 0.045; l.shadow.camera.near = 3; esc.add(l, l.target); return l; };
  const gas = foco(fino ? 2048 : 1024, 0.78), tablas = foco(fino ? 2048 : 1024, 0.5), relleno = new T.DirectionalLight(0xffc79a, 0), brillo = new T.PointLight(0xffc070, 0, 9, 1.4);
  gas.position.set(-8.2, 9.2, -9.5); gas.shadow.camera.far = 30; tablas.position.set(5.5, 10.5, 19); tablas.shadow.camera.far = 38; tablas.target.position.set(0, 0, 0); relleno.position.set(8, 9, -6); esc.add(relleno, brillo);

  // ---------- tablero ----------

  const datos = new Uint8Array(8 * 16 * 4), marcas = new T.DataTexture(datos, 8, 16, T.RGBAFormat); marcas.magFilter = marcas.minFilter = T.NearestFilter; marcas.needsUpdate = true;
  const uAmbas = { value: 0 }, mTab = new T.MeshStandardMaterial({ map: tex.tablero, roughnessMap: tex.tableroR, metalnessMap: tex.tableroR, roughness: 1.45, metalness: 1, envMapIntensity: 0.7 });
  mTab.onBeforeCompile = (s) => {
    s.uniforms.uMarcas = { value: marcas }; s.uniforms.uAmbas = uAmbas; s.uniforms.uReloj = reloj;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=position.xz+4.;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vS; uniform sampler2D uMarcas; uniform float uAmbas,uReloj;')
      .replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
      if(vS.x>0.&&vS.y>0.&&vS.x<8.&&vS.y<8.){
        ivec2 c=ivec2(vS); vec2 f=fract(vS)-.5; vec4 a=texelFetch(uMarcas,c,0), b=texelFetch(uMarcas,c+ivec2(0,8),0);
        float d=max(abs(f.x),abs(f.y)), cuadro=smoothstep(.485,.455,d), marco=smoothstep(.40,.47,d)*cuadro, aw=fwidth(vS.x)+.004;
        // Mapa de calor: ámbar las blancas, cardenillo las negras; con los dos, cada casilla se parte en diagonal
        float dg=smoothstep(-aw,aw,f.y-f.x), rw=a.r*mix(1.,dg,uAmbas), rb=a.g*mix(1.,1.-dg,uAmbas); rw*=cuadro; rb*=cuadro;
        vec3 cw=vec3(1.,.55,.12), cb=vec3(.07,.46,.40);
        diffuseColor.rgb=mix(diffuseColor.rgb,cw,rw*.8); diffuseColor.rgb=mix(diffuseColor.rgb,cb,rb*.85);
        totalEmissiveRadiance+=cw*rw*rw*.34+cb*rb*rb*.5;
        // Última jugada: hilo de latón; mate: la casilla entera arde despacio
        totalEmissiveRadiance+=vec3(1.,.58,.2)*(b.r*(marco*.42+cuadro*.05));
        float hon=.86+.14*sin(uReloj*1.3+float(c.x)*1.7+float(c.y));
        totalEmissiveRadiance+=vec3(1.,.47,.09)*a.b*cuadro*(.34+marco*1.1)*hon+vec3(.05,.42,.35)*a.a*cuadro*(.36+marco*.75)*hon;
        diffuseColor.rgb*=1.-.72*max(a.b,a.a)*cuadro;
        float rr=length(f); totalEmissiveRadiance+=vec3(1.,.7,.34)*b.g*smoothstep(.135+aw,.135-aw,rr)*.7;
        totalEmissiveRadiance+=vec3(1.,.86,.62)*b.b*smoothstep(.40-aw,.40,d)*smoothstep(.465+aw,.465,d)*1.1;
      }`);
  };
  { const g = new T.BufferGeometry(), a = 4.55; g.setAttribute('position', new T.Float32BufferAttribute([-a, 0, -a, a, 0, -a, a, 0, a, -a, 0, a], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); g.setIndex([0, 2, 1, 0, 3, 2]); malla(g, mTab, null, false); }
  const mCanto = new T.MeshStandardMaterial({ map: tex.pieza, color: 0x40201a, roughness: 0.32 }), gCanto = new T.BoxGeometry(9.1, -MESA - 0.05, 9.1); malla(gCanto, mCanto, V(0, MESA / 2 - 0.02, 0));
  const laton = new T.MeshStandardMaterial({ color: 0xc8933f, metalness: 1, roughness: 0.27, envMapIntensity: 1.5 });
  { const g = new T.BoxGeometry(0.34, 0.2, 0.34); for (const x of [-4.42, 4.42]) for (const z of [-4.42, 4.42]) malla(g, laton, V(x, MESA + 0.08, z)); }
  const teatro = crearTeatro({ esc, pinta: tex.pinta, vivo: tex.vivo, fino, reloj, oro: laton, MESA });

  // ---------- piezas ----------
  const G = hazPiezas(calidad), boj = new T.MeshStandardMaterial({ map: tex.pieza, color: 0xfff0d2, roughness: 0.3, vertexColors: true, envMapIntensity: 1.25 }), ebano = new T.MeshStandardMaterial({ map: tex.pieza, color: 0x120c0b, roughness: 0.26, vertexColors: true, envMapIntensity: 1.5 });
  // El fieltro de la base (vértices verdes) no brilla
  for (const m of [boj, ebano]) m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(vColor.g>vColor.r*1.5){ roughnessFactor=1.; diffuseColor.rgb=vec3(.02,.05,.035); }').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nif(vColor.g>vColor.r*1.5) material.specularColor=vec3(.004);'); };
  const fichas = [], o = {}, q1 = new T.Quaternion(), q2 = new T.Quaternion(), eje = V(0, 0, 0), arriba = V(0, 1, 0);
  const inclina = Object.fromEntries(Object.keys(PIE).map((k) => [k, Math.PI / 2 + Math.asin((PIE[k] - APOYO[k][0]) / APOYO[k][1])]));
  for (let k = 0; k < 32; k++) { const m = new T.Mesh(G.p, boj); m.castShadow = m.receiveShadow = true; m.userData.id = k; esc.add(m); fichas.push(m); }
  // Sombra de contacto: 32 manchas en una sola malla
  const gC = new T.BufferGeometry(), pC = new Float32Array(32 * 12), aC = new Float32Array(32 * 4), uC = [], iC = []; for (let k = 0; k < 32; k++) { uC.push(-1, -1, 1, -1, 1, 1, -1, 1); const b = k * 4; iC.push(b, b + 2, b + 1, b, b + 3, b + 2); }
  gC.setAttribute('position', new T.BufferAttribute(pC, 3)); gC.setAttribute('fuerza', new T.BufferAttribute(aC, 1)); gC.setAttribute('uv', new T.Float32BufferAttribute(uC, 2)); gC.setIndex(iC);
  const mC = new T.Mesh(gC, new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute float fuerza; varying vec2 u; varying float f; void main(){ u=uv; f=fuerza; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; varying float f; void main(){ float d=length(u); gl_FragColor=vec4(0.,0.,0.,f*.78*smoothstep(1.,.5,d)); }' })); mC.frustumCulled = false; mC.renderOrder = 1; esc.add(mC);

  let firma = '';
  /** Coloca las 32 piezas de la línea L en el instante t. `mano` sustituye la posición de una (la que lleva el visitante). */
  function coloca(L, t, mano, sola) {
    const f = (sola ? 's' : '') + t.toFixed(4) + L.total + (L.sans ? L.sans[L.total - 1] : '') + (mano ? mano.id + mano.x.toFixed(3) + mano.y.toFixed(3) + mano.z.toFixed(3) : ''); if (f === firma) return false; firma = f;
    for (let k = 0; k < 32; k++) {
      const m = fichas[k], p = L.piezas[k]; m.visible = !sola || (p.tipo === 'q' && p.color === 'w'); pose(L, t, k, o); if (mano && mano.id === k) { o.x = mano.x; o.y = mano.y; o.z = mano.z; o.cae = 0; }
      if (m.geometry !== G[o.tipo]) m.geometry = G[o.tipo]; m.material = p.color === 'w' ? boj : ebano;
      const a = inclina[o.tipo] * o.cae, rb = PIE[o.tipo], de = (p.color === 'w' ? Math.PI / 2 : -Math.PI / 2) + (o.tipo === 'n' ? (k % 3 - 1) * 0.12 + 0.1 : p.tipo === 'k' || p.tipo === 'b' ? 0 : k * 2.4);
      m.position.set(o.x, o.y + MESA * suave(0.3, 1, o.cae) + rb * Math.sin(a) * (o.cae ? 1 : 0), o.z);
      q1.setFromAxisAngle(arriba, de); if (a) { eje.set(Math.sin(o.giro), 0, -Math.cos(o.giro)); q2.setFromAxisAngle(eje, a); q1.premultiply(q2); } m.quaternion.copy(q1);
      const s = rb * 1.42, h = m.position.y - (o.cae > 0.5 ? MESA : 0), y = (o.cae > 0.5 ? MESA : 0) + 0.004, fz = o.cae || !m.visible ? 0 : lim(1 - h * 2.2), b = k * 12;
      for (let n = 0; n < 4; n++) { pC[b + n * 3] = o.x + (n === 1 || n === 2 ? s : -s); pC[b + n * 3 + 1] = y; pC[b + n * 3 + 2] = o.z + (n > 1 ? s : -s); aC[k * 4 + n] = fz; }
    }
    gC.attributes.position.needsUpdate = gC.attributes.fuerza.needsUpdate = true; return true;
  }

  // ---------- motas al trasluz ----------
  const uMotas = { t: reloj, k: { value: 1 }, px: { value: 1 } };
  { const N = fino ? 160 : 70, p = new Float32Array(N * 3); for (let k = 0; k < N; k++) { p[k * 3] = (Math.random() - 0.5) * 17; p[k * 3 + 1] = Math.random() * 7; p[k * 3 + 2] = (Math.random() - 0.5) * 18; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: uMotas, vertexShader: 'uniform float t,px,k; varying float b; void main(){ vec3 p=position; float s=p.x*7.+p.z*3.; p.x+=sin(t*.13+s)*.7; p.y=mod(p.y+t*.045*(1.+fract(s)),7.); p.z+=cos(t*.11+s*1.7)*.7; vec4 m=viewMatrix*vec4(p,1.); b=k*(.5+.5*sin(t*.9+s*5.))*(.35+.65*smoothstep(-6.,9.,p.z)); gl_Position=projectionMatrix*m; gl_PointSize=clamp(px*(.018+.026*fract(s*3.))/-m.z,1.,6.); }', fragmentShader: 'varying float b; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(.9,.8,.6)*b*.42*smoothstep(.5,.1,d),1.); }' })); m.frustumCulled = false; m.renderOrder = 6; esc.add(m); }

  // ---------- columnas de luz del mate ----------
  const columnas = []; { const g = new T.BufferGeometry(), a = 0.47, p = [], u = [], i = []; [[-a, -a, a, -a], [a, -a, a, a], [a, a, -a, a], [-a, a, -a, -a]].forEach(([x, z, X, Z], k) => { p.push(x, 0, z, X, 0, Z, X, 1, Z, x, 1, z); u.push(0, 0, 1, 0, 1, 1, 0, 1); const b = k * 4; i.push(b, b + 1, b + 2, b, b + 2, b + 3); }); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(i);
    for (let k = 0; k < 5; k++) { const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color() }, v: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,.004+position.y*3.1,position.z,1.); }', fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float v; void main(){ gl_FragColor=vec4(c*v*.10*pow(1.-u.y,3.),1.); }' })); m.visible = false; m.renderOrder = 5; esc.add(m); columnas.push(m); } }

  // ---------- estado del aire ----------
  const parp = (t, s) => 0.965 + 0.022 * Math.sin(t * 6.1 + s) * Math.sin(t * 2.7 + s * 2) + 0.014 * Math.sin(t * 15.7 + s * 3); let primera = true;
  /** e: { reloj, sala, candilejas, luna, telon, congela, cerco:[{n,propia,v}], brillo:{x,y,z,v} }, todo de 0 a 1. */
  function ambiente(e) {
    reloj.value = e.reloj; const t = e.reloj, osc = 1 - 0.6 * e.congela, abierto = 1 - e.telon;
    gas.intensity = 74 * e.sala * osc * parp(t, 0); gas.color.setRGB(1, 0.63, 0.33); gas.target.position.set(0.8, 0, 0.4);
    const c = e.candilejas * abierto, l = e.luna * abierto; tablas.intensity = (44 * c + 20 * l) * osc * parp(t, 4) + 4 * e.telon * e.candilejas; const k = c + l + 1e-4; tablas.color.setRGB((c + 0.52 * l) / k, (0.74 * c + 0.86 * l) / k, (0.46 * c + 0.98 * l) / k);
    relleno.intensity = 0.34 * e.sala * osc; esc.environmentIntensity = (0.10 + 0.36 * e.sala) * mez(1, 0.45, e.congela); uMotas.k.value = 0.3 + 0.7 * k;
    teatro.pon({ ...e, sala: e.sala * parp(t, 2) * mez(1, 0.72, e.congela) }); brillo.intensity = e.brillo.v; brillo.position.set(e.brillo.x, e.brillo.y ?? 0.7, e.brillo.z);
    columnas.forEach((m, q) => { const c = e.cerco[q]; m.visible = !!c && c.v > 0.01; if (m.visible) { m.position.set((c.n & 7) - 3.5, 0, (c.n >> 3) - 3.5); m.material.uniforms.c.value.setRGB(...(c.propia ? CARDENILLO : ORO)); m.material.uniforms.v.value = c.v; } });
    if (primera) { primera = false; return true; } return false;
  }

  // ---------- marcas del suelo ----------
  const metas = new Float32Array(512), ahora = new Float32Array(512);
  /** canal: 0 calor blanco, 1 calor negro, 2 mate (blancas), 3 mate (propias), 4 última jugada, 5 destino legal, 6 cursor. */
  const marca = { borra(c) { for (let n = 0; n < 64; n++) metas[(c > 3 ? 256 : 0) + n * 4 + (c & 3)] = 0; }, pon(c, n, v) { metas[(c > 3 ? 256 : 0) + n * 4 + (c & 3)] = v; } };
  function pasaMarcas(dt) { const k = dt > 0.9 ? 1 : 1 - Math.exp(-dt * 11); let c = false; for (let n = 0; n < 512; n++) { const d = metas[n] - ahora[n]; if (d) { ahora[n] = Math.abs(d) < 0.004 ? metas[n] : ahora[n] + d * k; const b = Math.round(ahora[n] * 255); if (b !== datos[n]) { datos[n] = b; c = true; } } } if (c) marcas.needsUpdate = true; }

  // ---------- tamaño y calidad ----------
  let escala = 1, W = 1, H = 1; const TOPE = [1.25, 1.75, 2];
  function mide() { W = lienzo.clientWidth || innerWidth; H = lienzo.clientHeight || innerHeight; r.setPixelRatio(Math.min(devicePixelRatio || 1, TOPE[calidad]) * escala); r.setSize(W, H, false); cam.aspect = W / H; uMotas.px.value = H * r.getPixelRatio(); }
  return {
    r, esc, cam, fichas, coloca, ambiente, marca, pasaMarcas, mide, uAmbas, teatro,
    get W() { return W; }, get H() { return H; }, get carga() { return { ...r.info.render }; }, get escala() { return escala; }, set escala(v) { escala = v; mide(); },
    menosTeatro() { teatro.menos(); }, sinSegundaSombra() { tablas.castShadow = false; },
    pinta(sombras) { if (sombras) r.shadowMap.needsUpdate = true; teatro.mira(cam, W / H < 0.8); teatro.anima(); r.render(esc, cam); },
  };
}
