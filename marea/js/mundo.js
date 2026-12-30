// El planeta de arcilla, el agua de resina, el cielo, la Luna y el Sol.
// Todo comparte los mismos uniforms (U): así la isla, el agua y el planeta crecen y giran a la vez.
import * as T from 'three';
import { R, PI, SOL_F, AMP, LON, SUELO_GLSL } from './cuentas.js';
const v2 = (x = 0, y = 0) => new T.Vector2(x, y), v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), col = c => new T.Color(c);

export const U = {
  uTh: { value: PI },            // giro de la Tierra: ángulo del puerto
  uLu: { value: PI / 2 },        // ángulo de la Luna
  uFl: { value: 1 }, uFs: { value: 0 }, // cuánta Luna y cuánto Sol hay en la marea
  uKt: { value: 1 }, uKr: { value: 1 }, // cuánto se agrandan las cosas a lo ancho y a lo alto: de lejos no se vería nada
  uTierra: { value: 0 },         // continentes: 0 de cerca (solo mar), 1 de lejos
  uE: { value: 1 }, uC: { value: v3() }, // tamaño y sitio del planeta entero
  uT: { value: 0 }, uOlas: { value: 1 }, uMojado: { value: 0 }, uNoche: { value: 0 }, uAgua: { value: 1 },
  uPolo: { value: null }, uDia: { value: 1 },
};
const ESP = 200; // tramos de cada muelle
const COMUN = `
uniform float uTh,uLu,uFl,uFs,uKt,uKr,uTierra,uE,uT,uOlas,uMojado,uNoche,uAgua,uDia;uniform vec3 uC;uniform sampler2D uPolo;
#define RR ${R.toFixed(1)}
vec3 arriba(){return vec3(cos(uTh),sin(uTh),0.);}
vec3 lado(){return vec3(sin(uTh),-cos(uTh),0.);}
// de isla plana a planeta redondo
vec3 radial(vec2 p){float a=p.x*uKt/RR,b=p.y*uKt/RR;return cos(b)*(cos(a)*arriba()+sin(a)*lado())+vec3(0.,0.,sin(b));}
vec3 dobla(vec3 p){float y=p.y>1.2?1.2+(p.y-1.2)*mix(1.,.62,(uKr-1.)/3.4):p.y;return radial(p.xz)*(RR+y*uKr);} // de lejos, las casas crecen menos que el suelo
vec3 doblaN(vec3 p,vec3 n){float a=p.x*uKt/RR,b=p.z*uKt/RR;vec3 h=cos(a)*arriba()+sin(a)*lado();
  vec3 ta=cos(a)*lado()-sin(a)*arriba(),tb=vec3(0.,0.,cos(b))-sin(b)*h,d=cos(b)*h+vec3(0.,0.,sin(b));
  n/=vec3(uKt,uKr,uKt);return normalize(n.x*ta+n.y*d+n.z*tb);}
float bulto(float c){return (3.*c*c-1.)*.5;}
float marea(vec3 d){return ${AMP}*(uFl*bulto(d.x*cos(uLu)+d.y*sin(uLu))+uFs*${SOL_F}*bulto(d.x));}
vec3 polo(vec3 d){float r=acos(clamp(d.z,-1.,1.))/${(PI / 2).toFixed(5)},l=max(length(d.xy),1e-4),g=${LON.toFixed(5)}-uTh;vec2 e=d.xy/l*r,c=vec2(cos(g),sin(g));
  e=vec2(e.x*c.x-e.y*c.y,e.x*c.y+e.y*c.x)/1.2;return r>1.19?vec3(0.):texture2D(uPolo,e*.5+.5).rgb;}
float altura(float m){return mix(-1.5*uKr,mix(-3.2,-2.65,smoothstep(.05,.6,m)),uTierra);} // en unidades del planeta, ya agrandado
`;
// Lo que está sobre la isla se modela en plano y aquí se dobla sobre el planeta. Las luces por debajo del horizonte se apagan.
export function dobla(mat, { suelo = false, luz = false } = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = COMUN + 'varying vec3 vP;varying vec3 vR;\n' + s.vertexShader
      .replace('#include <defaultnormal_vertex>', `vec3 pp=(modelMatrix*vec4(position,1.)).xyz;vec3 nn=mat3(modelMatrix)*objectNormal;
        vec3 transformedNormal=(viewMatrix*vec4(doblaN(pp,nn),0.)).xyz;`)
      .replace('#include <project_vertex>', `vec4 plano=modelMatrix*vec4(transformed,1.);vP=plano.xyz;vec3 enMundo=dobla(plano.xyz)*uE+uC;vR=(viewMatrix*vec4(radial(plano.xz),0.)).xyz;
        vec4 mvPosition=viewMatrix*vec4(enMundo,1.);gl_Position=projectionMatrix*mvPosition;`)
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition=vec4(enMundo,1.);');
    s.fragmentShader = COMUN + SUELO_GLSL + 'varying vec3 vP;varying vec3 vR;\n' + s.fragmentShader
      .replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );directLight.color*=smoothstep(-.06,.16,dot(normalize(vR),directLight.direction));'));
    if (suelo) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `{
      float ru=sin(vP.x*19.+sin(vP.z*13.)*2.)*sin(vP.z*23.+sin(vP.x*11.)*2.),y=vP.y+ru*.012;
      vec3 arena=mix(vec3(.93,.78,.52),vec3(.86,.68,.42),.5+.5*sin(vP.x*5.+vP.z*2.+sin(vP.z*3.)));
      float moja=(1.-smoothstep(uMojado+.02,uMojado+.12,y))*(1.-uTierra);arena*=mix(vec3(1.),vec3(.62,.56,.5),moja);
      arena*=1.+.07*sin(y*62.+sin(vP.x*3.1+vP.z*2.3)*2.6)*(1.-smoothstep(.25,.7,y))*(1.-uTierra); // rizos que deja el agua
      float alga=smoothstep(.035,.0,abs(y-.735-.02*sin(vP.x*4.+vP.z*3.)))*smoothstep(-.15,.45,sin(vP.x*17.+vP.z*9.)*sin(vP.z*21.-vP.x*8.)+.25);arena=mix(arena,vec3(.34,.33,.20),alga*.75*(1.-uTierra)); // la raya de algas de la última pleamar
      arena=mix(arena,mix(vec3(.30,.42,.36),vec3(.20,.50,.60),uTierra),smoothstep(-.35,-1.,y));
      vec3 hierba=mix(vec3(.38,.58,.26),vec3(.50,.68,.30),.5+.5*ru);
      vec3 roca=vec3(.62,.52,.42)*(.95+.06*sin(vP.y*14.+ru*2.));
      float pla=normalize(cross(dFdx(vP),dFdy(vP))).y;pla=abs(pla);
      vec3 c=mix(arena,hierba,smoothstep(1.06,1.14,y+.03*sin(vP.x*9.)));c=mix(c,roca*mix(1.,.7,moja),smoothstep(.62,.45,pla));
      diffuseColor.rgb=c;}`);
    if (luz) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=uNoche;');
  };
  mat.customProgramCacheKey = () => `dobla${suelo}${luz}`; return mat;
}
export const sombraDe = () => { const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = COMUN + s.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition=viewMatrix*vec4(dobla((modelMatrix*vec4(transformed,1.)).xyz)*uE+uC,1.);gl_Position=projectionMatrix*mvPosition;'); }; return m; };

export class Mundo {
  constructor({ polo, luna, relieve }) {
    U.uPolo.value = polo; const s = this.s = new T.Scene();
    // luces: el Sol, el reflejo de la Luna y la luz del cielo
    this.sol = new T.DirectionalLight('#fff0d6', 3); this.sol.castShadow = true; this.sol.shadow.mapSize.set(1024, 1024); this.sol.shadow.bias = -.0012; this.sol.shadow.normalBias = .03; this.sol.shadow.radius = 3; Object.assign(this.sol.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 1, far: 60 });
    this.lunar = new T.DirectionalLight('#a9c1ff', 0); this.cielo = new T.HemisphereLight('#cfe6ff', '#7d6a55', 1.1); s.add(this.sol, this.sol.target, this.lunar, this.lunar.target, this.cielo);

    // el planeta
    const bola = (a, b) => new T.SphereGeometry(1, a, b, 0, PI * 2, 0, 2).rotateX(PI / 2), g = bola(200, 116), arc = new T.MeshStandardMaterial({ roughness: .95 });
    arc.onBeforeCompile = m => { Object.assign(m.uniforms, U);
      m.vertexShader = COMUN + 'varying vec3 vD;\n' + m.vertexShader.replace('#include <begin_vertex>', 'vD=normalize(position);vec3 transformed=vD*(RR+altura(polo(vD).r))*uE+uC;');
      m.fragmentShader = COMUN + 'varying vec3 vD;\n' + m.fragmentShader
        .replace('#include <color_fragment>', `{vec3 d=normalize(vD),q=polo(d);float h=altura(q.r),n=sin(d.x*61.+sin(d.y*47.)*2.)*sin(d.y*53.+sin(d.x*39.)*2.);
          vec3 c=mix(vec3(.90,.72,.43),vec3(.42,.62,.27),smoothstep(.25,.62,q.g+n*.07));c=mix(c,c*vec3(.80,.72,.66),smoothstep(.8,1.,q.r+n*.03)*.5);
          c=mix(vec3(.96,.86,.62),c,smoothstep(.30,.62,q.r+n*.03));c=mix(vec3(.10,.34,.50),c,smoothstep(.10,.26,q.r));c=mix(c,vec3(.95,.97,1.),smoothstep(.25,.5,q.b));diffuseColor.rgb=c;}`)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
          { vec3 D=normalize(vD),tx=normalize(cross(vec3(0.,1.,.01),D)),ty=cross(D,tx);float e=.012,a=altura(polo(D).r),hx=altura(polo(normalize(D+tx*e)).r)-a,hy=altura(polo(normalize(D+ty*e)).r)-a;
            normal=normalize((viewMatrix*vec4(normalize(D-(tx*hx+ty*hy)*2.6/(RR*e)),0.)).xyz); }`); };
    this.planeta = new T.Mesh(g, arc); this.planeta.frustumCulled = false; s.add(this.planeta);

    // el agua
    const mar = new T.ShaderMaterial({ transparent: true, uniforms: { ...U, uSol: { value: v3(-1, 0, 0) }, uCam: { value: v3() } },
      vertexShader: COMUN + `varying vec3 vD,vW;void main(){vD=normalize(position);float n=marea(vD);n+=uOlas*.018*sin(dot(vD,vec3(90.,70.,60.))+uT*1.4);
        vec3 p=vD*(RR+uKr*n)*uE+uC;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: COMUN + SUELO_GLSL + `varying vec3 vD,vW;uniform vec3 uSol,uCam;
        float az(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*37.);}float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(az(i),az(i+vec2(1.,0.)),f.x),mix(az(i+vec2(0.,1.)),az(i+vec2(1.,1.)),f.x),f.y);}
        float ol(vec2 p){float t=uT;p+=80.;return ru(p*vec2(1.1,1.9)+vec2(t*.5,-t*.3))+.5*ru(p*vec2(2.6,4.1)-vec2(t*.7,t*.4))+.22*ru(p*vec2(6.,9.)+vec2(t*.9,t*1.2));}
        void main(){vec3 D=normalize(vD),up=arriba(),la=lado();float n=marea(D);
          vec2 p=vec2(atan(dot(D,la),dot(D,up)),asin(clamp(D.z,-1.,1.)))*RR/uKt;bool isla=abs(p.x)<8.&&abs(p.y)<8.;vec2 vis=(vW.xy-uC.xy)/(uE*17.2);float r2=dot(vis,vis),tie=smoothstep(.1,.3,polo(vec3(vis,sqrt(max(0.,1.-r2)))).r)*smoothstep(1.,.94,r2)*uTierra; // la tierra que se ve debajo, no la de esta misma vertical
          float hi=isla?suelo(p):-9.,h=max(hi,mix(-1.5,-1.9,uTierra)),f=n-h;
          vec3 tx=normalize(la*cos(p.x*uKt/RR)-up*sin(p.x*uKt/RR)),ty=normalize(cross(D,tx));float e=.05,o=ol(p);
          vec3 N=normalize(D-uOlas*.085*(tx*(ol(p+vec2(e,0.))-o)-ty*(ol(p+vec2(0.,e))-o))/e);
          vec3 V=normalize(uCam-vW),L=normalize(uSol);float dia=smoothstep(-.12,.25,dot(D,L)),fr=pow(1.-max(dot(N,V),0.),3.);
          vec3 honda=mix(vec3(.02,.22,.42),vec3(.03,.30,.55),uTierra),clara=vec3(.16,.68,.72);
          vec3 c=mix(clara,honda,1.-exp(-max(f,0.)*mix(1.5,1.25,uTierra)));
          c*=mix(mix(vec3(.10,.15,.30),vec3(.42,.46,.62),uTierra),vec3(1.05),dia);
          vec3 cie=mix(mix(vec3(.10,.15,.33),vec3(.26,.50,.80),uTierra),vec3(.72,.88,.98),dia);c=mix(c,cie,mix(fr*.62,smoothstep(.62,.0,dot(N,V))*.8,uTierra));
          float br=pow(max(dot(N,normalize(L+V)),0.),mix(150.,26.,uTierra));c+=vec3(1.,.9,.72)*br*dia*mix(.45,.28,uTierra);
          float es=isla?(1.-smoothstep(.0,.055+.03*sin(p.x*3.+p.y*5.+uT*1.7),f)):0.;c=mix(c,vec3(.95,.98,1.)*mix(.42,1.,dia),es*mix(.85,.55,uTierra));
          float a=mix(.52,.93,1.-exp(-max(f,0.)*1.5));a=mix(a,mix(.80,.34,tie)*(isla?1.-exp(-max(f,0.)*2.5):1.),uTierra);a=max(a,fr*.85);a=max(a,es*.9);
          gl_FragColor=vec4(c,a*uAgua);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    this.agua = new T.Mesh(bola(224, 110), mar); this.agua.frustumCulled = false; this.agua.renderOrder = 5; s.add(this.agua); this.mar = mar;

    // el fondo: cielo de cerca y espacio de lejos
    const F = this.fondo = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uAlto: { value: 0 }, uRho: { value: 0 }, uPx: { value: v2(390, 700) }, uCen: { value: v2() }, uLejos: { value: 0 }, uSolPx: { value: v2() }, uR: { value: 100 } },
      vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: `varying vec2 vU;uniform float uAlto,uRho,uLejos,uR;uniform vec2 uPx,uCen,uSolPx;
        float az(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
        float estrella(vec2 p,float k){p/=k;vec2 c=floor(p),f=fract(p)-.5;float a=az(c);vec2 o=(vec2(az(c+3.1),az(c+7.7))-.5)*.7;return a>.72?smoothstep(.03+.045*az(c+1.3),.0,length(f-o))*(.35+.65*az(c+5.)):0.;}
        void main(){vec2 q=vU*uPx-uCen;float y=clamp(q.y/(uPx.y*.62),0.,1.);
          vec3 dia=mix(vec3(.80,.92,.95),vec3(.25,.60,.85),pow(y,.7)),oca=mix(mix(vec3(1.,.60,.36),vec3(.88,.45,.47),smoothstep(0.,.35,y)),vec3(.20,.22,.46),smoothstep(.2,1.,y)),noc=mix(vec3(.12,.17,.36),vec3(.025,.04,.12),pow(y,.6));
          float d=smoothstep(.02,.45,uAlto),n=smoothstep(.02,-.30,uAlto);vec3 c=mix(mix(oca,dia,d),noc,n);
          float ds=length(q-uSolPx)/uPx.y;c+=vec3(1.,.72,.42)*exp(-ds*7.)*.5*(1.-n);
          c=mix(c,mix(vec3(.035,.045,.10),vec3(.015,.018,.05),smoothstep(.1,.9,length(q)/uPx.y)),uLejos);
          float at=length(q)/uR;c+=vec3(.10,.16,.34)*uLejos*.9*exp(-at*.75);
          float s=sin(uRho),k=cos(uRho);vec2 e=vec2(q.x*k-q.y*s,q.x*s+q.y*k);float es=estrella(e,34.)+estrella(e+91.,57.);c+=vec3(.85,.9,1.)*es*max(n*smoothstep(0.,.25,y),uLejos*.8);
          c+=(az(gl_FragCoord.xy)-.5)/255.;gl_FragColor=vec4(pow(max(c,0.),vec3(2.2)),1.);
          #include <colorspace_fragment>
        }` })); F.frustumCulled = false; F.renderOrder = -10; s.add(F);

    // la Luna, con su fase puesta a mano; y el Sol
    this.lunaM = new T.ShaderMaterial({ transparent: true, uniforms: { uM: { value: luna }, uB: { value: relieve }, uL: { value: v3(-1, 0, 0) }, uV: { value: 1 }, uCara: { value: 0 }, uMin: { value: .1 } },
      vertexShader: 'varying vec2 vU;varying vec3 vN;void main(){vU=uv;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 vU;varying vec3 vN;uniform sampler2D uM,uB;uniform vec3 uL;uniform float uV,uMin;void main(){vec3 c=texture2D(uM,vU).rgb;c=pow(c,vec3(.8))*vec3(1.12,1.08,.98);float b=texture2D(uB,vU).r-texture2D(uB,vU-.004*vec2(sign(uL.x),0.)).r;
        float l=smoothstep(-.05,.35,dot(normalize(vN),normalize(uL)))*(1.+b*1.5);gl_FragColor=vec4(c*(uMin+l*1.25),uV);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.luna = new T.Mesh(new T.SphereGeometry(1, 48, 32), this.lunaM); this.luna.frustumCulled = false; this.luna.renderOrder = -5; s.add(this.luna);
    this.astro = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uV: { value: 1 }, uT: U.uT, uBorde: { value: .02 } },
      vertexShader: 'varying vec2 vU;void main(){vU=uv*2.-1.;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);float e=length(modelMatrix[0].xyz);gl_Position=projectionMatrix*(c+vec4(position.xy*e*1.8,0.,0.));}',
      fragmentShader: `varying vec2 vU;uniform float uV,uT,uBorde;void main(){vec2 p=vU*1.8;float r=length(p),d=smoothstep(1.+uBorde,1.-uBorde,r),h=exp(-max(r-1.,0.)*5.5)*(1.-smoothstep(1.2,1.8,r));
        float g=sin(p.x*17.+sin(p.y*13.+uT*.3)*2.)*sin(p.y*19.+sin(p.x*11.-uT*.2)*2.);vec3 c=mix(vec3(1.,.62,.18),vec3(1.,.93,.62),sqrt(max(0.,1.-r*r))*.9+.1)+g*.025;
        gl_FragColor=vec4(pow(mix(vec3(1.,.66,.26),c,d),vec3(2.2)),max(d,h*.5)*uV);
        #include <colorspace_fragment>
      }` })); this.astro.frustumCulled = false; this.astro.renderOrder = -6; s.add(this.astro);

    // las tres cosas de «por qué hay dos»: dos gotas y dos muelles
    this.gotas = [0, 1].map(() => { const m = new T.Mesh(new T.SphereGeometry(1, 40, 28), new T.MeshPhysicalMaterial({ color: '#2b9fc4', roughness: .12, transparent: true, opacity: .86, emissive: '#0b4668', emissiveIntensity: .55, clearcoat: 1 })); m.visible = false; m.renderOrder = 6; s.add(m); return m; });
    const mm = new T.MeshStandardMaterial({ color: '#f1ead8', roughness: .4, emissive: '#4a4a55', emissiveIntensity: .5 });
    this.muelles = [0, 1].map(() => { const g = new T.BufferGeometry(), I = []; for (let i = 0; i < ESP; i++) for (let j = 0; j < 7; j++) { const n = i * 7 + j, k = i * 7 + (j + 1) % 7; I.push(n, n + 7, k, k, n + 7, k + 7); } g.setIndex(I); for (const n of ['position', 'normal']) g.setAttribute(n, new T.BufferAttribute(new Float32Array((ESP + 1) * 21), 3)); const m = new T.Mesh(g, mm); m.visible = false; m.frustumCulled = false; s.add(m); return m; });
  }
  // Un muelle de largo l y ancho r, sobre el eje y. Se recalcula: estirando la malla, el alambre se aplastaría
  muelle(m, l, r, g = .28) { const P = m.geometry.attributes.position, N = m.geometry.attributes.normal, V = 6; for (let i = 0; i <= ESP; i++) { const t = i / ESP, a = t * PI * 2 * V, q = r * Math.min(1, Math.min(t, 1 - t) / .07), c = Math.cos(a), s = Math.sin(a), pend = Math.atan2(l, PI * 2 * V * r), cp = Math.cos(pend), sp = Math.sin(pend); for (let j = 0; j < 7; j++) { const b = j / 7 * PI * 2, u = Math.cos(b), w = Math.sin(b), x = c * u + s * sp * w, y = cp * w, z = s * u - c * sp * w, n = i * 7 + j; N.setXYZ(n, x, y, z); P.setXYZ(n, c * q + x * g, t * l + y * g, s * q + z * g); } } P.needsUpdate = N.needsUpdate = true; }
}
