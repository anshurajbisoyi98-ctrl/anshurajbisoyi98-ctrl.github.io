HZ=(15000,(.045,.085,.14),.42)
sky('kloppenheim_02_puresky',.16);lamp_sun(150,26,1.15,(.60,.74,1),1.2)
m=M('ice',HZ);P=m.pos();q=m.xyz(P);w=m.noise(P,.004,5,.6,True);W1=m.addv(P,m.scale(w,(150,150,0)));W2=m.addv(P,m.scale(m.noise(P,.03,5,.6,True),(22,22,0)));W1=m.scale(W1,(1,1,0));W2=m.scale(W2,(1,1,0))
e1=m.voro(W1,.0034,'DISTANCE_TO_EDGE');e2=m.voro(W2,.016,'DISTANCE_TO_EDGE');e3=m.voro(W2,.07,'DISTANCE_TO_EDGE');big=m.noise(P,.0016,4)
lead=m.ma('ABSOLUTE',m.ma('SUBTRACT',q[0],m.ma('ADD',m.ma('MULTIPLY',m.ma('SINE',m.ma('DIVIDE',q[1],420.)),46.),m.ma('MULTIPLY',m.ma('SUBTRACT',m.noise(P,.02,5),.5),20))))
shipl=m.ma('MULTIPLY',m.rng(lead,13,19,1,0),m.ma('LESS_THAN',q[1],395.))
near=m.rng(lead,20,150,1,0)
i1=m.rng(e1,.02,.05);i2=m.rng(e2,m.ma('ADD',.004,m.ma('MULTIPLY',near,.03)),m.ma('ADD',.03,m.ma('MULTIPLY',near,.05)));i3=m.ma('MAXIMUM',m.rng(e3,.05,.12),m.rng(big,.42,.5))
ice=m.ma('MULTIPLY',m.ma('MULTIPLY',m.ma('MULTIPLY',i1,i2),i3),m.ma('SUBTRACT',1,shipl));brash=m.ma('MULTIPLY',m.ma('MULTIPLY',shipl,m.ma('GREATER_THAN',m.voro(P,.34,'DISTANCE_TO_EDGE'),.13)),m.rng(m.noise(P,.05,3),.42,.56));ice=m.ma('MAXIMUM',ice,m.ma('MULTIPLY',brash,.75))
tone=m.voro(W2,.016,'F1','Color');sn=m.mix(m.ma('MULTIPLY',m.xyz(tone)[0],.65),(.80,.88,.93),(.42,.56,.66));sn=m.mix(m.rng(m.noise(P,.05,8,.65),.35,.7,0,.35),sn,(.95,.97,1))
m.set(col=m.mix(ice,(.004,.012,.018),sn),rough=m.rng(ice,0,1,.09,.75),spec=.5)
h=m.ma('ADD',m.ma('MULTIPLY',ice,1.4),m.ma('ADD',m.ma('MULTIPLY',m.noise(P,.12,10,.7),1.5),m.ma('MULTIPLY',m.rng(e2,.03,.10,1,0),1.1)));m.bump(h,.85,1.3);plane(-40000,-40000,40000,40000,0,m.end())
# distant tabular bergs
im=M('berg',HZ);im.set(col=(.72,.83,.92),rough=.7);im.bump(im.noise(im.scale(im.pos(),(1,1,.25)),.03,9,.7),1,8);im=im.end()
for k in range(9):
    x,y=R(-3600,3600),R(3000,6500);r=R(110,420);h=R(24,52);n=40;ph=[R(.72,1.15) for _ in range(n)];ph=[(ph[i-1]+ph[i]*2+ph[(i+1)%n])/4 for i in range(n)];v=[(x+r*ph[j]*math.cos(2*math.pi*j/n)*s,y+r*.6*ph[j]*math.sin(2*math.pi*j/n)*s,z*ph[(j*3)%n]) for s,z in((1.0,-1),(.985,h),(.3,h*1.06)) for j in range(n)];mesh('berg',v,[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(2) for j in range(n)]+[tuple(range(2*n,3*n))],im)
# ice ship, 110 m, heading +Y
HU=flat('hull',(.42,.035,.02),.45);SU=flat('sup',(.8,.78,.72),.5);DK=flat('deck',(.10,.16,.12),.7);v=[];f=[]
st=[(-52,.86,9),(-48,1,8.6),(-20,1,8.2),(20,1,8.4),(38,.86,9.2),(48,.5,10.6),(56,.04,11.8)];K=[(.0,-2),(.62,-2),(.93,1.5),(1,8)]
for y,bw,h in st:
    row=[(bw*k*11,y-(0 if z>1 else (4 if y>30 else 0)),z if z<8 else h) for k,z in K];v+=[(-a,b,c) for a,b,c in row[::-1]]+row
for i in range(len(st)-1):
    for j in range(7):f.append((i*8+j,i*8+j+1,(i+1)*8+j+1,(i+1)*8+j))
f.append(tuple(range(8)));hull=mesh('hull',v,f,HU);S=D.objects.new('ship',None);link(S);hull.parent=S;before=set(D.objects)
v=[];f=[]
for y,bw,h in st:v+=[(-bw*10.7,y,h-.9),(bw*10.7,y,h-.9)]
for i in range(len(st)-1):f.append((2*i,2*i+1,2*i+3,2*i+2))
mesh('deck',v,f,DK);b=Boxes();[b.add(c,z) for c,z in(((0,6,11.5),(19,26,7)),((0,8,17),(17,20,5)),((0,10,21.2),(16,14,4)),((0,11,24.6),(21,9,3)),((0,-6,14),(6,7,12)))];b.out('sup',SU,.25);b=Boxes()
for z,y0,wd in((12.5,19.05,17),(17.2,18.05,15),(21.4,17.05,14)):
    for k in range(9):b.add((-wd/2+.8+k*wd/9,y0,z),(1.0,.12,1.1))
for z,x0,L in((12.2,9.55,22),(17.2,8.55,17),(21.4,8.05,11)):
    for k in range(int(L/1.9)):
        for s_ in(-1,1):b.add((s_*x0,-5+k*1.9+(z-12)*.4,z),(.12,.9,1.0))
b.out('win',flat('sw',(.02,.02,.02),em=(1,.7,.36),es=7));b=Boxes();b.add((0,15.55,25),(19.5,.12,1.4));b.out('br',flat('brg',(.01,.01,.01),em=(1,.75,.45),es=1.6));b=Boxes();b.add((0,-30,8.4),(17,20,.3));b.add((0,-6,20.5),(6.4,7.4,1));b.out('heli',flat('hp',(.07,.10,.09)))
c17.cyl('mast',(0,9,26),(0,8,41),.45,SU,12);c17.cyl('cr',(0,31,9),(0,31,19),.6,SU,12);c17.cyl('cr2',(0,31,18.5),(0,44,24),.35,flat('cy',(.7,.42,.04)),12);dots('sl',[(0,8,41.5),(-9,18,14),(9,18,14),(0,48,12.5),(-9,-14,12),(9,-14,12),(-8,-40,10.5),(8,-40,10.5)],.42,(1,.86,.62),260)
for x in(-7,7):l=spot((x,16,27),(x*2.2,150,0),1.1e6,(1,.92,.78),26,.5)
for x in(-6,6):area((x,-30,20),(x,-30,0),4,5000,(1,.8,.5))
for o in set(D.objects)-before:
    if not o.parent:o.parent=S
S.location=(30,338,0);S.rotation_euler=(0,0,rad(-5))
# aurora curtains
def curtain(ph,y0,x0,x1,z0,h,es,seed,slope=0):
    n=260;v=[];uv=[]
    for i in range(n+1):
        u=i/n;x=x0+(x1-x0)*u;y=y0+2600*math.sin(u*5.2+ph)+1100*math.sin(u*13+ph*2)
        for k in range(2):v.append((x+(700*k),y+900*k,z0+slope*(u-.5)+1500*math.sin(u*6+seed)+h*k));uv.append((u,k))
    f=[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n)];m=D.materials.new('au');m.use_nodes=True;q=M('au');q.n.remove(q.b);o=mesh('au',v,f,q.m);ul=o.data.uv_layers.new();ul.data.foreach_set('uv',[c for fc in f for j in fc for c in uv[j]])
    tc=q.n.new('ShaderNodeTexCoord');u=q.xyz(tc.outputs['UV']);ray=q.noise(q.vec(q.ma('MULTIPLY',u[0],38.),q.ma('MULTIPLY',u[1],.5),seed),1,4,.62);fold=q.rng(q.noise(q.vec(q.ma('MULTIPLY',u[0],7.),0,seed),1,3),.42,.62,.03,1,True);pr=q.ma('MULTIPLY',q.rng(u[1],0,.42,0,1,True),q.ma('POWER',q.ma('SUBTRACT',1,u[1]),1.5));k=q.ma('MULTIPLY',q.ma('MULTIPLY',pr,q.rng(ray,.15,.9,.55,1.12)),fold);ends=q.ma('MULTIPLY',q.rng(u[0],0,.15,0,1,True),q.rng(u[0],.85,1,1,0,True));k=q.ma('MULTIPLY',k,ends)
    em=q.n.new('ShaderNodeEmission');q.L(q.mix(q.rng(u[1],.12,.75,0,1,True),(.10,1,.42),(.55,.16,.75)),em.inputs[0]);q.L(q.ma('MULTIPLY',k,es),em.inputs[1]);tr=q.n.new('ShaderNodeBsdfTransparent');ad=q.n.new('ShaderNodeAddShader');q.L(em.outputs[0],ad.inputs[0]);q.L(tr.outputs[0],ad.inputs[1]);q.L(ad.outputs[0],q.o.inputs[0]);o.visible_shadow=False
curtain(.4,24000,-24000,23000,3000,8500,1.5,1.,-9000);curtain(2.1,33000,-30000,32000,1200,7500,.75,5.,3500);curtain(4.4,19000,-15000,22000,6500,7000,.7,9.,-7000)
area((-4000,14000,9000),(0,0,0),9000,1.3e8,(.40,1,.78))
p=c17.build(gear=False,lights=2);planelight(p,250,40,6,(.55,1,.8));planelight(p,120,25,1.2,(.6,.5,1))
def shot(t):
    y=150*t;fly(p,(-30+62*t,-30+y+34*t,133-9*t),-24+18*t,1,-20+34*ss(.15,.95,t));S.location=(30,334+10*t,0);look((-22+8*t,-150+y,141-14*t),(12,118+y,112-14*t),27)
render(shot)
