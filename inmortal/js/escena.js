// El rincón del café: mesa, tablero, treinta y dos piezas, dos velas, un puro y humo.
import * as T from '../lib/three.min.js';
import { hazPiezas, Perfil, torno, Malla, PIE, APOYO } from './piezas.js';
import { hornea } from './materia.js';
import { pose, suave } from './partida.js';

export const MESA = -0.42;
const V = (x, y, z) => new T.Vector3(x, y, z), lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mez = (a, b, t) => a + (b - a) * t;
const CIRIOS = { w: V(-6.35, MESA, 2.6), b: V(-6.35, MESA, -3.1) };
const alturaVela = (m) => 0.5 + 2.4 * m / 39;
const ORO = [1, 0.62, 0.22], CARDENILLO = [0.16, 0.62, 0.52];
const cartel = /* glsl */`vec3 lado(){ return normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])); } vec3 alto(){ return normalize(vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])); }`;

// La sombra de three toma 5 muestras y deja una trama visible; aquí se sube según la calidad
const sombraFina = (n) => { const c = 'shadowmap_pars_fragment', a = T.ShaderChunk[c], b = a.replace(/shadow = \(\s*texture\([\s\S]*?\) \* 0\.2;/, `shadow = 0.; for (int q = 0; q < ${n}; q ++) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( q, ${n}, phi ) * radius, shadowCoord.z ) ); shadow /= ${n}.;`); if (a === b) console.warn('sombra sin afinar'); T.ShaderChunk[c] = b; };

export function crearEscena(lienzo, calidad) {
  sombraFina([6, 9, 14][calidad]);
  const r = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false;
  r.setClearColor(0x050302, 1);
  const fino = calidad > 0, tex = hornea(r, fino), esc = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, 0.3, 90);
  const reloj = { value: 0 }, malla = (g, m, p, sombra = true) => { const o = new T.Mesh(g, m); if (p) o.position.copy(p); o.castShadow = sombra; o.receiveShadow = true; esc.add(o); return o; };

  // ---------- reflejos: una sala oscura con dos velas y una ventana de niebla ----------
  {
    const s = new T.Scene(), caja = (x, y, z, a, b, c, col, k) => { const m = new T.Mesh(new T.BoxGeometry(a, b, c), new T.MeshBasicMaterial({ color: new T.Color(...col).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); s.add(m); };
    caja(0, 4, 0, 24, 14, 24, [0.05, 0.03, 0.02], 1); caja(-7, 3.4, 3, 0.5, 1.3, 0.5, [1, 0.55, 0.2], 90); caja(-7, 3.8, -3.6, 0.5, 1.3, 0.5, [1, 0.55, 0.2], 90);
    caja(11, 6, -3, 0.2, 6, 3.2, [0.6, 0.6, 0.62], 2.2); caja(4, 5.5, 11.5, 3, 5, 0.2, [0.9, 0.55, 0.3], 1.1); caja(-3, 10.4, 0, 7, 0.2, 7, [0.9, 0.5, 0.25], 0.55); caja(0, -2.6, 0, 24, 0.2, 24, [0.05, 0.02, 0.01], 1);
    const p = new T.PMREMGenerator(r); esc.environment = p.fromScene(s, 0.02).texture; p.dispose();
  }

  // ---------- luces ----------
  const foco = (tam) => { const l = new T.SpotLight(0xffb469, 0, 0, 1.02, 0.55, 1.15); l.castShadow = true; l.shadow.mapSize.set(tam, tam); l.shadow.radius = fino ? 4.5 : 2.6; l.shadow.bias = -0.0012; l.shadow.normalBias = 0.045; l.shadow.camera.near = 1.2; l.shadow.camera.far = 22; esc.add(l, l.target); return l; };
  const luzW = foco(fino ? 2048 : 1024), luzB = foco(fino ? 2048 : 1024), luna = new T.DirectionalLight(0xb3aca4, 0), brillo = new T.PointLight(0xffb040, 0, 9, 1.4);
  luna.position.set(6, 8, 7); esc.add(luna, brillo);

  // ---------- mesa y tablero ----------
  const mMesa = new T.MeshStandardMaterial({ map: tex.mesa, roughnessMap: tex.mesaR, roughness: 1, envMapIntensity: 0.55 });
  const gMesa = new T.PlaneGeometry(70, 70); gMesa.rotateX(-Math.PI / 2); { const u = gMesa.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) * 7 + 0.31, u.getY(k) * 6 + 0.2); }
  malla(gMesa, mMesa, V(0, MESA, 0), false);
  mMesa.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=position.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vM;').replace('#include <opaque_fragment>', 'outgoingLight*=smoothstep(17.,6.,length(vM*vec2(.9,1.)));\n#include <opaque_fragment>'); };

  const datos = new Uint8Array(8 * 16 * 4), marcas = new T.DataTexture(datos, 8, 16, T.RGBAFormat); marcas.magFilter = marcas.minFilter = T.NearestFilter; marcas.needsUpdate = true;
  const uAmbas = { value: 0 }, mTab = new T.MeshStandardMaterial({ map: tex.tablero, roughnessMap: tex.tableroR, metalnessMap: tex.tableroR, roughness: 1, metalness: 1 });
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
  const mCanto = new T.MeshStandardMaterial({ map: tex.pieza, color: 0x4a1a0b, roughness: 0.32 }), gCanto = new T.BoxGeometry(9.1, -MESA - 0.05, 9.1); malla(gCanto, mCanto, V(0, MESA / 2 - 0.02, 0));
  const laton = new T.MeshStandardMaterial({ color: 0xc8933f, metalness: 1, roughness: 0.27, envMapIntensity: 1.5 });
  { const g = new T.BoxGeometry(0.34, 0.2, 0.34); for (const x of [-4.42, 4.42]) for (const z of [-4.42, 4.42]) malla(g, laton, V(x, MESA + 0.08, z)); }

  // ---------- piezas ----------
  const G = hazPiezas(calidad), boj = new T.MeshStandardMaterial({ map: tex.pieza, color: 0xeac48c, roughness: 0.4, vertexColors: true, envMapIntensity: 1.35 }), ebano = new T.MeshStandardMaterial({ map: tex.pieza, color: 0x150c09, roughness: 0.26, vertexColors: true, envMapIntensity: 1.5 });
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

  // ---------- velas ----------
  const gPlato = (() => { const m = new Malla(); torno(m, new Perfil(0, 0).a(0.62, 0).toro(0.03, 0.05).c(0.75, 0.06, 0.92, 0.09, 1, 0.19, 8).toro(0.022, 0.215, 0.99, 5).c(0.88, 0.12, 0.72, 0.09, 0.5, 0.085, 8).c(0.4, 0.085, 0.36, 0.1, 0.35, 0.16, 6).a(0.35, 0.42).toro(0.03, 0.47).a(0.31, 0.47).a(0.31, 0.3).a(0, 0.3), fino ? 56 : 32); return m.geometria(); })();
  const cera = new T.MeshStandardMaterial({ color: 0xe9d9b4, roughness: 0.5, envMapIntensity: 0.6 });
  const gCera = (() => { const m = new Malla(); torno(m, new Perfil(0.285, 0).a(0.272, 1), 28); return m.geometria(); })();
  const gTapa = (() => { const m = new Malla(), g = (r, y, t) => [r * (1 + 0.05 * Math.sin(t * 3 + 1)), y + (y > 0.02 ? 0.035 * Math.sin(t * 2 + 0.6) + 0.02 * Math.sin(t * 5) : 0)]; torno(m, new Perfil(0.274, -0.12).c(0.285, -0.02, 0.29, 0.03, 0.262, 0.05, 7).c(0.23, 0.05, 0.2, -0.01, 0.12, -0.03, 6).a(0, -0.035), 28, g); return m.geometria(); })();
  const gGota = (() => { const m = new Malla(); torno(m, new Perfil(0, -0.3).bola(0.045, -0.3, 0, 5).c(0.04, -0.2, 0.03, -0.1, 0.02, 0.02, 6).a(0, 0.03), 10); return m.geometria(); })();
  const gMecha = (() => { const m = new Malla(); torno(m, new Perfil(0.016, -0.05).a(0.013, 0.1).a(0, 0.105), 8); return m.geometria(); })(), mecha = new T.MeshStandardMaterial({ color: 0x120a06, roughness: 1 });
  const uCera = {}; const mCera = (c) => { const m = cera.clone(); uCera[c] = { uTope: { value: 3 }, uLlama: { value: 0 } }; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, uCera[c]); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY=(modelMatrix*vec4(position,1.)).y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY; uniform float uTope,uLlama;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat hh=max(0.,uTope-vY); totalEmissiveRadiance+=uLlama*(vec3(1.,.42,.12)*exp(-hh*1.5)*.7+vec3(1.,.5,.16)*exp(-hh*6.)*.35);'); }; return m; };
  const gLlama = new T.PlaneGeometry(1, 1), llamaMat = (c) => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: reloj, v: { value: 0 }, s: { value: c === 'w' ? 0 : 9 }, a: { value: 0 } },
    vertexShader: `varying vec2 u; uniform float v; ${cartel} void main(){ u=uv; vec4 c=modelMatrix*vec4(0.,0.,0.,1.); vec3 p=c.xyz+lado()*position.x*.62+vec3(0.,1.,0.)*(position.y+.36)*1.02*mix(.4,1.,v); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: /* glsl */`varying vec2 u; uniform float t,v,s,a; void main(){ vec2 p=vec2(u.x-.5,u.y); float y=p.y; p.x+=(sin(t*5.+s+y*4.)*.018+sin(t*11.3+s*2.+y*7.)*.012*(1.+a*4.))*y*y*2.; float w=.2*pow(clamp(y*1.25,0.,1.),.55)*pow(clamp(1.-y,0.,1.),.85)*1.35; float d=abs(p.x)/max(w,.001); float k=smoothstep(1.,.25,d)*step(.02,y);
      vec3 c=mix(vec3(1.,.36,.06),vec3(1.,.83,.46),smoothstep(1.,.3,d)); c=mix(c,vec3(.16,.13,.3)*.55,smoothstep(.24,.05,y)*.85); float n=smoothstep(.05,.2,y)*smoothstep(.42,.2,y)*smoothstep(.6,.1,d); gl_FragColor=vec4(c*k*(2.3-n*1.2)*v,1.); }` });
  const halo = (c) => new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: { v: { value: 0 } }, vertexShader: `varying vec2 u; ${cartel} void main(){ u=uv*2.-1.; vec4 c=modelMatrix*vec4(0.,0.,0.,1.); gl_Position=projectionMatrix*viewMatrix*vec4(c.xyz+(lado()*position.x+alto()*position.y)*9.,1.); }`, fragmentShader: 'varying vec2 u; uniform float v; void main(){ float d=length(u); float k=pow(max(0.,1.-d),3.); gl_FragColor=vec4(vec3(1.,.5,.17)*(k*.3+exp(-d*26.)*.5)*v,1.); }' });
  const velas = {};
  for (const c of ['w', 'b']) {
    const g = new T.Group(); g.position.copy(CIRIOS[c]); esc.add(g); const mc = mCera(c), pon = (ge, m, y = 0) => { const x = new T.Mesh(ge, m); x.position.y = y; x.castShadow = x.receiveShadow = true; g.add(x); return x; };
    pon(gPlato, laton); const asa = pon(new T.TorusGeometry(0.21, 0.035, 10, 26), laton, 0.24); asa.position.x = -1.17; const cuerpo = pon(gCera, mc, 0.3), tapa = new T.Group(); g.add(tapa);
    const x = new T.Mesh(gTapa, mc); tapa.add(x, new T.Mesh(gMecha, mecha)); for (const [an, es] of [[0.7, 1], [2.9, 1.5], [4.4, 0.75]]) { const d = new T.Mesh(gGota, mc); d.position.set(Math.cos(an) * 0.272, 0, Math.sin(an) * 0.272); d.scale.set(1, es, 1); tapa.add(d); }
    cuerpo.castShadow = false; const l = new T.Mesh(gLlama, llamaMat(c)), h = new T.Mesh(gLlama, halo(c)); l.frustumCulled = h.frustumCulled = false; l.position.y = 0.06; h.position.y = 0.4; l.renderOrder = 8; h.renderOrder = 7; tapa.add(l, h); velas[c] = { cuerpo, tapa, llama: l.material.uniforms, halo: h.material.uniforms, y: 3 };
  }

  // ---------- puro en su cenicero ----------
  {
    const m = new Malla(); torno(m, new Perfil(0, 0).a(0.6, 0).toro(0.02, 0.05).c(0.7, 0.1, 0.74, 0.16, 0.76, 0.24, 6).toro(0.02, 0.265, 0.735).c(0.7, 0.16, 0.62, 0.1, 0.5, 0.09, 6).a(0, 0.08), 40); malla(m.geometria(), laton, V(7.2, MESA, -5.2));
    const p = new Malla(); torno(p, new Perfil(0, 0).c(0.05, 0, 0.09, 0.05, 0.1, 0.16, 6).a(0.115, 1.3).a(0.1, 1.42).a(0, 1.43), 18); const c = malla(p.geometria(), new T.MeshStandardMaterial({ map: tex.pieza, color: 0x5a3218, roughness: 0.85 }), V(6.15, MESA + 0.16, -4.85)); c.rotation.set(0, 0.32, -1.36);
  }

  // ---------- humo: jirones, volutas y motas ----------
  const uLuz = { value: [V(0, 0, 0), V(0, 0, 0)] }, uVela = { value: new T.Vector2() }, uHumo = { value: 0 };
  const jiron = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { tx: { value: tex.humo }, t: reloj, L: uLuz, I: uVela, k: uHumo },
    vertexShader: `varying vec2 u; varying vec3 w; varying float z; ${cartel} void main(){ u=uv; vec4 c=modelMatrix*vec4(0.,0.,0.,1.); w=c.xyz+lado()*position.x*17.+vec3(0.,1.,0.)*position.y*8.; vec4 m=viewMatrix*vec4(w,1.); z=-m.z; gl_Position=projectionMatrix*m; }`,
    fragmentShader: /* glsl */`varying vec2 u; varying vec3 w; varying float z; uniform sampler2D tx; uniform float t,k; uniform vec3 L[2]; uniform vec2 I;
      void main(){ vec2 e=u-.5; float b=smoothstep(.5,.12,length(e)); float n=texture2D(tx,u*vec2(.9,.55)+vec2(t*.006,-t*.011)+w.zz*.07).g*texture2D(tx,u*vec2(.5,.4)-vec2(t*.004,t*.005)+w.zz*.11).r;
      float l=I.x/(1.5+dot(w-L[0],w-L[0])*.22)+I.y/(1.5+dot(w-L[1],w-L[1])*.22); gl_FragColor=vec4(vec3(1.,.56,.27)*smoothstep(.12,.5,n)*b*l*k*.55*smoothstep(-.3,1.6,w.y)*smoothstep(2.,6.,z),1.); }` });
  const jirones = [[-4, 2.6, -6], [3.5, 3, -7.5], [-5.6, 2.8, 0.4], [1, 3.6, -2], [5, 2.6, -4]].slice(0, fino ? 5 : 3).map((p) => { const m = new T.Mesh(gLlama, jiron); m.position.set(...p); m.frustumCulled = false; m.renderOrder = 6; esc.add(m); return m; });
  const voluta = (x, y, z, ini) => { const u = { tx: { value: tex.humo }, t: reloj, v: { value: ini }, s: { value: x } }, m = new T.Mesh(new T.PlaneGeometry(1, 1, 1, 24), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
    vertexShader: `varying vec2 u; uniform float t,s; ${cartel} void main(){ u=uv; float y=uv.y; vec3 c=(modelMatrix*vec4(0.,0.,0.,1.)).xyz; float o=sin(y*5.-t*.7+s)*.16*y+sin(y*11.-t*1.1+s)*.07*y; vec3 p=c+lado()*(position.x*mix(.3,2.2,y)+o)+vec3(0.,y*6.,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: /* glsl */`varying vec2 u; uniform sampler2D tx; uniform float t,v,s; void main(){ float x=(u.x-.5)*2.; float d=(texture2D(tx,vec2(u.x*.3+s,u.y*.7-t*.06)).r-.5)*1.7*u.y; float a=exp(-pow((x+d)*mix(5.,2.6,u.y),2.))+.6*exp(-pow((x-d*.8+.1)*mix(7.,3.4,u.y),2.)); a*=texture2D(tx,vec2(u.x*.5,u.y*.9-t*.075)).g*1.6; a*=smoothstep(0.,.06,u.y)*smoothstep(1.,.25,u.y); gl_FragColor=vec4(vec3(.62,.47,.36),a*.2*v); }` })); m.position.set(x, y, z); m.frustumCulled = false; m.renderOrder = 6; esc.add(m); return m; };
  const vPuro = voluta(7.45, MESA + 0.42, -5.1, 1), vVela = voluta(CIRIOS.b.x, 3.4, CIRIOS.b.z, 0);
  { const N = fino ? 170 : 70, p = new Float32Array(N * 3); for (let k = 0; k < N; k++) { p[k * 3] = (Math.random() - 0.5) * 15; p[k * 3 + 1] = Math.random() * 6; p[k * 3 + 2] = (Math.random() - 0.5) * 14; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: reloj, L: uLuz, I: uVela, px: { value: 1 } }, vertexShader: 'uniform float t,px; uniform vec3 L[2]; uniform vec2 I; varying float b; void main(){ vec3 p=position; float s=p.x*7.+p.z*3.; p.x+=sin(t*.13+s)*.7; p.y=mod(p.y+t*.045*(1.+fract(s)),6.); p.z+=cos(t*.11+s*1.7)*.7; vec4 m=viewMatrix*vec4(p,1.); b=(I.x/(1.+dot(p-L[0],p-L[0])*.12)+I.y/(1.+dot(p-L[1],p-L[1])*.12))*(.5+.5*sin(t*.9+s*5.)); gl_Position=projectionMatrix*m; gl_PointSize=clamp(px*(.022+.03*fract(s*3.))/-m.z,1.,7.); }', fragmentShader: 'varying float b; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.66,.34)*b*.75*smoothstep(.5,.1,d),1.); }' })); m.frustumCulled = false; m.renderOrder = 6; esc.add(m); velas.motas = m.material.uniforms; }
  // Al fondo, las lámparas del local, desenfocadas
  { const n = 15, p = [], u = [], i = []; for (let k = 0; k < n; k++) { const a = k / n * 6.283 + Math.sin(k * 7.3) * 0.18, R = 30 + 7 * Math.sin(k * 3.1), h = 2.5 + 4.5 * (0.5 + 0.5 * Math.sin(k * 5.7)), s = 0.7 + 0.9 * (0.5 + 0.5 * Math.sin(k * 9.1)); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(Math.sin(a) * R, h, Math.cos(a) * R); u.push(x, y, s, 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(k * 4.4))); } const b = k * 4; i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('d', new T.Float32BufferAttribute(u, 4)); g.setIndex(i); const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: reloj, k: uHumo }, vertexShader: `attribute vec4 d; varying vec4 v; ${cartel} void main(){ v=d; gl_Position=projectionMatrix*viewMatrix*vec4(position+(lado()*d.x+alto()*d.y)*d.z,1.); }`, fragmentShader: 'varying vec4 v; uniform float t,k; void main(){ float r=length(v.xy); float a=smoothstep(1.,.86,r)*(.62+.38*smoothstep(.5,1.,r)); gl_FragColor=vec4(vec3(1.,.5,.18)*a*.075*v.w*k*(.93+.07*sin(t*3.+v.z*20.)),1.); }' })); m.frustumCulled = false; esc.add(m); }

  // ---------- columnas de luz del mate ----------
  const columnas = []; { const g = new T.BufferGeometry(), a = 0.47, p = [], u = [], i = []; [[-a, -a, a, -a], [a, -a, a, a], [a, a, -a, a], [-a, a, -a, -a]].forEach(([x, z, X, Z], k) => { p.push(x, 0, z, X, 0, Z, X, 1, Z, x, 1, z); u.push(0, 0, 1, 0, 1, 1, 0, 1); const b = k * 4; i.push(b, b + 1, b + 2, b, b + 2, b + 3); }); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(i);
    for (let k = 0; k < 5; k++) { const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color() }, v: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,.004+position.y*3.1,position.z,1.); }', fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float v; void main(){ gl_FragColor=vec4(c*v*.2*pow(1.-u.y,2.4),1.); }' })); m.visible = false; m.renderOrder = 5; esc.add(m); columnas.push(m); } }

  // ---------- estado del aire ----------
  const parp = (t, s) => 0.93 + 0.045 * Math.sin(t * 7.1 + s) * Math.sin(t * 3.3 + s * 2) + 0.035 * Math.sin(t * 13.7 + s * 3), colW = new T.Color(), foc = V(-0.5, 0.8, 3.5);
  let firmaLuz = '';
  /**
   * e: { t, luz, materialW, materialB, apagada, tension, congela, cerco:[{n,propia,v}], brillo:{x,z,v}, foco, susto, vaiven }
   * luz 0..1 enciende las velas; foco 0..1 es el haz del comienzo; congela oscurece todo salvo el mate.
   */
  function ambiente(e) {
    reloj.value = e.reloj; const t = e.reloj, osc = 1 - 0.87 * e.congela, vivaB = 1 - e.apagada;
    for (const [c, m, viva] of [['w', e.materialW, 1], ['b', e.materialB, vivaB]]) {
      const v = velas[c], h = alturaVela(m); v.y = CIRIOS[c].y + 0.3 + h; v.cuerpo.scale.y = h; v.tapa.position.y = 0.3 + h; const f = e.luz * viva; v.llama.v.value = f; v.llama.a.value = e.susto; v.halo.v.value = f * mez(1, 0.35, e.congela) * parp(t, c === 'w' ? 0 : 4); uCera[c].uTope.value = v.y; uCera[c].uLlama.value = f * mez(1, 0.4, e.congela);
    }
    const fw = parp(t, 0) - e.susto * 0.12 * Math.sin(t * 23), fb = parp(t, 4) - e.susto * 0.12 * Math.sin(t * 19 + 1), I = 74;
    // La vela blanca, según se consume, alumbra menos y más naranja
    const ga = e.materialW / 39, gana = 1 + 0.75 * e.apagada; luzW.intensity = I * e.luz * osc * fw * mez(0.66, 1, ga) * gana; luzW.color.copy(colW.setRGB(1, mez(0.4, 0.475, ga), mez(0.13, 0.19, ga)));
    luzW.position.set(CIRIOS.w.x + 0.55 + (e.vaiven ? 0.05 * Math.sin(t * 4.1) : 0), Math.max(3.3, velas.w.y + 0.9), CIRIOS.w.z + 0.2 + (e.vaiven ? 0.05 * Math.sin(t * 5.3 + 1) : 0)); luzW.target.position.set(1.4, 0, 0.6);
    if (e.foco > 0) { luzB.position.set(-5.2, 3.5, 8.6); luzB.target.position.copy(foc); luzB.angle = 0.128; luzB.penumbra = 0.6; luzB.intensity = 95 * e.foco; luzB.color.setRGB(1, 0.66, 0.36); }
    else { luzB.angle = 1.02; luzB.penumbra = 0.55; luzB.position.set(CIRIOS.b.x + 0.55, velas.b.y + 0.9, CIRIOS.b.z); luzB.target.position.set(1.4, 0, -0.9); luzB.intensity = I * 0.92 * e.luz * osc * fb * vivaB; luzB.color.setRGB(1, 0.475, 0.19); }
    luna.intensity = 0.85 * e.luz * mez(1, 0.5, e.congela); esc.environmentIntensity = mez(0.012, 0.24, e.luz) * mez(1, 0.24, e.congela) * mez(1, 0.8, e.tension);
    uHumo.value = e.luz * mez(0.75, 1.5, e.tension) * mez(1, 0.45, e.congela); uVela.value.set(e.luz * fw, e.luz * fb * vivaB); uLuz.value[0].set(CIRIOS.w.x, velas.w.y + 0.3, CIRIOS.w.z); uLuz.value[1].set(CIRIOS.b.x, velas.b.y + 0.3, CIRIOS.b.z);
    vVela.position.y = velas.b.y + 0.05; vVela.material.uniforms.v.value = Math.sin(Math.PI * lim(e.apagada * 0.98) ** 0.6) * 2.2 + e.apagada * 0.5; vPuro.material.uniforms.v.value = e.luz * mez(1, 0.4, e.congela);
    brillo.intensity = e.brillo.v; brillo.position.set(e.brillo.x, e.brillo.y ?? 0.7, e.brillo.z);
    columnas.forEach((m, k) => { const c = e.cerco[k]; m.visible = !!c && c.v > 0.01; if (m.visible) { m.position.set((c.n & 7) - 3.5, 0, (c.n >> 3) - 3.5); m.material.uniforms.c.value.setRGB(...(c.propia ? CARDENILLO : ORO)); m.material.uniforms.v.value = c.v; } });
    const f = [luzW.position.y, luzB.position.y, luzB.angle, e.foco > 0].map((x) => (+x).toFixed(3)).join(); if (f !== firmaLuz) { firmaLuz = f; return true; } return false;
  }

  // ---------- marcas del suelo ----------
  const metas = new Float32Array(512), ahora = new Float32Array(512);
  /** canal: 0 calor blanco, 1 calor negro, 2 mate (blancas), 3 mate (propias), 4 última jugada, 5 destino legal, 6 cursor. */
  const marca = { borra(c) { for (let n = 0; n < 64; n++) metas[(c > 3 ? 256 : 0) + n * 4 + (c & 3)] = 0; }, pon(c, n, v) { metas[(c > 3 ? 256 : 0) + n * 4 + (c & 3)] = v; } };
  function pasaMarcas(dt) { const k = dt > 0.9 ? 1 : 1 - Math.exp(-dt * 11); let c = false; for (let n = 0; n < 512; n++) { const d = metas[n] - ahora[n]; if (d) { ahora[n] = Math.abs(d) < 0.004 ? metas[n] : ahora[n] + d * k; const b = Math.round(ahora[n] * 255); if (b !== datos[n]) { datos[n] = b; c = true; } } } if (c) marcas.needsUpdate = true; }

  // ---------- tamaño y calidad ----------
  let escala = 1, W = 1, H = 1; const TOPE = [1.25, 1.75, 2];
  function mide() { W = lienzo.clientWidth || innerWidth; H = lienzo.clientHeight || innerHeight; r.setPixelRatio(Math.min(devicePixelRatio || 1, TOPE[calidad]) * escala); r.setSize(W, H, false); cam.aspect = W / H; velas.motas.px.value = H * r.getPixelRatio(); }
  return {
    r, esc, cam, fichas, coloca, ambiente, marca, pasaMarcas, mide, uAmbas,
    get W() { return W; }, get H() { return H; }, get carga() { return { ...r.info.render }; }, get escala() { return escala; }, set escala(v) { escala = v; mide(); },
    sinSegundaSombra() { luzB.castShadow = false; }, menosHumo() { jirones.forEach((m, k) => { m.visible = k < 2; }); },
    pinta(sombras) { if (sombras) r.shadowMap.needsUpdate = true; r.render(esc, cam); },
  };
}
