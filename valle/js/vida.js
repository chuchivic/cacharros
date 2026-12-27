// Lo que se mueve: humo, luciérnagas, pájaros, grullas, lluvia, copos y las hojas que se lleva el río.
// Cuánto hay de cada cosa lo dice la fecha; por dónde anda en este momento, el reloj.
import { malla, dibuja } from './gl.js';
import { dado } from './azar.js';
import { ARBOL, orilla, rio } from './terreno.js';
import { CHIMENEA } from './cabana.js';
import { f } from './tiempo.js';

const FUERA = 'gl_Position=vec4(2.,2.,2.,1.);', v3 = (a) => `vec3(${a.map((x) => x.toFixed(3)).join(',')})`;
/** Caja que acompaña a la cámara: lo que sale por un lado entra por el otro. */
const CAJA = 'vec3 caja(vec3 h,vec3 mueve,vec3 c,vec3 D){vec3 s=h*D+mueve;return c+mod(s-c+D*.5,D)-D*.5;}';

const GOTA = {
  vs: `layout(location=0) in vec2 q;layout(location=1) in vec4 h;uniform vec4 cae,mira;out vec3 vK;${CAJA}
void main(){
  float B=h.w<.30?12.:h.w<.62?26.:58.;vec3 D=vec3(B,B*.75,B),P=caja(h.xyz,vec3(cae.x,-cae.y,cae.z),vOjo.xyz+mira.xyz*B*.52,D);
  vec3 v=normalize(vec3(mViento.x*mViento.z*7.,-15.,mViento.y*mViento.z*7.)),e=P-vOjo.xyz;float d=length(e),k=fract(h.w*37.+h.x*9.);
  if(k>mClima.x*1.05){${FUERA}return;}
  vec3 l=normalize(cross(v,e));P+=v*q.y*(.16+B*.014)+l*q.x*max(.0045,d*vRes.z*.62);
  vK=vec3(q,smoothstep(1.2,5.,d)*smoothstep(B*.62,B*.30,d)*(B<20.?.17:B<40.?.24:.30));gl_Position=vVP*vec4(P,1.);
}`,
  fs: 'in vec3 vK;out vec4 o;void main(){float a=vK.z*(1.-vK.x*vK.x)*(1.-vK.y*vK.y);vec3 c=pow(min(mix(mHoriz.rgb,mNubeL.rgb,.5)*1.1+mSombraC.rgb*.3,1.),vec3(.4545));o=vec4(c*a,a);}',
};
const NIEVA = {
  vs: `layout(location=0) in vec2 q;layout(location=1) in vec4 h;uniform vec4 cae,mira;out vec3 vK;${CAJA}
void main(){
  float B=h.w<.26?11.:h.w<.60?27.:62.,k=fract(h.w*41.+h.y*7.);if(k>mClima.y*1.05){${FUERA}return;}
  vec3 D=vec3(B,B*.7,B),m=vec3(cae.x,-cae.y*(.8+.5*fract(h.x*17.)),cae.z);m.xz+=vec2(sin(mTiempo.z*(.5+h.x)+h.y*40.),cos(mTiempo.z*(.4+h.z)+h.x*40.))*.35;
  vec3 P=caja(h.xyz,m,vOjo.xyz+mira.xyz*B*.52,D),e=P-vOjo.xyz;float d=length(e),t=max(.020+.020*fract(h.w*91.),d*vRes.z*(1.1+.8*fract(h.z*13.)));
  vec3 cam=-e/d,X=normalize(cross(vec3(0,1,0),cam)),Y=cross(cam,X);P+=(X*q.x+Y*q.y)*t;vK=vec3(q,smoothstep(.8,3.,d)*smoothstep(B*.62,B*.34,d)*(B<20.?.72:1.));gl_Position=vVP*vec4(P,1.);
}`,
  fs: 'in vec3 vK;out vec4 o;void main(){float a=vK.z*smoothstep(1.,.35,length(vK.xy));vec3 c=(mSombraC.rgb*1.22+mLuzC.rgb*.38)*vec3(.95,.97,1.);o=vec4(c*a,a);}',
};
const HUMO = {
  vs: `layout(location=0) in vec2 q;layout(location=1) in vec4 h;out vec2 vQ;out vec3 vC;flat out vec2 vA;
void main(){
  float T=13.,a=fract(mVientoF.w/T+h.x),s=a*T;vec3 P=${v3(CHIMENEA)};vec3 w=viento(P.xz),w2=viento(P.xz+w.xz*s*1.5);vec3 e=mix(w,w2,a);
  P.y+=(1.55*s-.040*s*s)*(1.-.35*length(e.xz))+.2;P.xz+=e.xz*2.6*s*(.30+.70*a)+vec2(sin(s*.9+h.y*6.+mTiempo.z*.3),cos(s*.8+h.z*6.))*.22*a*3.;
  float R=(.22+2.35*pow(a,.85))*(.75+.5*h.w),al=mVida.z*smoothstep(0.,.05,a)*pow(1.-a,1.35)*.92;if(al<.004){${FUERA}return;}
  vec3 cam=normalize(vOjo.xyz-P),X=normalize(cross(vec3(0,1,0),cam)),Y=cross(cam,X);float g=h.y*6.28+a*2.*(h.z-.5);vec2 k=vec2(q.x*cos(g)-q.y*sin(g),q.x*sin(g)+q.y*cos(g));
  vec3 W=P+(X*k.x+Y*k.y)*R;vQ=q;vA=vec2(al,h.w*7.+h.y);vec3 N=normalize(vec3(k.x*X.x,k.y+.5,k.x*X.z)+cam*.5);
  vC=aire(ilumina(vec3(.66,.67,.70),N,.85,1.15,h.z-.5)+vec3(.9,.42,.14)*mVentana.x*exp(-s*1.4)*.25,P);gl_Position=vVP*vec4(W,1.);
}`,
  fs: `in vec2 vQ;in vec3 vC;flat in vec2 vA;out vec4 o;void main(){float r=length(vQ),n=textureLod(uRuido,vQ*.16+vA.y,0.).g;float a=smoothstep(1.,.25,r+(n-.5)*.75)*step(r,1.)*vA.x;o=vec4(vC*(.92+.16*n)*a,a);}`,
};
const LUCIERNAGA = {
  vs: `layout(location=0) in vec2 q;layout(location=1) in vec4 h;out vec3 vK;
void main(){
  float a=fract(h.w*17.3),b=fract(h.w*53.9),t=mTiempo.z;if(a>mVida.x){${FUERA}return;}
  vec3 P=h.xyz+vec3(sin(t*(.21+.2*a)+b*50.)+.5*sin(t*.53+a*30.),.55*sin(t*(.3+.2*b)+a*40.)+.3,cos(t*(.19+.2*b)+a*60.)+.5*cos(t*.47+b*20.))*vec3(1.7,.55,1.7);
  float late=pow(.5+.5*sin(t*(.75+.6*b)+a*70.),2.5);                                 // laten despacio, nunca de golpe
  float d=length(P-vOjo.xyz),R=max(.34,d*vRes.z*7.);vec3 cam=normalize(vOjo.xyz-P),X=normalize(cross(vec3(0,1,0),cam)),Y=cross(cam,X);
  vK=vec3(q,late*smoothstep(130.,50.,d)*smoothstep(0.,.12,mVida.x-a*.9));gl_Position=vVP*vec4(P+(X*q.x+Y*q.y)*R,1.);
}`,
  fs: 'in vec3 vK;out vec4 o;void main(){float r=length(vK.xy);float c=smoothstep(.17,.05,r),h=pow(max(0.,1.-r),3.);o=vec4((vec3(1.35,1.45,.55)*c+vec3(.55,.75,.16)*h*.42)*vK.z,0.);}',
};
/** Aves: dos alas articuladas y un cuerpo. h = (bandada, sitio en ella, azar, azar). */
const AVE = {
  vs: `layout(location=0) in vec3 q;layout(location=1) in vec4 h;uniform vec4 susto;out vec3 vC;
vec3 ruta(float t){
  float k=h.y;
  if(h.x<2.5){                                                                      // tres bandadas que van y vienen sobre el valle
    float w=.085+.022*h.x,f=t*w+h.x*2.3-h.z*.22,R=26.+13.*h.x;vec3 c=vec3(6.+5.*h.x,20.+6.5*h.x,-70.-34.*h.x);
    return c+vec3(cos(f)*R*1.35+sin(f*2.7)*7.,sin(f*1.9+h.x)*4.5+sin(t*.9+k*9.)*.8,sin(f)*R*.72+cos(f*2.1)*6.)+vec3(sin(t*.55+k*21.),sin(t*.7+k*33.)*.6,cos(t*.5+k*27.))*(2.6+3.2*h.w);
  }
  if(h.x<3.5){                                                                      // las grullas, en cuña, muy altas
    float s=mod(t*8.5+60.,1100.),n=ceil(k*.5),l=mod(k,2.)*2.-1.;vec2 d=normalize(vec2(-.80,-.60));vec3 p=vec3(300.,104.,-170.);
    p.xz+=d*(s-n*4.6)+vec2(-d.y,d.x)*l*n*3.3;p.y+=sin(t*.35+n*.4)*1.3+s*.05;return p;
  }
  float s=max(t,0.);vec2 a=vec2(cos(h.z*6.283),sin(h.z*6.283));                      // los que salen del árbol al sacudirlo
  return vec3(ARBOL.x,susto.y,ARBOL.y)+vec3(a.x*(2.+s*(4.5+2.*h.w)),1.5*h.w+s*(3.2+h.w)-s*s*.10,a.y*(1.5+s*3.4)-s*2.6)+vec3(sin(s*2.+k),0.,cos(s*1.7+k))*.8;
}
void main(){
  bool gru=h.x>2.5&&h.x<3.5,asu=h.x>3.5;float t=asu?susto.x-h.z*.5:mTiempo.z,hay=gru?mVida.w:mVida.y,b=fract(h.z*7.7+h.w);
  float ta=smoothstep(b*.88,b*.88+.12,hay*1.02);if(asu)ta*=step(0.,t)*smoothstep(7.5,5.,t);if(ta<.01){${FUERA}return;}
  vec3 P=ruta(t),V=ruta(t+.12)-P;if(!gru&&!asu){                                     // en marzo llegan de detrás de las montañas; en septiembre se van
    float x=mTiempo.x,l=smoothstep(72.+28.*b,76.+30.*b,x)*(1.-smoothstep(253.+20.*b,258.+22.*b,x));P+=vec3(-520.,190.,-1500.)*(1.-l)*(1.-l);}
  vec3 F=normalize(V+1e-4),X=normalize(cross(F,vec3(0,1,0))),Y=cross(X,F);
  float fr=gru?3.2:asu?15.:9.+3.*h.w,fase=t*fr+h.y*(gru?.55:7.),pl=gru?1.:mix(smoothstep(-.35,.25,sin(t*.8+h.y*5.)),1.,asu?1.:0.),A=gru?.42:.85,a1=A*pl*sin(fase)+.12,a2=a1+A*.8*pl*sin(fase-.9);
  float e=(gru?1.35:asu?.17:.44)*ta,s=abs(q.x),lado=sign(q.x);vec2 w=s<=.5?vec2(cos(a1),sin(a1))*s:vec2(cos(a1),sin(a1))*.5+vec2(cos(a2),sin(a2))*(s-.5);
  float d=length(P-vOjo.xyz);e=max(e,d*vRes.z*(gru?6.5:4.2)*ta);
  vec3 W=P+(X*lado*w.x+Y*w.y+F*(q.y*(gru?.62:.8)-s*s*.18))*e+X*q.z*e*.055;
  vec3 c=gru?vec3(.085,.085,.10):mix(vec3(.045,.055,.085),vec3(.14,.11,.09),step(.6,b));vC=aire(ilumina(c,normalize(vec3(0,1,0)+X*lado*.3),1.,1.,0.),P);gl_Position=vVP*vec4(W,1.);
}`,
  fs: 'in vec3 vC;out vec4 o;void main(){o=vec4(vC,1.);}',
};
/** Hojas y pétalos que ya navegan. x = las cuatro equis de su tramo de río; h = (z de salida, azar, azar, azar). */
const BARCA = {
  vs: `layout(location=0) in vec2 q;layout(location=1) in vec4 x;layout(location=2) in vec4 h;out vec2 vQ;out vec3 vC;
float vent(float d,float a,float b,float c,float e){return smoothstep(a,b,d)*(1.-smoothstep(c,e,d));}
void main(){
  float a=fract(h.y*13.7),b=fract(h.y*71.3),u=fract(h.z+mRio.w*(.030+.014*a)),d=mTiempo.x,oto=vent(d,282.,300.,318.,336.),pri=vent(d,113.,120.,131.,140.);
  float cu=max(oto,pri*.8);if(b>cu*1.02||mRio.z>.2){${FUERA}return;}
  float v=1.-u,x3=x.x*(-4.5*(v-1./3.)*(v-2./3.)*(v-1.))+x.y*(13.5*v*(v-2./3.)*(v-1.))+x.z*(-13.5*v*(v-1./3.)*(v-1.))+x.w*(4.5*v*(v-1./3.)*(v-2./3.));
  vec3 P=vec3(x3,mRio.x+.02,h.x+u*24.);float g=h.w*6.28+u*(h.z-.5)*14.+.3*sin(mTiempo.z*.7+a*9.),t=(pri>oto?.075:.125+.06*a)*smoothstep(0.,.06,u)*smoothstep(1.,.94,u);
  t=max(t,length(P-vOjo.xyz)*vRes.z*1.1*step(.01,t));vec2 k=vec2(q.x*cos(g)-q.y*.7*sin(g),q.x*sin(g)+q.y*.7*cos(g))*t;P+=vec3(k.x,.018*q.x*q.x,k.y);
  vec3 c=pri>oto?vec3(.94,.62,.68):dia(a<.55?F_cerezo:a<.8?F_abedul:F_arce,(b-.5)*24.).rgb*(.8+.4*a);
  float s=solRelieve(P)*sombraNube(P)*sombraCerca(P+vec3(0,.08,0),2.);vC=aire(ilumina(c,vec3(0,1,0),s,1.,b-.5),P);vQ=q;gl_Position=vVP*vec4(P,1.);
}`,
  fs: 'in vec2 vQ;in vec3 vC;out vec4 o;void main(){float w=pow(max(1.-vQ.x*vQ.x,0.),.7),d=w-abs(vQ.y),a=sat(d/max(fwidth(d),1e-3)+.5);if(a<.03)discard;o=vec4(vC,a);}',
};
/** La nieve que se desprende de las ramas al sacudir el árbol. */
const POLVO = {
  vs: `layout(location=0) in vec2 q;layout(location=1) in vec4 p;layout(location=2) in vec4 h;uniform vec4 suelta;out vec3 vK;
void main(){
  vec3 A=p.xyz;vec4 S=vec4(suelta.xyz,0.);float t=h.x<.34?S.x:h.x<.67?S.y:S.z;t-=h.y*.9;float dur=1.5+1.5*h.z,al=mNieve.w*step(0.,t)*smoothstep(dur+.8,dur*.5,t);if(al<.004){${FUERA}return;}
  vec3 w=viento(A.xz);A.y+=.05-(1.1*t+1.7*t*t)*(.45+.4*h.z)*.8;A.xz+=w.xz*t*t*1.1+vec2(h.w-.5,h.y-.5)*t*.9;float R=(.07+.20*h.w*h.w)*(1.+t*1.5);
  if(A.y<suelta.w+.1){${FUERA}return;}
  vec3 cam=normalize(vOjo.xyz-A),X=normalize(cross(vec3(0,1,0),cam)),Y=cross(cam,X);vK=vec3(q,al*.95*smoothstep(0.,.15,t)/(1.+t*.32));gl_Position=vVP*vec4(A+(X*q.x+Y*q.y)*R,1.);
}`,
  fs: 'in vec3 vK;out vec4 o;void main(){float a=vK.z*smoothstep(1.,.1,length(vK.xy));vec3 c=nevado(vec3(0,1,0),.9,1.,0.)*mix(.80,1.06,smoothstep(-.7,.6,vK.y));o=vec4(c*a,a);}',
};

export async function creaVida(px) {
  const { gl, q } = px, r = dado(71), cuadro = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), y0 = px.terreno.rapida;
  const nube = (n, da = () => [r(), r(), r(), r()]) => { const d = new Float32Array(n * 4); for (let i = 0; i < n; i++) d.set(da(i), i * 4); return d; };
  const haz = (...a) => malla(gl, { atr: [[0, 2, cuadro], ...a.map((d, i) => [i + 1, 4, d, 1])], n: 4, modo: gl.TRIANGLE_STRIP });
  const mGota = haz(nube(11000)), mNieva = haz(nube(13000)), mHumo = haz(nube(72, (i) => [i / 72, r(), r(), r()]));
  const mLuz = haz(nube(300, () => { let x, z, d; do { z = -13 - 78 * r() ** 1.1; x = r.entre(-1, 1) * (12 - z * .42); d = orilla(x, z)[0]; } while (d > 30 && r() < .6); return [x, Math.max(y0(x, z), 0) + r.entre(.5, 1.9) + (r() < .12 ? 2.5 : 0), z, r()]; }));
  // el ave: raíz, codo y punta de cada ala; el cuerpo es un rombo
  const V = [], I = [], ala = (s) => { const k = V.length / 3; V.push(0, .15, 0, 0, -.13, 0, .5 * s, .20, 0, .5 * s, -.10, 0, s, -.02, 0); I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4); }; ala(1); ala(-1); const k = V.length / 3; V.push(0, .52, 0, 0, 0, 1, 0, 0, -1, 0, -.55, 0); I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  const H = []; for (let i = 0; i < 30; i++) H.push([i % 3, i, r(), r()]); for (let i = 0; i < 23; i++) H.push([3, i, r(), r()]); for (let i = 0; i < 9; i++) H.push([4, i, r(), r()]);
  const mAve = malla(gl, { atr: [[0, 3, new Float32Array(V)], [1, 4, new Float32Array(H.flat()), 1]], idx: new Uint16Array(I) });
  const X = [], B = []; for (let i = 0; i < 420; i++) { const z = -20 - 118 * r() ** 1.15, l = r.entre(-.82, .82), en = (u) => { const [x, w, m] = rio(z + u * 24); return x + l * w * Math.sqrt(1 + m * m) * .92; }; X.push(en(1), en(2 / 3), en(1 / 3), en(0)); B.push(z, r(), r(), r()); }
  const mBarca = haz(new Float32Array(X), new Float32Array(B)), pie = px.arbol.pie, finas = px.arbol.nodos.filter((n) => n.fina), P = [], Q = []; for (let i = 0; i < 2600; i++) { const n = finas[(r() * finas.length) | 0]; P.push(n.p[0] + pie[0], n.p[1] + pie[1], n.p[2] + pie[2], n.peso); Q.push(r(), r(), r(), r()); }
  const mPolvo = haz(new Float32Array(P), new Float32Array(Q));
  Object.assign(px.p, { gota: px.pr('gota', GOTA), nieva: px.pr('nieva', NIEVA), humo: px.pr('humo', HUMO), luciernaga: px.pr('luciernaga', LUCIERNAGA), ave: px.pr('ave', AVE), barca: px.pr('barca', BARCA), polvo: px.pr('polvo', POLVO) });
  return {
    dibuja(px, reflejo) {
      const e = px.e, s = px.suelta ?? [-1, -1, -1]; if (e.vida.pajaros > .01 || e.vida.grullas > .01) { const p = px.usa('ave'); gl.uniform4f(p.u.susto, e.vida.pajaros > .05 ? Math.max(...s.map((t) => (t < 0 ? -1 : t))) : -1, pie[1] + 9, 0, 0); dibuja(gl, mAve); }
      if (!reflejo && ((e.dia > f(10, 8) && e.dia < f(12, 4)) || (e.dia > f(4, 22) && e.dia < f(5, 22)))) { px.usa('barca'); if (q.msaa) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); dibuja(gl, mBarca); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); }
    },
    encima(px, reflejo) {
      const e = px.e, V = px.cam.V, mira = [-V[2], reflejo ? V[6] : -V[6], -V[10], 0], cae = (p, c) => { gl.uniform4f(p.u.cae, ...c, 0); gl.uniform4f(p.u.mira, ...mira); };
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      if (e.vida.humo > .01) { px.usa('humo'); dibuja(gl, mHumo); }
      if (e.vida.luciernagas > .003) { px.usa('luciernaga'); dibuja(gl, mLuz); }
      const s = px.suelta ?? [-1, -1, -1]; if (e.nieve.ramas > .03 && s.some((t) => t >= 0 && t < 5)) { const p = px.usa('polvo'); gl.uniform4f(p.u.suelta, ...s, pie[1]); dibuja(gl, mPolvo); }
      if (reflejo) return;
      if (e.nevada > .01) { cae(px.usa('nieva'), px.reloj.copo); dibuja(gl, mNieva, q.clima); }
    },
    delante(px) { const e = px.e, V = px.cam.V; if (e.lluvia < .01) return; const p = px.usa('gota'); gl.uniform4f(p.u.cae, ...px.reloj.cae, 0); gl.uniform4f(p.u.mira, -V[2], -V[6], -V[10], 0); dibuja(gl, mGota, q.clima); },
  };
}
