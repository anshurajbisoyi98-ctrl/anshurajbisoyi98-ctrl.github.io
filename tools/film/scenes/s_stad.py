HZ=(4200,(.10,.085,.09),.5)
sky('qwantani_night_puresky',.22);lamp_sun(230,50,.05,(.6,.75,1),1)
A,Bq=92,84
gm=city((-1500,-900),(1900,3600),0,lambda x,y:(x/215)**2+(y/205)**2<1)
plane(-9000,-9000,9000,9000,-.3,gm)
# apron and car park
m=M('conc',HZ);m.set(col=m.mix(1,m.img('concrete_floor_worn_001_Diffuse',14),(.45,.45,.46),'MULTIPLY'),rough=.5);cm=m.end()
def ring(n,prof,m,seg=180,sm=False):
    v=[];f=[]
    for a,b,z in prof:
        for k in range(seg):q=2*math.pi*k/seg;v.append((a*math.cos(q),b*math.sin(q),z))
    for i in range(len(prof)-1):
        for k in range(seg):f.append((i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k))
    return mesh(n,v,f,m,sm)
ring('apron',[(125,118,0),(208,198,0)],cm)
g=M('turf',HZ);p=g.xyz(g.pos());st=g.ma('LESS_THAN',g.ma('PINGPONG',g.ma('ADD',p[0],500),9.),4.5);gn=g.noise(g.pos(),.35,8,.7);c=g.mix(st,(.045,.15,.022),(.075,.215,.034));c=g.mix(g.rng(gn,.35,.7,0,.35),c,(.10,.17,.035));cen=g.ma('MULTIPLY',g.ma('LESS_THAN',g.ma('ABSOLUTE',p[0]),22),g.ma('LESS_THAN',g.ma('ABSOLUTE',p[1]),18));c=g.mix(g.ma('MULTIPLY',cen,.18),c,(.2,.24,.09));wd=g.n.new('ShaderNodeTexWhiteNoise');g.L(g.vec(g.ma('FLOOR',g.ma('DIVIDE',g.ma('ADD',p[0],1.65),3.3)),3,1),wd.inputs[0]);sq=g.ma('MULTIPLY',g.ma('LESS_THAN',g.ma('ABSOLUTE',p[0]),14.85),g.ma('LESS_THAN',g.ma('ABSOLUTE',p[1]),11.5));gap=g.ma('GREATER_THAN',g.ma('PINGPONG',g.ma('ADD',p[0],1.65),1.65),.28);c=g.mix(g.ma('MULTIPLY',g.ma('MULTIPLY',sq,gap),g.ma('MULTIPLY',wd.outputs[0],g.rng(gn,.3,.7,.45,.95))),c,(.34,.27,.14));c=g.mix(g.rng(g.noise(g.pos(),.045,6,.6),.5,.75,0,.45),c,(.13,.17,.04))
pit=g.ma('MULTIPLY',g.ma('LESS_THAN',g.ma('ABSOLUTE',p[0]),1.5),g.ma('LESS_THAN',g.ma('ABSOLUTE',p[1]),11.5));c=g.mix(g.ma('MULTIPLY',pit,g.rng(gn,.3,.7,.8,1)),c,(.58,.45,.29))
for sx,sy in((-1,1),(1,-1)):
    X,Y=g.ma('SUBTRACT',p[0],sx*24.),g.ma('SUBTRACT',p[1],sy*30.);bx=lambda a,b_:g.ma('MULTIPLY',g.ma('LESS_THAN',g.ma('ABSOLUTE',X),a),g.ma('LESS_THAN',g.ma('ABSOLUTE',Y),b_));c=g.mix(bx(9.,3.4),c,(.62,.64,.64));c=g.mix(bx(7.6,.9),c,(.05,.12,.36));g.set(col=c,rough=.85,spec=.25);tm=g.end()
v=[(0,0,.02)]+[(78*math.cos(2*math.pi*k/160),72*math.sin(2*math.pi*k/160),.02) for k in range(160)];mesh('turf',v,[(0,k+1,(k+1)%160+1) for k in range(160)],tm)
ring('rope',[(70,64.5,.05),(70,64.5,.3),(70.5,65,.3),(70.5,65,.05)],flat('rope',(.8,.8,.8)))
ring('led',[(79,73,.02),(79,73,1.2)],flat('led',(.02,.02,.02),em=(1,.36,.1),es=2.2))
# crowd: seats as cells of random clothing colour
s=M('crowd',HZ);p=s.xyz(s.pos());wn=s.n.new('ShaderNodeTexWhiteNoise');s.L(s.vec(s.ma('FLOOR',s.ma('MULTIPLY',p[0],1.7)),s.ma('FLOOR',s.ma('MULTIPLY',p[1],1.7)),s.ma('FLOOR',s.ma('MULTIPLY',p[2],2.4))),wn.inputs[0]);r=s.n.new('ShaderNodeValToRGB');r.color_ramp.interpolation='CONSTANT';E=r.color_ramp.elements;E[0].color=(.05,.055,.07,1);E[1].position=.93;E[1].color=(.85,.82,.75,1)
for q,cc in((.22,(.03,.10,.33,1)),(.46,(.10,.23,.52,1)),(.6,(.62,.30,.06,1)),(.68,(.28,.17,.12,1)),(.8,(.45,.05,.05,1)),(.86,(.5,.48,.45,1))):e=E.new(q);e.color=cc
s.L(wn.outputs[0],r.inputs[0]);ang=s.ma('ARCTAN2',p[1],p[0]);ais=s.ma('LESS_THAN',s.ma('PINGPONG',s.ma('MULTIPLY',s.ma('ADD',ang,4),6),.5),.035);s.set(col=s.mix(ais,r.outputs[0],(.3,.3,.31)),rough=.9);cr=s.end()
def tier(a,b,z,n,ri,tr):
    pr=[]
    for i in range(n):pr+=[(a+i*tr,b+i*tr,z+i*ri),(a+i*tr,b+i*tr,z+(i+1)*ri)]
    pr.append((a+n*tr,b+n*tr,z+n*ri));return pr
t1=tier(81,75,2,18,.36,.85);t2=tier(95,89,13.5,24,.56,.82)
ring('t1',t1,cr);ring('t2',t2,cr);ring('fas',[(96.5,90.5,9),(95,89,11.5),(95,89,13.5)],flat('fas',(.03,.03,.035),em=(.35,.6,1),es=.8))
ring('wall',[(118,112,0),(121,115,28),(124,118,36)],flat('wall',(.35,.33,.31),.7))
rf=M('roof',HZ);p=rf.xyz(rf.pos());ang=rf.ma('ARCTAN2',p[1],p[0]);sp=rf.ma('LESS_THAN',rf.ma('PINGPONG',rf.ma('MULTIPLY',rf.ma('ADD',ang,4),60/math.pi/2*1.0),.5),.05);rf.set(col=rf.mix(sp,(.42,.43,.46),(.12,.12,.13)),rough=.5,em=(1,.93,.82),es=.05);rm=rf.end()
ring('roof',[(97,91,37),(108,102,39.5),(124,118,37),(126,120,35.5)],rm,sm=True)
P=[(97*math.cos(2*math.pi*k/150),91*math.sin(2*math.pi*k/150),36.4) for k in range(150)];dots('lot',[(r*math.cos(q),r*.95*math.sin(q),9) for r in(143,172,198) for q in [2*math.pi*k/34 for k in range(34)]],.6,(1,.74,.42),60)
for k in range(12):
    q=2*math.pi*k/12;area((168*math.cos(q),160*math.sin(q),20),(168*math.cos(q),160*math.sin(q),0),14,4500,(1,.72,.42))
cb=Boxes()
for k in range(1500):
    q=R(0,6.283);r=random.choice((136,146,156,166,176,186,196));cb.add((r*math.cos(q),r*.95*math.sin(q),.8),(4.3,1.8,1.4),q)
cb.out('cars',flat('car',(.35,.36,.38),.3,.3))
dots('fl',P,.62,(.93,.96,1),55)
for k in range(10):
    q=2*math.pi*(k+.5)/10;spot((95*math.cos(q),89*math.sin(q),36),(18*math.cos(q),16*math.sin(q),0),260000,(.93,.96,1),105,1.5)
b=Boxes()
for x,y in((0,9),(1,-9),(2,-26),(34,20),(-41,12),(28,-38),(-30,-34),(55,-8),(-58,30),(12,44),(-8,2),(6,58),(1.5,14)):b.add((x,y,.95),(.55,.4,1.8))
b.out('men',flat('men',(.05,.16,.55)))
mp=Boxes();ms=flat('mast',(.45,.46,.48),.5)
for k in range(6):
    q=2*math.pi*(k+.5)/6;x,y=131*math.cos(q),124*math.sin(q);
    for d in(-1.6,1.6):c17.cyl('mast',(x-d*math.sin(q),y+d*math.cos(q),0),(x-d*.7*math.sin(q),y+d*.7*math.cos(q),66),.42,ms,8)
    for z in range(6,66,7):c17.cyl('br',(x+1.5*math.sin(q),y-1.5*math.cos(q),z),(x-1.4*math.sin(q),y+1.4*math.cos(q),z+6),.14,ms,5)
    mp.add((x,y,69),(.6,13,9),q);dots('fl%d'%k,[(x-.7*math.cos(q)-o*math.sin(q),y-.7*math.sin(q)+o*math.cos(q),z) for o in(-5,-3,-1,1,3,5) for z in(66,68,70,72)],.62,(.93,.96,1),90)
mp.out('panel',flat('pan',(.12,.12,.13)))
p=c17.build(gear=False,lights=2.2);planelight(p,215,48,3.6,(.62,.75,1));planelight(p,300,-35,1.6,(.8,1,.75))
def shot(t):
    a=rad(34*t-12);ca,sa=math.cos(a),math.sin(a);x,y=-150,-292;c=Vector((x*ca-y*sa,x*sa+y*ca,272-52*t));L=Vector((-4,-10,48))
    f=(L-c).normalized();r=f.cross(Vector((0,0,1))).normalized();u=r.cross(f);d=lp(150,88,ss(0,1,t));q=c+f*d+r*lp(-36,40,t)+u*lp(17,21,t)
    fly(p,q,math.degrees(math.atan2(-r.x,r.y))+24-20*t,3,-24+10*t);look(c,L,29)
render(shot)
