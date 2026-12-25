"""Render frames of one place: python scn.py SCENE OUT.png WIDTH SAMPLES MOMENT... Run it from this folder, with tex/, hdr/ and dem/ beside it."""
import os,sys;B=os.path.dirname(os.path.abspath(__file__))+'/';sys.path.insert(0,B)
import bpy,math,random,numpy as np
from mathutils import Vector,Matrix
name,out,W,SPP=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]);TS=[float(x) for x in sys.argv[5:]] or [.5]
bpy.ops.wm.read_factory_settings(use_empty=True)
import c17
D=bpy.data;sc=bpy.context.scene;link=sc.collection.objects.link;random.seed(5);R=random.uniform;rad=math.radians
class M:
    """tiny shader-node helper"""
    def __init__(s,n,haze=None):
        s.m=D.materials.new(n);s.m.use_nodes=True;s.t=s.m.node_tree;s.n=s.t.nodes;s.b=s.n['Principled BSDF'];s.o=s.n['Material Output'];s.haze=haze;s.gp=None
    def L(s,a,b):s.t.links.new(a,b)
    def pin(s,v,i):
        if v is None:return
        if isinstance(v,tuple):i.default_value=v if len(v)==len(i.default_value) else (*v,1)
        elif isinstance(v,(int,float)):i.default_value=v
        else:s.L(v,i)
    def ma(s,op,a,b=None,c=None,clamp=False):
        x=s.n.new('ShaderNodeMath');x.operation=op;x.use_clamp=clamp
        for i,v in enumerate((a,b,c)):s.pin(v,x.inputs[i])
        return x.outputs[0]
    def pos(s):
        if not s.gp:s.gp=s.n.new('ShaderNodeNewGeometry')
        return s.gp.outputs['Position']
    def nrm(s):s.pos();return s.gp.outputs['True Normal']
    def xyz(s,v):x=s.n.new('ShaderNodeSeparateXYZ');s.L(v,x.inputs[0]);return x.outputs
    def vec(s,x,y,z=0):c=s.n.new('ShaderNodeCombineXYZ');[s.pin(v,c.inputs[i]) for i,v in enumerate((x,y,z))];return c.outputs[0]
    def scale(s,v,k):x=s.n.new('ShaderNodeVectorMath');x.operation='MULTIPLY';s.L(v,x.inputs[0]);x.inputs[1].default_value=k if isinstance(k,tuple) else (k,)*3;return x.outputs[0]
    def addv(s,a,b):x=s.n.new('ShaderNodeVectorMath');x.operation='ADD';s.L(a,x.inputs[0]);s.L(b,x.inputs[1]);return x.outputs[0]
    def noise(s,v,sc,det=6,ro=.55,col=False):x=s.n.new('ShaderNodeTexNoise');s.L(v,x.inputs['Vector']);x.inputs['Scale'].default_value=sc;x.inputs['Detail'].default_value=det;x.inputs['Roughness'].default_value=ro;return x.outputs[1 if col else 0]
    def voro(s,v,sc,feat='F1',o='Distance'):x=s.n.new('ShaderNodeTexVoronoi');x.feature=feat;s.L(v,x.inputs['Vector']);x.inputs['Scale'].default_value=sc;return x.outputs[o]
    def rng(s,v,a,b,c=0,d=1,smooth=False):
        x=s.n.new('ShaderNodeMapRange');x.interpolation_type='SMOOTHSTEP' if smooth else 'LINEAR'
        for i,q in enumerate((v,a,b,c,d)):s.pin(q,x.inputs[i])
        return x.outputs[0]
    def mix(s,f,a,b,mode='MIX'):x=s.n.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type=mode;s.pin(f,x.inputs[0]);s.pin(a,x.inputs[6]);s.pin(b,x.inputs[7]);return x.outputs[2]
    def img(s,f,sc,data=False,box=False):
        x=s.n.new('ShaderNodeTexImage');x.image=D.images.load(B+'tex/'+f+'.jpg',check_existing=True);x.image.colorspace_settings.name='Non-Color' if data else 'sRGB'
        if box:x.projection='BOX';x.projection_blend=.3
        s.L(s.scale(s.pos(),1/sc),x.inputs[0]);return x.outputs[0]
    def bump(s,h,st,dist):x=s.n.new('ShaderNodeBump');x.inputs['Strength'].default_value=st;x.inputs['Distance'].default_value=dist;s.L(h,x.inputs['Height']);s.L(x.outputs[0],s.b.inputs['Normal'])
    def set(s,**k):
        for a,v in k.items():s.pin(v,s.b.inputs[{'col':'Base Color','rough':'Roughness','metal':'Metallic','em':'Emission Color','es':'Emission Strength','spec':'Specular IOR Level','alpha':'Alpha','trans':'Transmission Weight'}[a]])
        return s
    def end(s,shader=None):
        sh=shader or s.b.outputs[0]
        if s.haze:
            L,col,st=s.haze;cd=s.n.new('ShaderNodeCameraData');f=s.ma('SUBTRACT',1,s.ma('EXPONENT',s.ma('MULTIPLY',cd.outputs['View Distance'],-1/L)))
            lp=s.n.new('ShaderNodeLightPath');f=s.ma('MULTIPLY',f,lp.outputs['Is Camera Ray']);e=s.n.new('ShaderNodeEmission');s.pin(col,e.inputs[0]);e.inputs[1].default_value=st;x=s.n.new('ShaderNodeMixShader');s.L(f,x.inputs[0]);s.L(sh,x.inputs[1]);s.L(e.outputs[0],x.inputs[2]);sh=x.outputs[0]
        s.L(sh,s.o.inputs[0]);return s.m
HZ=None
def flat(n,col,rough=.6,metal=0,em=None,es=0,haze=True):
    m=M(n,HZ if haze else None);m.set(col=col,rough=rough,metal=metal)
    if em:m.set(em=em,es=es)
    return m.end()
def mesh(n,v,f,m,sm=False):
    me=D.meshes.new(n);me.from_pydata([tuple(p) for p in v],[],f);me.materials.append(m);o=D.objects.new(n,me);link(o)
    if sm:me.shade_smooth()
    return o
class Boxes:
    def __init__(s):s.v=[];s.f=[]
    def add(s,c,z,rot=0):
        i=len(s.v);cs,sn=math.cos(rot),math.sin(rot)
        for dz in(-.5,.5):
            for dx,dy in((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)):x,y=dx*z[0],dy*z[1];s.v.append((c[0]+x*cs-y*sn,c[1]+x*sn+y*cs,c[2]+dz*z[2]))
        s.f+=[(i+3,i+2,i+1,i),(i+4,i+5,i+6,i+7)]+[(i+a,i+(a+1)%4,i+4+(a+1)%4,i+4+a) for a in range(4)]
    def out(s,n,m,bev=0):
        o=mesh(n,s.v,s.f,m)
        if bev:b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=2
        return o
def plane(x0,y0,x1,y1,z,m,n='pl'):return mesh(n,[(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)],[(0,1,2,3)],m)
def dots(n,P,r,col,es):
    """small lamps as octahedra"""
    v=[];f=[]
    for p in P:
        if len(P)<140:
            i=len(v);K=8;v+=[(p[0]+r*math.sin(math.pi*j/6)*math.cos(2*math.pi*k/K),p[1]+r*math.sin(math.pi*j/6)*math.sin(2*math.pi*k/K),p[2]+r*math.cos(math.pi*j/6)) for j in range(7) for k in range(K)];f+=[(i+j*K+k,i+(j+1)*K+k,i+(j+1)*K+(k+1)%K,i+j*K+(k+1)%K) for j in range(6) for k in range(K)];continue
        i=len(v);v+=[(p[0]+a*r,p[1]+b*r,p[2]+c*r) for a,b,c in((1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1))];f+=[(i,i+2,i+4),(i+2,i+1,i+4),(i+1,i+3,i+4),(i+3,i,i+4),(i+2,i,i+5),(i+1,i+2,i+5),(i+3,i+1,i+5),(i,i+3,i+5)]
    return mesh(n,v,f,flat(n,(0,0,0),em=col,es=es,haze=False))
def sky(h,st,az=None,elev=None,sun=0,col=(1,.6,.35),ang=.6,grad=None):
    w=D.worlds.new('w');sc.world=w;w.use_nodes=True;N,L=w.node_tree.nodes,w.node_tree.links;e=N.new('ShaderNodeTexEnvironment');im=D.images.load(B+f'hdr/{h}.hdr');e.image=im;tc=N.new('ShaderNodeTexCoord');mp=N.new('ShaderNodeMapping');L.new(tc.outputs['Generated'],mp.inputs[0]);L.new(mp.outputs[0],e.inputs[0]);L.new(e.outputs[0],N['Background'].inputs[0]);N['Background'].inputs[1].default_value=st
    iw,ih=im.size;px=np.empty(iw*ih*4,'f4');im.pixels.foreach_get(px);lum=px.reshape(ih,iw,4)[...,:3].sum(2);j,i=np.unravel_index(lum[ih//2:].argmax(),lum[ih//2:].shape);ta=-(((i+.5)/iw)-.5)*2*math.pi;te=(j/ih)*math.pi;print('sun el',math.degrees(te),'max',lum.max(),'mean',lum[ih//2:].mean())
    if az is None:az=0
    mp.inputs['Rotation'].default_value[2]=ta-rad(az)
    if sun:lamp_sun(az,math.degrees(te) if elev is None else elev,sun,col,ang)
def lamp_sun(az,el,p,col,ang=.6):
    d=D.lights.new('sun','SUN');d.energy=p;d.color=col;d.angle=rad(ang);o=D.objects.new('sun',d);link(o);v=Vector((math.cos(rad(az))*math.cos(rad(el)),math.sin(rad(az))*math.cos(rad(el)),math.sin(rad(el))));o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
def area(at,look,sz,p,col,shape='SQUARE'):
    d=D.lights.new('a','AREA');d.size=sz;d.energy=p;d.color=col;o=D.objects.new('a',d);link(o);o.location=at;o.rotation_euler=(Vector(look)-Vector(at)).to_track_quat('-Z','Y').to_euler();return o
def spot(at,look,p,col,cone=30,r=.3):
    d=D.lights.new('s','SPOT');d.energy=p;d.color=col;d.spot_size=rad(cone);d.spot_blend=.7;d.shadow_soft_size=r;o=D.objects.new('s',d);link(o);o.location=at;o.rotation_euler=(Vector(look)-Vector(at)).to_track_quat('-Z','Y').to_euler();return o
cam=D.objects.new('cam',D.cameras.new('cam'));link(cam);sc.camera=cam;cam.data.clip_end=2e5;cam.data.clip_start=.5
def look(a,b,lens=35,roll=0):cam.location=a;cam.rotation_euler=((Vector(b)-Vector(a)).to_track_quat('-Z','Y').to_matrix()@Matrix.Rotation(rad(roll),3,'Z')).to_euler();cam.data.lens=lens;cam.data.shift_x={'start':-.17,'him':-.21,'stad':-.07,'tower':-.12,'ice':-.06,'appr':-.03,'hang':-.13,'arr':-.15}[name]
def ss(a,b,v):v=min(1,max(0,(v-a)/(b-a)));return v*v*(3-2*v)
def lp(a,b,t):return a+(b-a)*t
def fly(root,p,head=0,pitch=0,bank=0):
    """head = compass-free heading in degrees, 0 flies toward +Y; wing-centre at p"""
    root.matrix_world=Matrix.Translation(p)@Matrix.Rotation(rad(head),4,'Z')@Matrix.Rotation(rad(pitch),4,'X')@Matrix.Rotation(rad(bank),4,'Y')@Matrix.Rotation(math.pi,4,'Z')@Matrix.Translation((0,-24,0))
def text(s,at,size,m,rz=0,ex=.05):
    c=D.curves.new('t','FONT');c.body=s;c.size=size;c.extrude=ex;c.align_x='CENTER';c.align_y='CENTER';c.font=D.fonts.load(B+'arch.ttf',check_existing=True);c.materials.append(m);o=D.objects.new('t',c);link(o);o.location=at;o.rotation_euler=(rad(90),0,rad(rz));return o
def runway(z=0,L0=-600,L1=2600,w=22.5,wet=0,thr=0):
    m=M('rwy',HZ);p=m.xyz(m.pos());x,y=p[0],p[1];ax=m.ma('ABSOLUTE',x)
    a=m.img('asphalt_track_Diffuse',9);big=m.noise(m.pos(),.05,5);a=m.mix(1,a,m.mix(big,(.5,.5,.52),(1.1,1.08,1.05)),'MULTIPLY')
    rub=m.ma('MULTIPLY',m.rng(m.noise(m.scale(m.pos(),(1.2,.012,1)),1,5),.42,.62),m.rng(ax,3,11,1,0));a=m.mix(m.ma('MULTIPLY',rub,.75),a,(.012,.012,.013))
    dash=m.ma('MULTIPLY',m.ma('LESS_THAN',ax,.45),m.ma('LESS_THAN',m.ma('PINGPONG',m.ma('ADD',y,4000.),25.),15.))
    edge=m.ma('MULTIPLY',m.ma('GREATER_THAN',ax,w-1.4),m.ma('LESS_THAN',ax,w-.5))
    bars=m.ma('MULTIPLY',m.ma('MULTIPLY',m.ma('GREATER_THAN',y,thr+6.),m.ma('LESS_THAN',y,thr+36.)),m.ma('MULTIPLY',m.ma('LESS_THAN',m.ma('PINGPONG',ax,1.8),.95),m.ma('MULTIPLY',m.ma('GREATER_THAN',ax,1.8),m.ma('LESS_THAN',ax,w-2))))
    aim=m.ma('MULTIPLY',m.ma('MULTIPLY',m.ma('GREATER_THAN',y,thr+400.),m.ma('LESS_THAN',y,thr+450.)),m.ma('MULTIPLY',m.ma('GREATER_THAN',ax,5.),m.ma('LESS_THAN',ax,12.)))
    line=m.ma('MAXIMUM',m.ma('MAXIMUM',dash,edge),m.ma('MAXIMUM',bars,aim));wear=m.rng(m.noise(m.pos(),1.6,8,.7),.34,.56,.25,.92);line=m.ma('MULTIPLY',line,wear)
    c=m.mix(line,a,(.72,.72,.69));m.set(col=c,rough=m.rng(m.noise(m.pos(),.09,6),.42,.6,.62-.5*wet,.8-.35*wet),spec=.5);m.bump(m.img('asphalt_track_nor_gl',9,True),.12,.02);plane(-w-3,L0,w+3,L1,z,m.end(),'rwy')
def grass(z,s=6000,dark=1):
    m=M('grass',HZ);a=m.mix(m.rng(m.noise(m.pos(),.02,6),.4,.6),m.img('withered_grass_Diffuse',5),m.img('aerial_grass_rock_Diffuse',38));a=m.mix(1,a,(.50*dark,.66*dark,.30*dark),'MULTIPLY');m.set(col=a,rough=.95,spec=.1);m.bump(m.noise(m.pos(),1.4,8,.7),.7,.25);plane(-s,-s,s,s,z,m.end(),'grass')
def trees(P,lo=7,hi=17,col=(.030,.042,.017),n=150):
    'each crown is a cloud of small leaf clumps, so the outline is ragged like a real tree'
    m=M('tree',HZ);q=m.noise(m.pos(),.5,4,.7);m.set(col=m.mix(q,tuple(c*.5 for c in col),tuple(c*1.9 for c in col)),rough=1,spec=.03);m=m.end();g=np.random.default_rng(3);P=np.array(P,'f4');N=len(P);h=g.uniform(lo,hi,N)
    k=g.integers(0,N,N*n);lob=g.normal(size=(N,6,3))*[.17,.17,.13];d=g.normal(size=(N*n,3));d/=np.linalg.norm(d,axis=1)[:,None];r=g.uniform(.5,1,(N*n,1))**.5*g.uniform(.15,.24,(N*n,1));c=(lob[k,g.integers(0,6,N*n)]+d*r)*h[k,None];c[:,2]+=h[k]*.58;c[:,:2]+=P[k];c[:,2]=np.maximum(c[:,2],.4)
    a=g.normal(size=(N*n,3));a/=np.linalg.norm(a,axis=1)[:,None];b=np.cross(a,g.normal(size=(N*n,3)));b/=np.linalg.norm(b,axis=1)[:,None];s_=(h[k]*g.uniform(.05,.10,N*n))[:,None];a*=s_;b*=s_*.7
    V=np.stack([c-a-b,c+a-b*.6,c+a*.8+b,c-a*.7+b],1).reshape(-1,3).astype('f4');M_=N*n;me=D.meshes.new('trees');me.vertices.add(M_*4);me.vertices.foreach_set('co',V.ravel());me.loops.add(M_*4);me.loops.foreach_set('vertex_index',np.arange(M_*4,dtype='i4'));me.polygons.add(M_);me.polygons.foreach_set('loop_start',np.arange(M_,dtype='i4')*4);me.update();me.materials.append(m);o=D.objects.new('trees',me);link(o);return o
def terrain(nm,mat,step=1,crop=None,z0=0,at=(0,0),k=1,smooth_=0,vz=1):
    d=np.load(B+f'dem/{nm}.npz');H=d['h'];m=float(d['m'])*step*k
    if crop:H=H[crop[0]:crop[1],crop[2]:crop[3]]
    H=H[::step,::step];h,w=H.shape;X,Y=np.meshgrid((np.arange(w)-w/2)*m+at[0],(h/2-np.arange(h))*m+at[1]);V=np.stack([X,Y,(H-z0)*k*vz],-1).astype('f4').reshape(-1,3);i=np.arange((h-1)*(w-1)).reshape(h-1,w-1)+np.arange(h-1)[:,None];F=np.stack([i,i+w,i+w+1,i+1],-1).reshape(-1)
    me=D.meshes.new(nm);me.vertices.add(len(V));me.vertices.foreach_set('co',V.ravel());n=len(F)//4;me.loops.add(n*4);me.loops.foreach_set('vertex_index',F.astype('i4'));me.polygons.add(n);me.polygons.foreach_set('loop_start',np.arange(n,dtype='i4')*4);me.update();me.shade_smooth();me.materials.append(mat);o=D.objects.new(nm,me);link(o);return H,m
def city(P0,P1,n,hole,dens=1,z=0,hmax=28):
    """low-rise blocks with lit windows + street lamps"""
    m=M('bld',HZ);p=m.xyz(m.pos());wn=m.n.new('ShaderNodeTexWhiteNoise');m.L(m.vec(m.ma('FLOOR',m.ma('DIVIDE',m.ma('ADD',p[0],p[1]),2.6)),m.ma('FLOOR',m.ma('DIVIDE',p[2],3.1)),m.ma('FLOOR',m.ma('DIVIDE',m.ma('SUBTRACT',p[0],p[1]),2.6))),wn.inputs[0]);side=m.ma('LESS_THAN',m.ma('ABSOLUTE',m.xyz(m.nrm())[2]),.5);w=m.ma('MULTIPLY',m.ma('GREATER_THAN',wn.outputs[0],.80),side);w=m.ma('MULTIPLY',w,m.ma('GREATER_THAN',m.ma('FRACT',m.ma('DIVIDE',p[2],3.1)),.45));m.set(col=(.10,.085,.075),rough=.85,em=m.mix(wn.outputs[0],(1,.42,.12),(1,.78,.5)),es=m.ma('MULTIPLY',w,m.rng(m.ma('FRACT',m.ma('MULTIPLY',wn.outputs[0],91.)),0,1,.15,1.5)));bm=m.end()
    b=Boxes();S=[];g=36
    for i in range(int(P0[0]//g),int(P1[0]//g)):
        for j in range(int(P0[1]//g),int(P1[1]//g)):
            x,y=i*g,j*g
            if hole(x,y):continue
            if (i%3==0 or j%4==0):S.append((x+R(-3,3),y+R(-3,3),z+8))
            if random.random()<.22:continue
            for k in range(random.choice((3,4,5))):
                h=3.1*random.choice((1,2,2,3,3,4,5)) if random.random()<.93 else R(.5,1)*hmax;sx,sy=R(8,16),R(8,16);b.add((x+R(6,29),y+R(6,29),z+h/2),(sx,sy,h),rad(4))
    b.out('city',bm);dots('street',S,.55,(1,.48,.14),34)
    gm=M('cg',HZ);q=gm.xyz(gm.pos());r1=gm.ma('LESS_THAN',gm.ma('PINGPONG',q[0],g*1.5),5);r2=gm.ma('LESS_THAN',gm.ma('PINGPONG',q[1],g*2.),5);gl=gm.ma('MAXIMUM',r1,r2);n_=gm.noise(gm.pos(),.012,4);gm.set(col=gm.mix(gl,(.05,.052,.04),(.07,.07,.07)),rough=.8,em=(1,.42,.12),es=gm.ma('MULTIPLY',gl,gm.rng(n_,.35,.7,.02,.2)));return gm.end()
def planelight(p,az,el,pw,col):
    'soft key that only touches the aircraft, so night ground stays dark'
    c=D.collections.new('rx');[c.objects.link(o) for o in p.children]
    before=set(D.objects);lamp_sun(az,el,pw,col,8);o=(set(D.objects)-before).pop();o.light_linking.receiver_collection=c
def render(shots):
    r=sc.render;r.engine='CYCLES';c=sc.cycles;c.samples=SPP;c.use_denoising=True;c.max_bounces=5;c.glossy_bounces=3;c.volume_bounces=0;c.sample_clamp_indirect=4;c.sample_clamp_direct=0;c.use_adaptive_sampling=True;c.adaptive_threshold=.03;r.resolution_x=W;r.resolution_y=W*9//16;r.use_persistent_data=True;sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';r.threads_mode='FIXED';r.threads=4;r.image_settings.file_format='PNG'
    import os
    if os.environ.get('TRACK'):
        from bpy_extras.object_utils import world_to_camera_view as wv
        o=[]
        for i in range(60):
            t=i/59;shots(t);bpy.context.view_layer.update();v=wv(sc,cam,p_root().matrix_world@Vector((0,24,0)));o.append([round(v.x,3),round(1-v.y,3),round(v.z,1)])
        __import__('json').dump(o,open('fr/'+name+'.json','w'));return
    for i,t in enumerate(TS):
        if len(TS)>1 and __import__('os').path.exists(out.replace('.png',f'_{i:03d}.png')):continue
        shots(t);bpy.context.view_layer.update();r.filepath=out if len(TS)==1 else out.replace('.png',f'_{i:03d}.png');bpy.ops.render.render(write_still=True)
def p_root():return globals()['p']
exec(open(B+'s_'+name+'.py').read())
