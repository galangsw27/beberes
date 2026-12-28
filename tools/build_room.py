"""Bangun Kelas 7B di Blender: geometri statis + lightmap + tangan/alat -> GLB & JPG.
Pakai: python tools/build_room.py <samples>"""
import bpy, bmesh, sys, math, random, json, os
import numpy as np
from mathutils import Vector, Matrix
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT=ROOT+'/src/assets/'
L=json.load(open(ROOT+'/src/layout.json')); SPP=int(sys.argv[1]) if len(sys.argv)>1 else 128
R=random.Random(7)
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=S.collection
def lin(h):
    h=h.lstrip('#'); return tuple((c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for c in (int(h[i:i+2],16)/255 for i in(0,2,4)))
MATS={}
def mat(n,rough=.6):
    if n in MATS: return MATS[n]
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=rough
    v=m.node_tree.nodes.new('ShaderNodeVertexColor'); v.layer_name='Col'; m.node_tree.links.new(v.outputs[0],b.inputs['Base Color']); MATS[n]=m; return m
WD,DK='#c08c56','#86552f'
class Geo:
    """kumpulan muka dengan warna verteks dan uv kayu"""
    def __init__(s,name): s.n=name; s.v=[];s.f=[];s.c=[];s.uv=[];s.smooth=[]
    def add(s,vs,fs,col,uvs=None,M=None,smooth=False):
        k=len(s.v); M=M or Matrix()
        s.v+=[tuple(M@Vector(v)) for v in vs]
        for i,f in enumerate(fs):
            s.f.append([k+j for j in f]); s.c.append(lin(col) if isinstance(col,str) else col); s.uv.append(uvs[i] if uvs else [(0,0)]*len(f)); s.smooth.append(smooth)
    def box(s,sx,sy,sz,loc,col,rot=(0,0,0),M=None,bev=0):
        T=(M or Matrix())@Matrix.Translation(loc)@Matrix.Rotation(rot[2],4,'Z')@Matrix.Rotation(rot[1],4,'Y')@Matrix.Rotation(rot[0],4,'X')
        bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); 
        for v in bm.verts: v.co=Vector((v.co.x*sx,v.co.y*sy,v.co.z*sz))
        if bev: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=1,affect='EDGES')
        bm.verts.index_update(); g=max(range(3),key=lambda i:(sx,sy,sz)[i]); o=(R.random(),R.random()); uvs=[]
        for f in bm.faces:
            a=max(range(3),key=lambda i:abs(f.normal[i])); ax=[i for i in range(3) if i!=a]
            u=g if g in ax else ax[0]; w=[i for i in ax if i!=u][0]
            uvs.append([(o[0]+v.co[u]/1.2,o[1]+v.co[w]/.6) for v in f.verts])
        s.add([v.co[:] for v in bm.verts],[[v.index for v in f.verts] for f in bm.faces],col,uvs,T); bm.free()
    def cyl(s,r,h,loc,col,rot=(0,0,0),M=None,n=20,r2=None,caps=True):
        T=(M or Matrix())@Matrix.Translation(loc)@Matrix.Rotation(rot[2],4,'Z')@Matrix.Rotation(rot[1],4,'Y')@Matrix.Rotation(rot[0],4,'X'); r2=r if r2 is None else r2
        vs=[(q*math.cos(i/n*math.tau),q*math.sin(i/n*math.tau),z) for q,z in((r,-h/2),(r2,h/2)) for i in range(n)]
        s.add(vs,[[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)],col,[[(z/.6,0),(z/.6,.04),(z/.6+h/1.2,.04),(z/.6+h/1.2,0)] for z in [0]*n],T,True)
        if caps: s.add(vs,[list(range(n))[::-1],list(range(n,2*n))],col,None,T)
    def mesh(s,o,col,M=None):
        me=o.data; T=M or Matrix(); s.add([v.co[:] for v in me.vertices],[list(p.vertices) for p in me.polygons],col,None,T,True)
    def obj(s,m,rough=.6):
        me=bpy.data.meshes.new(s.n); me.from_pydata(s.v,[],s.f); me.materials.append(mat(m,rough))
        a=me.color_attributes.new('Col','FLOAT_COLOR','CORNER'); u=me.uv_layers.new(name='UV0'); i=0
        for p,c,q,sm in zip(me.polygons,s.c,s.uv,s.smooth):
            p.use_smooth=sm
            for k in range(len(p.vertices)): a.data[i].color=(*c,1); u.data[i].uv=q[k]; i+=1
        me.color_attributes.active_color=a; o=bpy.data.objects.new(s.n,me); C.objects.link(o); return o
W,D,H=L['room']
# ---------- ruang
fl=Geo('floor'); fl.add([(0,0,0),(W,0,0),(W,D,0),(0,D,0)],[[0,1,2,3]],'#cfc4a8',[[(0,0),(1,0),(1,1),(0,1)]])
wl=Geo('wall'); BANDS=((0,1.24,'#5c9c8c'),(1.24,1.28,'#2f6355'),(1.28,9,'#f0ead8'))
def wbox(x0,x1,y0,y1,z0,z1):
    for a,b,c in BANDS:
        lo,hi=max(a,z0),min(b,z1)
        if hi>lo: wl.box(x1-x0,y1-y0,hi-lo,((x0+x1)/2,(y0+y1)/2,(lo+hi)/2),c)
wbox(-.12,W+.12,D,D+.12,0,H); wbox(-.12,W+.12,-.12,0,0,H)
d0,d1=L['door']; wbox(W,W+.12,0,D,0,H)
wbox(-.12,0,0,D,0,.95); wbox(-.12,0,0,D,2.45,H)
ys=[0]+[v for w in L['windows'] for v in w]+[D]
for i in range(0,len(ys),2): wbox(-.12,0,ys[i],ys[i+1],.95,2.45)
wl.box(W+.3,D+.3,.1,(W/2,D/2,H+.05),'#eeeee6')
wd=Geo('wood'); pl=Geo('plain'); gl=Geo('glass'); FR='#e9ebe4'; MET='#9aa0a0'; WHT='#f1f1ec'; NAVY='#1b2f5e'
# jendela nako
for a,c in L['windows']:
    for y in(a+.03,(a+c)/2,c-.03): pl.box(.1,.06,1.5,(-.04,y,1.7),FR)
    for z in(.97,2.43): pl.box(.16 if z<1 else .1,c-a+.04,.06,(-.02,(a+c)/2,z),FR)
    for k in range(9):
        for y0,y1 in((a+.06,(a+c)/2-.03),((a+c)/2+.03,c-.06)):
            gl.box(.006,y1-y0,.15,(-.04,(y0+y1)/2,1.08+k*.155),'#dfeeea',rot=(0,math.radians(48),0))
            pl.box(.012,y1-y0,.012,(-.04+.075*math.sin(math.radians(48)),(y0+y1)/2,1.08+k*.155+.075*math.cos(math.radians(48))),'#c9d2cf')
# papan tulis
B=L['board']; bx,bz=B['x'],B['z']
for s in(-1,1): wd.box(3.74,.05,.06,(bx,6.97,bz+s*.655),DK,bev=.006); wd.box(.06,.05,1.36,(bx+s*1.83,6.97,bz),DK,bev=.006)
wd.box(3.6,.1,.03,(bx,6.92,bz-.69),DK,bev=.004); pl.box(.15,.05,.045,(bx+1.2,6.92,bz-.65),'#3b5fa3',bev=.006)
for i in range(4): pl.cyl(.006,.07,(bx-1+i*.12,6.915,bz-.668),WHT,rot=(0,math.pi/2,R.random()),n=8)
# jam, bendera, pengeras suara, saklar
cx,cy,cz=L['clock']; pl.cyl(.17,.05,(cx,6.975,cz),NAVY,rot=(math.pi/2,0,0),n=36); pl.cyl(.15,.055,(cx,6.973,cz),WHT,rot=(math.pi/2,0,0),n=36)
sx,sy,sz=L['speaker']; pl.box(.34,.12,.2,(sx,6.94,sz),'#d8d3c4',bev=.012)
for i in range(6): pl.box(.27,.006,.012,(sx,6.878,sz-.065+i*.026),'#4a4a46')
pl.cyl(.016,2.0,(.55,6.5,1.0),MET,n=12); pl.cyl(.16,.05,(.55,6.5,.025),MET,n=24)
for k,c in((0,'#c9202a'),(1,WHT)):
    n=14; vs=[]
    for i in range(n+1):
        for j in range(2): vs.append((.55+i*.036,6.5+.035*math.sin(i*.9),1.93-k*.27-j*.27-.012*i))
    f=[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)]; pl.add(vs,f+[tuple(reversed(q)) for q in f] if False else f,c,None,None,True)
    pl.add([(v[0],v[1]+.002,v[2]) for v in vs],[tuple(reversed(q)) for q in f],c,None,None,True)
# pintu + saklar
dm=(d0+d1)/2; wd.box(.04,d1-d0,2.05,(W-.02,dm,1.025),'#a8713f',bev=.004)
for a in(-1,1): wd.box(.07,.07,2.12,(W-.025,dm+a*((d1-d0)/2+.03),1.06),DK,bev=.005)
wd.box(.07,d1-d0+.13,.07,(W-.025,dm,2.09),DK,bev=.005)
for z in(.55,1.45): wd.box(.015,d1-d0-.24,.7,(W-.043,dm,z),'#93602f',bev=.005)
pl.cyl(.012,.12,(W-.08,d0+.1,1.02),MET,rot=(math.pi/2,0,0),n=10); pl.box(.05,.02,.02,(W-.06,d0+.06,1.02),MET)
sw=L['switch']; pl.box(.015,.1,.13,(W-.008,sw[1],sw[2]),WHT,bev=.003)
# meja
def desk(g,x,y):
    M=Matrix.Translation((x,y,0)); g.box(1.2,.5,.03,(0,0,.72),WD,M=M,bev=.004); g.box(1.1,.4,.015,(0,0,.57),DK,M=M); g.box(1.1,.015,.32,(0,.2,.55),WD,M=M)
    for a in(-1,1):
        for c in(-1,1): g.box(.045,.045,.7,(a*.55,c*.2,.355),DK,M=M)
        g.box(.03,.4,.04,(a*.55,0,.12),DK,M=M)
for y in L['deskY']:
    for x in L['deskX']: desk(wd,x,y)
M=Matrix.Translation((*L['teacher']['pos'],0)); wd.box(1.3,.6,.035,(0,0,.75),WD,M=M,bev=.005); wd.box(1.24,.02,.5,(0,-.27,.48),WD,M=M)
for a in(-1,1): wd.box(.03,.54,.72,(a*.62,0,.36),DK,M=M)
pl.cyl(.05,.16,(1.7,5.95,.848),'#3b6fb0',r2=.056)
def ico(r,sub=2):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=r); bm.verts.index_update(); v=[x.co[:] for x in bm.verts]; f=[[q.index for q in p.verts] for p in bm.faces]; bm.free(); return v,f
for i in range(9):
    t=R.random()*6.28; v,f=ico(.035); pl.add(v,f,'#c8322b' if i%2 else '#f2c14a',None,Matrix.Translation((1.7+.07*math.cos(t),5.95+.07*math.sin(t),.98+R.random()*.1)),True)
# rak
SX,SY=L['shelf']['pos']
for a in(-1,1): wd.box(.03,.32,1.35,(SX+a*.6,SY,.675),DK,bev=.003)
for i in range(4): wd.box(1.17,.31,.03,(SX,SY,.08+i*.42),DK)
wd.box(1.2,.012,1.3,(SX,SY+.15,.68),DK)
# tempat sampah
bn=Geo('plain'); BX,BY=L['bin']; pl.cyl(.15,.42,(BX,BY,.21),'#2f6fb3',r2=.19,n=32,caps=False); pl.cyl(.148,.4,(BX,BY,.215),'#1d4a7c',r2=.186,n=32,caps=False); pl.cyl(.15,.01,(BX,BY,.01),'#1d4a7c',n=32); pl.cyl(.2,.03,(BX,BY,.42),'#3f82c9',r2=.2,n=32,caps=False); pl.cyl(.172,.006,(BX,BY,.3),'#10151c',n=32)
static=[fl.obj('floor',.5),wl.obj('wall',.8),wd.obj('wood',.5),pl.obj('plain',.5)]
glass=gl.obj('glass',.1); glass.hide_render=True
# papan: bidang tersendiri
bd=Geo('board'); x0,x1,z0,z1=bx-1.8,bx+1.8,bz-.625,bz+.625; bd.add([(x0,6.96,z0),(x1,6.96,z0),(x1,6.96,z1),(x0,6.96,z1)],[[0,1,2,3]],'#1f4f3c',[[(0,0),(1,0),(1,1),(0,1)]]); board=bd.obj('board',.6); static.append(board)
# ---------- lightmap
def select(os_):
    bpy.ops.object.select_all(action='DESELECT')
    for o in os_: o.select_set(True)
    bpy.context.view_layer.objects.active=os_[0]
def unwrap(os_,margin):
    for o in os_: u=o.data.uv_layers.new(name='UV1'); o.data.uv_layers.active=u
    select(os_); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=margin,area_weight=0,scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
groups=[('room',[static[0],static[1],board],1024,.004),('furn',[static[2],static[3]],2048,.0012)]
for n,g,res,m in groups: unwrap(g,m)
wd_=bpy.data.worlds.new('w'); S.world=wd_; wd_.use_nodes=True; bg=wd_.node_tree.nodes['Background']; bg.inputs[0].default_value=(.62,.8,1,1); bg.inputs[1].default_value=1.6
sl=bpy.data.lights.new('s','SUN'); sl.energy=11; sl.angle=.009; sl.color=(1,.84,.62); so=bpy.data.objects.new('s',sl); C.objects.link(so); so.rotation_euler=Vector((.80,.16,-.37)).to_track_quat('-Z','Y').to_euler()
amb=[]
for a,c in L['windows']:
    q=bpy.data.lights.new('w','AREA'); q.energy=60; q.color=(.86,.94,1); q.shape='RECTANGLE'; q.size=1.4; q.size_y=1.5; o=bpy.data.objects.new('w',q); C.objects.link(o); o.location=(.12,(a+c)/2,1.7); o.rotation_euler=(0,-math.pi/2,0); amb.append(o)
q=bpy.data.lights.new('f','AREA'); q.energy=55; q.size=5; q.color=(1,.95,.88); o=bpy.data.objects.new('f',q); C.objects.link(o); o.location=(5,3,3.1); amb.append(o)
S.render.engine='CYCLES'; cy=S.cycles; cy.samples=SPP; cy.max_bounces=6; cy.diffuse_bounces=6; cy.sample_clamp_indirect=6; cy.caustics_reflective=False
S.render.bake.margin=6; S.render.bake.use_clear=True
def bake(g,res,passes):
    im=bpy.data.images.new('lm',res,res,float_buffer=True,alpha=False)
    for o in g:
        nt=o.active_material.node_tree; n=nt.nodes.get('LM') or nt.nodes.new('ShaderNodeTexImage'); n.name='LM'; n.image=im; nt.nodes.active=n
    select(g); bpy.ops.object.bake(type='DIFFUSE',pass_filter=passes); a=np.array(im.pixels[:],dtype=np.float32).reshape(res,res,4)[::-1,:,:3]; bpy.data.images.remove(im); return a
from PIL import Image
from scipy.ndimage import median_filter,gaussian_filter
info={}
if '--nobake' not in sys.argv:
  for n,g,res,m in groups:
    so.hide_render=False
    for o in amb: o.hide_render=True
    bg.inputs[1].default_value=0; a=bake(g,res,{'INDIRECT'})
    so.hide_render=True
    for o in amb: o.hide_render=False
    bg.inputs[1].default_value=1.6; b=bake(g,res,{'DIRECT','INDIRECT'})
    e=(a+b)*math.pi
    e=np.stack([median_filter(e[...,k],3) for k in range(3)],-1)
    if n=='room': e=np.stack([gaussian_filter(e[...,k],.7) for k in range(3)],-1)
    rng=float(np.percentile(e,99.7)); v=np.clip(e/rng,0,1); v=np.where(v<=.0031308,v*12.92,1.055*v**(1/2.4)-.055)
    v=v*255+np.random.default_rng(1).random(v.shape)-.5
    Image.fromarray(np.clip(v,0,255).astype(np.uint8)).save(OUT+f'lm_{n}.webp',quality=88,method=6); info[n]=rng; print('LM',n,rng,e.mean())
  json.dump(info,open(OUT+'lm.json','w'))
# ---------- benda dinamis (titik asal lokal)
dyn=[]
ch=Geo('chair'); ch.box(.4,.38,.025,(0,0,.43),WD,bev=.004)
for a in(-1,1): ch.box(.035,.035,.42,(a*.17,.16,.21),DK); ch.box(.035,.035,.85,(a*.17,-.17,.425),DK,bev=.004); ch.box(.025,.3,.03,(a*.17,0,.15),DK)
for z in(.6,.7,.8): ch.box(.33,.018,.06,(0,-.17,z),WD)
dyn.append(ch.obj('wood'))
fb=Geo('fan'); fb.cyl(.12,.12,(0,0,0),WHT,n=28); fb.cyl(.018,.5,(0,0,.27),WHT,n=10)
for i in range(3):
    t=i*2.0944; fb.box(.55,.13,.008,(.4*math.cos(t),.4*math.sin(t),-.01),WHT,rot=(math.radians(10),0,t),bev=.002)
dyn.append(fb.obj('plain'))
def crumple():
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=4,radius=1); from mathutils import noise
    for v in bm.verts:
        d,_=noise.voronoi(v.co*1.5+Vector((3.1,7.7,1.3)),distance_metric='DISTANCE'); v.co*=.72+.42*d[0]+.12*noise.noise(v.co*4)
    me=bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('t',me); C.objects.link(o); q=o.modifiers.new('d','DECIMATE'); q.ratio=.3
    dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg).to_mesh(); vs=[v.co[:] for v in e.vertices]; fs=[list(p.vertices) for p in e.polygons]; bpy.data.objects.remove(o); return vs,fs
pg=Geo('paper'); v,f=crumple(); pg.add(v,f,'#f4f1e6'); dyn.append(pg.obj('plain')); print('paper tris',len(f))
# tangan: rantai kapsul + voxel remesh, sama seperti gambar konsep
SKIN,CLOTH='#c08558','#f3f5f6'
def blob(g,parts,vox=.004,ratio=.16):
    bm=bmesh.new()
    for ch_ in parts:
        for (p,r),(q,r2) in zip(ch_,ch_[1:]):
            p,q=Vector(p),Vector(q); n=max(2,int((q-p).length/(min(r,r2)*.3)))
            for i in range(n+1): t=i/n; bmesh.ops.create_icosphere(bm,subdivisions=2,radius=r+(r2-r)*t,matrix=Matrix.Translation(p.lerp(q,t)))
    me=bpy.data.meshes.new('h'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('h',me); C.objects.link(o)
    q=o.modifiers.new('r','REMESH'); q.mode='VOXEL'; q.voxel_size=vox; s=o.modifiers.new('s','SMOOTH'); s.factor=.5; s.iterations=6; d=o.modifiers.new('d','DECIMATE'); d.ratio=ratio
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); g.add([v.co[:] for v in e.vertices],[list(p.vertices) for p in e.polygons],SKIN,None,None,True); bpy.data.objects.remove(o)
def sleeve(g,a,b,r0,r1):
    a,b=Vector(a),Vector(b); d=b-a; n=16; m=20; vs=[]; q=d.to_track_quat('Z','Y')
    for i in range(-1,n+1):
        t=max(0,i)/n; rr=(r0+(r1-r0)*t+(.004 if i<2 else 0))*(.82 if i<0 else 1); 
        for j in range(m):
            an=j/m*math.tau; w=1+.035*math.sin(3*an+t*17)+.03*math.sin(t*30+2*math.sin(an))*(t>.1); vs.append(tuple(a+d*(t+(.03 if i<0 else 0))+q@Vector((rr*w*math.cos(an),rr*w*math.sin(an),0))))
    g.add(vs,[(i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j) for i in range(n+1) for j in range(m)],CLOTH,None,None,True)
def grip(g,z,arm,rs=.014,mir=1):
    parts=[]; f=.0092; A=Vector(arm).normalized(); base=math.atan2(A.y,A.x)
    for i in range(4):
        zz=z+.031-i*.0205; ff=f*(1,1.05,1,.86)[i]; rr=rs+ff*.9; c=[]
        for k in range(12):
            an=base+mir*(.55+k*.36); c.append(((rr*1.05*math.cos(an),rr*1.05*math.sin(an),zz-k*.0006),ff*(1.12 if k in(3,7) else 1.0)*(1-.012*k)))
        parts.append([(tuple(A*.052+Vector((.012*math.cos(base+mir*1.57),.012*math.sin(base+mir*1.57),zz))),ff*1.35)]+c)
    P=Vector((A.x,A.y,0)).normalized()
    for zz in(.026,.006,-.014,-.03): parts.append([(tuple(P*.03+Vector((0,0,z+zz))),.014),(tuple(P*.075+Vector((0,0,z+zz*.75))),.0165),(tuple(P*.1+Vector((0,0,z+zz*.45))),.018)])
    a0=base-mir*.35
    parts.append([(tuple(P*.07+Vector((0,0,z+.025))),.016),((.034*math.cos(a0),.034*math.sin(a0),z+.045),.0125),((.0255*math.cos(a0-mir*.75),.0255*math.sin(a0-mir*.75),z+.058),.0108),((.025*math.cos(a0-mir*1.7),.025*math.sin(a0-mir*1.7),z+.06),.0095)])
    w=P*.1+Vector((0,0,z)); parts.append([(tuple(w),.026),(tuple(w+A*.045),.0245),(tuple(w+A*.13),.029)])
    blob(g,parts); sleeve(g,w+A*.055,w+A*.6,.041,.066)
# sapu: asal = ujung ijuk, +Z ke gagang; arah lengan memakai pose kamera konsep
foot=Vector((4.5,2.45,.19)); top=Vector((5.02,.92,1.14)); LEN=(top-foot).length; inv=(top-foot).to_track_quat('Z','Y').to_matrix().inverted(); off=.2
br=Geo('broom'); T=Matrix.Translation((0,0,off)); br.cyl(.0135,LEN,(0,0,LEN/2),'#d9a55c',M=T,n=12); br.cyl(.026,.1,(0,0,.03),'#c8322b',M=T,r2=.018,n=14); br.box(.27,.05,.05,(0,0,-.005),'#c8322b',M=T,bev=.012)
for i in range(620):
    x=R.uniform(-.125,.125); y=R.uniform(-.022,.022); fx=x*1.35+R.gauss(0,.008); w=.0022; e=-.2+R.gauss(0,.01); y2=y*2.1+.03; y1=y*1.5+.008; xm=x+(fx-x)*.5
    br.add([(x-w,y,-.02),(x+w,y,-.02),(xm+w,y1,-.11),(xm-w,y1,-.11),(fx,y2,e)],[[0,1,2,3],[3,2,4]],'#2a211b' if i%5 else '#4a3a2c',None,T)
grip(br,off+LEN*.5,inv@Vector((.62,-.72,-.34)),mir=1); grip(br,off+LEN*.74,inv@Vector((-.62,-.62,-.52)),mir=-1); dyn.append(br.obj('plain'))
# tangan membawa tumpukan: asal = dasar tumpukan
hh=Geo('hold')
for s in(-1,1):
    parts=[]
    for i in range(4): y=-.055+i*.021; parts.append([((s*.172,y,-.02),.0115),((s*.12,y+.004,-.0165),.0105),((s*.07,y+.006,-.0155),.0095)]); parts.append([((s*.172,y,-.02),.0135),((s*.188,y-.03,-.03),.0165),((s*.19,-.115,-.045),.02)])
    parts.append([((s*.185,-.095,-.025),.0165),((s*.171,-.075,.02),.0128),((s*.163,-.05,.052),.0112),((s*.161,-.03,.075),.0098)])
    w=Vector((s*.192,-.125,-.05)); d=Vector((s*.22,-.8,-.5)).normalized(); parts.append([(tuple(w),.024),(tuple(w+d*.05),.0245),(tuple(w+d*.13),.029)]); blob(hh,parts); sleeve(hh,w+d*.05,w+d*.5,.04,.062)
dyn.append(hh.obj('plain'))
# lap: kain di bidang XZ (normal -Y ke pemain), jari ke atas
cl=Geo('cloth'); n=16; vs=[]
from mathutils import noise
for i in range(n+1):
    for j in range(n+1):
        x=(i/n-.5)*.24; z=(j/n-.5)*.19; e=max(abs(i/n-.5),abs(j/n-.5))*2; vs.append((x+.012*noise.noise(Vector((x*9,z*9,1))),-.006-.012*abs(noise.noise(Vector((x*16,z*16,5))))-.02*max(0,e-.8)*noise.noise(Vector((x*30,z*30,2))),z+.012*noise.noise(Vector((x*9,z*9,7)))))
f=[(i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1) for i in range(n) for j in range(n)]; cl.add(vs,f,'#4c82d3',None,None,True)
parts=[]
for i,(fx,l) in enumerate(((-.036,.078),(-.012,.09),(.012,.084),(.034,.066))): parts.append([((fx,-.03,.0),.0125),((fx*1.15,-.032,l*.5),.0108),((fx*1.25,-.022,l),.009)])
for fx in(-.032,-.01,.012,.032): parts.append([((fx,-.03,.0),.0135),((fx*.8,-.034,-.05),.016),((fx*.4,-.045,-.085),.019)])
parts.append([((-.02,-.036,-.06),.016),((-.055,-.032,-.03),.0125),((-.075,-.024,.005),.0098)])
w=Vector((0,-.048,-.09)); d=Vector((.32,-.62,-.72)).normalized(); parts.append([(tuple(w),.024),(tuple(w+d*.05),.0245),(tuple(w+d*.13),.029)]); blob(cl,parts); sleeve(cl,w+d*.05,w+d*.6,.041,.066); dyn.append(cl.obj('plain'))
# kantong: tangan menggenggam leher; kantong terpisah agar bisa membesar
bh=Geo('baghand'); grip(bh,0,Vector((.35,-.75,.45)),rs=.016,mir=1); dyn.append(bh.obj('plain'))
bg_=Geo('bag'); m=36; rows=26; vs=[]
for i in range(rows+1):
    t=i/rows; z=.075-t*.46; r=.014+.0*t if t<.1 else .014+.135*math.sin(min(1,(t-.1)/.9)**.62*math.pi*.93)**.8
    if t<.1: r=.03-.016*(t/.1)
    for j in range(m):
        an=j/m*math.tau; w=1+(.13*math.sin(an*9+t*3)*(1-t)**1.5+.10*noise.noise(Vector((math.cos(an)*2.2,math.sin(an)*2.2,t*5)))); vs.append((r*w*math.cos(an),r*w*math.sin(an),z))
bg_.add(vs,[(i*m+j,(i+1)*m+j,(i+1)*m+(j+1)%m,i*m+(j+1)%m) for i in range(rows) for j in range(m)],'#22304a',None,None,True); dyn.append(bg_.obj('plain'))
# ---------- ekspor
for o in C.objects: o.hide_render=False
for m in MATS.values():
    n=m.node_tree.nodes.get('LM')
    if n: m.node_tree.nodes.remove(n)
select(static+[glass]+dyn)
bpy.ops.export_scene.gltf(filepath=OUT+'kelas7b.glb',use_selection=True,export_format='GLB',export_apply=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_draco_mesh_compression_enable=False,export_materials='EXPORT',export_yup=True)
for o in static+[glass]+dyn: print(o.name,len(o.data.polygons),[u.name for u in o.data.uv_layers])
