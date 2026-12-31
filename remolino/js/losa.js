// La losa: mármol con la pintura encima, en relieve de verdad. La malla sube con la altura (cada ojo la ve desde su sitio) y el sombreador
// calcula brillo, sombra y huecos con la posición de la lámpara y de quien mira. Coordenadas propias: x a la derecha, y hacia arriba, z hacia ti; metros.
import * as THREE from 'three';
import { W, H, MM } from './pasta-medidas.js';
export const ANCHO = W * MM / 1000, FONDO = H * MM / 1000;
const VS = `
uniform sampler2D tAlto;uniform vec3 uOjoMundo;varying vec2 vU;varying vec3 vP;
void main(){vU=uv;vec3 p=position;p.y+=textureLod(tAlto,uv,0.).r*.001;vP=p;gl_Position=projectionMatrix*(viewMatrix*(modelMatrix*vec4(p,1.)));}`;
const FS = `
precision highp float;
uniform sampler2D tColor,tAlto;uniform vec3 uLuz;uniform mat4 uInv,uCuerpo;uniform vec4 uA[2],uB[2];uniform float uSombra;
varying vec2 vU;varying vec3 vP;
const vec2 T=vec2(${W}.,${H}.);const float MM=${MM.toFixed(5)};
float h(vec2 u){return texture2D(tAlto,u).r;}
/* lo que refleja el óleo: la pantalla de la lámpara, una ventana fría a la izquierda y la penumbra */
vec3 cuarto(vec3 p,vec3 r,float suave){vec3 l=normalize(uLuz-p);float d=dot(r,l);
  vec3 c=vec3(1.,.80,.55)*(9.*smoothstep(.985-suave*.05,.995,d)+1.1*pow(max(d,0.),18.));
  p=(uCuerpo*vec4(p,1.)).xyz;r=mat3(uCuerpo)*r; /* la ventana no se mueve con la losa */
  float t=(-1.7-p.x)/min(r.x,-.001);vec3 q=p+r*t;vec2 v=abs(q.yz-vec2(1.05,-.35))-vec2(.55,.45);
  c+=vec3(.42,.60,.95)*(1.-smoothstep(-.06-suave*.3,.06+suave*.3,max(v.x,v.y)))*step(r.x,-.001)*step(.03,abs(q.z+.35))*1.0;
  return c+mix(vec3(.05,.035,.03),vec3(.02,.022,.03),r.y);}
void main(){vec2 e=1./T;float a=h(vU);
  vec2 g=vec2(h(vU+vec2(e.x,0.))-h(vU-vec2(e.x,0.)),h(vU+vec2(0.,e.y))-h(vU-vec2(0.,e.y)))/(2.*MM);
  vec3 n=normalize(vec3(-g.x,1.,g.y));
  vec3 ojo=(uInv*vec4(cameraPosition,1.)).xyz,v=normalize(ojo-vP),L=uLuz-vP;float D=length(L);vec3 l=L/D;
  float gordo=smoothstep(.02,.35,a);
  /* sombra que se echa la propia pintura */
  float som=1.;if(uSombra>.5){vec2 d=vec2(l.x,-l.z);float k=l.y/max(length(d),.05);d=normalize(d+1e-5)*e;float s=0.;for(int i=1;i<7;i++){float r=float(i*i)*.45+.8;s=max(s,(h(vU+d*r)-a)-r*MM*k);}som=1.-.72*smoothstep(0.,1.1,s);}
  float m=(h(vU+vec2(9.,3.)*e)+h(vU+vec2(-9.,-3.)*e)+h(vU+vec2(3.,-9.)*e)+h(vU+vec2(-3.,9.)*e))*.25,hueco=clamp(1.-(m-a)*.13,.45,1.1);
  /* sombra de lo que llevas en las manos: el punto más cercano del utensilio al rayo hacia la lámpara */
  for(int i=0;i<2;i++){if(uA[i].w<=0.)continue;vec3 u=uB[i].xyz-uA[i].xyz,w=uA[i].xyz-vP;float uu=dot(u,u),ul=dot(u,l),wu=dot(w,u),wl=dot(w,l),s=clamp((ul*wl-wu)/max(uu-ul*ul,1e-6),0.,1.);vec3 q=w+u*s;float t=max(dot(q,l),0.),x=length(q-l*t),R=mix(uA[i].w,uB[i].w,s);som*=1.-.75*(1.-smoothstep(R*.6,R+.006+t*.16,x))*smoothstep(0.,.004,t)/(1.+t*3.);}
  vec3 c=texture2D(tColor,vU).rgb;
  float dif=max(dot(n,l),0.)/(D*D)*.36;
  vec3 luz=vec3(1.,.86,.68)*dif*som*1.55+(vec3(.13,.15,.21)+vec3(.10,.07,.04)*(1.-n.y))*hueco+vec3(.10,.13,.20)*max(dot(n,normalize(vec3(-.8,.5,-.15))),0.)*hueco;
  vec3 r=reflect(-v,n);float F=.035+.965*pow(1.-max(dot(n,v),0.),5.);
  vec3 o=c*luz+cuarto(vP,r,mix(.9,.35,gordo))*F*mix(.45,1.,gordo)*hueco*mix(.35,1.,som);
  /* un segundo brillo, ancho: el de la capa que aún está fresca */
  o+=vec3(1.,.85,.65)*pow(max(dot(n,normalize(l+v)),0.),60.)*.10*gordo*som;
  o=mix(o,1.-.3*exp(-(o-.7)/.3),step(.7,o)); /* lo más claro se dobla en vez de quemarse */
  gl_FragColor=vec4(o,1.);
  #include <colorspace_fragment>
}`;
export class Losa {
  constructor(renderer, sombra = true) {
    this.r = renderer; this.alto = new Float32Array(W * H); const T = (d, f, t, i) => { const x = new THREE.DataTexture(d, W, H, f, t); x.magFilter = x.minFilter = THREE.LinearFilter; if (i) x.internalFormat = i; x.needsUpdate = true; return x; };
    this.tC = T(new Uint8Array(W * H * 4).fill(150), THREE.RGBAFormat, THREE.UnsignedByteType); this.tC.colorSpace = THREE.SRGBColorSpace; this.tA = T(this.alto, THREE.RedFormat, THREE.FloatType, 'R16F'); renderer.initTexture(this.tC); renderer.initTexture(this.tA);
    this.u = { tColor: { value: this.tC }, tAlto: { value: this.tA }, uLuz: { value: new THREE.Vector3(-0.28, 0.62, -0.2) }, uInv: { value: new THREE.Matrix4() }, uCuerpo: { value: new THREE.Matrix4() }, uA: { value: [0, 1].map(() => new THREE.Vector4()) }, uB: { value: [0, 1].map(() => new THREE.Vector4()) }, uSombra: { value: sombra ? 1 : 0 } };
    const g = new THREE.PlaneGeometry(ANCHO, FONDO, 256, 192).rotateX(-Math.PI / 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); // la fila 0 de la pintura es el fondo de la losa
    this.malla = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS })); this.malla.frustumCulled = false;
    this.grupo = new THREE.Group(); this.cuerpo = new THREE.Group(); this.fuera = false; this.giro = 0; this.grupo.add(this.cuerpo); this.cuerpo.add(this.malla); // el cuerpo es lo que se levanta; el grupo, la mesa
    const canto = new THREE.Mesh(new THREE.BoxGeometry(ANCHO + 0.004, 0.024, FONDO + 0.004).translate(0, -0.0125, 0), new THREE.MeshStandardMaterial({ color: 0x4a4c50, roughness: 0.35 })); this.cuerpo.add(canto);
  }
  /** Sube solo los trozos que han cambiado, sin pasar por three: con él habría que subir la losa entera. */
  pon(L) {
    const gl = this.r.getContext(), st = this.r.state, P = (t) => this.r.properties.get(t).__webglTexture;
    for (const [k, v] of [[gl.UNPACK_FLIP_Y_WEBGL, false], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [gl.UNPACK_ALIGNMENT, 4], [gl.UNPACK_ROW_LENGTH, 0], [gl.UNPACK_SKIP_PIXELS, 0], [gl.UNPACK_SKIP_ROWS, 0]]) gl.pixelStorei(k, v);
    for (const { x, y, w, h, rgb, alto } of L) {
      st.activeTexture(gl.TEXTURE0); st.bindTexture(gl.TEXTURE_2D, P(this.tC)); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rgb);
      st.bindTexture(gl.TEXTURE_2D, P(this.tA)); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RED, gl.FLOAT, alto); for (let j = 0; j < h; j++) this.alto.set(alto.subarray(j * w, j * w + w), (y + j) * W + x);
    }
  }
  /** Altura de la pintura (mm) en un punto de la losa, en sus coordenadas. */
  altura(x, z) { const [i, j] = this.punto(x, z); return i < 0 || j < 0 || i >= W || j >= H ? 0 : this.alto[(j | 0) * W + (i | 0)]; }
  /** De la mesa a la pintura, que puede estar girada, y al revés. `giro` va en radianes; quien la gira es main.js. */
  punto(x, z) { const c = Math.cos(this.giro), s = Math.sin(this.giro); return [((x * c - z * s) / ANCHO + 0.5) * W, ((x * s + z * c) / FONDO + 0.5) * H]; }
  sitio(i, j) { const c = Math.cos(this.giro), s = Math.sin(this.giro), x = (i / W - 0.5) * ANCHO, z = (j / H - 0.5) * FONDO; return [x * c + z * s, z * c - x * s]; }
  dentro(x, z, m = 0) { const c = Math.cos(this.giro), s = Math.sin(this.giro); return !this.fuera && Math.abs(x * c - z * s) < ANCHO / 2 - m && Math.abs(x * s + z * c) < FONDO / 2 - m; }
}
