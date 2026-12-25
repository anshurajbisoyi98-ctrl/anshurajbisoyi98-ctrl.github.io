HZ=(3800,(.085,.085,.125),.42)
sky('qwantani_night_puresky',.3,az=200);lamp_sun(250,38,.13,(.6,.72,1),1)
gm=city((-2600,-300),(2600,4200),0,lambda x,y:abs(x)<250+120*math.sin(y/330+(x>0)*2)+70*math.sin(y/117+(x>0))+R(-50,60) and y<3600+R(-90,90) or math.sin(x/210+1)*math.sin(y/260)>.72,z=0);plane(-9000,-9000,9000,9000,-.4,gm)
grass(-.05,s=3600,dark=.62)
D.objects['grass'].scale=(.12,.52,1);D.objects['grass'].location=(0,1300,0)
runway(z=.02,L0=600,L1=3300,wet=.6,thr=600)
E=[(s*24.5,y,.5) for s in(-1,1) for y in range(600,3300,60)];dots('edge',E,.3,(1,.85,.6),50)
dots('cl',[(0,y,.2) for y in range(610,3300,30)],.14,(1,.95,.85),30);dots('tdz',[(s*(9+k*1.5),y,.2) for s in(-1,1) for k in range(3) for y in range(630,1500,30)],.12,(1,.95,.85),26)
dots('thr',[(x*3-24,598,.4) for x in range(17)],.3,(.08,1,.35),60);dots('end',[(x*3-24,3302,.4) for x in range(17)],.36,(1,.05,.03),120)
dots('papi',[(-38-k*6,900,.7) for k in(0,1)],.75,(1,.04,.02),220);dots('papi2',[(-38-k*6,900,.7) for k in(2,3)],.75,(1,.96,.9),220)
# 68 approach lamps in 32 rows, nearest the runway first
rows=[11,9,7,5,3,3]+[2]*4+[1]*22;A=[];posts=Boxes()
for i,n in enumerate(rows):
    y=575-i*24;h=.8+i*.13
    for k in range(n):x=(k-(n-1)/2)*3.1;A.append((x,y,h+.4));posts.add((x,y,h/2),(.09,.09,h))
print('LAMPS',len(A),len(rows));posts.out('posts',flat('post',(.5,.2,.04)));dots('apl',A,.42,(1,.93,.80),110)
for x,y,h in A[::2]:pass
for i in range(0,32,4):area((0,575-i*24,3),(0,575-i*24,0),6,2600,(1,.85,.62))
T=[]
for _ in range(46):
    s_=random.choice((-1,1));x,y=s_*R(75,330),R(-240,3000);a=random.choice((0,1.57))+R(-.2,.2);L=R(40,190)
    for k in range(int(L/6)):T.append((x+math.cos(a)*(k*6)*s_+R(-4,4),y+math.sin(a)*k*6+R(-4,4)))
trees([t for t in T if abs(t[0])>52 and abs(t[1]-(-30+(t[0]+330)/16*2.2))>14],5,12)
dots('road',[(-330+i*16,-30+i*2.2,8) for i in range(42) if abs(-330+i*16)>22],.4,(1,.55,.2),42)
for i in(4,11,17,24,30,37):area((-330+i*16,-30+i*2.2,8),(-330+i*16,-30+i*2.2,0),6,2600,(1,.55,.22))
p=c17.build(gear=True,lights=2.2);planelight(p,215,46,1.3,(.62,.74,1));planelight(p,80,12,.5,(1,.75,.5))
def shot(t):
    y=-430+1090*t;z=max(4.9,5+(690-y)*.068);fl=ss(.86,1,t);fly(p,(0,y,z),0,2.6+3*fl,5*math.sin(t*7)*(1-t));look((-26+8*t,y-96+14*t,z+18-7*t),(-2,y+80,z-13+7*t),32)
    for o in list(D.objects):
        if o.name.startswith('LL'):D.objects.remove(o)
    for x in(-9,9):l=spot((x,y+10,z-2),(x*.7,y+300,0),5e5,(1,.93,.8),20,.3);l.name='LL'
render(shot)
