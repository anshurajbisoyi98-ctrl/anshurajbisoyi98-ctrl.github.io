HZ=(2600,(.16,.15,.21),.45)
sky('qwantani_dusk_2_puresky',.42,az=65)
m=M('ap',HZ);q=m.xyz(m.pos());ln=lambda v,o,w:m.ma('LESS_THAN',m.ma('ABSOLUTE',m.ma('SUBTRACT',v,o)),w)
jt=m.ma('MAXIMUM',m.ma('LESS_THAN',m.ma('PINGPONG',q[0],3.75),.05),m.ma('LESS_THAN',m.ma('PINGPONG',q[1],3.75),.05));wn=m.n.new('ShaderNodeTexWhiteNoise');m.L(m.vec(m.ma('FLOOR',m.ma('DIVIDE',m.ma('ADD',q[0],3.75),7.5)),m.ma('FLOOR',m.ma('DIVIDE',m.ma('ADD',q[1],3.75),7.5)),0),wn.inputs[0])
c=m.mix(wn.outputs[0],(.40,.385,.36),(.54,.52,.485));c=m.mix(.75,c,m.img('concrete_floor_worn_001_Diffuse',15),'MULTIPLY');c=m.mix(m.rng(m.noise(m.scale(m.pos(),(.25,1,1)),.05,9,.7),.5,.78,0,.55),c,(.07,.068,.066));c=m.mix(jt,c,(.05,.05,.05))
for v,o,w,k in((q[1],-62,.18,(.75,.42,.03)),(q[1],-20,.15,(.55,.05,.03)),(q[1],-104,.15,(.7,.7,.68))):c=m.mix(ln(v,o,w),c,k)
for cx in(-136,-68,0,68,136,204):c=m.mix(m.ma('MULTIPLY',ln(q[0],cx,.18),m.ma('MULTIPLY',m.ma('GREATER_THAN',q[1],-62),m.ma('LESS_THAN',q[1],0))),c,(.75,.42,.03))
m.set(col=c,rough=m.rng(m.noise(m.pos(),.035,6,.6),.42,.62,.16,.55),spec=.5);m.bump(m.img('concrete_floor_worn_001_nor_gl',15,True),.12,.02);plane(-900,-900,900,900,0,m.end())
sk=M('sheet',HZ);q=sk.xyz(sk.pos());rib=sk.ma('PINGPONG',q[0],.35);sk.set(col=sk.mix(sk.noise(sk.pos(),.25,8,.7),(.20,.22,.24),(.32,.34,.36)),rough=.45,metal=.5);sk.bump(rib,.6,.35);sm_=sk.end()
ins=flat('ins',(.52,.49,.44),.8);tr=flat('truss',(.42,.43,.44),.5);fl=M('floor',HZ);fl.set(col=(.42,.41,.39),rough=.16);fl=fl.end();ld=flat('lamp',(1,1,1),em=(1,.78,.5),es=26);NM=flat('nm',(.95,.93,.88),em=(1,.9,.74),es=1.5);OR=flat('or',(.8,.16,.02),.5);dk=flat('dkk',(.08,.085,.09),.5)
W2,DP=30,62
def prof(k,n=28,w=W2,base=9,top=20.5):
    a=math.pi*k/n;return(-w*math.cos(a),base+(top-base)*math.sin(a))
names=['Jal-Sathi','HeatMitra','Aurora','Hang Up','Budget agent']
names=NAMES if 'NAMES' in globals() else ['Jal-Sathi','Budget agent','Hang Up','HeatMitra','Blackwater','Arthashastra']
for hi,nm in enumerate(names):
    cx=(hi-2)*68;P=[(-W2,0)]+[prof(k) for k in range(29)]+[(W2,0)];n=len(P)
    for off,mat in((0,sm_),(-.5,ins)):
        v=[(cx+x*(1+off/W2),yy,max(0,z+off if z else 0)) for yy in(0,DP) for x,z in P];mesh('shell',v,[(i,i+1,n+i+1,n+i) for i in range(n-1)],mat)
    mesh('back',[(cx+x,DP-.2,z) for x,z in P],[tuple(range(n))],ins)
    # front lintel above door height
    dz=15.5;L=[(x,z) for x,z in P if z>=dz-3];top=[(cx+x,-.1,z) for x,z in P];v=[];f=[]
    xs=[x for x,z in P[1:-1]];zs=[z for x,z in P[1:-1]];b=Boxes()
    for i in range(len(xs)-1):
        a=len(v);v+=[(cx+xs[i],-.1,min(dz,zs[i])),(cx+xs[i+1],-.1,min(dz,zs[i+1])),(cx+xs[i+1],-.1,zs[i+1]),(cx+xs[i],-.1,zs[i])];f.append((a,a+1,a+2,a+3))
    mesh('lint',v,f,sm_);b=Boxes()
    for s_ in(-1,1):
        for k in range(3):b.add((cx+s_*(W2-3-k*2.2),-.7-k*.35,7.7),(6.2,.28,15.4))
    b.out('doors',dk,.03);plane(cx-W2+.6,0,cx+W2-.6,DP-.4,.02,fl);b=Boxes();b.add((cx,-1.2,15.6),(W2*2,.5,.5));b.out('rail',OR)
    for y in range(6,60,9):
        for k in range(2,26,2):
            a,c_=prof(k,w=W2-1),prof(k+2,w=W2-1);c17.cyl('tr',(cx+a[0],y,a[1]-1),(cx+c_[0],y,c_[1]-1),.12,tr,6);a2,c2=prof(k,w=W2-1),prof(k+2,w=W2-1);c17.cyl('tr',(cx+a[0]*.94,y,a[1]-2.6),(cx+c_[0]*.94,y,c_[1]-2.6),.09,tr,6);c17.cyl('tr',(cx+a[0],y,a[1]-1),(cx+c_[0]*.94,y,c_[1]-2.6),.06,tr,6)
    b=Boxes()
    for y in(10,24,38,52):
        for x in(-15,-5,5,15):b.add((cx+x,y,16.4),(1.7,.7,.22))
    b.out('lm',ld)
    for y in(14,40):area((cx,y,16),(cx,y,0),20,11000,(1,.80,.55))
    text(nm,(cx,-.55,17.7),4.0,NM,0)
    b=Boxes();[b.add((cx+R(-24,24),R(30,58),1.1),(R(1.5,4),R(1.5,3),R(1.5,2.6))) for _ in range(9)];b.out('cr',flat('cr',(.32,.22,.12)));b=Boxes();b.add((cx-20,18,1),(3,5,1.7));b.add((cx-20,20,2),(2.6,2,1.3));b.out('tug',flat('tug',(.72,.45,.03)))
dots('apr',[(x,-90,.3) for x in range(-200,210,15)],.16,(.1,.3,1),70)
for x in(-105,0,105):c17.cyl('pole',(x,75,0),(x,75,34),.35,tr,10)
dots('fl2',[(x+d,74,34) for x in(-105,0,105) for d in(-2,0,2)],.8,(1,.9,.75),150)
trees([(R(-900,1000),R(330,560)) for _ in range(900)],9,20)
p=c17.build(gear=True,lights=1.6)
def shot(t):
    x=-62+150*t;fly(p,(x,-62,4.75),-90,0,0);cx=-76+118*t;look((cx,-158+14*t,11-3*t),(cx+30,-14,13.5),25)
render(shot)
