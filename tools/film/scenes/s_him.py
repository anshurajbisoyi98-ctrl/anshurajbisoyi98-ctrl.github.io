HZ=(60000,(.40,.43,.56),.55)
sky('belfast_sunset_puresky',.46,az=158,sun=13,elev=13,col=(1,.56,.30))
m=M('snowrock',HZ);n=m.xyz(m.nrm());P=m.xyz(m.pos());ns=m.noise(m.pos(),.0016,10,.6);fine=m.noise(m.pos(),.016,12,.72)
at_=m.n.new('ShaderNodeAttribute');at_.attribute_name='fl';fl=at_.outputs['Fac']
steep=m.ma('ADD',m.ma('ADD',n[2],m.ma('MULTIPLY',m.ma('SUBTRACT',fine,.5),.62)),m.ma('MULTIPLY',m.ma('SUBTRACT',fl,.5),-.6));sn=m.rng(steep,.47,.68,0,1,True)
band=m.noise(m.scale(m.pos(),(.0004,.0004,.011)),1,8,.6);rock=m.mix(band,m.mix(1,m.img('aerial_rocks_02_Diffuse',420,box=True),(.16,.175,.21),'MULTIPLY'),(.030,.033,.042))
snow=m.mix(ns,(.74,.79,.87),(.91,.92,.94));m.set(col=m.mix(sn,rock,snow),rough=m.rng(sn,0,1,.92,.55),spec=.25);h=m.noise(m.pos(),.008,12,.62);m.bump(h,1,26)
H,mm=terrain('himf',m.end());FL=np.load(B+'dem/himf.npz')['f'];me=D.objects['himf'].data;at=me.attributes.new('fl','FLOAT','POINT');at.data.foreach_set('value',FL.astype('f4').ravel());j,i=np.unravel_index(H.argmax(),H.shape);ex,ey=(i-H.shape[1]/2)*mm,(H.shape[0]/2-j)*mm;print('everest',ex,ey,H.max())
# valley cloud: a sea of cloud shells
def cloud(z,th,dens,sc_):
    o=mesh('cl',[(-29000,-29000,z),(29000,-29000,z),(29000,29000,z),(-29000,29000,z),(-29000,-29000,z+th),(29000,-29000,z+th),(29000,29000,z+th),(-29000,29000,z+th)],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],None or flat('x',(1,1,1)))
    c=D.materials.new('vol');c.use_nodes=True;q=M('tmp');mt=q;mt.n.remove(mt.b);v=mt.n.new('ShaderNodeVolumePrincipled');zz=mt.xyz(mt.pos())[2]
    nn=mt.noise(mt.pos(),sc_,7,.6);prof=mt.ma('MULTIPLY',mt.rng(zz,z,z+th*.25),mt.rng(zz,z+th*.3,z+th,1,0));d=mt.rng(mt.ma('ADD',nn,mt.ma('MULTIPLY',mt.ma('SUBTRACT',prof,1),.3)),.47,.6,0,dens);mt.pin(d,v.inputs['Density']);v.inputs['Color'].default_value=(1,1,1,1);v.inputs['Anisotropy'].default_value=.35
    mt.L(v.outputs[0],mt.o.inputs['Volume']);o.data.materials[0]=mt.m;return o
if '--nocloud' not in sys.argv:cloud(5050,900,.0042,.00042)
sc.cycles.volume_step_rate=4;sc.cycles.volume_max_steps=96
p=c17.build(gear=False,lights=1.4)
C=Vector((ex-9800,ey-15500,7600));dv=(Vector((ex-900,ey,7300))-C).normalized();rt=Vector((dv.y,-dv.x,0)).normalized()
def shot(t):
    h=-math.degrees(math.atan2(dv.x,dv.y))-38;q0=C+dv*112;f=Vector((-math.sin(rad(h)),math.cos(rad(h)),0));q=q0+f*(t*2400)+Vector((0,0,-60*t))+rt*(-10+20*t)
    a=rad(lp(20,-30,t));k=1.25-.35*ss(0,.7,t)-.45*ss(.72,1,t);o=(C-q0);c=Vector((o.x*math.cos(a)-o.y*math.sin(a),o.x*math.sin(a)+o.y*math.cos(a),o.z+4+14*t))*k
    fly(p,q,h,2,-17+22*ss(0,.4,t)-26*ss(.5,1,t));look(q+c,q+Vector((0,0,1)),33)
render(shot)
