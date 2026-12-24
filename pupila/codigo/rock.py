import os; RAIZ=os.environ.get('CORTO',os.getcwd())   # carpeta de trabajo: assets/, tex/, seq/, out/, film/
import bpy,sys,numpy as np,math
from mathutils import Vector,noise
S=RAIZ+'/'
for k in range(4):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6,radius=1); o=bpy.context.object; me=o.data; rng=np.random.default_rng(k+40); sq=rng.uniform(.62,1,3)
    cr=[(Vector(rng.normal(size=3)).normalized(),rng.uniform(.10,.42)) for _ in range(38)]
    for v in me.vertices:
        d=v.co.normalized(); q=d*1.1+Vector((k*7.1,3,1)); h=1+.42*noise.noise(q)+.17*noise.noise(q*2.7)+.05*noise.noise(q*7)+.02*noise.noise(q*18)
        for c,r in cr:
            x=(d-c).length/r
            if x<1.5: h+=(-r*.30*(1-x*x) if x<1 else 0)+r*.09*math.exp(-((x-1)/.25)**2)
        v.co=Vector((d.x*sq[0],d.y*sq[1],d.z*sq[2]))*h
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    m=bpy.data.materials.new('m'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=[(.30,.25,.21,1),(.24,.23,.24,1),(.36,.28,.20,1),(.27,.24,.22,1)][k]; b.inputs['Roughness'].default_value=1; b.inputs['Specular IOR Level'].default_value=0; me.materials.append(m)
    l=bpy.data.lights.new('s','SUN'); l.energy=6; l.color=(1,.92,.8); l.angle=.01; s=bpy.data.objects.new('s',l); s.rotation_euler=Vector((.8,.45,-.45)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(s)
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.10,.17,.36,1); w.node_tree.nodes['Background'].inputs[1].default_value=.16
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=2.9; co=bpy.data.objects.new('c',c); co.location=(0,-6,0); co.rotation_euler=(math.pi/2,0,0); sc.collection.objects.link(co); sc.camera=co
    r=sc.render; r.engine='CYCLES'; r.resolution_x=r.resolution_y=640; r.film_transparent=True; r.use_persistent_data=True; sc.cycles.samples=10; sc.cycles.use_denoising=True; sc.view_settings.view_transform='Standard'; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'
    ax=Vector(rng.normal(size=3)).normalized(); o.rotation_mode='AXIS_ANGLE'
    for i in range(30):
        import os
        if os.path.exists(S+f'seq/rock/{k}_{i:02d}.png'): continue
        o.rotation_axis_angle=(i*2*math.pi/60,*ax); r.filepath=S+f'seq/rock/{k}_{i:02d}.png'; bpy.ops.render.render(write_still=True)
