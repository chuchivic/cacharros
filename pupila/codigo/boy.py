import os; RAIZ=os.environ.get('CORTO',os.getcwd())   # carpeta de trabajo: assets/, tex/, seq/, out/, film/
import bpy,sys,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from human import *
from mathutils import Vector
a=sys.argv; MODE=a[1]; RES=float(a[2]); SPP=int(a[3]); OUT=a[4]
BROW='eyebrow011'; LASH='eyelashes01'
HAIR=a[6] if len(a)>6 else 'short02'
import json
Q=dict(lift=0.,blink=0.,zoom=1.,res=None); Q.update(json.loads(a[7]) if len(a)>7 else {})
lf=Q['lift']; bl=Q['blink']; mixv=lambda p,q: p+(q-p)*lf
u='expression/units/caucasian/'
T=[('macrodetails/caucasian-male-child.target',1),('macrodetails/universal-male-child-averagemuscle-averageweight.target',.45),('macrodetails/universal-male-child-minmuscle-minweight.target',.55),
   ('macrodetails/height/male-child-averagemuscle-averageweight-minheight.target',.35),
   ('head/head-age-decr.target',.8),('head/head-round.target',.2),
   (u+'mouth-open.target',.0),(u+'eyebrows-right-up.target',.55)]
T+= [(u+'eye-left-closure.target',max(1-lf*1.5,bl if lf>.6 else 0)),(u+'eyebrows-left-down.target',.5*(1-lf)),(u+'eyebrows-left-up.target',.55*lf),(u+'mouth-corner-puller.target',.35+.45*lf),(u+'mouth-open.target',.11*lf),(u+'eye-right-closure.target',bl)] if MODE!='eye' else [(u+'eye-right-opened-up.target',.45*(1-bl)),(u+'eye-right-closure.target',bl)]
T=[x for x in T if x[1]>0]
V,vt,fv,ft=make_child(T)
rig=Rig(V); X=[1,0,0]
rig.solve()
for n,d in(('spine04',3),('spine03',4),('spine02',4),('spine01',4),('neck01',10),('neck02',5),('neck03',-8),('head',-42)): rig.R[n]=rot(X,d)
rig.R['head']=rot([0,0,1],-3)@rig.R['head']
rig.solve()
parts={'body':(V,rig.W,vt,fv,ft)}
prox={}
for name,p in(('hair','hair/'+HAIR+'/'+HAIR),('shirt','clothes/male_casualsuit02/male_casualsuit02'),('eyes','eyes/high-poly/high-poly'),('brow','eyebrows/'+BROW+'/'+BROW+''),('lash','eyelashes/'+LASH+'/'+LASH+'')):
    P=load_proxy(p); W=(rig.W[P['refs']]*np.abs(P['w'])[:,:,None]).sum(1); W/=W.sum(1,keepdims=True)
    parts[name]=(fit(P,V),W,P['vt'],P['fv'],P['ft']); prox[name]=P
eyeR=parts['eyes'][0][parts['eyes'][0][:,0]<0]; c0=(eyeR.max(0)+eyeR.min(0))/2; front0=np.array([c0[0],c0[1],eyeR[:,2].max()])
c=rig.pt('head',c0); fr=rig.pt('head',front0); g=rig.M['head'][0]@np.array([0,0,1.]); g/=np.linalg.norm(g)
print('gaze',g,'elev',np.degrees(np.arcsin(g[1])))
up=np.cross(g,[1,0,0]); up=up if up[1]>0 else -up; up/=np.linalg.norm(up); sd=np.cross(up,g)
C0=c.copy()
def pose_lift():
    global c
    for n in rig.R: rig.R[n]=np.eye(3)
    for n,p,q in(('spine04',3,2),('spine03',4,2),('spine02',4,1),('spine01',4,1),('neck01',10,2),('neck02',5,0),('neck03',-8,-5),('head',-42,-31)): rig.R[n]=rot(X,mixv(p,q))
    rig.R['head']=rot([0,1,0],-26*lf)@rot([0,0,1],-3*(1-lf))@rig.R['head']; rig.R['neck02']=rot([0,1,0],-10*lf)@rig.R['neck02']; rig.solve()
if lf>0: pose_lift()
eye0=fr+g*.17                       # borde del ocular
# manos: derecha al enfoque, izquierda sujeta el tubo por debajo
PALM={'R':np.array([1.,0,0])+.35*up,'L':up*1.+np.array([-.5,0,0])}
def pose_hand(side,t,offs,pole,curl):
    tgt=eye0+g*t+offs; rig.ik(side,tgt,np.array(pole,float))
    w='wrist.'+side; s=-1 if side=='R' else 1
    hd=rig.head('finger3-1.'+side)-rig.head(w); rig.aim(w,hd,g*.55+up*.62-np.array([s*.35,0,0]))
    # palma hacia el tubo
    f=rig.head('finger3-1.'+side)-rig.head(w); f/=np.linalg.norm(f)
    acr=rig.head('finger2-1.'+side)-rig.head('finger5-1.'+side); acr-=f*(acr@f); acr/=np.linalg.norm(acr)
    pn=np.cross(f,acr)*(-1 if side=='R' else 1); want=PALM[side]; want-=f*(want@f); want/=np.linalg.norm(want)
    ang=np.degrees(np.arctan2(np.cross(pn,want)@f,pn@want)); print(side,'twist',ang)
    Rp=rig.M[rig.b[w][2]][0]; rig.R[w]=Rp.T@rot(f,ang)@Rp@rig.R[w]; rig.solve()
    f=rig.head('finger3-1.'+side)-rig.head(w); acr=rig.head('finger2-1.'+side)-rig.head('finger5-1.'+side); acr/=np.linalg.norm(acr)
    for k in range(2,6):
        for j in range(1,4):
            n=f'finger{k}-{j}.{side}'; Rp=rig.M[rig.b[n][2]][0]
            rig.R[n]=Rp.T@rot(acr,curl[j-1]*(1 if side=='R' else -1)*SGN)@Rp@rig.R[n]; rig.solve()
SGN=float(a[5]) if len(a)>5 else 1
if MODE!='eye': pose_hand('R',1.0,np.array([-.42,0,0])-up*.78,[-.15,-1,-.45],[18,34,24])
if MODE!='eye': pose_hand('L',2.3,np.array([.25,0,0])-up*.95,[.2,-1,-.2],[18,34,24])
# ---------- escena
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
B=lambda p: Vector((p[0],-p[2],p[1]))
def img(p): return bpy.data.images.load(p)
def mat(name,col=None,tex=None,rough=.6,alpha=False,mul=None,emit=None,spec=.3,hue=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=rough
    b.inputs['Specular IOR Level'].default_value=spec
    if tex:
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=img(tex); o=t.outputs['Color']
        if mul:
            x=nt.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; x.inputs[7].default_value=(*mul,1); nt.links.new(o,x.inputs[6]); o=x.outputs[2]
        nt.links.new(o,b.inputs['Base Color'])
        if alpha: nt.links.new(t.outputs['Alpha'],b.inputs['Alpha'])
    elif col: b.inputs['Base Color'].default_value=(*col,1)
    if emit: b.inputs['Emission Color'].default_value=(*emit[0],1); b.inputs['Emission Strength'].default_value=emit[1]
    return m
def mesh(name,v,f,vt=None,ft=None,m=None,sub=1):
    fl=[list(dict.fromkeys(q)) for q in f.tolist()]
    me=bpy.data.meshes.new(name); me.from_pydata([B(p) for p in v],[],fl); 
    if vt is not None:
        uv=me.uv_layers.new(name='u'); li=0
        for q,t in zip(f.tolist(),ft.tolist()):
            seen=set()
            for a_,b_ in zip(q,t):
                if a_ in seen: continue
                seen.add(a_); uv.data[li].uv=vt[b_]; li+=1
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); o=bpy.data.objects.new(name,me); sc.collection.objects.link(o)
    if m: me.materials.append(m)
    if sub: s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=sub
    return o
skin=mat('skin',tex=DB+'/skins/textures/young_lightskinned_male_diffuse2.png',rough=.5)
sb=skin.node_tree.nodes['Principled BSDF']; sb.inputs['Subsurface Weight'].default_value=(.12 if MODE=='eye' and Q['zoom']==1 else 0.); sb.inputs['Subsurface Radius'].default_value=(.1,.04,.02)
M={'body':skin,'hair':mat('hair',tex=DB+'/hair/'+HAIR+'/'+HAIR+'_diffuse.png',alpha=True,rough=.45,mul=(1.9,1.35,1.0)),
 'shirt':mat('shirt',col=(.50,.055,.035),rough=.85),'eyes':mat('eyes',tex=DB+'/eyes/materials/brownlight_eye.png',rough=.04,alpha=True,spec=.8),
 'brow':mat('brow',tex=DB+'/eyebrows/'+BROW+'/'+BROW+'.png',alpha=True),'lash':mat('lash',tex=DB+'/eyelashes/'+LASH+'/'+LASH+'.png',alpha=True)}
nt=M['shirt'].node_tree; n1=nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=.9; n1.inputs['Detail'].default_value=1.5; n1.inputs['Distortion'].default_value=1.6
tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1.5,.7); mp.inputs['Rotation'].default_value=(.5,.3,0); bu=nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.9; bu.inputs['Distance'].default_value=.55
nt.links.new(tc.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],n1.inputs['Vector']); nt.links.new(n1.outputs[0],bu.inputs['Height']); nt.links.new(bu.outputs[0],nt.nodes['Principled BSDF'].inputs['Normal'])
import os
hide=np.zeros(len(V),bool); hide[np.array(prox['shirt']['dele'],int)]=True
for n,(v,W,uv,f,t) in parts.items():
    P=rig.skin(v,W)
    if n=='body': k=~hide[f].any(1); f=f[k]; t=t[k]
    mesh(n,P,f,uv,t,M[n],2 if n in('body','eyes') else 1)
# telescopio (eje g), radios en dm
def lathe(name,prof,m,org=eye0,seg=64):
    vs=[];fs=[]
    for t,r in prof:
        for i in range(seg):
            q=2*np.pi*i/seg; vs.append(org+g*t+r*(np.cos(q)*up+np.sin(q)*sd))
    for i in range(len(prof)-1):
        for j in range(seg): fs.append([i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j])
    o=mesh(name,np.array(vs),np.array(fs),m=m,sub=0); 
    return o
blk=mat('blk',col=(.018,.02,.028),rough=.35); wh=mat('wh',col=(.78,.80,.80),rough=.32); br=mat('br',col=(.62,.36,.10),rough=.3)
lathe('ocular',[(.0,.10),(0,.17),(.12,.19),(.32,.19),(.34,.155),(.62,.155),(.62,.21),(.9,.21)],blk)
lathe('foc',[(.9,.18),(1.55,.18),(1.55,.27),(1.62,.30),(2.0,.36),(2.0,.44)],br)
lathe('tubo',[(2.0,.42),(9.2,.42)],wh)
lathe('anillo1',[(3.9,.42),(3.9,.47),(4.15,.47),(4.15,.42)],blk); lathe('anillo2',[(5.9,.42),(5.9,.47),(6.15,.47),(6.15,.42)],blk)
lathe('parasol',[(8.6,.42),(8.6,.53),(10.4,.53),(10.4,.49),(8.7,.49)],blk)
lathe('buscador',[(3.1,.0),(3.1,.09),(3.4,.10),(3.4,.075),(5.0,.075),(5.1,.13),(5.7,.13),(5.7,0)],blk,org=eye0+up*.68)
for t in(3.75,4.75): lathe('sop',[(0,.05),(.1,.05)],blk,org=eye0+g*t+up*.5)
# trípode
def rod(p,q,r,m):
    d=q-p; L=np.linalg.norm(d); d/=L; x=np.cross(d,[.3,.2,.9]); x/=np.linalg.norm(x); y=np.cross(d,x); vs=[p+k*d*L+r*(np.cos(z)*x+np.sin(z)*y) for k in(0,1) for z in np.linspace(0,2*np.pi,20,False)]
    mesh('rod',np.array(vs),np.array([[j,(j+1)%20,20+(j+1)%20,20+j] for j in range(20)]),m=m,sub=0)
hub=eye0+g*5.0-up*.95; rod(eye0+g*5-up*.4,hub,.16,blk)
for d in([-2.6,-13,1.6],[2.6,-13,1.6],[1.5,-26,-.5]): rod(hub,hub+np.array(d,float),.13,mat('w',col=(.30,.15,.06)))
# ---------- luces y cámara
def area(loc,tgt,size,pw,col):
    l=bpy.data.lights.new('a','AREA'); l.size=size; l.energy=pw; l.color=col; o=bpy.data.objects.new('a',l); o.location=B(loc); o.rotation_euler=(B(tgt)-o.location).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
C=C0
area(C+np.array([-9,1.5,-7]),C,3.0,1500,(1,.60,.28))      # lámpara de la habitación, detrás
area(C+np.array([-6,6,12]),C,3.0,1150,(.36,.60,1))         # luz de luna, delante
area(C+np.array([8,5,2]),C,3,500,(.35,.5,1))
area(C+np.array([-7,-3.5,6]),C+np.array([0,-.3,1]),2.5,420,(1,.72,.62))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.05,.075,.16,1); w.node_tree.nodes['Background'].inputs[1].default_value=.55
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
cam.sensor_width=36
if MODE=='wide': look=C+np.array([0,-.1,1.45]); pos=look+np.array([-15,-.6,5.6]); cam.lens=80
elif MODE=='eye': look=fr+np.array([-.0076,-.0249,-.05]) if Q['zoom']>1 else fr+np.array([.0,.03,-.05]); pos=look+g*6+np.array([-1.0,.1,0])*1; cam.lens=300*Q['zoom']
if MODE=='eye':
    for o in bpy.data.objects:
        if o.name.split('.')[0] in('ocular','foc','tubo','anillo1','anillo2','parasol','buscador','sop','rod'): o.hide_render=True
co.location=B(pos); co.rotation_euler=(B(look)-co.location).to_track_quat('-Z','Y').to_euler()
r=sc.render; r.engine='CYCLES'; r.resolution_x=int(1920*RES); r.resolution_y=int(1080*RES); r.film_transparent=True
sc.cycles.samples=SPP; sc.cycles.use_denoising=True; sc.view_settings.view_transform='Standard'
r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; r.filepath=OUT; bpy.ops.render.render(write_still=True)
