// El teatro: escenario con su decorado, candilejas y telón, los palcos de enfrente y el nuestro, con sus terciopelos.
// Todo lo que queda lejos se pinta una vez con los bordes blandos: hace de desenfoque sin costar nada por fotograma.
import * as T from '../lib/three.min.js';
import { RUIDO } from './materia.js';
import { Perfil, torno, Malla } from './piezas.js';

const V = (x, y, z) => new T.Vector3(x, y, z), lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ORO = 'vec3(.80,.50,.17)';

// Telón de fondo: luna, nubes, un templo y árboles, a brochazos
const FONDO = /* glsl */`varying vec2 vUv; ${RUIDO}
float copa(vec2 p,vec2 c,vec2 r,float s){ vec2 q=(p-c)/r; float n=fbm(p*5.+s)*.9+fbm(p*13.+s)*.35; return smoothstep(1.12,.86,length(q)+n*.62-.2); }
void main(){ vec2 p=(vUv-.5)*vec2(3.,2.); float h=vUv.y;
  vec3 c=mix(vec3(.20,.36,.36),vec3(.016,.055,.095),smoothstep(.22,.95,h)); vec2 lu=p-vec2(.38,.17); float d=length(lu);
  float nu=fbm(p*vec2(1.5,3.4)+vec2(3.,1.)); nu=smoothstep(.40,.78,nu); c+=vec3(.50,.62,.52)*exp(-d*2.3)*.60; c=mix(c,vec3(.40,.52,.50)*(.30+1.2*exp(-d*1.7)),nu*.62);
  c=mix(c,vec3(.97,.95,.74)*1.0,smoothstep(.265,.235,d)*(1.-nu*.35)*(.86+.14*fbm(p*9.)));
  float m1=-.18+.20*fbm(vec2(p.x*1.4+2.,.3)); c=mix(c,vec3(.085,.17,.185),smoothstep(.02,-.02,p.y-m1)); float m2=-.36+.2*fbm(vec2(p.x*1.9+7.,1.3)); c=mix(c,vec3(.045,.10,.105),smoothstep(.02,-.02,p.y-m2));
  // Agua con el camino de la luna
  float ag=smoothstep(-.40,-.44,p.y); c=mix(c,vec3(.05,.12,.13)+vec3(.62,.66,.46)*smoothstep(.30,.0,abs(p.x-.38)+.10*vn(p*vec2(9.,60.)))*(.35+.65*vn(p*vec2(12.,70.))),ag);
  // Templo
  vec2 q=p-vec2(-.60,-.42); float b=.022, te=0., so=0.; te=max(te,smoothstep(b,-b,max(abs(q.x)-.50,abs(q.y-.02)-.045))); te=max(te,smoothstep(b,-b,max(abs(q.x)-.47,abs(q.y-.60)-.045)));
  float fr=max(q.y-.645-(.49-abs(q.x))*.36,.645-q.y); te=max(te,smoothstep(b,-b,fr)); float k=clamp(floor(q.x/.17+.5),-2.,2.); float cx=q.x-k*.17; float co=smoothstep(b,-b,max(abs(cx)-.040,abs(q.y-.31)-.27)); te=max(te,co); so=co*smoothstep(-.03,.045,cx);
  float hu=smoothstep(b,-b,max(abs(q.x)-.44,abs(q.y-.31)-.27)); c=mix(c,vec3(.025,.05,.055),hu*(1.-co)*.86);
  c=mix(c,mix(vec3(.17,.23,.22),vec3(.60,.62,.46),clamp(.12+so*.75*smoothstep(-.55,.5,q.x)+.18*smoothstep(-.3,.5,q.x),0.,1.))*(.55+.8*fbm(p*7.))*(.72+.28*smoothstep(0.,.5,q.y)),te);
  // Suelo y árboles
  float su=-.60+.10*fbm(vec2(p.x*2.,4.)); c=mix(c,vec3(.050,.062,.040),smoothstep(.03,-.03,p.y-su));
  float t=max(copa(p,vec2(-1.42,.38),vec2(.55,.78),1.),copa(p,vec2(1.45,.24),vec2(.50,.86),5.)); t=max(t,smoothstep(.02,-.02,abs(p.x-1.26-.07*sin(p.y*3.))-.045)*step(p.y,.3)); t=max(t,smoothstep(.02,-.02,abs(p.x+1.28+.06*sin(p.y*3.))-.05)*step(p.y,.3));
  float ho=fbm(p*11.+2.); c=mix(c,mix(vec3(.012,.026,.022),vec3(.10,.15,.085),ho*ho*1.3),t);
  c*=.70+.55*fbm(p*vec2(9.,4.)); c=pow(max(c,0.),vec3(1.22)); c*=mix(.35,1.,smoothstep(1.55,.75,length(p-vec2(.25,.1)))); c+=(h21(vUv*911.)-.5)*.012; gl_FragColor=vec4(max(c,0.),1.); }`;

// Los cantantes, vivos: se repintan unas doce veces por segundo. Ella entra en escena con la dama blanca
const CANTAN = /* glsl */`varying vec2 vUv; uniform float t,ella,canta; ${RUIDO}
float seg(vec2 p,vec2 a,vec2 b,float r0,float r1){ vec2 q=p-a,e=b-a; float h=clamp(dot(q,e)/dot(e,e),0.,1.); return length(q-e*h)-mix(r0,r1,h); }
float cono(vec2 p,float y0,float y1,float a,float b,float g){ float k=clamp((y1-p.y)/(y1-y0),0.,1.); return max(abs(p.x)-mix(a,b,pow(k,g)),max(y0-p.y,p.y-y1)); }
vec4 pon(vec4 a,vec3 c,float d,float b){ float k=smoothstep(b,-b,d); return vec4(mix(a.rgb,c,k),max(a.a,k)); }
vec2 gira(float a,float l){ return vec2(cos(a),sin(a))*l; }
void main(){ vec2 p=vec2((vUv.x-.5)*2.,vUv.y-.012); vec4 c=vec4(.03,.04,.04,0.); const float b=.010; float luz=smoothstep(.66,.0,p.y);
  // Coro, en dos grupos
  for(float k=0.;k<10.;k++){ float l=k<5.?-1.:1., m=mod(k,5.); float x=l*(.36+m*.115+.02*sin(k*5.))+.006*sin(t*.55+k*1.7), al=.86+.10*h21(vec2(k,3.)); vec2 q=(p-vec2(x,.035+.022*mod(m,2.)))/al; q.x-=q.y*.02*sin(t*.55+k*1.7);
    float d=cono(q,0.,.40,.040,.092,.8); d=min(d,seg(q,vec2(-.036,.375),vec2(.036,.375),.028,.028)); d=min(d,length((q-vec2(0.,.447))*vec2(1.,.88))-.034);
    vec3 o=mix(vec3(.050,.066,.085),vec3(.125,.062,.050),h21(vec2(k,2.)))*(.42+luz*1.15)*(.80+.30*cos(q.x*62.+k)); c=pon(c,o,d*al,.016); c=pon(c,vec3(.40,.25,.16)*(.5+luz*.6),(length((q-vec2(-l*.006,.440))*vec2(1.1,.9))-.021)*al,.012); c=pon(c,o*.7,seg(q,vec2(-.04,.34),vec2(.012,.275),.017,.012)*al,.014); }
  // Él
  vec2 q=p-vec2(.175+.008*sin(t*.4),0.); q.x-=q.y*.025*sin(t*.4); float g=canta*(.5+.5*sin(t*.62+1.)); vec3 piel=vec3(.76,.48,.30)*(.55+luz*.75), capa=vec3(.36,.040,.034)*(.50+luz*1.1);
  c=pon(c,capa*(.72+.35*cos(q.x*58.+q.y*8.)),cono(q-vec2(.030,0.),.03,.505,.040,.105+.008*sin(t*.8),1.1),b); c=pon(c,vec3(.07,.045,.035),seg(q,vec2(-.022,.20),vec2(-.034,.012),.021,.015),b); c=pon(c,vec3(.07,.045,.035),seg(q,vec2(.020,.20),vec2(.030,.012),.021,.015),b); c=pon(c,vec3(.10,.06,.04),seg(q,vec2(-.034,.012),vec2(-.056,.008),.010,.009),b);
  vec3 tun=vec3(.52,.36,.15)*(.55+luz*.7); c=pon(c,tun*(.85+.22*cos(q.x*88.)),cono(q-vec2(-.002,0.),.165,.49,.040,.056,.7),b); c=pon(c,vec3(.10,.045,.03),max(abs(q.y-.325)-.008,abs(q.x)-.046),b); c=pon(c,piel,seg(q,vec2(0.,.49),vec2(-.002,.53),.015,.013),b);
  c=pon(c,piel*(1.1-.35*smoothstep(.55,.60,q.y)),length((q-vec2(-.004,.562))*vec2(1.12,.92))-.026,b); c=pon(c,vec3(.055,.03,.02),max(length((q-vec2(.007,.574))*vec2(1.,1.))-.030,-(q.x*1.2+.013+(q.y-.574)*-.9)),b); c=pon(c,vec3(.07,.035,.022),length((q-vec2(-.012,.541))*vec2(1.,1.4))-.013,b);
  vec2 co=vec2(-.044,.47)+gira(mix(3.9,3.35,g),.078), ma=co+gira(mix(1.6,2.75,g),.072); c=pon(c,tun*.95,seg(q,vec2(-.036,.475),co,.018,.014),b); c=pon(c,tun*.95,seg(q,co,ma,.014,.010),b); c=pon(c,piel,length(q-ma)-.012,b);
  // Ella
  float an=ella*(1.-ella)*4.; q=p-vec2(mix(1.25,-.15,ella)+.006*sin(t*.5),.006*an*abs(sin(ella*40.))); q.x-=q.y*.03*sin(t*.5); vec3 seda=vec3(.88,.82,.66)*(.42+luz*.82), pi2=vec3(.86,.58,.38)*(.55+luz*.7);
  float an2=clamp((.395-q.y)/.395,0.,1.), w=mix(.027,.168,pow(an2,.58)), pl=.80+.20*cos(q.x/w*9.+sin(an2*3.)*.7); vec3 fa=seda*pl*(1.-.30*smoothstep(.2,1.,abs(q.x/w))); fa=mix(fa,vec3(.62,.12,.10)*(.5+luz*.8),smoothstep(.012,.004,abs(q.y-.075-.018*cos(q.x/w*9.))-.010)); c=pon(c,fa,max(abs(q.x)-w,max(-q.y,q.y-.40)),b);
  c=pon(c,seda*.96,cono(q,.385,.485,.038,.026,.8),b); c=pon(c,pi2,cono(q,.475,.505,.030,.040,1.),b); c=pon(c,pi2,seg(q,vec2(0.,.49),vec2(.003,.535),.012,.011),b); c=pon(c,vec3(.62,.12,.10)*(.6+luz*.6),max(abs(q.y-.397)-.007,abs(q.x)-.030),b);
  float ca=.5+.5*sin(t*.47); vec2 cb=vec2(.004+.004*sin(t*.5),.566); c=pon(c,vec3(.085,.035,.018),length(q-cb-vec2(-.010,.012))-.030,b); c=pon(c,vec3(.085,.035,.018),length(q-cb-vec2(-.036,.016))-.016,b); c=pon(c,pi2*(1.1-.3*smoothstep(.0,.03,q.y-cb.y)),length((q-cb-vec2(.004,-.003))*vec2(1.14,.92))-.0235,b); c=pon(c,vec3(.20,.05,.04),length((q-cb-vec2(.010,-.014))*vec2(1.,mix(2.6,1.,canta*(.5+.5*sin(t*3.1)))))-.0055*step(.05,canta),.006);
  for(float s=-1.;s<2.;s+=2.){ float ab=canta*(s>0.?.55+.45*ca:.75-.4*ca); vec2 ho=vec2(.034*s,.478); float a1=mix(-1.25,.12,ab), a2=mix(-.35,.62,ab); vec2 e=ho+vec2(s,1.)*gira(a1,.076), m=e+vec2(s,1.)*gira(a2*s*s,.074); if(ab<.02) m=mix(m,vec2(.004,.42),1.); c=pon(c,seda*.95,seg(q,ho,mix(ho,e,.55),.020,.016),b); c=pon(c,pi2,seg(q,mix(ho,e,.4),e,.012,.0105),b); c=pon(c,pi2,seg(q,e,m,.0105,.007),b); c=pon(c,pi2,length(q-m)-.010,b); }
  gl_FragColor=c; }`;

// La boca del escenario: marco dorado, y arriba el paño rojo recogido
const BOCA = /* glsl */`varying vec2 vUv; ${RUIDO}
void main(){ vec2 p=(vUv-.5)*vec2(76.,46.); float y=p.y+4.; float arco=11.5+3.2*sqrt(max(0.,1.-pow(p.x/16.5,2.))); float d=max(abs(p.x)-16.5,y-arco-3.); // y: alto sobre el centro
  float a=smoothstep(-.12,.12,d), r=d, ax=abs(p.x); vec3 c=vec3(.13,.012,.014)*(.55+.45*smoothstep(-14.,14.,y));
  float mol=.5+.5*sin(r*4.6); float fl=.5+.5*sin((ax<16.8?p.x:y)*3.4); vec3 oro=${ORO}*(.16+.62*mol*mol*(.65+.35*fl)+.22*smoothstep(.72,1.,fl)*smoothstep(1.,.4,abs(r-1.7)));
  // paneles con filete y medallón
  float px=ax-21.2, py=mod(y+5.,10.)-5.; float re=max(abs(px)-1.05,abs(py)-4.3); c=mix(c,${ORO}*.62,smoothstep(.16,.05,abs(re))); float me=length(vec2(px,py)); c=mix(c,${ORO}*(.30+.35*smoothstep(.75,.2,me)),smoothstep(.82,.70,me)); c+=${ORO}*.12*smoothstep(.2,.05,abs(length(vec2(px,abs(py)-2.2))-.5));
  // columnas acanaladas
  float cx=ax-25.; float co=smoothstep(1.75,1.55,abs(cx)); float can=.72+.28*sin(asin(clamp(cx/1.75,-1.,1.))*11.); c=mix(c,vec3(.50,.34,.19)*(.18+.70*sqrt(max(0.,1.-pow(cx/1.75,2.))))*can,co*step(y,13.)); c=mix(c,${ORO}*(.35+.4*sin(y*7.)*sin(y*7.)),smoothstep(2.5,2.3,abs(cx))*max(smoothstep(1.3,1.1,abs(y-13.8)),smoothstep(.9,.7,abs(y+9.6))));
  c+=${ORO}*.5*smoothstep(.22,.08,abs(ax-28.4)); float en=y-16.8; c=mix(c,${ORO}*(.22+.5*pow(.5+.5*sin(en*3.6),2.)*(.6+.4*sin(p.x*3.))),smoothstep(.1,.3,en)*smoothstep(2.9,2.7,en)*step(17.,ax));
  c=mix(oro,c,smoothstep(2.9,3.15,r));
  // lambrequín
  float s=fract(p.x/8.25+.5)-.5; float bajo=arco+2.6-2.2*(1.-4.*s*s)*.9; float pa=smoothstep(-.1,.1,y-bajo)*step(abs(p.x),16.6)*step(y,arco+3.2); float pl=.5+.5*sin((y-arco)*5.+8.*s*s*4.); vec3 ro=mix(vec3(.055,.002,.003),vec3(.46,.022,.022),pl*pl); ro=mix(ro,${ORO}*.9,smoothstep(.62,.45,y-bajo)); c=mix(c,ro,pa); a=max(a,pa);
  float baj=smoothstep(.12,-.12,y+5.9); c=mix(c,vec3(.10,.035,.018)*(.6+.8*smoothstep(-7.4,-5.9,y)),baj); a=max(a,baj);
  gl_FragColor=vec4(c,a); }`;

// Los pisos de palcos: antepecho dorado, hueco rojo y un globo de gas en cada columna
const PALCOS = /* glsl */`varying vec2 vUv; ${RUIDO}
void main(){ vec2 g=vUv*vec2(6.,4.); vec2 i=floor(g),f=fract(g); float b=.035; vec3 c=vec3(.10,.012,.012)*(.5+.9*smoothstep(1.,.35,f.y)); float s=h21(i);
  c+=vec3(.55,.22,.07)*(.18+.45*s)*exp(-length((f-vec2(.5,.62))*vec2(1.6,1.9))*3.2);
  for(float k=0.;k<3.;k++){ vec2 q=f-vec2(.26+k*.23+.06*h21(i+k),.40+.05*h21(i+k+9.)); float d=min(length(q-vec2(0.,.12))-.042,length(q*vec2(1.,.62))-.075); vec3 t=mix(vec3(.02,.012,.012),h21(i+k*3.)>.5?vec3(.40,.30,.22):vec3(.17,.05,.055),.55); c=mix(c,t,smoothstep(b,-b,d)*step(.3,h21(i*1.7+k))); }
  float an=smoothstep(.36+b,.36-b,f.y); float mo=.45+.55*sin(f.y*52.); vec3 oro=mix(vec3(.42,.30,.19),${ORO},.35+.65*smoothstep(.4,.6,fbm(g*vec2(9.,11.)))); c=mix(c,oro*(.30+.40*mo*mo),an); c=mix(c,vec3(.50,.035,.03),smoothstep(b,0.,abs(f.y-.37)-.02));
  float cx=min(f.x,1.-f.x); c=mix(c,${ORO}*(.25+.55*smoothstep(.07,.0,cx)),smoothstep(.075,.045,cx)); vec2 l=vec2(cx,f.y-.60); float d=length(l*vec2(1.,.72)); c+=vec3(1.,.70,.34)*(smoothstep(.062,.035,d)*1.1+exp(-d*8.)*.55);
  gl_FragColor=vec4(c,1.); }`;

// Damasco rojo de la pared
const DAMASCO = /* glsl */`varying vec2 vUv; ${RUIDO}
void main(){ vec2 p=vUv*vec2(2.,2.); p.x+=.5*floor(p.y); vec2 f=fract(p)-.5; f.x=abs(f.x); float b=.014;
  float og=.40*cos(f.y*3.1416)*(1.-.18*cos(f.y*12.566)); float m=smoothstep(b,-b,abs(f.x-og)-.016); // ojiva
  for(float k=0.;k<5.;k++){ float a=-.05+k*.42; vec2 q=f-vec2(0.,-.14); q=mat2(cos(a),-sin(a),sin(a),cos(a))*q; float l=.33-.045*k; float t=clamp(q.y/l,0.,1.); float w=.058*sin(3.1416*pow(t,.72)); m=max(m,smoothstep(b,-b,abs(q.x)-w)*step(0.,q.y)*step(q.y,l)); }
  m=max(m,smoothstep(b,-b,length((f-vec2(0.,-.22))*vec2(1.,1.5))-.065)); m=max(m,smoothstep(b,-b,max(f.x-.012,abs(f.y+.32)-.07)));
  vec3 c=mix(vec3(.135,.008,.012),vec3(.275,.024,.026),clamp(m,0.,1.)); c*=.84+.32*vn(vUv*vec2(700.,90.)); gl_FragColor=vec4(c,1.); }`;

const SALIDA = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';

export function crearTeatro({ esc, pinta, vivo, fino, reloj, oro, MESA }) {
  const N = fino ? 1024 : 512, tex = { fondo: pinta(FONDO, N), boca: pinta(BOCA, N), palcos: pinta(PALCOS, N, { rep: T.RepeatWrapping }), damasco: pinta(DAMASCO, 512, { rep: T.RepeatWrapping }) };
  const u = { t: reloj, luz: { value: 1 }, luna: { value: 1 }, telon: { value: 0 }, sala: { value: 1 } }, uC = { t: { value: 0 }, ella: { value: 1 }, canta: { value: 1 } }, reparto = vivo(CANTAN, fino ? 1024 : 640, fino ? 512 : 320, uC); tex.cantan = reparto.tex; let firmaC = '', turno = 0, cada = fino ? 5 : 7;
  const lejos = new T.Group(), frente = new T.Group(), detras = new T.Group(); esc.add(lejos, frente, detras);
  const pl = (g, w, h, m, p, ry = 0, orden = 0) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.copy(p); o.rotation.y = ry; o.renderOrder = orden; g.add(o); return o; };
  const plano = (map, cuerpo, mas = {}) => new T.ShaderMaterial({ uniforms: { ...u, tx: { value: map } }, vertexShader: VS, fragmentShader: `varying vec2 vUv; uniform sampler2D tx; uniform float t,luz,luna,telon,sala; void main(){ vec4 c=texture2D(tx,vUv); ${cuerpo} ${SALIDA} }`, ...mas }), ALFA = { transparent: true, depthWrite: false };

  // ---------- escenario, mirando hacia nosotros ----------
  const Z = 40, PISO = -5.6;
  { const o = pl(lejos, 108, 34, plano(tex.fondo, 'c.rgb*=vec3(.62,.92,1.05)*luna*1.15; c.rgb+=c.rgb*vec3(1.5,.85,.38)*luz*smoothstep(.55,.08,vUv.y); gl_FragColor=vec4(c.rgb,1.);'), V(0, 8.4, Z + 24), Math.PI, -20), q = o.geometry.attributes.uv; for (let k = 0; k < q.count; k++) q.setX(k, (q.getX(k) - 0.5) * 2 + 0.5); }
  { const g = new T.PlaneGeometry(50, 26); g.rotateX(-Math.PI / 2); const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: `varying vec2 vUv; uniform float luz,luna; void main(){ float f=vUv.y; float ta=.8+.2*sin(vUv.x*150.); vec3 c=vec3(.30,.17,.08)*ta*(luz*(1.5*exp(-f*3.)+.12)*vec3(1.,.72,.42)+luna*.28*vec3(.5,.9,1.)); gl_FragColor=vec4(c,1.); ${SALIDA} }` })); m.position.set(0, PISO, Z + 13); m.rotation.y = Math.PI; m.renderOrder = -19; lejos.add(m); }
  const cantantes = pl(lejos, 34, 17, plano(tex.cantan, 'c.rgb*=vec3(1.,.78,.50)*luz*1.5+vec3(.40,.70,.85)*luna*(.10+.32*luz); gl_FragColor=c;', ALFA), V(-1, PISO + 8.3, Z + 7), Math.PI, -18);
  const telon = pl(lejos, 34, 27, new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, vertexShader: 'varying vec2 vUv; uniform float t,telon; void main(){ vUv=uv; vec3 p=position; p.y+=(1.-telon)*25.; p.x+=sin(t*1.1+uv.y*4.)*.10*(1.-uv.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader: `varying vec2 vUv; uniform float luz,sala; void main(){ float x=vUv.x*34., f=.5+.5*sin(x*2.6+.7*sin(x*.9)+.35*sin(vUv.y*5.+x)); f=pow(f,1.5); vec3 c=mix(vec3(.05,.001,.003),vec3(.62,.035,.03),f); float y=vUv.y; float g=smoothstep(.075,.066,y)*smoothstep(.0,.004,y); g=max(g,smoothstep(.008,.004,abs(y-.10))); c=mix(c,${ORO}*(.45+.75*f),g); c*=vec3(1.,.80,.60)*(.34*sala+1.1*luz*exp(-y*3.6)); gl_FragColor=vec4(c,1.); ${SALIDA} }` }), V(0, 7.6, Z + 1.6), Math.PI, -17); telon.frustumCulled = false;
  pl(lejos, 76, 46, plano(tex.boca, 'float al=c.a; c.rgb*=vec3(1.,.82,.60)*(.62*sala+.55*luz*smoothstep(.95,.2,vUv.y)); gl_FragColor=vec4(c.rgb,al);', ALFA), V(0, 4, Z), Math.PI, -16);
  pl(lejos, 40, 16, new T.ShaderMaterial({ ...ALFA, blending: T.AdditiveBlending, uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 vUv; uniform float luz,telon; void main(){ float x=abs(vUv.x-.5)*2.; gl_FragColor=vec4(vec3(1.,.55,.22)*luz*.42*exp(-vUv.y*3.6)*smoothstep(1.,.55,x)*smoothstep(0.,.03,vUv.y),1.); }' }), V(0, PISO + 7.6, Z - 0.6), Math.PI, -14);
  for (const s of [-1, 1]) { const m = plano(tex.palcos, 'gl_FragColor=vec4(c.rgb*sala*1.05,1.);'); const o = pl(lejos, 44, 34, m, V(s * 31, 5, 21), -s * (Math.PI - 1.12), -21); o.scale.x = 1.15; }
  { const m = new T.Mesh(new T.PlaneGeometry(130, 70), new T.MeshBasicMaterial({ color: 0x120204 })); m.position.set(0, 4, Z + 30); m.rotation.y = Math.PI; m.renderOrder = -22; lejos.add(m); }

  // Candilejas, atriles y araña: discos de luz desenfocados, en una sola malla
  { const p = [], d = [], k = [], ix = []; const disco = (x, y, z, r, i, e) => { const b = p.length / 3; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(x, y, z); d.push(a, c, r, i); k.push(e); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    for (let n = 0; n < 17; n++) disco((n - 8) * 1.95, PISO + 0.7, Z - 0.4 - 1.6 * (1 - ((n - 8) / 8) ** 2), 0.62, 1, 0); for (let n = 0; n < 12; n++) disco((n - 5.5) * 2.9 + Math.sin(n * 7) * 0.7, PISO - 2.2 + Math.sin(n * 3.3) * 0.5, Z - 5 - 2 * Math.sin(n * 2.1), 0.42, 0.5, 1);
    for (let n = 0; n < 26; n++) { const a = n * 2.4, R = 1.3 + 3.2 * Math.sqrt(n / 26); disco(Math.cos(a) * R, 21 + (n % 5) * 0.75, 24 + Math.sin(a) * R, 0.5, 0.75, 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('d', new T.Float32BufferAttribute(d, 4)); g.setAttribute('k', new T.Float32BufferAttribute(k, 1)); g.setIndex(ix);
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: u, vertexShader: 'attribute vec4 d; attribute float k; varying vec4 v; uniform float luz,sala,t; void main(){ v=d; v.w*=(k<.5?luz:sala)*(.94+.06*sin(t*(5.+k)+position.x*3.)); vec4 q=viewMatrix*vec4(position,1.); q.xy+=d.xy*d.z*2.6; gl_Position=projectionMatrix*q; }', fragmentShader: 'varying vec4 v; void main(){ float r=length(v.xy)*2.6; float a=smoothstep(1.,.80,r)*(.72+.28*smoothstep(.4,1.,r))*.62+.20*exp(-r*1.5)*smoothstep(2.6,1.4,r); gl_FragColor=vec4(vec3(1.,.57,.24)*a*v.w*.86,1.); }' })); m.frustumCulled = false; m.renderOrder = -15; lejos.add(m); }

  // ---------- nuestro palco ----------
  const terciopelo = (color, mas = {}) => { const m = new T.MeshStandardMaterial({ color, roughness: 0.92, envMapIntensity: 0.35, ...mas }); m.onBeforeCompile = (s) => { s.uniforms.uSala = u.sala; s.uniforms.uLuz = u.luz; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vT; uniform float uSala,uLuz;').replace('#include <opaque_fragment>', 'float vb=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.6); outgoingLight+=diffuseColor.rgb*vb*vec3(1.5,1.1,.9)*(.35*uSala+.25*uLuz);\n#ifdef FLECO\nfloat fl=smoothstep(.915,.93,vT.y); outgoingLight=mix(outgoingLight,vec3(.62,.36,.11)*(.18+.55*pow(.5+.5*sin(vT.x*900.),2.))*(.35+.5*uSala),fl);\n#endif\n#include <opaque_fragment>'); }; return m; };
  const rejilla = (nx, ny, fn) => { const p = [], uv = [], ix = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { p.push(...fn(i / nx, j / ny)); uv.push(i / nx, j / ny); if (i < nx && j < ny) { const b = j * (nx + 1) + i; ix.push(b, b + nx + 1, b + 1, b + 1, b + nx + 1, b + nx + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const rojo = terciopelo(0x6d0a10, { side: T.DoubleSide }), fleco = terciopelo(0x6d0a10, { side: T.DoubleSide }); fleco.defines = { ...fleco.defines, FLECO: '' }; fleco.customProgramCacheKey = () => 'fleco'; rojo.customProgramCacheKey = () => 'rojo';
  const colgado = [];
  for (const s of [-1, 1]) { // cortinas recogidas
    const g = rejilla(fino ? 90 : 60, 40, (a, v) => { const y = 17 - v * 27, at = ss(17, 1.2, y), ab = ss(1.2, -6, y), w = 6.6 - 5.2 * at ** 1.5 + 1.5 * ab, fr = 0.34 * (0.5 + 0.7 * (1 - at) + 0.5 * ab), x = a * w; return [-s * x, y + 0.5 * a * (1 - at), fr * Math.sin(a * 52) + 0.12 * Math.sin(a * 23 + y * 0.35)]; });
    const m = new T.Mesh(g, rojo), c = new T.Group(); m.receiveShadow = false; c.add(m); const b = new T.Mesh(new T.TorusGeometry(0.98, 0.13, 8, 26), oro); b.scale.set(0.95, 0.5, 0.7); b.rotation.x = Math.PI / 2; b.position.set(-s * 0.75, 1.2, 0); c.add(b);
    const bo = new Malla(); torno(bo, new Perfil(0, -2.1).a(0.3, -2.05).a(0.2, -0.9).c(0.3, -0.7, 0.3, -0.3, 0.1, -0.2, 6).a(0.03, 0), 14); const q = new T.Mesh(bo.geometria(), new T.MeshStandardMaterial({ color: 0xb07a2c, roughness: 0.6, metalness: 0.4 })); q.position.set(-s * 0.9, 1.0, -0.75); c.add(q); c.userData.s = s; colgado.push(c); frente.add(c);
  }
  { const g = rejilla(fino ? 160 : 96, 26, (a, v) => { const n = a * 5, f = n - Math.floor(Math.min(n, 4.999)), h = Math.sin(Math.PI * f), y = 26 - v * (13.6 + 1.9 * h); return [(a - 0.5) * 34, y, -0.5 - 0.5 * h * v + 0.16 * Math.sin(v * 46 - h * 2) * (0.3 + h)]; }); const m = new T.Mesh(g, fleco); m.position.z = 11.4; frente.add(m); }
  { // antepecho acolchado
    const y = -2.0, g = rejilla(40, 14, (a, v) => { const an = Math.PI * (v * 1.15 - 0.07); return [(0.5 - a) * 44, y + Math.sin(an) * 0.52 * (1 - 0.06 * Math.pow(Math.abs(Math.sin(a * 40 * Math.PI / 2)), 8)), 11.6 - Math.cos(an) * 1.0]; }); const m = new T.Mesh(g, rojo); m.receiveShadow = true; frente.add(m);
    const ca = (h, z, yy, ma) => { const o = new T.Mesh(new T.BoxGeometry(44, h, 0.3), ma); o.position.set(0, yy, z); frente.add(o); }; ca(0.16, 10.62, y - 0.02, oro); ca(4.2, 10.8, y - 2.3, new T.MeshStandardMaterial({ map: tex.damasco, roughness: 0.8 })); ca(0.12, 10.6, y - 0.9, oro);
  }
  const pared = new T.MeshStandardMaterial({ map: tex.damasco, roughness: 0.7, envMapIntensity: 0.5 }), muro = (g, w, h, p, ry) => { const o = pl(g, w, h, pared, p, ry), q = o.geometry.attributes.uv; for (let k = 0; k < q.count; k++) q.setXY(k, q.getX(k) * w / 5, q.getY(k) * h / 5); return o; };
  const FZ = -15; muro(detras, 34, 30, V(0, 5, FZ), 0); muro(detras, 27, 30, V(-17, 5, -1.5), Math.PI / 2); muro(detras, 27, 30, V(17, 5, -1.5), -Math.PI / 2);
  { // espejo que devuelve el escenario, con marco dorado
    const e = pl(detras, 9, 12, new T.ShaderMaterial({ uniforms: { ...u, a: { value: tex.fondo }, b: { value: tex.cantan } }, vertexShader: 'varying vec2 vUv; varying vec3 w; void main(){ vUv=uv; w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
      fragmentShader: /* glsl */`varying vec2 vUv; varying vec3 w; uniform sampler2D a,b; uniform float luz,luna,telon,sala; void main(){ vec3 d=reflect(normalize(w-cameraPosition),vec3(0.,0.,1.)); vec3 q=w+d*((${(Z + 24).toFixed(1)}-w.z)/max(d.z,.05)); vec2 h=vec2(.5-q.x/54.,(q.y+8.6)/34.); vec3 c=vec3(.03,.008,.006)*sala; vec3 q2=w+d*((${(Z).toFixed(1)}-w.z)/max(d.z,.05)); float bo=smoothstep(16.8,16.,abs(q2.x))*smoothstep(14.,13.,q2.y)*smoothstep(-6.2,-5.6,q2.y);
        vec3 f=texture2D(a,h).rgb*(vec3(.62,.92,1.05)*luna*1.15+vec3(1.5,.85,.38)*luz*smoothstep(.55,.08,h.y)); vec3 q3=w+d*((47.-w.z)/max(d.z,.05)); vec2 h3=vec2(.5-(q3.x+1.)/34.,(q3.y+5.8)/17.); if(h3.x>0.&&h3.x<1.&&h3.y>0.&&h3.y<1.){ vec4 g=texture2D(b,h3); f=mix(f,g.rgb*(vec3(1.,.78,.5)*luz*1.5+vec3(.45,.72,.85)*luna*.42),g.a); } vec3 te=mix(vec3(.05,.002,.003),vec3(.55,.03,.03),pow(.5+.5*sin(q2.x*2.6),1.5))*(.3*sala+.8*luz*smoothstep(12.,-5.,q2.y)); float ba=smoothstep(-.3,.3,q2.y-(19.-telon*25.)); c=mix(c,mix(f,te,ba),bo); c+=vec3(.6,.35,.12)*.5*smoothstep(1.6,.4,abs(max(abs(q2.x)-17.2,q2.y-15.)))*sala; vec2 bo2=min(vUv,1.-vUv)*vec2(9.,12.); float bi=min(bo2.x,bo2.y); c*=vec3(.74,.72,.62)*mix(.45,1.,smoothstep(0.,2.2,bi)); c+=vec3(.10,.05,.02)*sala*(.35+.65*smoothstep(.35,.0,abs(bi-.45))); gl_FragColor=vec4(c,1.); ${SALIDA} }` }), V(0, 6.6, FZ + 0.15));
    const m = new Malla(), marco = (w, h, x, y) => { const o = new T.Mesh(new T.BoxGeometry(w, h, 0.5), oro); o.position.set(x, 6.6 + y, FZ + 0.25); detras.add(o); }; marco(10.2, 0.62, 0, 6.2); marco(10.2, 0.62, 0, -6.2); marco(0.62, 12.6, 4.75, 0); marco(0.62, 12.6, -4.75, 0); marco(3.4, 0.5, 0, 6.75); marco(1.7, 0.5, 0, 7.15);
  }
  // Apliques de gas
  const globos = [], gGlobo = (() => { const m = new Malla(); torno(m, new Perfil(0.24, -0.62).c(0.62, -0.5, 0.8, -0.1, 0.66, 0.3, 10).c(0.56, 0.6, 0.34, 0.66, 0.36, 0.9, 7).a(0.42, 1.0), 26); return m.geometria(); })(), gBrazo = (() => { const m = new Malla(); torno(m, new Perfil(0, -1.5).bola(0.17, -1.5, 80, 6).a(0.07, -1.25).a(0.07, -0.85).toro(0.1, -0.72).a(0.3, -0.66).a(0.27, -0.58), 18); return m.geometria(); })();
  for (const x of [-9, 9]) { const g = new T.Group(); g.position.set(x, 5.4, FZ + 2.2); const m = new T.Mesh(gGlobo, new T.MeshBasicMaterial({ color: 0xffd08a, side: T.DoubleSide })); globos.push(m.material); g.add(m, new T.Mesh(gBrazo, oro)); const b = new T.Mesh(new T.TorusGeometry(1.1, 0.075, 8, 22, Math.PI), oro); b.rotation.set(0, Math.PI / 2, Math.PI); b.position.set(0, -1.35, -1.1); g.add(b); const p = new T.Mesh(new T.BoxGeometry(0.7, 2, 0.14), oro); p.position.set(0, -1.2, -2.1); g.add(p);
    const h = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: u, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv*2.-1.; vec4 q=modelViewMatrix*vec4(0.,.1,.3,1.); q.xy+=position.xy*13.; gl_Position=projectionMatrix*q; }', fragmentShader: 'varying vec2 vUv; uniform float sala; void main(){ float d=length(vUv); gl_FragColor=vec4(vec3(1.,.58,.22)*(pow(max(0.,1.-d),3.)*.42+exp(-d*13.)*.4)*sala,1.); }' })); h.frustumCulled = false; h.renderOrder = 7; g.add(h); detras.add(g); }

  // ---------- la mesa vestida ----------
  const R = 9.5, tela = terciopelo(0x4d070d); const base = tela.onBeforeCompile; tela.metalness = 0; tela.customProgramCacheKey = () => 'mesa';
  tela.onBeforeCompile = (s) => { base(s); s.vertexShader = s.vertexShader.replace('vT=uv;', 'vT=position.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${RUIDO}`).replace('#include <map_fragment>', /* glsl */`#include <map_fragment>
    float rr=length(vT), an=atan(vT.y,vT.x); float g1=smoothstep(.035,.02,abs(rr-8.86))+smoothstep(.02,.008,abs(rr-8.20)); float on=8.52+.17*sin(an*48.); g1+=smoothstep(.05,.025,abs(rr-on))+smoothstep(.085,.06,length(vec2(fract(an*48./6.2832)-.25,0.)*1.1)+abs(rr-8.52)*.9); g1=clamp(g1,0.,1.)*step(rr,9.4);
    float pelo=fbm(vT*vec2(1.3,1.1))*.5+vn(vT*42.)*.22; diffuseColor.rgb*=.66+.75*pelo; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.36,.10)*(.6+.5*sin(an*900.)*sin(rr*90.)),g1);`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.45,g1);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=g1*.55;'); };
  { const g = rejilla(fino ? 180 : 120, 12, (a, v) => { const an = -a * Math.PI * 2; if (v < 0.51) { const r = R * v / 0.5; return [Math.cos(an) * r, MESA, Math.sin(an) * r]; } const k = (v - 0.5) / 0.5, r = R + 0.12 + k * (0.5 + 0.35 * Math.sin(an * 22)); return [Math.cos(an) * r, MESA - 0.15 - k * 7, Math.sin(an) * r]; }); const m = new T.Mesh(g, tela); m.receiveShadow = true; esc.add(m); }

  // Gemelos de nácar y el programa de la noche
  { const g = new T.Group(), nacar = new T.MeshStandardMaterial({ color: 0xe6dccb, roughness: 0.22, envMapIntensity: 1.6 }), m = new Malla(); torno(m, new Perfil(0.30, 0).toro(0.03, 0.08).a(0.29, 0.5).toro(0.03, 0.58), 26); const n = new Malla(); torno(n, new Perfil(0.31, 0.58).c(0.34, 0.85, 0.43, 1.0, 0.46, 1.28, 8).a(0.44, 1.28), 26); const o = new Malla(); torno(o, new Perfil(0.46, 1.26).toro(0.045, 1.4).a(0.38, 1.4).a(0.36, 1.3).a(0, 1.32), 26);
    for (const x of [-0.5, 0.5]) for (const [q, ma] of [[m, oro], [n, nacar], [o, oro]]) { const h = new T.Mesh(q.geometria(), ma); h.position.x = x; h.castShadow = h.receiveShadow = true; g.add(h); } const b = new T.Mesh(new T.BoxGeometry(0.6, 0.1, 0.16), oro); b.position.y = 1.0; const b2 = b.clone(); b2.position.y = 0.35; g.add(b, b2); g.rotation.set(-Math.PI / 2, 0, 0); const e = new T.Group(); e.add(g); e.position.set(-6.6, MESA + 0.46, 3.0); e.rotation.y = 0.7; esc.add(e); }
  { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 768; x.fillStyle = '#e9dcbd'; x.fillRect(0, 0, 512, 768); x.strokeStyle = x.fillStyle = '#3a1a12'; x.lineWidth = 5; x.strokeRect(28, 28, 456, 712); x.lineWidth = 1.5; x.strokeRect(40, 40, 432, 688); x.textAlign = 'center'; const l = (t, y, s, f = 'Besley') => { x.font = `${s}px ${f}, Georgia, serif`; x.fillText(t, 256, y); }; l('OPÉRA', 178, 88); x.fillRect(196, 228, 120, 3); l('Paris, 1858', 290, 36, 'Libre Caslon Text'); for (let k = 0; k < 9; k++) { x.globalAlpha = 0.6; const w = [280, 210, 320, 180, 300, 240, 200, 310, 160][k]; x.fillRect(256 - w / 2, 370 + k * 34, w, 5); } x.globalAlpha = 1;
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const g = rejilla(8, 2, (a, v) => [(a - 0.5) * 2.5, 0.02 + 0.10 * Math.pow(Math.abs(a - 0.45) * 2, 2.4), (v - 0.5) * 3.7]), q = g.attributes.uv; for (let k = 0; k < q.count; k++) q.setY(k, 1 - q.getY(k)); const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: t, roughness: 0.85, side: T.DoubleSide, envMapIntensity: 0.4 })); m.position.set(-6.7, MESA, -1.4); m.rotation.y = 0.42; m.castShadow = m.receiveShadow = true; esc.add(m); }

  return {
    u, frente, detras, cantantes,
    /** Ajusta el decorado a la forma de la pantalla y esconde lo que quedaría entre la cámara y la mesa. */
    mira(cam, vertical) { frente.visible = cam.position.z < 7; detras.visible = cam.position.z > -9; lejos.visible = cam.position.z < 20; const X = vertical ? 9.6 : 16.5; for (const c of colgado) c.position.set(c.userData.s * X, 0, 11.4); },
    /** Repinta el reparto si toca. */
    anima() { const q = Math.max(uC.ella.value, 0).toFixed(3) + uC.canta.value.toFixed(2); if (++turno < cada && q === firmaC) return; const v = reloj.value.toFixed(3) + q; if (turno >= cada) { turno = 0; if (v === firmaC) return; } firmaC = q; uC.t.value = reloj.value; reparto.pinta(); },
    menos() { cada = 20; },
    pon(e) { uC.ella.value = e.ella ?? 1; uC.canta.value = e.canta ?? 1; u.luz.value = e.candilejas; u.luna.value = e.luna; u.telon.value = e.telon; u.sala.value = e.sala; for (const g of globos) g.color.setRGB(1.5, 0.98, 0.5).multiplyScalar(0.15 + e.sala); },
  };
}
