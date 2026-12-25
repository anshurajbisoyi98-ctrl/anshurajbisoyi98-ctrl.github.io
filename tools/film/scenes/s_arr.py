HZ=(6500,(.62,.42,.32),.5)
sky('syferfontein_1d_clear_puresky',1.1,az=128,sun=0)
lamp_sun(-62,9,3.2,(1,.60,.33))
grass(-.05,dark=1.1)
m=M('ap',HZ);big=m.noise(m.pos(),.05,6,.6);q=m.xyz(m.pos());jt=m.ma('MAXIMUM',m.ma('LESS_THAN',m.ma('PINGPONG',q[0],3.75),.035),m.ma('LESS_THAN',m.ma('PINGPONG',q[1],3.75),.035));c=m.mix(1,m.img('concrete_floor_worn_001_Diffuse',15),(.72,.70,.68),'MULTIPLY');c=m.mix(jt,c,(.05,.05,.05));c=m.mix(m.ma('LESS_THAN',m.ma('ABSOLUTE',q[0]),.17),c,(.8,.46,.03));wet=m.rng(big,.56,.64,0,1,True);m.set(col=m.mix(wet,c,m.mix(1,c,(.45,.45,.46),'MULTIPLY')),rough=m.ma('ADD',m.ma('MULTIPLY',wet,-.48),.6));m.bump(m.img('concrete_floor_worn_001_nor_gl',15,True),.15,.02);plane(-260,-160,260,260,0,m.end())
H=M('hill',HZ);H.set(col=(.10,.105,.06),rough=1);terrain('hills',H.end(),step=4,crop=(0,900,200,1700),z0=900,at=(0,19500),k=.8)
Wt=flat('wh',(.62,.61,.58),.5);st=flat('steel',(.5,.5,.5),.35,.6)
p=c17.build(gear=True,lights=1.2)
fly(p,(0,24,4.75),180)
# forward left crew door, open, with warm cabin and stairs
def T(q):return p.matrix_world@Vector(q)
b=Boxes();a=T((3.36,7.82,-1.12));gl=flat('cab',(.02,.02,.02),em=(1,.70,.36),es=7);sx=1 if a.x>0 else -1
v=[]
for y in(7.32,8.34):
    for k in range(9):th=rad(-36+k*4.0);v.append(T(c17.surf(y,th,.03)))
mesh('doorway',v,[(k,k+1,9+k+1,9+k) for k in range(8)],gl)
bot=T(c17.surf(7.8,rad(-36),.05));top=bot;N=11;b=Boxes()
yy=bot.y
for k in range(N):
    x=bot.x+sx*(.25+k*.33);z=bot.z-(k+.5)*(bot.z)/N;b.add((x,yy,z),(.34,1.0,.06))
b.out('steps',Wt);ex=bot.x+sx*(.25+N*.33)
for s_ in(-.55,.55):
    c17.cyl('str',(bot.x+sx*.1,yy+s_,bot.z-.05),(ex,yy+s_,.05),.07,st,10);c17.cyl('rail',(bot.x+sx*.1,yy+s_,bot.z+1),(ex,yy+s_,1.05),.03,st,10)
    for k in range(0,N+1,2):x=bot.x+sx*(.1+k*.35);z=bot.z*(1-k/N);c17.cyl('pp',(x,yy+s_,z),(x,yy+s_,z+1),.022,st,8)
area((bot.x+sx*2.4,yy,3.4),(bot.x+sx*2.2,yy,0),.8,260,(1,.72,.4))
cn=flat('cone',(.85,.17,.02),.5)
for x,y in((-9,1),(9,1),(-27,14),(27,14),(0,-3.5)):
    n=20;v=[(x+r*math.cos(2*math.pi*k/n),y+r*math.sin(2*math.pi*k/n),z) for r,z in((.2,.03),(.03,.72)) for k in range(n)];mesh('cone',v,[(k,(k+1)%n,n+(k+1)%n,n+k) for k in range(n)],cn);b=Boxes();b.add((x,y,.02),(.46,.46,.04));b.out('cb',cn)
trees([(R(-700,700),R(420,640)) for _ in range(700)],8,17)
b=Boxes()
for i in range(9):b.add((-250+i*40,300,7),(38,30,R(10,16)))
b.out('term',flat('tr',(.24,.22,.21),em=(1,.7,.4),es=.03))
def shot(t):
    dy=96*(1-ss(-.55,.46,t));fly(p,(0,24+dy,4.75),180);sl=sx*40*(1-ss(.42,.66,t))
    for o in D.objects:
        n=o.name.split('.')[0]
        if n=='doorway':o.location.y=dy
        elif n in('steps','str','rail','pp'):o.location.x=sl
        elif n=='a' and o.type=='LIGHT':o.location.x=bot.x+sx*2.4+sl
    look((sx*(33-10*t),-24+7*t,2.2+.6*t),(sx*(1+2*t),12+dy*.8,5.8),29)
render(shot)
