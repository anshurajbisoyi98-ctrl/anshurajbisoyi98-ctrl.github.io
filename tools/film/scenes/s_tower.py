HZ=(5200,(.24,.22,.30),.42)
sky('qwantani_dusk_2_puresky',.55,az=75);grass(-.05,dark=.35)
m=M('ap',HZ);q=m.xyz(m.pos());pp=lambda v,p,w:m.ma('LESS_THAN',m.ma('PINGPONG',v,p),w)
c=m.mix(m.rng(m.noise(m.pos(),.03,8,.65),.3,.7),m.mix(1,m.img('concrete_floor_worn_001_Diffuse',16),(.30,.34,.36),'MULTIPLY'),m.mix(1,m.img('concrete_floor_worn_001_Diffuse',16),(.46,.51,.53),'MULTIPLY'))
c=m.mix(m.ma('MAXIMUM',pp(q[0],3.75,.09),pp(q[1],3.75,.09)),c,(.035,.035,.035));c=m.mix(pp(m.ma('ADD',q[1],m.ma('MULTIPLY',q[0],.22)),70,.35),c,(.62,.36,.03));gr=m.ma('LESS_THAN',m.ma('PINGPONG',q[1],240),62);c=m.mix(gr,c,m.mix(1,m.img('withered_grass_Diffuse',14),(.42,.46,.30),'MULTIPLY'))
m.set(col=c,rough=.9,spec=.06);plane(-1400,60,1400,760,0,m.end())
W_=flat('wht',(.62,.62,.63),.55);D_=flat('dk',(.04,.042,.05),.5);C=flat('con',(.36,.35,.34),.8)
def cyl(a,b,r0,r1,m,seg=48,at=(0,0),cap=True):
    v=[(at[0]+r*math.cos(2*math.pi*k/seg),at[1]+r*math.sin(2*math.pi*k/seg),z) for r,z in((r0,a),(r1,b)) for k in range(seg)];f=[(k,(k+1)%seg,seg+(k+1)%seg,seg+k) for k in range(seg)]
    if cap:f+=[tuple(range(seg))[::-1],tuple(range(seg,2*seg))]
    return mesh('c',v,f,m)
def tower(x,y,h,lit):
    at=(x,y);cyl(0,h,4.1,3.3,C,at=at);b=Boxes()
    for k in range(8):b.add((x+math.cos(k*math.pi/4)*3.75,y+math.sin(k*math.pi/4)*3.75,h/2),(.5,.5,h),k*math.pi/4)
    b.out('rib',W_);cyl(h-1,h+3.5,3.4,7.2,W_,at=at);cyl(h+3.5,h+6.6,7.3,7.3,W_,at=at)
    win=flat('ow',(.02,.02,.02),em=(1,.72,.42),es=lit*1.4);
    for k in range(20):
        if (k*7)%5<3:
            a=k*math.pi/10;b=Boxes();b.add((x+7.31*math.cos(a),y+7.31*math.sin(a),h+5.1),(.08,1.5,1.3),a);b.out('w',win)
    cyl(h+6.6,h+7.2,8.6,8.6,W_,at=at) # gallery
    n=12;z0,z1=h+7.2,h+11.4;gl=M('cab');gl.set(col=(.75,.9,.88),rough=.02,trans=1.,alpha=.35);g=gl.end();cyl(z0+.9,z1,6.1,7.3,g,seg=n,at=at,cap=False);cyl(z0,z0+.9,6.0,6.1,W_,seg=n,at=at,cap=False)
    fr=[]
    for k in range(n):
        a=2*math.pi*k/n;c17.cyl('mul',(x+6.12*math.cos(a),y+6.12*math.sin(a),z0+.9),(x+7.32*math.cos(a),y+7.32*math.sin(a),z1),.09,D_,8)
    cyl(z1,z1+.5,8.1,8.3,W_,seg=n*2,at=at);cyl(z1+.5,z1+1.2,8.2,5.4,D_,seg=n*2,at=at);cyl(z0+.05,z0+.1,5.9,5.9,D_,seg=n,at=at)
    cyl(z1-.12,z1-.04,5.2,5.2,flat('ceil',(.1,.1,.1),em=(1,.74,.45),es=lit*3.2),at=at)
    cs=flat('desk',(.05,.05,.055));sc_=flat('scr',(.01,.01,.01),em=(.25,.75,.85),es=lit*4)
    for k in range(9):
        a=2*math.pi*(k+.5)/9;b=Boxes();b.add((x+4.6*math.cos(a),y+4.6*math.sin(a),z0+.55),(1.0,2.3,.95),a);b.out('d',cs);b=Boxes();b.add((x+4.75*math.cos(a),y+4.75*math.sin(a),z0+1.4),(.07,1.5,.62),a);b.out('s',sc_)
    for q in(.7,2.5,4.4):
        px,py=x+3.4*math.cos(q),y+3.4*math.sin(q);c17.ell('bd',(px,py,z0+1.05),(.28,.2,.62),D_,16,12);c17.ell('hd',(px,py,z0+1.82),(.13,.14,.16),flat('sk',(.25,.15,.1)),14,10)
    b=Boxes();b.add((x+1.5,y,z1+1.9),(.5,.5,1.6));b.add((x+1.5,y,z1+2.9),(6.2,.35,.55),.6);b.out('radar',W_)
    for dx,dy,hh in((-2.4,.8,6),(-1.5,-2,4.2),(2.6,2,5)):c17.cyl('ant',(x+dx,y+dy,z1+1),(x+dx,y+dy,z1+1+hh),.05,W_,8)
    dots('red',[(x-2.4,y+.8,z1+7.1)],.22,(1,.05,.03),120)
tower(0,0,38,1);tower(76,46,31,.9)
b=Boxes()
for i in range(8):b.add((-330+i*82,470,10),(78,46,R(15,22)))
b.out('term',flat('tr',(.2,.2,.22)));b=Boxes()
for i in range(8):b.add((-330+i*82,446.8,7),(76,.3,7))
b.out('gls',flat('gls',(.02,.02,.02),em=(1,.7,.4),es=1.6))
dots('fld',[(-330+i*60,445,24) for i in range(12)],.55,(1,.9,.75),130);dots('blu',[(R(-400,400),y,.4) for y in(70,140,300) for _ in range(40)],.2,(.08,.25,1),60);dots('far',[(R(-2600,2600),R(1500,3600),R(3,16)) for _ in range(900)],.75,(1,.62,.28),26)
trees([(R(-1300,1300),R(780,1050)) for _ in range(1100)],9,19)
p=c17.build(gear=True,lights=1.7);planelight(p,250,12,1.6,(1,.72,.55))
def shot(t):
    fly(p,(178-190*t,150-92*ss(.25,1,t),62+22*t),84+44*ss(.3,1,t),6,-6-24*ss(.25,.8,t));look((-31+16*t,-46-12*t,44+7*t),(25-4*t,41,53.5+5*t),29)
render(shot)
