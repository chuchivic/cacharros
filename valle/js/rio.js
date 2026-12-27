// El río: refleja la escena de ese momento, crece con el deshielo, enseña la grava en agosto y se hiela desde las orillas.
import { malla, dibuja } from './gl.js';
import { rio, altura, orilla, CERCA, PUENTE } from './terreno.js';
import { AL_CENTRO } from './glsl.js';
import { dado, ruido, fbm } from './azar.js';
import { norma } from './mat.js';

const AGUA = {
  vs: `layout(location=0) in vec4 p;layout(location=1) in float w;out vec3 vP;out vec3 vS;
void main(){vP=vec3(p.x,mRio.x,p.y);vS=vec3(p.zw,w);gl_Position=vVP*vec4(vP,1.);}`,
  fs: `in vec3 vP;in vec3 vS;out vec4 o;uniform sampler2D uReflejo;${AL_CENTRO}
float onda(vec2 q){return textureLod(uRuido,q,0.).g;}
void main(){
  vec2 uv=proy(vP);float dist=length(vP-vOjo.xyz);Trazo t=trazo(uv,1.,1.15),g=trazo(uv+.21,1.,.55);
  vec3 P=alCentro(vP,uv,t.d*.8,40.);float duda=t.id-.5,q=vS.y+(P.x-vP.x)/vS.z,s=vS.x+(P.z-vP.z),cor=mRio.w*2.6;
  // cuánto cubre
  vec2 a=(P.xz-vec2(${CERCA.x0}.,${CERCA.z0}.))/${CERCA.lado}.;float prof=1.55*(1.-pow(min(abs(q),1.),2.4))+mRio.x;
  if(a.x>.0&&a.x<1.&&a.y>0.&&a.y<1.)prof=mix(prof,mRio.x-textureLod(uAltura,a,0.).r,smoothstep(0.,.06,min(min(a.x,1.-a.x),min(a.y,1.-a.y))));
  // rizo: corriente, viento y lluvia
  vec3 w=viento(P.xz);float brisa=length(w.xz),lejos=smoothstep(30.,320.,dist);
  vec2 f1=vec2(q*vS.z*.16,(s-cor)*.055),f2=vec2(q*vS.z*.43,(s-cor*1.35)*.13);
  float n1=onda(f1),n2=onda(f2+.5),n3=onda(f1*2.3+vec2(.3,-mTiempo.z*.013));
  float pica=.12+.55*mRio.y+.55*brisa+.9*mClima.x;
  vec2 des=vec2((n1-.5)*.012+(n2-.5)*.007,(n2-.5)*.030+(n3-.5)*.022)*pica*mix(1.,.30,lejos)+vec2(t.d.x*.05,t.d.y*.16)*mix(1.,.4,lejos);
  if(mClima.x>.01){vec2 c=P.xz*3.2,i=floor(c);vec3 h=azar3(vec3(i,floor(mTiempo.z*1.7+azar2(i)*3.)));float ed=fract(mTiempo.z*1.7+azar2(i)*3.),r=length(c-i-.25-.5*h.xy);des+=smoothstep(.10,.0,abs(r-ed*.42))*(1.-ed)*mClima.x*vec2(.004,.012)*smoothstep(120.,30.,dist);}
  vec2 pr=gl_FragCoord.xy/vRes.xy+des;pr=clamp(pr,.002,.998);vec3 ref=textureLod(uReflejo,pr,0.).rgb;
  vec3 v=normalize(vOjo.xyz-vP);float F=pow(1.-sat(v.y),5.);
  // el agua por dentro
  float sol=solRelieve(P)*sombraNube(P)*sombraCerca(P+vec3(0,.1,0),2.6);vec3 luz=ambiente(vec3(0,1,0))+mLuzC.rgb*max(mLuz.y,.08)*sol;
  vec3 fondo=mix(vec3(.17,.155,.12),vec3(.30,.27,.21),t.id)*(.8+.4*n2),agua=mRioC.rgb*mix(.62,1.15,mRioC.w);
  vec3 dentro=mix(fondo*vec3(.62,.82,.80),agua,1.-exp(-max(prof,0.)*mix(1.5,3.8,mRioC.w)))*luz*.62;
  vec3 c=mix(dentro,ref,mix(.40,.93,smoothstep(0.,.62,F))*mix(1.,.82,mRioC.w));
  // vetas de corriente y espuma, más cuanto más lleva
  float ve=onda(vec2(q*vS.z*.30,(s-cor*1.15)*.030)),va=onda(vec2(q*vS.z*.8+.2,(s-cor*1.3)*.085));
  float borde=smoothstep(.42,.05,prof),esp=smoothstep(.90-.24*mRio.y,1.02-.20*mRio.y,ve*.66+va*.36+borde*.16+(t.id-.5)*.10)*smoothstep(.22,.75,mRio.y)*(1.-lejos*.6);
  c+=(ref*.10+.02*luz)*smoothstep(.66,.86,ve+(t.id-.5)*.16)*(.4+.6*mRio.y);c=mix(c,vec3(.80,.86,.88)*luz*.95,esp*.72);
  // brillos del sol y la luna, a toques
  vec3 nn=normalize(vec3((n2-.5)*.34+duda*.16,1.,(n3-.5)*.42+(g.id-.5)*.22));float bri=pow(sat(dot(reflect(-v,nn),mLuz.xyz)),90.);
  c+=mLuzC.rgb*bri*sol*mix(.42,1.0,lejos)*step(.48,t.id);
  c=mix(c,c*1.18+.02*luz,smoothstep(.10,.02,prof)*.6);
  // hielo: entra desde las orillas hacia el centro
  float h=mRio.z;
  if(h>.001){
    float r1=onda(vec2(q*vS.z*.10,s*.035)+.7),r2=onda(vec2(q*vS.z*.33,s*.12)),m=abs(q)+(r1-.5)*.42+(r2-.5)*.14+duda*.07-(1.14-.84*h),ice=smoothstep(.0,.035,m);
    if(ice>0.){
      vec2 pq=gl_FragCoord.xy/vRes.xy+t.d*vec2(.10,.42)+g.d*vec2(.05,.24);vec3 bor=textureLod(uReflejo,clamp(pq,.002,.998),0.).rgb;
      float grieta=smoothstep(.055,.0,abs(onda(P.xz*.043)-.5))*.7+smoothstep(.04,.0,abs(onda(P.xz*.11+.3)-.45))*.4;
      vec3 hielo=mix(vec3(.42,.56,.64),vec3(.62,.72,.78),r2)*luz*.62;hielo=mix(hielo,bor,.34+.25*F);hielo*=1.-grieta*.16;
      float nv=smoothstep(.30,.58,r1*.55+r2*.45+duda*.22+(mNieve2.z-.62)*.9+(h-.5)*.35);nv*=smoothstep(.10,.42,m+duda*.08)*mNieve2.z;
      hielo=mix(hielo,nevado(vec3(0,1,0),sol,1.,duda),nv*.94);
      c=mix(c,hielo,ice);c=mix(c,c*.52,smoothstep(.035,.0,abs(m+.012))*.55);c+=luz*.16*smoothstep(.03,.0,abs(m-.03));
    }
  }
  c*=1.+duda*.06+(t.cerda-.5)*.05;o=vec4(aire(c,vP),1.);
}`,
};

// ---------- Piedras ----------
const PIEDRA = {
  vs: `layout(location=0) in vec3 p;layout(location=1) in vec4 n;out vec3 vP;out vec3 vN;out float vR;
void main(){vec3 P=p;float r=textureLod(uRuido,P.xz/2.3,0.).g,al=manto(P.y,.5,.5,1.);float e=al*mNieve.y*smoothstep(.35,.9,n.y)*.8*smoothstep(mRio.x,mRio.x+.4,P.y);P.y+=e*(.7+.5*r);P+=n.xyz*vec3(1,0,1)*e*.25;vP=P;vN=mix(n.xyz,vec3(0,1,0),e);vR=n.w;gl_Position=vVP*vec4(P,1.);}`,
  fs: `in vec3 vP;in vec3 vN;in float vR;out vec4 o;${AL_CENTRO}
void main(){
#ifdef SOMBRA
  o=vec4(1.);
#else
  if(vPlano.x>.5&&vP.y<vPlano.y-.02)discard;
  vec2 uv=proy(vP);Trazo t=trazo(uv,0.,1.5);vec3 P=alCentro(vP,uv,t.d*.8,16.),N=normalize(vN);float duda=t.id-.5,r=textureLod(uRuido,P.xz/2.3+P.y*.31,0.).g;
  vec3 c=dia(F_roca,0.).rgb*mix(.62,1.05,r)*(.85+.4*vR);c=mix(c,vec3(.19,.24,.09),smoothstep(.45,.85,N.y*.6+r*.6+duda*.3)*.55);
  c*=mix(.42,1.,smoothstep(.02,.30,P.y-mRio.x+duda*.06));
  float s=solRelieve(P)*sombraNube(P)*sombraCerca(P+N*.07,1.8),ao=mix(.55,1.,sat((P.y-mRio.x)*.9+N.y*.4));
  vec3 L=ilumina(c,N,s,ao,duda);float ni=manto(P.y,r,.4,1.)*smoothstep(.28,.62,N.y+duda*.3+(r-.5)*.25)*smoothstep(.04,.3,P.y-mRio.x);
  L=mix(L,nevado(normalize(N+vec3(0,.5,0)),s,ao,duda),ni);L*=1.+duda*.14+(t.cerda-.5)*.14;o=vec4(aire(L,vP),1.);
#endif
}`,
};

function piedras() {
  const r = dado(404), P = [], Q = [], I = [];
  // esfera por subdivisión, compartiendo vértices
  const phi = (1 + Math.sqrt(5)) / 2; let V = [[-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0], [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi], [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]].map(norma);
  let C = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let k = 0; k < 3; k++) { const m = new Map(), n = [], mid = (a, b) => { const c = a < b ? a * 9999 + b : b * 9999 + a; if (!m.has(c)) { m.set(c, V.length); V.push(norma([V[a][0] + V[b][0], V[a][1] + V[b][1], V[a][2] + V[b][2]])); } return m.get(c); }; for (const [a, b, c] of C) { const x = mid(a, b), y = mid(b, c), z = mid(c, a); n.push([a, x, z], [b, y, x], [c, z, y], [x, y, z]); } C = n; }
  const piedra = (x, z, t, hundida) => {
    const y = altura(x, z) - t * hundida, s = r() * 90, ex = r.entre(.85, 1.35), ez = r.entre(.8, 1.2), ey = r.entre(.55, .82), b = P.length / 3, g = r() * 6.28, cg = Math.cos(g), sg = Math.sin(g), pts = V.map((v) => {
      let k = 1 + .30 * fbm(v[0] * 1.1 + s, v[2] * 1.1 + v[1] * .9, 3) + .10 * ruido(v[0] * 3 + s, v[1] * 3 + v[2] * 2); k = Math.min(k, 1.08 + .05 * v[1]); const a = v[0] * k * ex * t, c = v[2] * k * ez * t; return [x + a * cg - c * sg, y + v[1] * k * ey * t, z + a * sg + c * cg];
    }), N = pts.map(() => [0, 0, 0]);
    for (const [a, c, d] of C) { const u = pts[c].map((q, i) => q - pts[a][i]), w = pts[d].map((q, i) => q - pts[a][i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const q of [a, c, d]) for (let i = 0; i < 3; i++) N[q][i] += n[i]; I.push(b + a, b + c, b + d); }
    const tono = r() * 127; pts.forEach((p, i) => { P.push(...p); const n = norma(N[i]); Q.push(n[0] * 127, n[1] * 127, n[2] * 127, tono); });
  };
  // las grandes, colocadas: abajo a la derecha cierran el cuadro; las demás, por las orillas
  for (const [x, z, t, h] of [[8.0, -24.6, 1.05, .25], [6.6, -25.8, .62, .2], [9.6, -26.6, .5, .3], [19.4, -30.5, 1.25, .3], [21.2, -32.2, .8, .25], [18.0, -33.0, .55, .2], [4.6, -44.5, .7, .25], [13.2, -46.5, .85, .3], [14.6, -47.6, .5, .2], [1.2, -61.5, .8, .3], [-13.4, -23.2, .7, .3], [-14.5, -24.3, .4, .2]]) piedra(x, z, t, h);
  for (let i = 0; i < 74; i++) { const z = -14 - 118 * r() ** 1.2, [xr, w, m] = rio(z), l = r() < .5 ? -1 : 1, d = r() < .3 ? -r.entre(.3, 1.7) : r.entre(-.3, 2.6), x = xr + l * (w + d) * Math.sqrt(1 + m * m); if (Math.abs(z - PUENTE.z) < 2.2 && Math.abs(x - PUENTE.x) < 7) continue; piedra(x, z, r.entre(.14, .46) * (r() < .15 ? 1.7 : 1), .25); }
  return { P: new Float32Array(P), Q: new Int8Array(Q), I: new Uint32Array(I) };
}

export async function creaRio(px) {
  const { gl } = px, P = [], W = [], I = [], C = 27; let z = 44, s = 0, n = 0;
  while (z > -1700) {
    const [x, w, m] = rio(z), k = Math.sqrt(1 + m * m), A = w + 7; for (let j = 0; j < C; j++) { const u = (j / (C - 1)) * 2 - 1, d = u * A; P.push(x + d * k, z, s, d / w); W.push(w * k); }
    if (n) for (let j = 0; j < C - 1; j++) { const a = (n - 1) * C + j; I.push(a, a + 1, a + C, a + C, a + 1, a + C + 1); } n++; const dz = Math.max(.9, -z * .016); z -= dz; s -= dz * k;
  }
  const m = malla(gl, { atr: [[0, 4, new Float32Array(P)], [1, 1, new Float32Array(W)]], idx: new Uint32Array(I) }), q = piedras(), mP = malla(gl, { atr: [[0, 3, q.P], [1, 4, q.Q, 0, true]], idx: q.I });
  Object.assign(px.p, { agua: px.pr('agua', AGUA), piedra: px.pr('piedra', PIEDRA), piedraS: px.pr('piedraS', PIEDRA, { SOMBRA: 1 }) });
  return {
    sombra(px) { px.usa('piedraS'); dibuja(gl, mP); },
    dibuja(px) { px.usa('piedra'); dibuja(gl, mP); },
    agua(px, reflejo) { if (reflejo) return; px.usa('agua'); dibuja(gl, m); },
  };
}
