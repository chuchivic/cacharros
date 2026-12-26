// El club: una mesa junto a dos ventanas altas, la ciudad detrás y la sombra del rival sobre el tablero. Una casilla mide 1; son unos 5,5 cm.
import * as T from '../lib/three.min.js';
import { hazPiezas, Malla, Perfil, torno, PIE, APOYO } from './piezas.js';
import { hornea, RUIDO } from './materia.js';
import { pose, suave } from './partida.js';

export const MESA = -0.42;
const V = (x, y, z) => new T.Vector3(x, y, z), mez = (a, b, t) => a + (b - a) * t, lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sombraFina = (n) => { const c = 'shadowmap_pars_fragment', a = T.ShaderChunk[c], b = a.replace(/shadow = \(\s*texture\([\s\S]*?\) \* 0\.2;/, `shadow = 0.; for (int q = 0; q < ${n}; q ++) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( q, ${n}, phi ) * radius, shadowCoord.z ) ); shadow /= ${n}.;`); if (a === b) console.warn('sombra sin afinar'); T.ShaderChunk[c] = b; };
// La pared de las ventanas está en z = MURO. Las ventanas, como [centro x, medio ancho]; van de ALF a DIN de alto
export const MURO = -34, VENTANAS = [[-26, 9.4], [-1.5, 9.4], [23, 9.4]], ALF = 1.2, DIN = 37, SUELO = -14;
/** Cuánto sol pasa por las ventanas hasta un punto: se calcula, así que los rectángulos de luz salen limpios en toda la sala. */
const SOL = /* glsl */`uniform vec3 uSol; float porVentana(vec3 p){ float k=(${MURO.toFixed(1)}-p.z)/min(uSol.z,-.001); vec2 q=p.xy+uSol.xy*k; float b=.05+k*.004, a=0.;
  ${VENTANAS.map(([x, w]) => `{ vec2 f=abs(q-vec2(${x.toFixed(2)},${((ALF + DIN) / 2).toFixed(2)})); float m=smoothstep(b,-b,f.x-${w.toFixed(2)})*smoothstep(b,-b,f.y-${((DIN - ALF) / 2).toFixed(2)}); m*=smoothstep(.22-b,.22+b,f.x)*smoothstep(.55-b,.55+b,abs(q.y-19.1)); m*=smoothstep(.2-b,.2+b,abs(abs(q.y-19.1)-9.)); a+=m; }`).join(' ')} return a*step(${(MURO + 0.2).toFixed(1)},p.z); }`;

export function crearSala(lienzo, calidad) {
  sombraFina([6, 10, 16][calidad]); const fino = calidad > 0;
  const r = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.setClearColor(0x0a1012, 1);
  const tex = hornea(r, fino), esc = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, 0.5, 400), uSol = { value: V(-0.5, 0.2, -0.8) }, uColor = { value: new T.Color() }, uAire = { value: new T.Color() }, uNoche = { value: 0 }, uLamp = { value: 0 }, uT = { value: 0 };
  const pon = (g, m, p, s = true, padre = esc) => { const o = new T.Mesh(g, m); if (p) o.position.set(...p); o.castShadow = s; o.receiveShadow = s && !m.colorWrite === false; padre.add(o); return o; };
  { // reflejos: penumbra verde, dos ventanas claras delante y algo de suelo rojizo
    const s = new T.Scene(), caja = (x, y, z, a, b, c, col, k) => { const m = new T.Mesh(new T.BoxGeometry(a, b, c), new T.MeshBasicMaterial({ color: new T.Color(...col).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); s.add(m); };
    caja(0, 6, 0, 40, 24, 40, [0.12, 0.2, 0.19], 1); caja(-8, 9, -18, 8, 16, 0.3, [1, 0.72, 0.45], 5); caja(5, 9, -18, 8, 16, 0.3, [1, 0.72, 0.45], 5); caja(0, -5, 0, 40, 0.3, 40, [0.3, 0.14, 0.08], 0.7); caja(0, 17, 4, 20, 0.3, 14, [0.5, 0.5, 0.42], 1);
    const p = new T.PMREMGenerator(r); esc.environment = p.fromScene(s, 0.03).texture; p.dispose(); }

  // ---------- luces ----------
  const sol = new T.DirectionalLight(0xffffff, 0), cielo = new T.HemisphereLight(0xffffff, 0x503020, 0), lamp = new T.SpotLight(0xffc27a, 0, 0, 0.62, 0.5, 1.2); esc.add(sol, sol.target, cielo, lamp, lamp.target);
  sol.castShadow = true; sol.shadow.mapSize.set(fino ? 3072 : 1536, fino ? 3072 : 1536); { const c = sol.shadow.camera; c.left = -13; c.right = 13; c.bottom = -7; c.top = 13; c.near = 1; c.far = 80; } sol.shadow.radius = fino ? 3 : 2; sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.03;
  lamp.castShadow = true; lamp.shadow.mapSize.set(fino ? 2048 : 1024, fino ? 2048 : 1024); lamp.shadow.radius = 3.5; lamp.shadow.bias = -0.0008; lamp.shadow.normalBias = 0.03; lamp.shadow.camera.near = 3; lamp.shadow.camera.far = 60;
  // El sol directo de cualquier material pasa además por la ventana calculada
  // `brillo` rebaja el reflejo directo: a contraluz, el barniz del tablero y de la mesa deslumbra
  const conVentana = (m, brillo = 1) => { m.customProgramCacheKey = () => 'ventana' + brillo; const antes = m.onBeforeCompile; m.onBeforeCompile = (s, ren) => { antes?.call(m, s, ren); s.uniforms.uSol = uSol; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMu;').replace('#include <project_vertex>', '#include <project_vertex>\nvMu=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vMu; ${SOL}`).replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color*=porVentana(vMu);')).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nreflectedLight.directSpecular*=${brillo.toFixed(2)};`); }; return m; };

  // ---------- sala pintada: planos de color con el sol calculado ----------
  const plano = (g, p, giro, zocalo) => { const o = pon(g, new T.ShaderMaterial({ uniforms: { uSol, uColor, uAire, uLamp, a: { value: new T.Color(zocalo[0]) }, b: { value: new T.Color(zocalo[1]) }, y0: { value: zocalo[2] } }, vertexShader: 'varying vec3 w; varying vec3 n; void main(){ vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*q; }',
    fragmentShader: `varying vec3 w; varying vec3 n; uniform vec3 uColor,uAire,a,b; uniform float y0,uLamp; ${RUIDO} ${SOL}
      void main(){ vec3 c=mix(a,b,smoothstep(-.06,.06,w.y-y0)); float li=smoothstep(.42,.3,abs(w.y-y0)); c=mix(c,b*1.25,li*step(-13.,y0)); float s=porVentana(w)*max(0.,dot(n,normalize(uSol))); float g=fbm(w.xz*.12+w.y*.09)*.3+.85; float lejos=exp(-distance(w,vec3(-4.,14.,-34.))*.022);
        vec3 l=uAire*(.35+1.1*lejos)*g+uColor*s*1.15+vec3(1.,.55,.22)*uLamp*.5*exp(-distance(w,vec3(0.,2.,2.))*.06); c*=l; c=max(vec3(0.),mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.45))*1.12; gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }), p, false); o.rotation.set(...giro); return o; };
  { const f = new T.Shape(); f.moveTo(-70, SUELO); f.lineTo(60, SUELO); f.lineTo(60, 50); f.lineTo(-70, 50); for (const [x, w] of VENTANAS) { const h = new T.Path(); h.moveTo(x - w, ALF); h.lineTo(x - w, DIN); h.lineTo(x + w, DIN); h.lineTo(x + w, ALF); f.holes.push(h); }
    plano(new T.ExtrudeGeometry(f, { depth: 0.8, bevelEnabled: false }), [0, 0, MURO - 0.8], [0, 0, 0], ['#5a7d70', '#e6d9b8', -1.6]); }
  plano(new T.PlaneGeometry(120, 66), [34, 18, 20], [0, -Math.PI / 2, 0], ['#5a7d70', '#e6d9b8', -1.6]); plano(new T.PlaneGeometry(160, 120), [0, SUELO, 10], [-Math.PI / 2, 0, 0], ['#4a332a', '#4a332a', -99]);
  const marco = new T.ShaderMaterial({ uniforms: { uAire, uColor }, vertexShader: 'varying vec3 n; void main(){ n=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 n; uniform vec3 uAire,uColor; void main(){ gl_FragColor=vec4(vec3(.30,.36,.33)*uAire*(.55+.25*n.y+.2*n.z)+uColor*.10*max(0.,-n.x),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  for (const [x, w] of VENTANAS) { const y = (ALF + DIN) / 2, h = DIN - ALF, b = (a, c, d, p) => pon(new T.BoxGeometry(a, c, d), marco, p, false); b(0.44, h, 0.5, [x, y, MURO]); b(w * 2, 1.1, 0.8, [x, y, MURO]); for (const s of [-1, 1]) { b(0.7, h + 1.4, 1.2, [x + s * (w + 0.1), y, MURO + 0.3]); b(w * 2, 0.4, 0.5, [x, y + s * 9, MURO]); } b(w * 2 + 3, 0.7, 2.6, [x, ALF - 0.3, MURO + 1]); b(w * 2 + 2, 1.3, 1.4, [x, DIN + 0.5, MURO + 0.3]); }

  // ---------- la ciudad ----------
  const ciudad = pon(new T.PlaneGeometry(420, 200), new T.ShaderMaterial({ uniforms: { uNoche, uT, uAlto: { value: 0.2 }, uTarde: { value: 0 }, uX: { value: 0 } }, vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */`varying vec2 p; uniform float uNoche,uT,uAlto,uX,uTarde; ${RUIDO}
      float torre(vec2 q,float an,float s,out vec2 c,out float id){ id=floor(q.x/an); float h=h21(vec2(id,s)); c=vec2(q.x-id*an,q.y); return (10.+26.*h*h+7.*h21(vec2(id,s+4.)))*step(.04,h); }
      void main(){ float y=p.y+34.; float k=smoothstep(-12.,95.,y), n=uNoche;
        vec3 dia=mix(vec3(.98,.66,.26),vec3(.16,.42,.46),pow(k,.8)), tar=mix(vec3(1.,.30,.05),vec3(.26,.10,.24),pow(k,.7)), noc=mix(vec3(.09,.12,.22),vec3(.015,.03,.08),k);
        float t1=uTarde; vec3 c=mix(mix(dia,tar,t1),noc,n); float nu=fbm(p*vec2(.012,.05)+vec2(uT*.003,3.)); c=mix(c,mix(mix(vec3(1.,.82,.55),vec3(1.,.36,.14),t1),vec3(.10,.09,.17),n),smoothstep(.45,.75,nu)*.6*(1.-k*.6));
        vec2 so=vec2(uX,uAlto*330.-10.); float d=length(vec2(p.x-so.x,y-so.y)); c+=(1.-n)*(vec3(1.,.5,.16)*exp(-d*.035)*.9+vec3(1.,.72,.4)*smoothstep(9.,8.2,d)*4.);
        // tres filas de edificios, cada una más cerca y más oscura
        for(int f=0;f<3;f++){ float z=float(f), an=9.+z*7.; vec2 q; float id; float h=torre(p*vec2(1.,1.)+vec2(z*37.,0.),an,z*9.+1.,q,id); h=h*(1.25-z*.12)+4.-z*3.; float en=step(y,h)*step(.12,q.x); 
          float dep=h21(vec2(id,z+7.)); if(dep>.62&&f>0){ vec2 o=vec2(q.x-an*.5,y-h); float w=2.1; en=max(en,step(abs(o.x),w)*step(1.6,o.y)*step(o.y,5.4)); en=max(en,step(abs(o.x),w*(1.-(o.y-5.4)/1.7))*step(5.4,o.y)*step(o.y,7.1)); en=max(en,step(abs(abs(o.x)-w*.75),.18)*step(0.,o.y)*step(o.y,1.7)); }
          vec3 a=mix(mix(vec3(.20,.22,.27),vec3(.20,.065,.12),t1),vec3(.055,.065,.13),n)*mix(1.,.42,z*.5)*(.9+.2*dep); a=mix(a,c,.42*(1.-z*.45)*(1.-n*.6));
          a+=(1.-n)*vec3(1.,.42,.12)*smoothstep(.9,.0,abs(q.x-(so.x>p.x?an-.4:.6)))*.22*(1.-z*.3);
          vec2 v=vec2(q.x/1.7,(h-y)/2.6); vec2 vi=floor(v), vf=fract(v); float vent=step(.3,vf.x)*step(vf.x,.72)*step(.25,vf.y)*step(vf.y,.75)*step(1.,v.y)*step(1.2,q.x)*step(q.x,an-1.); float luz=step(mix(.93,.52,n),h21(vi+id*13.+z*5.)); a=mix(a,mix(a*.72,vec3(1.,.72,.34)*mix(.8,1.15,n)*(.6+.5*h21(vi+id)),luz),vent); c=mix(c,a,en); }
        c=max(vec3(0.),mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.55))*mix(.92,1.1,n); gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }), [0, 34, MURO - 110], false);

  // ---------- mesa y tablero ----------
  const mMesa = conVentana(new T.MeshStandardMaterial({ map: tex.mesa, roughnessMap: tex.mesaR, roughness: 1, envMapIntensity: 0.6 }), 0.2);
  { const g = new T.BoxGeometry(24, 0.7, 13.5), u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) * 2.4 + 0.31, u.getY(k) * 1.2 + 0.2); pon(g, mMesa, [1.2, MESA - 0.35, 0]); }
  const datos = new Uint8Array(8 * 16 * 4), marcas = new T.DataTexture(datos, 8, 16, T.RGBAFormat); marcas.magFilter = marcas.minFilter = T.NearestFilter; marcas.needsUpdate = true;
  const reloj = { value: 0 }, uAmbas = { value: 0 }, mTab = new T.MeshStandardMaterial({ map: tex.tablero, roughnessMap: tex.tableroR, metalnessMap: tex.tableroR, roughness: 1, metalness: 1, envMapIntensity: 0.55 });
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
      }`); };
  conVentana(mTab, 0.12); mTab.customProgramCacheKey = () => 'tablero';
  { const g = new T.PlaneGeometry(9.1, 9.1); g.rotateX(-Math.PI / 2); pon(g, mTab, [0, 0, 0]).castShadow = false; pon(new T.BoxGeometry(9.1, -MESA - 0.02, 9.1), conVentana(new T.MeshStandardMaterial({ map: tex.pieza, color: 0x5a2010, roughness: 0.4 })), [0, MESA / 2 - 0.02, 0]); }

  // ---------- el rival: no se le ve nunca, solo su silla vacía y su sombra ----------
  const rival = new T.Group(); esc.add(rival); const nada = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  { const t = (pf, m, p, e = [1, 1, 1], n = 40) => { const q = new Malla(); torno(q, pf, n); const o = pon(q.geometria(), m, p, true, rival); o.scale.set(...e); return o; }, tubo = (pts, ra, m) => pon(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => V(...p))), 24, ra, 14), m, null, true, rival), bola = (R, m, p, e) => { const o = pon(new T.SphereGeometry(R, 32, 24), m, p, true, rival); o.scale.set(...e); return o; };
    t(new Perfil(0, -10).a(3.1, -10).c(3.3, -7, 3.2, -4, 3.7, 0, 10).c(4.1, 2.6, 4.3, 4, 4.05, 5, 10).c(3.8, 6, 2.2, 6.4, 1.2, 6.9, 10).a(1.0, 7.8).a(0, 7.8), nada, [0, 0, 0], [1, 1, 0.62]);
    bola(1.5, nada, [0, 9.2, 0.35], [0.95, 1.3, 1.12]); t(new Perfil(0, 10).a(2.2, 10).c(2.4, 10.05, 2.4, 10.25, 2.2, 10.25, 6).a(1.65, 10.25).c(1.75, 12.2, 1.3, 12.7, 0, 12.7, 12), nada, [0, 0, 0.35]);
    tubo([[-3.5, 5.1, 0], [-4.9, 2.4, 0.6], [-5, 0.3, 2.2], [-3.2, 0.25, 4.6]], 0.95, nada); tubo([[3.5, 5.1, 0], [5, 2.4, 0.4], [5.3, 0.3, 2], [3.6, 0.25, 4.5]], 0.95, nada); }
  { const m = conVentana(new T.MeshStandardMaterial({ color: 0x2a120a, roughness: 0.35 })), g = new T.Group(); g.position.set(1.2, SUELO, -14.5); g.rotation.y = 0.16; esc.add(g); const a = (p, ra) => { const o = pon(new T.TubeGeometry(new T.CatmullRomCurve3(p.map((x) => V(...x))), 140, ra, 14), m, null, true, g); return o; };
    a([[-3.7, 0, 0.6], [-3.5, 8.4, 0], [-3.5, 14, -0.7], [-2.9, 17.2, -1.2], [0, 18.6, -1.4], [2.9, 17.2, -1.2], [3.5, 14, -0.7], [3.5, 8.4, 0], [3.7, 0, 0.6]], 0.3); a([[-2.1, 8.4, 0], [-2, 13, -0.5], [-1.5, 15.6, -0.9], [0, 16.6, -1.05], [1.5, 15.6, -0.9], [2, 13, -0.5], [2.1, 8.4, 0]], 0.24);
    const as = pon(new T.CylinderGeometry(4, 3.8, 0.7, 48), m, [0, 8.3, 3.2], true, g); as.scale.z = 0.95; a([[-2.7, 8, 5.6], [-3.2, 0, 6.6]], 0.3); a([[2.7, 8, 5.6], [3.2, 0, 6.6]], 0.3); }
  // ---------- piezas ----------
  const G = hazPiezas(calidad), boj = conVentana(new T.MeshStandardMaterial({ map: tex.pieza, color: 0xf3d39c, roughness: 0.42, vertexColors: true, envMapIntensity: 0.9 })), ebano = conVentana(new T.MeshStandardMaterial({ map: tex.pieza, color: 0x1d1413, roughness: 0.3, vertexColors: true, envMapIntensity: 0.9 }));
  const fichas = [], o = {}, q1 = new T.Quaternion(), q2 = new T.Quaternion(), eje = V(0, 0, 0), arriba = V(0, 1, 0), inclina = Object.fromEntries(Object.keys(PIE).map((k) => [k, Math.PI / 2 + Math.asin((PIE[k] - APOYO[k][0]) / APOYO[k][1])]));
  for (let k = 0; k < 32; k++) { const m = pon(G.p, boj); m.userData.id = k; fichas.push(m); }
  let firma = '';
  /** Coloca las 32 piezas en el instante t. `mano` sustituye la posición de la que lleva el visitante; `rinde` 0..1 tumba al rey negro. Dice si algo ha cambiado. */
  function coloca(L, t, mano, rinde = 0, seg = 0) {
    reloj.value = uT.value = seg; const f = t.toFixed(4) + '|' + L.sans.length + (L.sans.at(-1) || '') + rinde.toFixed(3) + (mano ? mano.id + mano.x.toFixed(3) + mano.y.toFixed(3) + mano.z.toFixed(3) : ''); if (f === firma) return false; firma = f;
    for (let k = 0; k < 32; k++) {
      const m = fichas[k], p = L.piezas[k]; pose(L, t, k, o); let base = MESA * suave(0.3, 1, o.cae); if (mano && mano.id === k) { o.x = mano.x; o.y = mano.y; o.z = mano.z; o.cae = 0; base = 0; }
      if (rinde && p.tipo === 'k' && p.color === 'b') { o.cae = rinde ** 1.8; o.giro = 2.5; base = 0; }
      m.geometry = G[o.tipo]; m.material = p.color === 'w' ? boj : ebano; const a = inclina[o.tipo] * o.cae, rb = PIE[o.tipo]; m.position.set(o.x, o.y + base + rb * Math.sin(a) * (o.cae ? 1 : 0), o.z);
      q1.setFromAxisAngle(arriba, (p.color === 'w' ? Math.PI / 2 : -Math.PI / 2) + (o.tipo === 'n' ? (p.color === 'w' ? 0.75 : -0.75) : p.tipo === 'k' || p.tipo === 'b' ? 0 : k * 2.4)); if (a) { eje.set(Math.sin(o.giro), 0, -Math.cos(o.giro)); q2.setFromAxisAngle(eje, a); q1.premultiply(q2); } m.quaternion.copy(q1);
    } return true;
  }

  // ---------- marcas del suelo ----------
  const metas = new Float32Array(512), ahora = new Float32Array(512);
  /** canal: 0 control de las blancas, 1 de las negras, 4 última jugada, 5 destino legal, 6 cursor. */
  const marca = { borra(c) { for (let n = 0; n < 64; n++) metas[(c > 3 ? 256 : 0) + n * 4 + (c & 3)] = 0; }, pon(c, n, v) { metas[(c > 3 ? 256 : 0) + n * 4 + (c & 3)] = v; } };
  function pasaMarcas(dt) { const k = dt > 0.9 ? 1 : 1 - Math.exp(-dt * 11); let c = false; for (let n = 0; n < 512; n++) { const d = metas[n] - ahora[n]; if (d) { ahora[n] = Math.abs(d) < 0.004 ? metas[n] : ahora[n] + d * k; const b = Math.round(ahora[n] * 255); if (b !== datos[n]) { datos[n] = b; c = true; } } } if (c) marcas.needsUpdate = true; }

  /** e: { alto (grados del sol), lado (grados, 0 de frente, negativo a la izquierda), noche 0..1, lampara 0..1, rival:[x,z,inclina,giro] } */
  let firmaLuz = ''; sol.shadow.autoUpdate = lamp.shadow.autoUpdate = false;
  function ambiente(e) {
    const fl = [e.alto, e.lado, e.tarde, e.noche, e.lampara, ...e.rival].map((v) => v.toFixed(3)).join(); if (fl === firmaLuz) return false; firmaLuz = fl;
    const a = e.alto * Math.PI / 180, b = e.lado * Math.PI / 180, d = V(Math.sin(b) * Math.cos(a), Math.sin(a), -Math.cos(b) * Math.cos(a)), n = e.noche, ba = e.tarde; uSol.value.copy(d); sol.position.copy(d).multiplyScalar(40); sol.target.position.set(0, 0, 0);
    sol.color.setRGB(1, mez(0.74, 0.36, ba), mez(0.40, 0.08, ba)); sol.intensity = Math.min(9.5, 2.7 / Math.sin(a)) * (1 - n);   // con el sol alto, menos fuerza: si no, las casillas claras se queman
    uColor.value.copy(sol.color).multiplyScalar(2.4 * (1 - n));
    uAire.value.setRGB(mez(mez(0.27, 0.30, ba), 0.05, n), mez(mez(0.33, 0.17, ba), 0.075, n), mez(mez(0.33, 0.22, ba), 0.13, n)); cielo.color.setRGB(mez(mez(0.55, 0.62, ba), 0.3, n), mez(mez(0.86, 0.5, ba), 0.42, n), mez(mez(1, 0.9, ba), 0.8, n)); cielo.groundColor.setRGB(0.4, 0.2, 0.12); cielo.intensity = mez(mez(0.6, 0.5, ba), 0.2, n); esc.environmentIntensity = mez(mez(0.4, 0.34, ba), 0.08, n);
    lamp.position.set(5.5, 9.5, 10); lamp.target.position.set(-0.3, 0, -1); lamp.intensity = 205 * e.lampara; uLamp.value = e.lampara; uNoche.value = n; ciudad.material.uniforms.uTarde.value = ba; ciudad.material.uniforms.uAlto.value = Math.tan(a); ciudad.material.uniforms.uX.value = Math.tan(b) * 144;
    rival.position.set(e.rival[0], MESA, e.rival[1]); rival.rotation.set(e.rival[2], e.rival[3], 0); return true;
  }
  let escala = 1, W = 1, H = 1, primera = 2; const TOPE = [1.25, 1.75, 2];
  return {
    r, esc, cam, fichas, coloca, ambiente, marca, pasaMarcas, uAmbas,
    mide() { W = lienzo.clientWidth || innerWidth; H = lienzo.clientHeight || innerHeight; r.setPixelRatio(Math.min(devicePixelRatio || 1, TOPE[calidad]) * escala); r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); },
    get W() { return W; }, get H() { return H; }, get escala() { return escala; }, set escala(x) { escala = x; this.mide(); }, get carga() { return { ...r.info.render }; },
    /** Solo se rehacen las sombras de la luz que está encendida. */
    pinta(sombras) { if (sombras || primera) { r.shadowMap.needsUpdate = true; sol.shadow.needsUpdate = primera > 0 || sol.intensity > 0.01; lamp.shadow.needsUpdate = primera > 0 || lamp.intensity > 0.01; if (primera) primera--; } r.render(esc, cam); },
  };
}
