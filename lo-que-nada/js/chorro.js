// Lo que salta: el resoplido, lo que levanta al romper la niebla y al caer, y lo que le va chorreando.
// Son bocanadas sueltas, con su peso y su freno, que se hinchan y se deshacen. La cuenta se hace aquí y se dibujan todas de una vez.
import { CAB, programa } from './gl.js';
import { COMUN, CAPA } from './sombras.js';
const MAX = 520, S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const SOPLO = [COMUN + CAPA.replace('uniform sampler2D', 'uniform vec3 uSol;uniform sampler2D') + `layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform mat4 uVP;uniform vec3 uCam;uniform vec2 uRes;uniform float uEsc;out vec2 q;out float Z,D,R;flat out vec3 F;
void main(){vec2 e=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec4 p=uVP*vec4(a.xyz,1);vec3 d=a.xyz-uCam;D=length(d);d/=D;float ta=0.,t0=min(D,max(0.,(uCam.y-uNivel-40.)/max(-d.y,.02))),ds=(D-t0)/12.;for(int i=0;i<12;i++){vec3 s=uCam+d*(t0+ds*(float(i)+.5));vec4 M=capa(s.xz);ta+=sat((M.x-s.y)/12.)*smoothstep(0.,14.,M.y)*ds;}
 F=vec3(b.x*exp(-ta*uEspeso*.8),b.y,b.z);q=e;R=a.w;Z=p.w;gl_Position=vec4(p.xy+e*a.w*uEsc*vec2(uRes.y/uRes.x,1.),p.zw);if(F.x<.004)gl_Position=vec4(2,2,2,1);}`,
  COMUN + `precision highp sampler3D;in vec2 q;in float Z,D,R;flat in vec3 F;out vec4 o;uniform sampler3D uR;uniform sampler2D uZb;uniform vec3 uSol,uCSol,uAmb,uCam;uniform mat4 uInv;uniform vec2 uRes;uniform float uPolvo;
float lin(float z){return 2.*3.*20000./(20003.-(z*2.-1.)*19997.);}
void main(){float r2=dot(q,q);if(r2>1.)discard;float c=cos(F.y),s=sin(F.y);vec2 g=mat2(c,s,-s,c)*q;vec3 n=textureLod(uR,vec3(g*.17*uPolvo,F.y+F.z*.03),0.).rgb;float a=smoothstep(.10,.62,(1.-r2)*(.35+1.25*n.g)-F.z*.18)*F.x;a*=sat((lin(texelFetch(uZb,ivec2(gl_FragCoord.xy),0).r)-Z)/(R*.7)+.15);if(a<.004)discard;
 vec4 w=uInv*vec4(gl_FragCoord.xy/uRes*2.-1.,1,1);float m=sat(dot(normalize(w.xyz/w.w-uCam),uSol)),lado=.55+.45*dot(q,normalize(vec2(.8,.6)))+.3*(n.r-.5);
 vec3 L=uCSol*(.062+.20*pow(m,6.)+.50*pow(m,40.))*lado*(1.25-.45*a)+uAmb*(.62+.28*q.y)*.98;o=vec4(L*a,a);}`];
export function chorro(g, va) {
  const p = programa(g, ...SOPLO), D = new Float32Array(MAX * 8), v = va(new Float32Array(MAX * 8), [4, 4], null, 1), G = []; let debe = 0; const az = (a, b) => a + (b - a) * Math.random();
  const echa = (x, y, z, vx, vy, vz, r, crece, vida, a, peso, freno) => { if (G.length < MAX) G.push({ p: [x, y, z], v: [vx, vy, vz], r, crece, vida, a, peso, freno, t: 0, s: az(0, 6.28) }); };
  return { limpia() { G.length = 0; },
    // e: qué está echando ahora mismo (lo dice guion.js); punto: lleva un punto del cuerpo al mundo
    paso(dt, e, punto, viento) {
      const cuantos = n => { debe += n * dt; const k = debe | 0; debe -= k; return k; };
      if (e.sopla > 0) for (let i = cuantos(170 * e.sopla); i--;) { const l = Math.random() < .5 ? -1 : 1, q = punto(27.5, 9.2, l * .8), k = az(.72, 1.08); echa(...q, l * az(1, 4.5) + az(-1, 1) - 3, 66 * k * (.5 + .5 * e.sopla), az(-2.5, 2.5), az(1.2, 2.1), az(3.4, 5.6), az(3.4, 6), .85, 6, 1.05); }
      if (e.brote) { const b = e.brote; for (let i = cuantos(150 * b.k); i--;) { const f = az(0, 6.283), c = Math.cos(f), s = Math.sin(f), k = Math.pow(Math.random(), .7); echa(b.x + c * b.r * az(.7, 1.1), 38, b.z + s * b.r * .8, c * az(5, 17), b.v * (.45 + .7 * k), s * az(4, 13), az(2, 4.4), az(4, 7.5), az(3.5, 6.5), .5, 9.8, .32); } }
      if (e.chorrea > 0) for (let i = cuantos(55 * e.chorrea); i--;) { const q = punto(az(12, 150), az(-8, 2), az(-9, 9)); echa(...q, az(-2, 6), az(-3, 9), az(-2, 2), az(1, 2.2), az(2.4, 4), az(1.8, 3.4), .34, 9.8, .45); }
      for (let i = G.length; i--;) { const q = G[i]; q.t += dt; if (q.t > q.vida) { G[i] = G.at(-1); G.pop(); continue; } const f = Math.exp(-q.freno * dt); q.v[1] -= q.peso * dt; q.v[0] = viento[0] + (q.v[0] - viento[0]) * f; q.v[1] *= f; q.v[2] = viento[1] + (q.v[2] - viento[1]) * f; for (const k of [0, 1, 2]) q.p[k] += q.v[k] * dt; }
    },
    pinta(u) { let n = 0; for (const q of G) { const k = q.t / q.vida; D.set([...q.p, q.r + q.crece * Math.sqrt(q.t), q.a * S(0, .06, k) * Math.pow(1 - k, 1.25), q.s, k * 2.4, 0], n++ * 8); } if (!n) return; g.bindBuffer(g.ARRAY_BUFFER, v.b); g.bufferSubData(g.ARRAY_BUFFER, 0, D, 0, n * 8); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); p.usa({ ...u, uPolvo: 1 }); g.bindVertexArray(v.v); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, n); g.disable(g.BLEND); } };
}
