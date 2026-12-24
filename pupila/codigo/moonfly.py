import os; RAIZ=os.environ.get('CORTO',os.getcwd())   # carpeta de trabajo: assets/, tex/, seq/, out/, film/
import bpy,numpy as np,sys,cv2,math
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
from mathutils import Vector
_,f0,f1,step,res,spp,NA,NB=sys.argv; f0,f1,step,spp,NA,NB=map(int,(f0,f1,step,spp,NA,NB)); res=float(res)
S=RAIZ+'/'; rng=np.random.default_rng(7); rad=np.radians
u=np.linspace(-1,1,NA); al=rad(np.where(u<0,-172*np.abs(u)**2.2,68*np.abs(u)**1.7)); v=np.linspace(-1,1,NB); be=rad(62*np.sign(v)*np.abs(v)**1.6)
A,Bt=np.meshgrid(al,be,indexing='ij'); D=np.stack([np.sin(Bt),np.cos(Bt)*np.sin(A),np.cos(Bt)*np.cos(A)],-1).reshape(-1,3)
h=np.zeros(len(D)); br=np.zeros(len(D)); tree=cKDTree(D)
def dirs(n,a0,a1,b): a=rad(rng.uniform(a0,a1,n)); q=rad(b)*(rng.uniform(-1,1,n)); return np.stack([np.sin(q),np.cos(q)*np.sin(a),np.cos(q)*np.cos(a)],-1)
R=np.minimum(.0042*(1-rng.random(5200))**(-1/1.9),.10); c1=dirs(5200,-168,65,60); R2=.0011*(1-rng.random(9000))**(-1/2.2); R2=np.minimum(R2,.006); c2=dirs(9000,-26,32,24)
R=np.r_[R,R2]; Cc=np.r_[c1,c2]; o=np.argsort(-R)
for c,r in zip(Cc[o],R[o]):
    i=np.array(tree.query_ball_point(c,r*2.2))
    if len(i)==0: continue
    x=np.linalg.norm(D[i]-c,axis=1)/r; fr=rng.uniform(.4,1); d=r*.17*fr*np.clip(.02/r,.28,1)**.6
    bowl=np.where(x<1,-d*(1-np.clip(x,0,1)**(2.4 if r<.05 else 5)),0); rim=d*.30*np.exp(-((x-1)/np.where(x<1,.22,.42))**2); pk=d*.5*np.exp(-(x/.16)**2) if r>.045 else 0
    k=np.clip((x-.8)/.6,0,1) if r>.02 else 1; h[i]=h[i]*k+bowl+rim+pk
    if fr>.95: br[i]+=.3*np.exp(-x)
N=(NA,NB); h+=sum(gaussian_filter(rng.normal(size=N),s)*s*w for s,w in((3,.00003),(9,.00008),(30,.0002),(90,.0006))).ravel()
U_,W_=np.meshgrid(u,v,indexing='ij'); ed=np.clip((np.maximum(np.abs(U_),np.abs(W_)).ravel()-.93)/.07,0,1); ed=ed*ed*(3-2*ed); V=D*(1+h*.8*(1-ed)-.0052*ed)[:,None]*10
ph=cv2.imread(S+'tex/Moon.jpg').astype(np.float32); g=cv2.GaussianBlur(ph.max(-1),(0,0),2); ys,xs=np.where(g>40); cx,cy=(xs.min()+xs.max())/2,(ys.min()+ys.max())/2; rr=(xs.max()-xs.min()+ys.max()-ys.min())/4*.985
a=rad(-38); n=np.array([0,np.sin(a),np.cos(a)]); e1=np.array([1,0,0.]); e2=np.cross(n,e1); X=(cx+(D@e1)*rr*.97).astype(np.float32); Y=(cy-(D@e2)*rr*.97).astype(np.float32)
al_=cv2.remap(ph,X.reshape(N),Y.reshape(N),1).reshape(-1,3)[:,::-1]/255; lum=al_.mean(1); lo,hi=np.percentile(lum[lum>.1],(3,97)); q=np.clip((lum-lo)/(hi-lo),0,1.1); q=np.where((D@n)<.12,.5,q)
alb=(.13+.42*q+br*.4)[:,None]*np.array([1,.96,.90])
idx=np.arange(NA*NB).reshape(N); F=np.stack([idx[:-1,:-1],idx[:-1,1:],idx[1:,1:],idx[1:,:-1]],-1).reshape(-1,4)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
me=bpy.data.meshes.new('m'); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(len(F))*4); me.update(); me.polygons.foreach_set('use_smooth',[True]*len(F))
ca=me.color_attributes.new('c','FLOAT_COLOR','POINT'); ca.data.foreach_set('color',np.c_[alb,np.ones(len(alb))].astype(np.float32).ravel())
o=bpy.data.objects.new('m',me); sc.collection.objects.link(o); m=bpy.data.materials.new('m'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=1; b.inputs['Specular IOR Level'].default_value=0
vc=nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name='c'; nt.links.new(vc.outputs[0],b.inputs['Base Color']); me.materials.append(m)
bpy.ops.mesh.primitive_uv_sphere_add(segments=256,ring_count=128,radius=9.955); o2=bpy.context.object; m2=o2.data; vv=np.array([x.co[:] for x in m2.vertices])/9.955; m2.polygons.foreach_set('use_smooth',[True]*len(m2.polygons))
X=(cx+(vv@e1)*rr*.97).astype(np.float32)[None]; Y=(cy-(vv@e2)*rr*.97).astype(np.float32)[None]; l2=cv2.remap(ph,X,Y,1)[0].mean(1)/255; q2=np.where((vv@n)<.12,.5,np.clip((l2-lo)/(hi-lo),0,1.1))
c2_=m2.color_attributes.new('c','FLOAT_COLOR','POINT'); c2_.data.foreach_set('color',np.c_[(.13+.42*q2)[:,None]*np.array([1,.96,.90]),np.ones(len(vv))].astype(np.float32).ravel()); m2.materials.append(m)
s=bpy.data.lights.new('s','SUN'); s.energy=7.5; s.angle=.004; s.color=(1,.95,.86); so=bpy.data.objects.new('s',s); so.rotation_euler=(-Vector((-.80,-.38,.34))).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(so)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.10,.18,.42,1); w.node_tree.nodes['Background'].inputs[1].default_value=.10
c=bpy.data.cameras.new('c'); c.lens=24; c.clip_start=.01; c.clip_end=1000; co=bpy.data.objects.new('c',c); sc.collection.objects.link(co); sc.camera=co
r=sc.render; r.engine='CYCLES'; r.resolution_x=int(1920*res); r.resolution_y=int(1080*res); r.film_transparent=True; r.use_persistent_data=True; sc.cycles.samples=spp; sc.cycles.max_bounces=2; sc.cycles.use_denoising=True; sc.view_settings.view_transform='Standard'
r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; r.image_settings.compression=30
for f in range(f0,f1,step):
    t=f/239; y=-62*(1-t)**1.32+2.0*t; z=11.05+3.2*(1-t)**1.2; x=3.4*(1-t)
    p=Vector((x,y,z)); look=Vector((-.30*(1-t)**.7,1,-.16-.20*math.exp(-((t-.72)/.2)**2)))
    hz=-(math.acos(min(1,10/math.hypot(y,z)))+math.atan2(y,z)); a_=math.atan2(look.z,math.hypot(look.x,look.y)); b_=hz+rad(9); k_=.06; a2=-k_*math.log(math.exp(-a_/k_)+math.exp(-b_/k_)); look.z=math.tan(a2)*math.hypot(look.x,look.y)
    co.location=p; q=look.to_track_quat('-Z','Y'); e=q.to_euler(); co.rotation_euler=e; co.rotation_euler.rotate_axis('Z',.10-.42*t*t*(3-2*t))
    r.filepath=S+f'seq/moon/{f:03d}.png'; bpy.ops.render.render(write_still=True)
