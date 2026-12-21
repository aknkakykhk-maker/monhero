import bpy, math, sys, random
from mathutils import Vector, Matrix
import os; OUT=os.path.join(os.getcwd(),'')
RES=int(sys.argv[sys.argv.index('--')+1]); SPP=int(sys.argv[sys.argv.index('--')+2])
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
root=bpy.data.objects.new('root',None); sc.collection.objects.link(root)
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in(0,2,4)]
    return tuple(((x/12.92) if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
def mat(name,col,metal=0,rough=.3,emit=None,es=0,coat=0,noise=0,col2=None,bump=0,scale=3):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=lin(col); b.inputs['Metallic'].default_value=metal; b.inputs['Roughness'].default_value=rough
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.08
    if emit: b.inputs['Emission Color'].default_value=lin(emit); b.inputs['Emission Strength'].default_value=es
    tc=nt.nodes.new('ShaderNodeTexCoord')
    if col2 or bump:
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=5; nt.links.new(tc.outputs['Object'],n.inputs['Vector'])
        if col2:
            r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.36; r.color_ramp.elements[1].position=.66
            r.color_ramp.elements[0].color=lin(col); r.color_ramp.elements[1].color=lin(col2); nt.links.new(n.outputs['Fac'],r.inputs['Fac']); nt.links.new(r.outputs['Color'],b.inputs['Base Color'])
        if bump:
            bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.05; nt.links.new(n.outputs['Fac'],bp.inputs['Height']); nt.links.new(bp.outputs['Normal'],b.inputs['Normal'])
    return m
GOLD=mat('gold','#ffc650',1,.30,col2='#ffe49a',bump=.12,scale=4); DGOLD=mat('dgold','#e08f2a',1,.36,col2='#ffc258',bump=.15)
SILV=mat('silver','#dfe6ff',1,.16,col2='#a9b6ee',scale=2)
WING=mat('wing','#2c1f6b',.5,.28,coat=1,col2='#6a3ccf',scale=1.6,bump=.1); WEDGE=mat('wedge','#ffcf66',1,.2)
CORE=mat('core','#ff2d6f',0,.3,'#ff1f5e',5.5); HOT=mat('hot','#fff0d8',0,.3,'#ffd9b0',9)
GEM=mat('gem','#c4002c',.55,.06,'#ff0030',.16,coat=1,col2='#ff2a50',scale=2.5); GEM2=mat('gem2','#1fb8d8',.3,.05,'#00a8ff',.35,coat=1)
GRIP=mat('grip','#2a1038',.1,.5,col2='#4a1c55',bump=.5,scale=9); WRAP=mat('wrap','#8d1636',.2,.38,col2='#c42a4c',scale=5,bump=.3)
# 刃の地: 夜色の結晶+割れ目の光
def blade_mat():
    m=bpy.data.materials.new('blade'); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links; b=N.get('Principled BSDF')
    b.inputs['Metallic'].default_value=.45; b.inputs['Roughness'].default_value=.16; b.inputs['Coat Weight'].default_value=1; b.inputs['Coat Roughness'].default_value=.04
    tc=N.new('ShaderNodeTexCoord'); sx=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'],sx.inputs[0])
    mr=N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=.5; mr.inputs['From Max'].default_value=8.6; L.new(sx.outputs['Y'],mr.inputs['Value'])
    n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.4; n.inputs['Detail'].default_value=4; L.new(tc.outputs['Object'],n.inputs['Vector'])
    ad=N.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=.5; L.new(n.outputs['Fac'],ad.inputs[0]); 
    s=N.new('ShaderNodeMath'); s.operation='SUBTRACT'; s.inputs[1].default_value=.25; L.new(mr.outputs[0],s.inputs[0]); L.new(s.outputs[0],ad.inputs[2])
    r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=0;e[0].color=lin('#3b0c4f'); e[1].position=1;e[1].color=lin('#3f6dff')
    x=e.new(.35);x.color=lin('#1b1550'); x=e.new(.7);x.color=lin('#26309a'); L.new(ad.outputs[0],r.inputs['Fac']); L.new(r.outputs['Color'],b.inputs['Base Color'])
    v=N.new('ShaderNodeTexVoronoi'); v.feature='DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value=1.15; mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.1,.42,1); L.new(tc.outputs['Object'],mp.inputs[0]); L.new(mp.outputs[0],v.inputs['Vector'])
    vr=N.new('ShaderNodeMapRange'); vr.inputs['From Min'].default_value=0; vr.inputs['From Max'].default_value=.016; vr.inputs['To Min'].default_value=1; vr.inputs['To Max'].default_value=0; L.new(v.outputs[0],vr.inputs['Value'])
    fade=N.new('ShaderNodeMapRange'); fade.inputs['From Min'].default_value=.8; fade.inputs['From Max'].default_value=6.5; fade.inputs['To Min'].default_value=3.2; fade.inputs['To Max'].default_value=.25; L.new(sx.outputs['Y'],fade.inputs['Value'])
    mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; L.new(vr.outputs[0],mu.inputs[0]); L.new(fade.outputs[0],mu.inputs[1]); L.new(mu.outputs[0],b.inputs['Emission Strength']); b.inputs['Emission Color'].default_value=lin('#ff3d8a')
    return m
BLADE=blade_mat()
def core_mat():
    m=mat('coreg','#ff2d6f',0,.3,'#ff1f5e',2.2); nt=m.node_tree; N=nt.nodes; L=nt.links; b=N.get('Principled BSDF'); tc=N.new('ShaderNodeTexCoord'); sx=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'],sx.inputs[0])
    ab=N.new('ShaderNodeMath'); ab.operation='ABSOLUTE'; L.new(sx.outputs['X'],ab.inputs[0]); mr=N.new('ShaderNodeMapRange'); mr.inputs['From Max'].default_value=.2; L.new(ab.outputs[0],mr.inputs['Value'])
    r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.0;e[0].color=lin('#ffe9d8'); e[1].position=.8;e[1].color=lin('#6a0030'); x=e.new(.14);x.color=lin('#ff86a8'); x=e.new(.36);x.color=lin('#ff1c5c'); L.new(mr.outputs[0],r.inputs[0]); L.new(r.outputs[0],b.inputs['Emission Color']); b.inputs['Base Color'].default_value=lin('#30001a'); b.inputs['Emission Strength'].default_value=1.05
    return m
COREG=core_mat()
cnt=0
def add(name,verts,faces,mats,fm=None,smooth=False,bevel=0):
    global cnt; me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces)
    for m in mats: me.materials.append(m)
    if fm:
        for p,i in zip(me.polygons,fm): p.material_index=i
    if smooth:
        for p in me.polygons: p.use_smooth=True
    me.update(); me.validate(); o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); o.parent=root
    if bevel: 
        md=o.modifiers.new('b','BEVEL'); md.width=bevel; md.segments=2; md.limit_method='ANGLE'; md.angle_limit=.5
    cnt+=1; o.color=((cnt*.377)%1,(cnt*.613)%1,(cnt*.811)%1,1); return o
def strip(rows,name,mats,mi,**k):
    n=len(rows[0]); V=[p for r in rows for p in r]; F=[];M=[]
    for i in range(len(rows)-1):
        for j in range(n-1):
            F.append((i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j)); M.append(mi[j])
    return add(name,V,F,mats,M,**k)
def lerp(tab,y):
    for (a,p),(b,q) in zip(tab,tab[1:]):
        if a<=y<=b: return p+(q-p)*((y-a)/(b-a) if b>a else 0)
    return tab[-1][1]
# ---- 刃(段の付いた結晶の刃) ----
W=[(.2,.46,0),(.95,.60,0),(1.35,1.34,-.62),(2.0,.86,0),(3.45,.76,0),(3.8,1.36,-.66),(4.5,.88,0),(5.85,.76,0),(6.2,1.22,-.60),(6.95,.84,0),(8.1,.60,0),(9.7,.0,0)]
rows=[]
for y,w,dy in W:
    w=max(w,.001); t=min(1,(9.7-y)/1.7); e=.20 if w>.3 else 0; e+=.10 if dy else 0; f=max(.0005,.20*min(1,w/.5)); h=.34*(.4+.6*t); g=.17*t+.002
    if w<.3: c=[(.001,0,0),(.0008,g*.9,0),(.0007,g*.8,0),(.0006,h*.9,0),(.0005,h,0),(.0003,h-.1*t,0),(0,h-.1*t,0)]
    else: c=[(w,0,dy),(w-e,g*.95,dy*.55),(w-e-.055,g*.80,dy*.46),(f+.085,h*.90,0),(f+.02,h,0),(f*.55,h-.12*t,0),(0,h-.13*t,0)]
    rows.append([(-x,y+q,z) for x,z,q in c]+[(x,y+q,z) for x,z,q in reversed(c[:-1])])
mi=[0,3,1,2,2,4]; mi=mi+mi[::-1]
strip(rows,'blade',[SILV,BLADE,GOLD,GOLD,COREG],mi)
# 芯の中の白い光の菱形
for y,s in[]:
    add('rune',[(0,y-s*3.2,.3),(s,y,.33),(0,y+s*3.2,.3),(-s,y,.33),(0,y,.40)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],[HOT])
# ---- 曲がった刃の部品 ----
def bez(p,t):
    a=[Vector(q) for q in p]
    while len(a)>1: a=[a[i].lerp(a[i+1],t) for i in range(len(a)-1)]
    return a[0]
def feather(p,w,h,z,name,mats=(WEDGE,WING),mirror=True,prof=None,edge=.26,seg=26):
    for s in ((1,-1) if mirror else (1,)):
        rows=[]
        for i in range(seg+1):
            t=i/seg; c=bez(p,t); d=(bez(p,min(1,t+.01))-bez(p,max(0,t-.01))).normalized(); n=Vector((-d.y,d.x,0))
            k=(prof(t) if prof else (math.sin(math.pi*min(1,t*.62+.22))**.8)*(1-t**5)); ww=max(w*k,.002); hh=h*max(k,.02)
            zz=z+c.z
            r=[(-1,0),(-(1-edge),.62),(-(1-edge)+.06,.5),(0,1),((1-edge)-.06,.5),(1-edge,.62),(1,0)]
            row=[(s*(c.x+n.x*ww*a),c.y+n.y*ww*a,zz+hh*b) for a,b in r]
            rows.append(row if s>0 else row[::-1])
        strip(rows,name,list(mats),[0,0,1,1,0,0])
def tube(p,r0,r1,m,mirror=True,z=0,seg=40,ball=0):
    for s in((1,-1) if mirror else (1,)):
        cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=5; sp=cu.splines.new('POLY'); sp.points.add(seg)
        for i in range(seg+1):
            t=i/seg; q=p(t) if callable(p) else bez(p,t); sp.points[i].co=(s*q[0],q[1],q[2]+z,1); sp.points[i].radius=r0+(r1-r0)*t
        cu.materials.append(m); cu.use_fill_caps=True; o=bpy.data.objects.new('t',cu); sc.collection.objects.link(o); o.parent=root
        global cnt; cnt+=1; o.color=((cnt*.377)%1,(cnt*.613)%1,(cnt*.811)%1,1)
        if ball: 
            q=p(1) if callable(p) else bez(p,1); sphere((s*q[0],q[1],q[2]+z),ball,m)
def lathe(prof,y0,m,name,n=48,ax='y',cen=(0,0),sy=1,smooth=True,zs=1):
    V=[];F=[]
    for r,y in prof:
        for i in range(n):
            a=2*math.pi*i/n; V.append((cen[0]+r*math.cos(a),y0+y,cen[1]+r*math.sin(a)*zs))
    for j in range(len(prof)-1):
        for i in range(n): F.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    F.append(tuple(range(n))[::-1]); F.append(tuple((len(prof)-1)*n+i for i in range(n)))
    o=add(name,V,F,[m],smooth=smooth)
    if smooth:
        md=o.modifiers.new('e','EDGE_SPLIT'); md.split_angle=.6
    return o
def sphere(c,r,m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=r,location=c); o=bpy.context.object; o.data.materials.append(m); o.parent=root; bpy.ops.object.shade_smooth()
    global cnt; cnt+=1; o.color=((cnt*.377)%1,(cnt*.613)%1,(cnt*.811)%1,1)
def gem(c,rx,ry,h,m,n=8,rot=0):
    V=[];F=[]; lv=[(1,0,0),(.98,.35,0),(.62,.85,.5),(.0,1,0)]
    ring=[(1,0,0),(.93,.45,.5),(.55,.95,0)]
    for r,z,o in ring:
        for i in range(n):
            a=2*math.pi*(i+o)/n+rot; V.append((c[0]+rx*r*math.cos(a),c[1]+ry*r*math.sin(a),c[2]+h*z))
    for j in(0,1):
        for i in range(n):
            a=j*n+i;b=j*n+(i+1)%n;p=(j+1)*n+i;q=(j+1)*n+(i+1)%n
            if j==0: F+=[(a,b,p),(b,q,p)]
            else: F+=[(a,b,q),(a,q,p)]
    F.append(tuple(2*n+i for i in range(n))); return add('gem',V,F,[m])
def torus(c,R,r,m,sx=1,sy=1,tilt=0):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=96,minor_segments=16,location=c); o=bpy.context.object; o.scale=(sx,sy,1); o.rotation_euler[0]=tilt; o.data.materials.append(m); o.parent=root; bpy.ops.object.shade_smooth()
    global cnt; cnt+=1; o.color=((cnt*.377)%1,(cnt*.613)%1,(cnt*.811)%1,1)
# ---- 鍔: 竜の翼 ----
F_=[((.35,-.25,0),(1.7,-1.15,.1),(3.3,-.75,.1),(4.15,1.15,0),.30),((.35,-.12,0),(1.5,-.75,.1),(2.9,-.25,.1),(3.55,1.75,0),.30),
    ((.35,.0,0),(1.4,-.35,.1),(2.45,.0,.1),(2.85,1.95,0),.29),
    ((.35,.12,0),(1.2,-.02,.1),(1.95,.35,.1),(2.15,2.1,0),.27),
    ((.3,.25,0),(.95,.25,.1),(1.45,.65,.1),(1.5,2.05,0),.24)]
for i,(a,b,c,d,w) in enumerate(F_): feather((a,b,c,d),w,.24,.05+.09*i,'w%d'%i)
feather(((.35,-.2,0),(1.2,-1.0,0),(2.2,-1.15,0),(3.0,-.55,0)),.22,.2,.0,'low')
feather(((.3,-.3,0),(.8,-1.0,0),(1.45,-1.35,0),(1.95,-1.25,0)),.17,.17,.05,'low2',mats=(GOLD,DGOLD))
# 翼の骨(金の太い弧)と爪
tube(((.25,-.05,0),(1.3,-.62,.1),(2.3,-.55,.1),(2.95,.25,.05)),.17,.05,GOLD,z=.42)
feather(((2.75,-.12,0),(3.15,-.2,0),(3.4,-.35,0),(3.8,-.1,0)),.14,.2,.25,'claw',mats=(GOLD,GOLD))
def spiral(cx,cy,R,a0,turn,z): return lambda t:(cx+R*(1-.82*t)*math.cos(a0+turn*t),cy+R*(1-.82*t)*math.sin(a0+turn*t),z+.12*t)
tube(spiral(.98,-.10,.36,math.pi*.9,-math.pi*2.6,.5),.075,.035,GOLD,ball=.07)
for x,y,r in[(1.62,-.36,.13),(2.15,-.33,.105),(2.6,-.05,.085)]:
    gem((x,y,.55),r,r,.13,GEM2,6); gem((-x,y,.55),r,r,.13,GEM2,6); torus((x,y,.54),r*1.05,.03,GOLD); torus((-x,y,.54),r*1.05,.03,GOLD)
# ---- 中央: 蝕の輪と宝石 ----
lathe([(.80,-.0),(.80,.0)],0,DGOLD,'x') if 0 else None
bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=.80,depth=.5,location=(0,.05,.28)); o=bpy.context.object; o.data.materials.append(DGOLD); o.parent=root; o.color=(.9,.1,.3,1); md=o.modifiers.new('b','BEVEL'); md.width=.1; md.segments=4
torus((0,.05,.55),.74,.085,GOLD); torus((0,.05,.6),.56,.05,SILV)
gem((0,.05,.56),.50,.50,.42,GEM,8,math.pi/8)
for i in range(12):
    a=math.pi/6*i+math.pi/12; big=i%3==1
    p=[(math.cos(a)*r,.05+math.sin(a)*r,.45) for r in(.78,.95,1.1,1.42 if big else 1.18)]
    if -0.2<math.sin(a) or 1: feather(p,.11 if big else .085,.13,0.0,'ray',mats=(GOLD,GOLD),mirror=False,prof=lambda t:1-t,seg=6)
# 刃の付け根の飾り
feather(((.42,.75,0),(.75,1.05,0),(.62,1.65,0),(.30,2.25,0)),.13,.16,.28,'root',mats=(GOLD,DGOLD),prof=lambda t:(1-t)**.7)
feather(((0,.8,0),(0,1.0,0),(0,1.2,0),(0,1.55,0)),.17,.2,.32,'root2',mats=(GOLD,GOLD),mirror=False,prof=lambda t:(1-t))
# ---- 柄 ----
lathe([(.42,0),(.46,-.12),(.34,-.2),(.30,-.3)],-.72,GOLD,'col1')
lathe([(.25,0),(.29,-.5),(.30,-1.0),(.28,-1.6),(.25,-2.05)],-.98,GRIP,'grip')
def helix(ph,d): return lambda t:((.315)*math.cos(ph+d*t*math.pi*9),-1.02-1.95*t,(.315)*math.sin(ph+d*t*math.pi*9))
tube(helix(0,1),.075,.075,WRAP,mirror=False,seg=320); tube(helix(math.pi,1),.028,.028,GOLD,mirror=False,seg=320)
lathe([(.28,.0),(.40,-.08),(.40,-.2),(.30,-.28),(.36,-.36),(.44,-.46),(.36,-.58)],-2.98,GOLD,'col2')
# ---- 柄頭: 爪が抱く結晶 ----
n=6;V=[];Fc=[]
for r,y in[(.05,0),(.40,-.42),(.36,-.72)]:
    for i in range(n): a=2*math.pi*i/n+math.pi/6; V.append((r*math.cos(a),-3.45+y,r*math.sin(a)))
V.append((0,-4.55,0))
for j in(0,1):
    for i in range(n): Fc.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
for i in range(n): Fc.append((2*n+i,2*n+(i+1)%n,3*n))
add('pom',V,Fc,[GEM])
feather(((.28,-3.45,0),(.72,-3.7,0),(.70,-4.1,0),(.28,-4.45,0)),.12,.16,.12,'pc',mats=(GOLD,GOLD))
feather(((0,-3.42,0),(0,-3.6,.12),(0,-3.8,.12),(0,-4.02,0)),.13,.14,.36,'pc2',mats=(GOLD,GOLD),mirror=False,prof=lambda t:1-t)
# ---- 置き方・光・カメラ ----
root.rotation_euler=(math.radians(-9),math.radians(13),0); 
piv=bpy.data.objects.new('piv',None); sc.collection.objects.link(piv); root.parent=piv; piv.rotation_euler[2]=math.radians(-45)
cx=2.42*math.sin(math.pi/4); piv.location=(-cx,-cx,0)
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=11.9; co=bpy.data.objects.new('c',cam); co.location=(0,0,20); sc.collection.objects.link(co); sc.camera=co
def area(loc,size,e,col):
    l=bpy.data.lights.new('a','AREA'); l.size=size; l.energy=e; l.color=lin(col)[:3]; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector((0,0,0))-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
area((1,-1,14),9,1100,'#fff1e0'); area((-7,7,8),5,2000,'#fff3dc'); area((8,-6,5),6,900,'#7aa0ff'); area((6,8,3),4,900,'#ff9ad0'); area((-8,-5,4),5,600,'#ffb070')
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground')
tc=nt.nodes.new('ShaderNodeTexCoord'); wv=nt.nodes.new('ShaderNodeTexNoise'); wv.inputs['Scale'].default_value=1.7; nt.links.new(tc.outputs['Generated'],wv.inputs['Vector']); rp=nt.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].position=.40; rp.color_ramp.elements[0].color=lin('#2a2f63'); rp.color_ramp.elements[1].position=.62; rp.color_ramp.elements[1].color=lin('#ffffff'); x=rp.color_ramp.elements.new(.52); x.color=lin('#98a0e6'); nt.links.new(wv.outputs['Fac'],rp.inputs[0]); nt.links.new(rp.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.9
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SPP; sc.cycles.use_denoising=True; sc.cycles.max_bounces=6
sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=RES; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.image_settings.color_depth='16'
sc.view_settings.view_transform='Standard'
sc.render.filepath=OUT+'beauty.png'; bpy.ops.render.render(write_still=True)
# 線を拾うための絵(向きと部品の番号)
def ov(kind):
    m=bpy.data.materials.new(kind); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); out=nt.nodes.new('ShaderNodeOutputMaterial'); em=nt.nodes.new('ShaderNodeEmission'); nt.links.new(em.outputs[0],out.inputs[0])
    if kind=='nrm':
        g=nt.nodes.new('ShaderNodeNewGeometry'); a=nt.nodes.new('ShaderNodeVectorMath'); a.operation='MULTIPLY_ADD'; a.inputs[1].default_value=(.5,.5,.5); a.inputs[2].default_value=(.5,.5,.5); nt.links.new(g.outputs['Normal'],a.inputs[0]); nt.links.new(a.outputs[0],em.inputs[0])
    else:
        i=nt.nodes.new('ShaderNodeObjectInfo'); nt.links.new(i.outputs['Color'],em.inputs[0])
    return m
sc.cycles.samples=16; sc.cycles.use_denoising=False; sc.view_settings.view_transform='Raw'
for k in('nrm','ids'):
    sc.view_layers[0].material_override=ov(k); sc.render.filepath=OUT+'%s.png'%k; bpy.ops.render.render(write_still=True)
