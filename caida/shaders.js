// Sombreadores GLSL de «Caída». Unidades geométricas: G = c = M = 1, así que el horizonte está en r = 2.
const GLSL = {};

GLSL.quad = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(p*2.-1., 0., 1.); }`;

const PLANCK = `
// Espectro de Planck muestreado en tres longitudes de onda (665, 550, 435 nm: las que mejor imitan los primarios sRGB), con 6500 K = blanco.
// Un cuerpo negro visto con desplazamiento g es exactamente un cuerpo negro de temperatura g·T.
vec3 planck(float T){
  const vec3 k = vec3(21635., 26160., 33075.);
  return (exp(k/6500.)-1.) / (exp(min(k/max(T,300.), vec3(80.)))-1.);
}`;

// Ruido en mosaico para la textura del gas (se hornea una vez).
GLSL.noise = `#version 300 es
precision highp float; out vec4 o;
float h(vec2 p, float s){ p = mod(p, s); vec3 q = fract(vec3(p.xyx)*.1031 + s*.013); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float n(vec2 p, float s){ vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(h(i,s),h(i+vec2(1,0),s),f.x), mix(h(i+vec2(0,1),s),h(i+vec2(1,1),s),f.x), f.y); }
float fbm(vec2 u, float s){ float a=.5, r=0.; for(int i=0;i<6;i++){ r+=a*n(u*s,s); a*=.55; s*=2.; } return r; }
void main(){ vec2 u = gl_FragCoord.xy/512.;
  o = vec4(fbm(u,4.), fbm(u+.37,8.), fbm(u+.71,16.), fbm(u+.13,5.)); }`;

// Vía Láctea procedural, horneada en un mapa cúbico.
GLSL.sky = `#version 300 es
precision highp float; uniform vec3 uX,uY,uZ; uniform float uSize; out vec4 o;
float h(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,r=0.; for(int i=0;i<7;i++){ r+=a*n(p); p=p*2.03+vec3(7.1,3.3,5.7); a*=.52; } return r; }
void main(){
  vec2 p = gl_FragCoord.xy/uSize*2.-1.;
  vec3 d = normalize(uZ + p.x*uX + p.y*uY);
  // Plano galáctico inclinado para que pase por detrás del agujero.
  vec3 B = vec3(-.907,-.384,-.174), N = normalize(cross(B, vec3(.25,-.62,.74))), C = normalize(B+.55*cross(N,B));
  float lat = dot(d,N) + .05*(fbm(d*3.)-.5), core = max(dot(d,C),0.);
  float w = mix(.085,.2,pow(core,5.));
  float band = exp(-lat*lat/(w*w));
  float cloud = fbm(d*5.+2.), fine = fbm(d*17.);
  float dust = smoothstep(.44,.66, fbm(d*7.+9.) + .2*fbm(d*26.) - .1) * exp(-lat*lat/(w*w*.34));
  float I = band*(.22+1.35*cloud*cloud)*(.5+1.7*pow(core,3.))*(.55+.9*fine);
  vec3 col = mix(vec3(.62,.72,1.), vec3(1.,.79,.56), clamp(.25+.75*core+.3*dust,0.,1.))*I;
  col *= mix(vec3(1.), vec3(.2,.12,.075), dust*.93);
  float neb = smoothstep(.6,.85, fbm(d*9.-4.))*band; col += neb*vec3(.36,.1,.12)*.55;
  col += vec3(.003,.0035,.005);
  o = vec4(pow(col,vec3(1.35))*.17, 1.);
}`;

// EL TRAZADO. Cada píxel resuelve la órbita de un fotón hacia atrás en el tiempo:
//     d²u/dφ² + u = 3u²        con u = 1/r   (geodésica nula exacta de Schwarzschild)
GLSL.scene = `#version 300 es
precision highp float; precision highp sampler2D; precision highp samplerCube;
uniform vec2 uRes; uniform mat3 uCam; uniform vec3 uRad; uniform vec2 uShift;
uniform float uR, uFall, uTan, uTime, uTemp, uOut, uDop, uDisk, uStars, uGain; uniform int uMask;
uniform samplerCube uSky; uniform sampler2D uNoise; out vec4 o;
${PLANCK}
const float PI = 3.14159265359, RIN = 6.;

vec3 hash3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }

// Estrellas puntuales: la lente multiplica su brillo por la magnificación, no las emborrona.
vec3 starLayer(vec3 d, vec3 fx, vec3 fy, float s, float dens, float gain, float g, float mag){
  vec3 id = floor(d*s), h = hash3(id+s);
  if(h.x > dens) return vec3(0.);
  vec3 q = normalize(id + .15 + .7*hash3(id*1.7+3.1));
  if(floor(q*s) != id) return vec3(0.);
  vec3 dl = q-d; float a=dot(fx,fx), b=dot(fx,fy), c=dot(fy,fy), det=a*c-b*b;
  if(det < 1e-22) return vec3(0.);
  float e=dot(dl,fx), f=dot(dl,fy); vec2 px = vec2(c*e-b*f, a*f-b*e)/det;
  float I = exp(-dot(px,px)*.95);
  float flux = .035+.6*pow(h.y,9.)+7.*pow(h.y,60.);
  float T = mix(3300., 11500., h.z*h.z);
  return planck(T*g)/(.35+planck(T).g)*flux*gain*mag*I;
}

vec3 gas(vec3 hit, vec4 dd, float g, out float alpha){
  float r = hit.x, ph = hit.y;
  float x = r/RIN, T = uTemp*pow(x,-.75)*pow(max(1.-1./sqrt(x),0.),.25)/.488;
  float om = pow(r,-1.5), P = 90.;
  float acc = 0.; vec2 dx, dy; float nn = 0., fil = 0.;
  for(int k=0;k<2;k++){                       // dos fases cruzadas: rotación diferencial sin enrollarse
    float f = fract(uTime/P + .5*float(k)), w = 1.-abs(2.*f-1.), tt = (f-.5)*P;
    float a = (ph - om*tt)/(2.*PI) + float(k)*.37 - uTime*.0006;
    float sh = 1.5*om/r*tt/(2.*PI);
    dx = vec2(dd.y+sh*dd.x, dd.x); dy = vec2(dd.w+sh*dd.z, dd.z);
    vec2 A = vec2(2.,.085), B = vec2(5.,.31), C = vec2(3.,1.05);
    float n1 = textureGrad(uNoise, vec2(a,r)*A, dx*A, dy*A).r;
    float n2 = textureGrad(uNoise, vec2(a,r)*B+n1*.12, dx*B, dy*B).g;
    float n3 = textureGrad(uNoise, vec2(a,r)*C+n1*.2, dx*C, dy*C).b;
    nn += w*(n1*.95+n2*.75+n3*.5); fil += w*n2;
  }
  nn = clamp((nn-.62)*1.35, 0., 1.6);
  float edge = smoothstep(uOut, uOut*.62, r + (fil-.5)*uOut*.3);
  float inner = smoothstep(RIN, RIN+.5, r);
  alpha = clamp(edge*inner*(.55+.9*nn), 0., .985);
  return planck(T*g)*(.06+1.9*nn*nn)*alpha*1.25*uGain;
}

struct Ray { bool dead; float E, Lz, b, end, vr; vec3 th; vec3 h[3]; };

Ray trace(vec3 d){
  Ray R; float dr = dot(d,uRad); vec3 tv = d-dr*uRad; float vt = max(length(tv),1e-5); vec3 th = tv/vt;
  // Condiciones iniciales en el sistema local del observador.
  //  cayendo desde el infinito (Painlevé-Gullstrand, válido también dentro):  r' = β + d_r ,  E = 1 + β d_r
  //  quieto (sólo existe fuera):                                               r' = √f d_r ,  E = √f
  float be = sqrt(2./uR), sf = sqrt(max(1.-2./uR,0.));
  float vr = uFall>.5 ? be+dr : sf*dr, E = uFall>.5 ? 1.+be*dr : sf;
  float u = 1./uR, w = -u*vr/vt, phi = 0.;
  bool dead = E <= 0., gone = false;          // E<=0, desde dentro: esa luz tendría que haber salido del agujero
  float pc = atan(-uRad.z, th.z); if(pc<0.) pc += PI;   // ángulos donde el rayo corta el plano del disco
  R.h[0]=R.h[1]=R.h[2]=vec3(0.); R.end = 0.;
  if(!dead) for(int i=0;i<150;i++){
    if(u>.5 && w>0.) break;                   // ha cruzado el horizonte hacia dentro
    float h = .1*min(1., .7/sqrt(u));         // Runge-Kutta de orden 4 en el ángulo
    float a1=u*(3.*u-1.), u2=u+.5*h*w, w2=w+.5*h*a1;
    float a2=u2*(3.*u2-1.), u3=u+.5*h*w2, w3=w+.5*h*a2;
    float a3=u3*(3.*u3-1.), u4=u+h*w3, w4=w+h*a3, a4=u4*(3.*u4-1.);
    float un=u+h/6.*(w+2.*w2+2.*w3+w4), wn=w+h/6.*(a1+2.*a2+2.*a3+a4);
    if(pc < phi+h){
      float t=(pc-phi)/h, t2=t*t, t3=t2*t;
      float uc=(2.*t3-3.*t2+1.)*u+(t3-2.*t2+t)*h*w+(3.*t2-2.*t3)*un+(t3-t2)*h*wn;
      int k = int(pc/PI);                     // medias vueltas dadas: 0 directa, 1 por detrás, 2 anillo de fotones
      if(uc>1./uOut && uc<1./RIN && k<3){ vec3 q = cos(pc)*uRad+sin(pc)*th; R.h[k] = vec3(1./uc, atan(q.y,q.x), 1.); }
      pc += PI;
    }
    if(un<=0.){ R.end = phi+atan(u,-w); gone = true; break; }
    phi+=h; u=un; w=wn;
  }
  R.dead = !gone; R.E = E; R.Lz = -uR*vt*cross(uRad,th).z; R.b = uR*vt/max(E,1e-4); R.th = th; R.vr = vr; return R;
}
// Gas en órbita circular: Doppler y gravedad en un único factor.
float shift(Ray R, float r){ return mix(1., sqrt(1.-3./r)/(R.E - pow(r,-1.5)*R.Lz), uDop); }

void main(){
  vec2 p = (2.*gl_FragCoord.xy-uRes)/uRes.y + uShift;
  vec3 d = normalize(uCam*vec3(p*uTan,1.));
  Ray R = trace(d); bool dead = R.dead; float E = R.E, end = R.end; vec3 th = R.th;

  if(uMask==1){ o = vec4(dead?0.:1.); return; }

  vec3 sky = cos(end)*uRad + sin(end)*th;
  vec3 fx = dFdx(sky), fy = dFdy(sky);
  vec3 col = vec3(0.);
  float gs = 1./max(E,.02);
  if(!dead){
    vec3 cx = clamp(fx,-.3,.3), cy = clamp(fy,-.3,.3);
    vec3 mw = textureGrad(uSky, sky, cx, cy).rgb;
    col = mw*planck(5200.*gs)/planck(5200.);
    float o0 = pow(2.*uTan/uRes.y,2.), det = length(cross(fx,fy));
    float mag = min(o0/max(det,1e-12), 14.);
    float px = uRes.y/900.;                   // mismo brillo a cualquier resolución
    vec3 st = starLayer(sky,fx,fy,13.,.4,4.,gs,mag) + starLayer(sky,fx,fy,37.,.4,1.7,gs,mag) + starLayer(sky,fx,fy,110.,clamp(dot(mw,vec3(9.)),.1,.8),.75,gs,mag);
    col += st*uStars*min(px,1.6);
  }
  // Disco: hasta tres imágenes (directa, por detrás, anillo de fotones), de delante hacia atrás.
  vec3 dc = vec3(0.); float tr = 1.;
  // Las imágenes más finas que un píxel (el anillo de fotones) se promedian con ocho rayos por píxel.
  float pb = uR*max(abs(R.vr),.1)/max(E*E,.002)*2.*uTan/uRes.y; int from = pb>.5 ? 0 : pb>.045 ? 1 : 2;
  bool thin = uDisk>0. && E>0. && R.b > (from==2?5.17:from==1?5.1:0.)-1.5*pb && R.b < (from==2?5.27:from==1?6.7:30.)+1.5*pb;
  if(!thin) from = 3;
  for(int k=0;k<3;k++){
    vec3 H = R.h[k];
    vec2 q = H.x*vec2(cos(H.y),sin(H.y)), qx=dFdx(q), qy=dFdy(q);
    if(H.z<.5 || k>=from) continue;
    float r2=H.x*H.x, lim=1.5;
    qx=clamp(qx,-lim,lim); qy=clamp(qy,-lim,lim);
    vec4 dd = vec4(dot(q,qx)/H.x, (q.x*qx.y-q.y*qx.x)/r2/(2.*PI), dot(q,qy)/H.x, (q.x*qy.y-q.y*qy.x)/r2/(2.*PI));
    float al; vec3 c = gas(H, dd, shift(R,H.x), al);
    dc += tr*c; tr *= 1.-al;
  }
  if(thin){
    vec3 ac = vec3(0.); float aa = 0.;
    for(int s=0;s<8;s++){
      vec2 j = vec2(fract(float(s)*.618034+.3), (float(s)+.5)/8.)-.5;
      Ray Q = trace(normalize(uCam*vec3((p+2.*j/uRes.y)*uTan,1.))); float t2 = 1.;
      for(int k=0;k<3;k++) if(k>=from && Q.h[k].z>.5){
        float r = Q.h[k].x, x = r/RIN, T = uTemp*pow(x,-.75)*pow(max(1.-1./sqrt(x),0.),.25)/.488;
        float al = .9*smoothstep(uOut,uOut*.7,r)*smoothstep(RIN,RIN+.5,r);
        ac += t2*planck(T*shift(Q,r))*al*.9*uGain; t2 *= 1.-al;
      }
      aa += 1.-t2;
    }
    dc += tr*ac/8.; tr *= 1.-aa/8.;
  }
  o = vec4(min(mix(col, col*tr+dc, uDisk), vec3(400.)), 1.);
}`;

// Restos de estrellas: cada partícula se proyecta con la misma lente, por una tabla ángulo(φ, r).
GLSL.partV = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec4 aP; uniform sampler2D uLut; uniform mat3 uCam; uniform vec3 uRad; uniform vec2 uShift;
uniform float uTan, uAsp, uPx, uImg, uR; out vec3 vC;
${PLANCK}
float lut(float f, float s){
  vec2 z = vec2(textureSize(uLut,0)); vec2 p = clamp(vec2(f/6.2831853,s/.7072),0.,1.)*(z-1.);
  ivec2 i = ivec2(min(floor(p),z-2.)); vec2 t = p-vec2(i);
  return mix(mix(texelFetch(uLut,i,0).r,texelFetch(uLut,i+ivec2(1,0),0).r,t.x),
             mix(texelFetch(uLut,i+ivec2(0,1),0).r,texelFetch(uLut,i+ivec2(1,1),0).r,t.x),t.y); }
void main(){
  gl_Position = vec4(2.,2.,0.,1.); gl_PointSize = 1.; vC = vec3(0.);
  float r = length(aP.xyz); if(aP.w<=0. || r<2.02) return;
  vec3 q = aP.xyz/r; float c = clamp(dot(q,uRad),-1.,1.), D = acos(c);
  vec3 th = normalize(q-c*uRad+1e-7);
  if(uImg>.5){ D = 6.2831853-D; th = -th; }
  float a = lut(D, sqrt(1./r));
  vec3 d = (-cos(a)*uRad + sin(a)*th)*uCam;
  if(d.z<.05) return;
  vec2 s = d.xy/d.z/uTan - uShift;
  gl_Position = vec4(s.x/uAsp, s.y, 0., 1.);
  float g = sqrt((1.-2./r)/(1.-2./uR));
  gl_PointSize = uPx*11.;
  vC = planck(mix(5200.,8800.,smoothstep(26.,5.,r))*g)*aP.w*(uImg>.5?.3:1.);
}`;
GLSL.partF = `#version 300 es
precision highp float; in vec3 vC; out vec4 o;
void main(){ vec2 p = gl_PointCoord*2.-1.; o = vec4(vC*exp(-dot(p,p)*4.)*.034, 0.); }`;

GLSL.down = `#version 300 es
precision highp float; uniform sampler2D uT; uniform vec2 uPx; uniform float uFirst; out vec4 o;
vec3 s(vec2 u){ vec3 c = texture(uT,u).rgb; return uFirst>.5 ? c/(1.+max(c.r,max(c.g,c.b))*.06) : c; }
void main(){ vec2 u = gl_FragCoord.xy*uPx, q = uPx*.5;
  o = vec4(s(u)*.25 + (s(u+vec2(q.x,q.y))+s(u+vec2(-q.x,q.y))+s(u+vec2(q.x,-q.y))+s(u-q))*.125
     + (s(u+vec2(uPx.x,0))+s(u-vec2(uPx.x,0))+s(u+vec2(0,uPx.y))+s(u-vec2(0,uPx.y)))*.0625, 1.); }`;
GLSL.up = `#version 300 es
precision highp float; uniform sampler2D uT; uniform vec2 uPx, uSrc; uniform float uK; out vec4 o;
void main(){ vec2 u = gl_FragCoord.xy*uPx, q = uSrc; vec3 c = texture(uT,u).rgb*4.;
  c += (texture(uT,u+vec2(q.x,0)).rgb+texture(uT,u-vec2(q.x,0)).rgb+texture(uT,u+vec2(0,q.y)).rgb+texture(uT,u-vec2(0,q.y)).rgb)*2.;
  c += texture(uT,u+q).rgb+texture(uT,u-q).rgb+texture(uT,u+vec2(q.x,-q.y)).rgb+texture(uT,u+vec2(-q.x,q.y)).rgb;
  o = vec4(c/16.*uK, 1.); }`;

GLSL.final = `#version 300 es
precision highp float; uniform sampler2D uT, uB; uniform vec2 uRes; uniform float uExp, uFade, uSeed, uBloom; out vec4 o;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 aces(vec3 v){
  v = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;
  v = (v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081);
  return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.); }
void main(){ vec2 u = gl_FragCoord.xy/uRes, c = u-.5;
  vec3 v = texture(uT,u).rgb + texture(uB,u).rgb*uBloom;
  v = aces(v*uExp*(1.-.55*dot(c,c)));
  v = pow(v, vec3(1./2.2))*uFade;
  float g = h(gl_FragCoord.xy+uSeed*61.7)+h(gl_FragCoord.yx+uSeed*37.3+11.)-1.;
  o = vec4(v + g*(.012+.012*uFade*v), 1.); }`;
