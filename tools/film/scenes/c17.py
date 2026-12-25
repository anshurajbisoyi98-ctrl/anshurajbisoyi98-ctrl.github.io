"""C-17-shaped airlifter, metres. Nose at y=0 pointing -Y, z up, fuselage axis z=0, ground at z=-4.75."""
import bpy,math,numpy as np
from mathutils import Vector,Matrix
P=bpy.data
def smooth(o,ang=32):
    me=o.data; me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(ang)); return o
def add(n,v,f,m,ang=32,mats=None):
    me=P.meshes.new(n); me.from_pydata([tuple(p) for p in v],[],f); me.validate()
    for q in (mats or [m]): me.materials.append(q)
    o=P.objects.new(n,me); bpy.context.scene.collection.objects.link(o); import bmesh; b=bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(me); b.free(); return smooth(o,ang)
def node_mat(n,base=(.27,.30,.33),rough=.42,metal=0,grime=1,emit=0,ecol=(1,1,1),lines=None,coat=0):
    m=P.materials.new(n); m.use_nodes=True; t=m.node_tree; N,L=t.nodes,t.links; b=N['Principled BSDF']; b.inputs['Base Color'].default_value=(*base,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat
    if emit: b.inputs['Emission Color'].default_value=(*ecol,1); b.inputs['Emission Strength'].default_value=emit
    if grime:
        tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.6,.16,1.6); L.new(tc.outputs['Object'],mp.inputs[0])
        n1=N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=1.3; n1.inputs['Detail'].default_value=9; n1.inputs['Roughness'].default_value=.62; L.new(mp.outputs[0],n1.inputs['Vector'])
        n2=N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=.55; n2.inputs['Detail'].default_value=4; L.new(tc.outputs['Object'],n2.inputs['Vector'])
        def mr(src,a,c,lo,hi):
            r=N.new('ShaderNodeMapRange'); L.new(src,r.inputs[0]); [setattr(r.inputs[i],'default_value',v) for i,v in ((1,a),(2,c),(3,lo),(4,hi))]; return r.outputs[0]
        def ma(op,a,c):
            x=N.new('ShaderNodeMath'); x.operation=op
            for i,v in ((0,a),(1,c)):
                if isinstance(v,(int,float)): x.inputs[i].default_value=v
                else: L.new(v,x.inputs[i])
            return x.outputs[0]
        k=ma('MULTIPLY',mr(n1.outputs[0],.3,.72,1-.22*grime,1+.06*grime),mr(n2.outputs[0],.35,.65,1-.08*grime,1+.05*grime))
        bump=None
        if lines:
            at=N.new('ShaderNodeAttribute'); at.attribute_name='pl'; sp=N.new('ShaderNodeSeparateXYZ'); L.new(at.outputs['Vector'],sp.inputs[0])
            def ln(s,per,w,off=0):
                q=ma('PINGPONG',ma('ADD',s,off),per/2); return mr(q,w*.4,w,1,0)
            l=ma('MAXIMUM',ln(sp.outputs[0],lines[0],.022),ln(sp.outputs[1],lines[1],.018)); k=ma('MULTIPLY',k,ma('SUBTRACT',1,ma('MULTIPLY',l,.42))); bump=l
            wn=N.new('ShaderNodeTexWhiteNoise'); wn.noise_dimensions='2D'; cb=N.new('ShaderNodeCombineXYZ'); L.new(ma('FLOOR',ma('DIVIDE',sp.outputs[0],lines[0]),0),cb.inputs[0]); L.new(ma('FLOOR',ma('DIVIDE',sp.outputs[1],lines[1]),0),cb.inputs[1]); L.new(cb.outputs[0],wn.inputs[0]); k=ma('MULTIPLY',k,mr(wn.outputs[0],0,1,.955,1.04))
        mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; mx.inputs[6].default_value=(*base,1); cc=N.new('ShaderNodeCombineColor'); [L.new(k,cc.inputs[i]) for i in range(3)]; L.new(cc.outputs[0],mx.inputs[7]); L.new(mx.outputs[2],b.inputs['Base Color']); L.new(mr(n1.outputs[0],.3,.7,rough-.07,rough+.14),b.inputs['Roughness'])
        if bump is not None:
            bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.35; bp.inputs['Distance'].default_value=.02; bp.invert=True; L.new(bump,bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
    return m
def attr(o,vals):
    a=o.data.attributes.new('pl','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',np.asarray(vals,'f4').ravel())
def interp(tab,y):
    T=np.array(tab); xs=T[:,0]; out=[]
    for c in range(1,T.shape[1]): # monotone cubic
        ys=T[:,c]; h=np.diff(xs); d=np.diff(ys)/h; m=np.zeros(len(xs)); m[0]=d[0]; m[-1]=d[-1]
        for i in range(1,len(xs)-1): m[i]=0 if d[i-1]*d[i]<=0 else 2*d[i-1]*d[i]/(d[i-1]+d[i])
        i=min(max(np.searchsorted(xs,y)-1,0),len(xs)-2); t=(y-xs[i])/h[i]; out.append((2*t**3-3*t*t+1)*ys[i]+(t**3-2*t*t+t)*h[i]*m[i]+(-2*t**3+3*t*t)*ys[i+1]+(t**3-t*t)*h[i]*m[i+1])
    return out
FUS=[(0,.03,-.72,-.78),(.06,.62,-.16,-1.34),(.3,1.12,.3,-1.86),(.8,1.66,.8,-2.34),(1.6,2.18,1.4,-2.74),(2.5,2.62,2.02,-3.0),(3.6,2.92,2.86,-3.18),(4.8,3.14,3.32,-3.3),(6.6,3.34,3.57,-3.39),(9.2,3.43,3.62,-3.43),(20,3.43,3.62,-3.43),(28.6,3.43,3.6,-3.42),(31.5,3.4,3.58,-2.98),(35,3.14,3.5,-2.02),(38.5,2.62,3.38,-.98),(41.5,1.98,3.2,-.06),(44.5,1.24,2.92,.86),(46.4,.7,2.62,1.36),(47.5,.26,2.25,1.68),(47.7,.03,2.0,1.9)]
def surf(y,th,off=0):
    w,t,b=interp(FUS,y); c=(t+b)/2; h=(t-b)/2; cs,sn=math.cos(th),math.sin(th); e=.93
    return Vector(((w+off)*math.copysign(abs(cs)**e,cs),y,c+(h+off)*math.copysign(abs(sn)**e,sn)))
def foil(c,t,n=26,camber=.018):
    xs=[(1-math.cos(math.pi*i/n))/2 for i in range(n+1)]; yt=lambda x:5*t*(.2969*x**.5-.126*x-.3516*x*x+.2843*x**3-.1036*x**4); ca=lambda x:camber*4*x*(1-x)
    return [(x*c,(ca(x)+yt(x))*c) for x in reversed(xs)]+[(x*c,(ca(x)-yt(x))*c) for x in xs[1:-1]]
def wing(n,st,m,up=(0,0,1),camber=.018,sub=6,side=1):
    """st: (x,yLE,z,chord,thick) from root to tip; section normal defaults to +z"""
    v,f,pl=[],[],[]; S=[]
    for a,b in zip(st,st[1:]):
        for k in range(sub): S.append([a[i]+(b[i]-a[i])*k/sub for i in range(5)])
    S.append(list(st[-1])); u=Vector(up)
    for x,y,z,c,t in S:
        for dy,h in foil(c,t,camber=camber): v.append(Vector((x*side,y+dy,z))+Vector((u.x*side,u.y,u.z))*h); pl.append((dy+y*.0,math.hypot(x,z if up!=(0,0,1) else 0),0))
    q=len(v)//len(S)
    for i in range(len(S)-1):
        for j in range(q): f.append((i*q+j,i*q+(j+1)%q,(i+1)*q+(j+1)%q,(i+1)*q+j))
    f.append(tuple(range(q))); f.append(tuple(range((len(S)-1)*q,len(S)*q))); o=add(n,v,f,m,40); attr(o,[pl[i] for i in range(len(o.data.vertices))]); return o
def rev(n,prof,m,at,seg=64,ang=35,squash=1):
    v,f=[],[]
    if n in('cowl','lip','duct','back','spin','core','plug','bk2'):prof=[(r*.93,y) for r,y in prof]
    for r,y in prof:
        for k in range(seg): a=2*math.pi*k/seg; v.append((at[0]+r*math.cos(a),at[1]+y,at[2]+r*math.sin(a)*squash))
    for i in range(len(prof)-1):
        for k in range(seg): f.append((i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k))
    return add(n,v,f,m,ang)
def ell(n,c,r,m,seg=48,rows=28,p=1.0):
    v,f=[],[]
    for i in range(rows+1):
        a=math.pi*i/rows
        for k in range(seg): b=2*math.pi*k/seg; s=math.sin(a)**p; v.append((c[0]+r[0]*s*math.cos(b),c[1]-r[1]*math.cos(a),c[2]+r[2]*s*math.sin(b)))
    for i in range(rows):
        for k in range(seg): f.append((i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k))
    return add(n,v,f,m,60)
def cyl(n,a,b,r,m,seg=24):
    a,b=Vector(a),Vector(b); d=(b-a).normalized(); s=d.orthogonal().normalized(); t=d.cross(s); v=[p+(s*math.cos(2*math.pi*k/seg)+t*math.sin(2*math.pi*k/seg))*r for p in (a,b) for k in range(seg)]
    return add(n,v,[(k,(k+1)%seg,seg+(k+1)%seg,seg+k) for k in range(seg)]+[tuple(range(seg)),tuple(range(seg,2*seg))],m)
def build(gear=True,lights=1.0,flaps=0,ramp=0):
    before=set(P.objects)
    G=node_mat('grey',(.160,.196,.222),.50,grime=1,lines=(2.6,1.55)); GW=node_mat('wingGrey',(.150,.184,.210),.44,grime=1.1,lines=(1.9,2.4)); GD=node_mat('greyDark',(.16,.18,.20),.5,grime=1); ME=node_mat('lip',(.72,.73,.75),.22,1,grime=.4); HOT=node_mat('hot',(.28,.24,.21),.38,1,grime=1); BK=node_mat('black',(.012,.012,.014),.55,grime=0); FAN=node_mat('fan',(.10,.105,.115),.35,.9,grime=0); GL=node_mat('glass',(.008,.011,.016),.06,0,grime=0,coat=1); TY=node_mat('tyre',(.022,.022,.024),.8,grime=.5); HUB=node_mat('hub',(.55,.56,.57),.4,.3,grime=.8); STR=node_mat('strut',(.62,.63,.64),.3,.5,grime=.5); OR=node_mat('band',(.86,.17,.025),.42,grime=.6)
    # fuselage
    ys=[47.7*(1-math.cos(math.pi*(i/170)**.93))/2 for i in range(171)]; n=96; v=[];f=[];pl=[]
    for y in ys:
        for k in range(n): th=2*math.pi*k/n; v.append(surf(max(y,0),th)); pl.append((y,th*3.43,0))
    for i in range(170):
        for k in range(n): f.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k))
    o=add('fuselage',v,f,G,50); attr(o,pl)
    def patch(nm,ya,yb,ta,tb,m,off=.012,sk=0,nu=8,nv=8):
        for s in (1,-1):
            v=[];f=[]
            for i in range(nu+1):
                for j in range(nv+1):
                    t=ta+(tb-ta)*j/nv; y=ya+(yb-ya)*i/nu+sk*j/nv; p=surf(y,t,off); p.x*=s; v.append(p)
            for i in range(nu):
                for j in range(nv): q=i*(nv+1)+j; f.append((q,q+1,q+nv+2,q+nv+1))
            add(nm,v,f,m,60)
    r=math.radians
    # windscreen: two front panes and two side panes each side, plus eyebrow windows
    patch('w1',2.62,3.42,r(88.4),r(69),GL); patch('w2',2.62,3.5,r(66.5),r(48.5),GL,sk=.1); patch('w3',2.8,3.75,r(45.5),r(30),GL,sk=.05); patch('w4',3.95,4.75,r(43),r(31),GL)
    patch('e1',3.85,4.3,r(80),r(68),GL)
    patch('door',7.3,8.35,r(-34),r(-3),GD,.004); patch('door2',7.36,8.29,r(-33),r(-4),G,.012)
    patch('troop',33.0,34.2,r(-34),r(0),GD,.004); patch('troop2',33.06,34.14,r(-33),r(-1),G,.012)
    # radome seam, slipway
    # wing with drooped root fairing
    st=[(0,15.2,3.02,13.2,.135),(3.2,16.3,3.02,11.9,.13),(9.6,19.7,2.45,8.3,.115),(17.5,24.0,1.80,5.6,.105),(25.1,28.2,1.22,3.35,.095)]
    for s in (1,-1):
        wing('wing',st,GW,side=s)
        lean=Vector((math.sin(r(15)),0,math.cos(r(15)))); w0=Vector((25.05,28.55,1.30)); wl=[]
        nrm=(-math.cos(r(15)),0,math.sin(r(15)))
        for q,(k,c) in enumerate(((0,2.6),(.12,2.4),(1,1.1))): p=w0+lean*2.95*k; wl.append((p.x,p.y+k*2.35+(.1 if q else 0),p.z,c,.085))
        wing('winglet',wl,GW,up=nrm,camber=.0,side=s)
        def zw(x): 
            for a,b in zip(st,st[1:]):
                if x<=b[0]: k=(x-a[0])/(b[0]-a[0]); return [a[i]+(b[i]-a[i])*k for i in range(5)]
        # flap and aileron gaps, flap track fairings
        for x in (5.0,8.9,12.6,16.4):
            _,le,z,c,t=zw(x); L=3.6 if x<10 else 2.8; ell('track',(x*s,le+c*.93,z-.42),(.27,L,.42),GW,24,20,.8)
        # engines
        for x,yl in ((7.35,-6.1),(14.35,-5.7)):
            _,le,z,c,t=zw(x); ex=x*s; ey=le+yl; ez=z-1.85
            rev('cowl',[(1.06,.62),(1.09,.3),(1.15,.1),(1.24,0),(1.33,.05),(1.41,.22),(1.49,.7),(1.53,1.5),(1.52,2.5),(1.44,3.5),(1.30,4.35),(1.2,4.75),(1.17,4.75),(1.2,4.2)],GW,(ex,ey,ez))
            rev('lip',[(1.10,.28),(1.153,.09),(1.243,-.012),(1.338,.04),(1.418,.215)],ME,(ex,ey,ez))
            rev('duct',[(1.07,.55),(1.06,1.0),(1.06,1.5)],FAN,(ex,ey,ez)); rev('back',[(1.06,1.35),(.02,1.35)],BK,(ex,ey,ez)); rev('spin',[(.01,.72),(.12,.78),(.26,.98),(.33,1.25)],FAN,(ex,ey,ez),32)
            fv=[];ff=[]
            for k in range(32):
                a=2*math.pi*k/32
                for rr,tw in ((.28,.02),(.65,.07),(.975,.105)):
                    for e in (-1,1): an=a+e*tw/rr*.9; fv.append((ex+rr*math.cos(an),ey+1.05+e*.12,ez+rr*math.sin(an)))
                b=k*6; ff+=[(b,b+1,b+3,b+2),(b+2,b+3,b+5,b+4)]
            add('blades',fv,ff,FAN)
            rev('core',[(1.0,3.9),(.86,4.6),(.72,5.35),(.62,5.75),(.58,5.7),(.6,5.2)],HOT,(ex,ey,ez)); rev('plug',[(.42,5.2),(.36,5.8),(.2,6.3),(.02,6.6)],HOT,(ex,ey,ez)); rev('bk2',[(1.17,4.6),(.6,4.6)],BK,(ex,ey,ez))
            # pylon
            pv=[]; top=[(le-.4,z-.05),(le+c*.55,z-.3)]; 
            sec=[(ey+1.0,ez+1.45,.05),(ey+2.2,ez+1.95,.2),(le+.3,z-.02,.24),(le+c*.62,z-.18,.05)]; low=[(ey+1.0,ez+1.38,.05),(ey+2.4,ez+1.2,.2),(ey+4.6,ez+.75,.24),(le+c*.62,z-.55,.05)]
            for e in (-1,1):
                for q in sec+low: pv.append((ex+e*q[2],q[0],q[1]))
            pf=[]
            for k in range(3): pf+=[(k,k+1,5+k,4+k),(8+k,9+k,13+k,12+k),(k,k+1,9+k,8+k),(4+k,5+k,13+k,12+k)]
            pf+=[(0,4,12,8),(3,7,15,11)]; add('pylon',pv,pf,GW,40)
        # main gear pods
        ell('pod',(3.0*s,25.6,-2.35),(1.55,7.9,1.62),G,56,40,.62)
        # stabiliser
        wing('stab',[(0,45.2,11.9,6.0,.105),(1.0,45.7,11.88,5.6,.10),(9.9,50.55,11.4,2.4,.09)],GW,camber=-.006,side=s)
    ell('wingbox',(0,21.4,2.75),(3.3,10.2,1.32),G,56,36,.8); ell('bullet',(0,47.6,11.95),(.44,4.4,.46),GW,32,28,.75)
    # fin
    fin=[(0,34.4,2.0,11.2,.11),(0,37.6,4.3,8.4,.11),(0,41.0,8.0,7.35,.11),(0,44.5,11.8,6.3,.105)]
    wing('fin',fin,GW,up=(1,0,0),camber=0)
    b0,b1=9.35,10.75; F=lambda z:[np.interp(z,[4.3,8.0,11.8],q) for q in ((37.6,41.0,44.5),(8.4,7.35,6.3))]
    v=[];f=[]
    band=[]
    for z in (b0,b1):
        le,c=F(z); band.append((0,le-.02,z,c+.03,.113))
    wing('band',band,OR,up=(1,0,0),camber=0,sub=2)
    
    # text on the band
    fc=bpy.data.fonts.load(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'arch.ttf')) if __import__('os').path.exists(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'arch.ttf')) else None
    WH=node_mat('white',(.9,.88,.84),.45,grime=.3)
    for s in (1,-1):
        cu=P.curves.new('t','FONT'); cu.body='ANSHU'; cu.size=1.25; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.space_character=1.12
        if fc: cu.font=fc
        cu.materials.append(WH); cu.extrude=.004; t=P.objects.new('t',cu); bpy.context.scene.collection.objects.link(t); le,c=F(10.05); t.location=(s*(c*.113*.5+.012),le+c*.42,10.05)
        t.matrix_world=Matrix.Translation(t.location)@Matrix(((0,0,s,0),(s,0,0,0),(0,1,0,0),(0,0,0,1)))
    def lamp(p,r0,col,e): ell('nav',p,(r0,r0,r0),node_mat('nav',(1,1,1),.3,grime=0,emit=e*lights,ecol=col),16,10)
    lamp((25.15,28.5,1.32),.13,(.1,1,.35),60); lamp((-25.15,28.5,1.32),.13,(1,.06,.03),60); lamp((0,22,4.2),.12,(1,.08,.04),40); lamp((0,52.1,11.95),.1,(1,1,1),40)
    for q in (1,-1): ell('ll',(q*3.55,16.0,2.55),(.16,.1,.16),node_mat('ll',(1,1,1),.3,grime=0,emit=240*lights,ecol=(1,.93,.8)),16,10)
    if gear:
        def wheel(x,y,z,R,w):
            pr=[(R*.55,-w/2),(R*.86,-w/2),(R*.97,-w*.36),(R,-w*.15),(R,w*.15),(R*.97,w*.36),(R*.86,w/2),(R*.55,w/2)]
            for prof,m in ((pr,TY),([(.02,-w*.3),(R*.3,-w*.34),(R*.5,-w*.28),(R*.56,-w*.5)],HUB),([(.02,w*.3),(R*.3,w*.34),(R*.5,w*.28),(R*.56,w*.5)],HUB)):
                o=rev('wheel',prof,m,(0,0,0),40); o.matrix_world=Matrix.Translation((x,y,z))@Matrix.Rotation(math.pi/2,4,'Z')
        g=-4.75
        for s in (1,-1):
            wheel(s*.42,5.9,g+.51,.51,.4)
            for y in (24.1,27.3):
                for x in (2.35,3.25,4.15): wheel(s*x,y,g+.63,.63,.52)
                cyl('ax',(s*2.2,y,g+.63),(s*4.3,y,g+.63),.13,STR); cyl('leg',(s*3.0,y,g+.63),(s*2.9,y,-2.6),.2,STR)
            patch('gd',0,0,0,0,G) if False else None
            v=[(s*4.42,22.9,-3.3),(s*4.42,28.6,-3.3),(s*4.75,28.4,-4.05),(s*4.75,23.1,-4.05)]; o=add('gdoor',v,[(0,1,2,3)],G); o.modifiers.new('s','SOLIDIFY').thickness=.06
        cyl('nleg',(0,5.9,g+.5),(0,5.5,-2.7),.12,STR); cyl('nax',(-.5,5.9,g+.51),(.5,5.9,g+.51),.08,STR); cyl('ndrag',(0,5.75,g+1.1),(0,3.9,-2.7),.06,STR)
        for x in (-.2,.2): ell('taxi',(x,5.55,g+1.35),(.12,.08,.12),node_mat('taxi',(1,1,1),.3,grime=0,emit=160*lights,ecol=(1,.9,.72)),16,10)
    root=P.objects.new('C17',None); bpy.context.scene.collection.objects.link(root)
    for o in set(P.objects)-before:
        if o is not root: o.parent=root
    return root
