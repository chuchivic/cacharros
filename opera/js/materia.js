// Maderas y tapete. Las texturas se pintan una sola vez en la tarjeta gráfica al empezar.
import { ShaderMaterial, PlaneGeometry, Mesh, Scene, OrthographicCamera, WebGLRenderTarget, SRGBColorSpace, NoColorSpace, LinearMipmapLinearFilter, LinearFilter, MirroredRepeatWrapping, RepeatWrapping, NoBlending, CanvasTexture, Vector2 } from '../lib/three.min.js';

export const RUIDO = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int k=0;k<5;k++){ s+=a*vn(p); p=p*2.03+17.1; a*=.5; } return s; }`;

// Veta: x corre a lo largo de la fibra. Devuelve (anillo, fibra, poro)
const VETA = /* glsl */`
vec3 veta(vec2 p, float esc){
  float o=fbm(vec2(p.x*.35,p.y*1.3)*esc);
  float r=p.y*3.2*esc+o*5.5+vn(vec2(p.x*.8,p.y*3.)*esc)*.5;
  float a=.5+.5*sin(r*6.2831*.55); a=pow(a,1.6);
  float f=fbm(vec2(p.x*2.2,p.y*70.)*esc);
  float q=smoothstep(.71,.9,vn(vec2(p.x*7.,p.y*150.)*esc))*smoothstep(.25,.75,vn(vec2(p.x*1.4,p.y*9.)*esc));
  return vec3(a,f,q);
}`;

const TABLERO = /* glsl */`
uniform int uPase; uniform sampler2D uLetras; varying vec2 vUv;
${RUIDO}${VETA}
void main(){
  vec2 p=(vUv-.5)*9.1; p.y=-p.y;                       // y hacia las blancas
  vec2 q=p+4.; vec2 c=floor(q), f=fract(q); vec3 col; float ru=.4, me=0.;
  float borde=max(abs(p.x),abs(p.y));
  if(borde<4.){
    float osc=mod(c.x+c.y,2.), s=h21(c+3.7);
    vec2 g=f*(s>.5?1.:-1.)+vec2(s*31.,s*57.);
    vec3 v=veta(g.yx,1.);
    vec3 cla=mix(vec3(.66,.50,.29),vec3(.84,.69,.45),v.x*.5+v.y*.5)*(.9+.2*s);
    vec3 no=mix(vec3(.105,.018,.012),vec3(.27,.062,.034),v.x*.6+v.y*.45)*(.82+.36*s);
    col=mix(cla,no,osc); col*=1.-v.z*mix(.28,.5,osc);
    vec2 e=min(f,1.-f); float j=min(e.x,e.y); col*=mix(.28,1.,smoothstep(.002,.013,j));
    ru=mix(.36,.3,osc)+v.y*.14+v.z*.2;
  } else {
    vec2 g=abs(p.x)>abs(p.y)?p.yx:p; float s=abs(p.x)>abs(p.y)?sign(p.x)*3.+11.:sign(p.y)*3.+29.;
    vec3 v=veta(g*vec2(.8,1.)+s,.9);
    col=mix(vec3(.018,.010,.009),vec3(.055,.030,.024),v.x*.55+v.y*.5)*(1.-v.z*.5); ru=.27+v.y*.12;
    float ing=abs(abs(p.x)-abs(p.y)); col*=mix(.35,1.,smoothstep(.0,.012,ing));
    float l=smoothstep(.014,.009,abs(borde-4.075)), fi=smoothstep(.012,.0,abs(borde-4.));
    float le=texture2D(uLetras,vUv).r; float lat=max(l,le*.92);
    vec3 br=vec3(.80,.56,.25)*(.72+.4*fbm(p*9.)); col=mix(col,br,lat); me=lat; ru=mix(ru,.32+.25*fbm(p*14.),lat);
    col*=1.-fi*.85; col*=mix(.4,1.,smoothstep(0.,.03,4.55-borde));
  }
  // Uso: manchas suaves de tantas manos
  float u=fbm(p*1.1+9.); col*=.88+.24*u; ru+=(.5-u)*.16;
  gl_FragColor=uPase==0?vec4(col,1.):vec4(1.,clamp(ru,.12,1.),me,1.);
}`;
const PIEZA = /* glsl */`
varying vec2 vUv; ${RUIDO}${VETA}
void main(){ vec3 v=veta(vUv*vec2(2.,2.6)+5.,1.5); float a=.74+.2*v.x+.22*v.y-.3*v.z; gl_FragColor=vec4(a*vec3(1.,.965+.035*v.x,.92+.08*v.x),1.); }`;
const HUMO = /* glsl */`
varying vec2 vUv; ${RUIDO}
float t(vec2 p,float n){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); 
  #define H(a) h21(mod(i+a,n)+n*7.)
  return mix(mix(H(vec2(0)),H(vec2(1,0)),f.x),mix(H(vec2(0,1)),H(vec2(1,1)),f.x),f.y); }
float ft(vec2 p,float n){ float s=0.,a=.5; for(int k=0;k<5;k++){ s+=a*t(p*n,n); n*=2.; a*=.5; } return s; }
void main(){ vec2 d=vec2(ft(vUv+.3,3.),ft(vUv+.7,3.)); gl_FragColor=vec4(ft(vUv,4.),ft(fract(vUv+d*.35),3.),0.,1.); }`;

function letras() {
  const c = document.createElement('canvas'), N = c.width = c.height = 1024, x = c.getContext('2d'), e = N / 9.1;
  x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${e * 0.25}px "Old Standard TT", Georgia, serif`;
  for (let k = 0; k < 8; k++) {
    const p = (k + 1.05) * e; x.fillText('abcdefgh'[k], p, N - 0.245 * e); x.fillText(String(8 - k), 0.25 * e, p);
    for (const [a, b, s] of [[p, 0.245 * e, 'abcdefgh'[k]], [N - 0.25 * e, p, String(8 - k)]]) { x.save(); x.translate(a, b); x.rotate(Math.PI); x.fillText(s, 0, 0); x.restore(); }
  }
  const t = new CanvasTexture(c); t.colorSpace = NoColorSpace; return t;
}

export function hornea(r, fino) {
  const esc = new Scene(), cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1), q = new Mesh(new PlaneGeometry(2, 2)); q.frustumCulled = false; esc.add(q);
  const max = Math.min(fino ? 2048 : 1024, r.capabilities.maxTextureSize), aniso = Math.min(8, r.capabilities.getMaxAnisotropy());
  const pinta = (fragmentShader, lado, { pase = 0, color = true, uniforms = {}, rep = MirroredRepeatWrapping, alto = lado } = {}) => {
    const rt = new WebGLRenderTarget(lado, alto, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: rep, wrapT: rep, anisotropy: aniso, colorSpace: color ? SRGBColorSpace : NoColorSpace });
    q.material = new ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader, uniforms: { uPase: { value: pase }, ...uniforms }, blending: NoBlending, depthTest: false, depthWrite: false, toneMapped: false });
    r.setRenderTarget(rt); r.render(esc, cam); r.setRenderTarget(null); q.material.dispose(); return rt.texture;
  };
  const L = letras(), uL = { uLetras: { value: L } };
  const t = {
    tablero: pinta(TABLERO, max, { uniforms: uL }), tableroR: pinta(TABLERO, max, { uniforms: uL, pase: 1, color: false }),
    pieza: pinta(PIEZA, 512), humo: pinta(HUMO, 256, { color: false, rep: RepeatWrapping }),
  };
  L.dispose(); t.pinta = pinta;
  /** Textura que se puede repintar cuando se quiera, con sus propios uniformes. */
  t.vivo = (fragmentShader, ancho, alto, uniforms) => {
    const rt = new WebGLRenderTarget(ancho, alto, { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, colorSpace: SRGBColorSpace }), e = new Scene(), m = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader, uniforms, blending: NoBlending, depthTest: false, depthWrite: false, toneMapped: false })); m.frustumCulled = false; e.add(m);
    return { tex: rt.texture, pinta() { const a = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false; r.setRenderTarget(rt); r.render(e, cam); r.setRenderTarget(null); r.shadowMap.needsUpdate = a; } };
  }; return t;
}
