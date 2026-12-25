# carve downhill flutes into the real elevation grid: noise smeared along the slope
import numpy as np
from scipy import ndimage as nd
d=np.load('dem/him.npz');H=d['h'].astype('f4');m=float(d['m']);k=2
H=nd.zoom(H,k,order=3,mode='nearest',grid_mode=True).astype('f4');m/=k;h,w=H.shape
S=nd.gaussian_filter(H,5);gy,gx=np.gradient(S,m);g=np.hypot(gx,gy)+1e-6;vx,vy=(gx/g).astype('f4'),(gy/g).astype('f4')
r=np.random.default_rng(4);N=(nd.gaussian_filter(r.standard_normal((h,w)),.7)*2.4+nd.gaussian_filter(r.standard_normal((h,w)),1.7)*3).astype('f4');Y,X=np.mgrid[:h,:w].astype('f4');acc=N.copy()
for sg in (1,-1):
    x,y=X.copy(),Y.copy()
    for _ in range(13):
        c=[y,x];a=nd.map_coordinates(vx,c,order=0,mode='nearest');b=nd.map_coordinates(vy,c,order=0,mode='nearest');x+=sg*a;y+=sg*b;acc+=nd.map_coordinates(N,[y,x],order=1,mode='nearest')
acc=(acc-acc.mean())/acc.std();f=np.clip(.5+acc*.2,0,1);mask=np.clip((g-.35)/.6,0,1);H+=(acc*10*mask).astype('f4')
np.savez('dem/himf.npz',h=H,m=m,f=f.astype('f4'));print(H.shape,m)
