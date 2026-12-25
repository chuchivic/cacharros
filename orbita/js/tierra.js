// La Tierra desde la ventanilla: un solo rectángulo al fondo que calcula, píxel a píxel, dónde toca el suelo cada rayo.
import { Mesh, PlaneGeometry, ShaderMaterial, Vector3, Matrix3, Matrix4, TextureLoader, SRGBColorSpace, NoColorSpace, LinearMipmapLinearFilter, RepeatWrapping } from '../lib/three.min.js';

const FRAG = /* glsl */`
precision highp float;
varying vec2 vN; uniform mat4 uInv; uniform mat3 uCam,uTierra; uniform vec3 uP,uSol; uniform float uAlto,uT,uExp,uSenal,uOnda,uEstrellas,uFino; uniform sampler2D uDia,uCapas; uniform vec3 uAntena;
const float PI=3.14159265;
float h31(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ if(uFino<.5) return n3(p)*.62+n3(p*2.6+7.)*.38; return n3(p)*.5+n3(p*2.1+7.)*.28+n3(p*4.4+3.)*.22; }
// Color del aire según la altura del Sol en ese punto (s = seno) y la altura sobre el suelo (0..1)
vec3 aire(float s,float h){
  vec3 dia=mix(vec3(.55,.75,1.),vec3(.06,.22,.85),smoothstep(0.,.75,h));
  vec3 oca=mix(vec3(1.5,.34,.05),mix(vec3(1.25,.72,.34),vec3(.10,.26,.85),smoothstep(.16,.5,h)),smoothstep(.02,.24,h));
  vec3 cre=mix(vec3(.55,.10,.03),vec3(.05,.12,.42),smoothstep(.0,.3,h))*.55;
  float d=smoothstep(.02,.26,s), o=smoothstep(-.10,.0,s), c=smoothstep(-.33,-.06,s);
  return mix(mix(cre*c*c,oca,o),dia,d);
}
vec2 uvDe(vec3 q){ return vec2(atan(-q.z,q.x)/(2.*PI)+.5,asin(clamp(q.y,-1.,1.))/PI+.5); }
vec4 capas(vec3 q,sampler2D t,float lod){ vec2 u=uvDe(q); return textureLod(t,u,lod); }
void main(){
  vec4 v=uInv*vec4(vN,1.,1.); vec3 d=normalize(uTierra*(uCam*normalize(v.xyz/v.w)));
  float r=1.+uAlto,b=dot(uP,d)*r,c=r*r-1.,D=b*b-c; vec3 O=uP*r,col=vec3(0.);
  float tm=max(-b,0.); vec3 Q=O+d*tm; float hm=length(Q)-1.; vec3 qn=normalize(Q);
  float H=.0135;                                                        // la atmósfera va unas tres veces más gruesa que la real
  if(D>0.&&-b>0.){
    float t=-b-sqrt(D); vec3 q=O+d*t,n=normalize(q); float s=dot(n,uSol),vis=dot(-d,n);
    float lod=clamp(log2(t*uExp/max(vis,.08)*.55),0.,6.);
    vec4 k=capas(n,uCapas,lod); vec3 suelo=pow(capas(n,uDia,lod).rgb,vec3(1.)); float fino=fb(n*420.),fi2=fb(n*95.);
    float agua=smoothstep(.45,.6,k.b); suelo*=mix(.72+.56*fino,1.,agua); suelo=mix(suelo*1.25,mix(suelo,vec3(.006,.03,.085),.55),agua);
    vec3 nn=normalize(mix(q,n,.0)); float nub=k.g; nub=smoothstep(.10,.95,nub*1.05+(fi2-.5)*.42*smoothstep(.02,.4,nub)+(fino-.5)*.36*smoothstep(.02,.3,nub));
    vec3 sd=normalize(uSol-n*s); float som=capas(normalize(n+sd*.006),uCapas,lod+.5).g; som=smoothstep(.15,.95,som);
    float luz=smoothstep(-.05,.32,s); vec3 tono=mix(vec3(1.35,.60,.30),vec3(1.,.97,.92),smoothstep(0.,.24,s));
    vec3 h=normalize(uSol-d); float esp=pow(max(dot(n,h),0.),mix(90.,500.,smoothstep(.1,.6,vis)))*agua*(1.-nub)*smoothstep(-.02,.1,s);
    col=suelo*luz*tono*(1.-.6*som*(1.-nub))*1.6+esp*tono*1.7;
    float rel=.80+.4*fi2; col=mix(col,vec3(.93,.95,1.)*(smoothstep(-.10,.25,s)*tono*1.12*rel+vec3(.010,.014,.024)),nub*.93);
    float noche=1.-smoothstep(-.14,.02,s); col+=vec3(1.,.56,.20)*pow(k.r,1.35)*3.4*noche*(1.-nub*.75)*(.6+.8*fino); col+=vec3(.010,.017,.034)*noche*(1.-agua*.45)*(1.-nub)*.7*(.4+suelo*3.);
    float bruma=1.-exp(-.042/max(vis,.02)); bruma=clamp(bruma,0.,1.); col=mix(col,aire(s,.10+.5*vis)*(.5+.35*smoothstep(0.,.4,s)),bruma*.92);
    // La estación que escucha: un punto que late en el suelo
    float an=acos(clamp(dot(n,uAntena),-1.,1.)),on=uOnda; col+=vec3(1.,.30,.13)*(uSenal*(smoothstep(.0055,.002,an)*1.6+smoothstep(.016,.0,an)*.35)+step(.001,on)*smoothstep(.0045,.0,abs(an-on*.34))*pow(1.-on,1.3)*1.5);
  }
  { // Halo del horizonte
    float s=dot(qn,uSol),f=D>0.&&-b>0.?0.:exp(-max(hm,0.)/H),e=clamp(hm/(H*4.2),0.,1.); vec3 a=aire(s,e)*f*1.25;
    a+=vec3(.10,.30,.16)*.20*exp(-pow((hm-.026)/.0028,2.))*(1.-smoothstep(-.2,.05,s));  // resplandor nocturno
    if(!(D>0.&&-b>0.)) col+=a;
  }
  if(!(D>0.&&-b>0.)){
    vec3 g=d*230.,c=floor(g); float z=h31(c),y=length(fract(g)-.5-.3*(vec3(h31(c+3.),h31(c+5.),h31(c+9.))-.5)); float e=step(.982,z)*smoothstep(.30,.0,y)*(.25+pow(h31(c+1.),5.)*2.2);
    col+=mix(vec3(1.,.82,.66),vec3(.72,.84,1.),h31(c+2.))*e*uEstrellas*smoothstep(.02,.07,hm);
    float sd=dot(d,uSol); col+=vec3(1.,.93,.80)*(smoothstep(.99986,.99993,sd)*22.+pow(max(sd,0.),1400.)*2.6+pow(max(sd,0.),90.)*.22)*smoothstep(-.004,.006,hm);
  }
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function crearTierra(esc, calidad, listo) {
  const u = { uInv: { value: new Matrix4() }, uCam: { value: new Matrix3() }, uTierra: { value: new Matrix3() }, uP: { value: new Vector3(0, 1, 0) }, uSol: { value: new Vector3(1, 0, 0) }, uAlto: { value: 0.1 }, uT: { value: 0 }, uOnda: { value: 0 }, uFino: { value: calidad ? 1 : 0 }, uExp: { value: 1 }, uSenal: { value: 0 }, uEstrellas: { value: 1 }, uAntena: { value: new Vector3(0, 1, 0) }, uDia: { value: null }, uCapas: { value: null } };
  const m = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ uniforms: u, depthWrite: false, vertexShader: 'varying vec2 vN; void main(){ vN=position.xy; gl_Position=vec4(position.xy,.99999,1.); }', fragmentShader: FRAG }));
  m.frustumCulled = false; m.renderOrder = 10; esc.add(m);
  const carga = (f, c) => new TextureLoader().loadAsync(new URL(`../mapas/${f}`, import.meta.url).href).then((t) => { t.colorSpace = c; t.wrapS = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.anisotropy = 4; return t; });
  const q = calidad ? '' : '-2k'; Promise.all([carga(`dia${q}.webp`, SRGBColorSpace), carga(`capas${q}.jpg`, NoColorSpace)]).then(([a, b]) => { u.uDia.value = a; u.uCapas.value = b; listo?.(); }, (e) => { console.error(e); listo?.(); });
  const v = (o, a) => o.set(a[0], a[1], a[2]);
  return {
    u, malla: m,
    /** e: estado orbital; o: orientación; alto en radios terrestres. */
    pon(e, o, alto) { v(u.uP.value, e.p); v(u.uSol.value, e.sol); u.uAlto.value = alto; u.uTierra.value.set(o.x[0], o.y[0], o.z[0], o.x[1], o.y[1], o.z[1], o.x[2], o.y[2], o.z[2]); },
    mira(cam, H) { u.uInv.value.copy(cam.projectionMatrixInverse); u.uCam.value.setFromMatrix4(cam.matrixWorld); u.uExp.value = (calidad ? 4096 : 2048) / (2 * Math.PI) * 2 * Math.tan(cam.fov * Math.PI / 360) / H; },
  };
}
