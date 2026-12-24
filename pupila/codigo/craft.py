import os; RAIZ=os.environ.get('CORTO',os.getcwd())   # carpeta de trabajo: assets/, tex/, seq/, out/, film/
import bpy,sys,numpy as np,math
from mathutils import Vector,Matrix
_,name,out,f0,f1,step,res,spp=sys.argv; f0,f1,step,spp=int(f0),int(f1),int(step),int(spp); res=float(res)
S=RAIZ+'/'
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
bpy.ops.import_scene.gltf(filepath=S+f'assets/{name}.glb')
ms=[o for o in sc.objects if o.type=='MESH']; pts=[o.matrix_world@Vector(c) for o in ms for c in o.bound_box]
lo=Vector([min(p[i] for p in pts) for i in range(3)]); hi=Vector([max(p[i] for p in pts) for i in range(3)]); C=(lo+hi)/2; k=2/max(hi-lo)
root=bpy.data.objects.new('r',None); sc.collection.objects.link(root)
piv=bpy.data.objects.new('p',None); sc.collection.objects.link(piv); piv.matrix_world=Matrix.Scale(k,4)@Matrix.Translation(-C); 
for o in list(sc.objects):
    if o.parent is None and o not in(root,piv): m=o.matrix_world.copy(); o.parent=piv; o.matrix_parent_inverse=Matrix.Identity(4); o.matrix_basis=m
piv.parent=root
print('dims',hi-lo,len(ms))
# cámara en el origen mirando a +Y; trayectoria (pos, giro) por nave
N=144
def Z(t,A,p):
    if t<.6: return A*(1-t)**p
    z,v,u=A*.4**p,A*p*.4**(p-1),t-.6; m=min(u,.3); return z-v*(m-.75*m*m)-.55*v*max(0,u-.3)     # frena un poco al cruzarse y pasa de largo
fuera=lambda t,k: k*max(0,t-.60)**1.7
P={'iss':(lambda t:Vector((-1.75+1.55*t-fuera(t,1.6), Z(t,10,1.55), .62-.02*t+fuera(t,2.2))),lambda t:(.35+.25*t,.5-.35*t,.55+.45*t)),
   'hubble':(lambda t:Vector((1.45-.85*t+fuera(t,5.5), Z(t,9,1.55), -.50+.12*t-fuera(t,1.0))),lambda t:(1.0+.35*t,.35,-.7+.8*t)),
   'voy':(lambda t:Vector((1.15-1.75*t-fuera(t,3.0), Z(t,7.5,1.5), -.12+.45*t+fuera(t,2.5))),lambda t:(1.15,.2+.2*t,2.3+.7*t))}
key='iss' if name.startswith('iss') else 'voy' if name.startswith('voy') else 'hubble'; pos,rt=P[key]
for m in bpy.data.materials:
    if m.node_tree:
        for n in m.node_tree.nodes:
            if n.type=='BSDF_PRINCIPLED':
                if not n.inputs['Metallic'].is_linked: n.inputs['Metallic'].default_value=min(n.inputs['Metallic'].default_value,.35)
                n.inputs['Roughness'].default_value=max(.35,n.inputs['Roughness'].default_value)
def sun(d,e,c,a=.01):
    l=bpy.data.lights.new('s','SUN'); l.energy=e; l.color=c; l.angle=a; o=bpy.data.objects.new('s',l); o.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
sun((.75,.45,-.55),4.6,(1,.93,.82)); sun((-.3,.1,1),1.3 if key!='voy' else .5,(.35,.6,1),.6)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.10,.16,.32,1); w.node_tree.nodes['Background'].inputs[1].default_value=.35
c=bpy.data.cameras.new('c'); c.lens=26; c.clip_start=.01; co=bpy.data.objects.new('c',c); co.rotation_euler=(math.pi/2,0,0); sc.collection.objects.link(co); sc.camera=co
r=sc.render; r.engine='CYCLES'; r.resolution_x=int(1920*res); r.resolution_y=int(1080*res); r.film_transparent=True; r.use_persistent_data=True; sc.cycles.samples=spp; sc.cycles.use_denoising=True; sc.cycles.max_bounces=3; sc.view_settings.view_transform='Standard'
r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; r.image_settings.compression=30
for f in range(f0,f1,step):
    t=f/(N-1); root.location=pos(t); root.rotation_euler=rt(t); r.filepath=S+f'seq/{out}/{f:03d}.png'; bpy.ops.render.render(write_still=True)
