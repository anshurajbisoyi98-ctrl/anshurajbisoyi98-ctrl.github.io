import numpy as np,subprocess,sys
from PIL import Image
from concurrent.futures import ThreadPoolExecutor as P
import math
def tile(lat,lon,z):n=2**z;r=math.radians(lat);return (lon+180)/360*n,(1-math.asinh(math.tan(r))/math.pi)/2*n
def grab(name,lat,lon,z,r):
    x,y=map(int,tile(lat,lon,z));J=[(i,j) for i in range(-r,r+1) for j in range(-r,r+1)]
    def g(a):
        i,j=a;o=f'dem/{name}_{i}_{j}.png';subprocess.run(['curl','-s','-m','30','-o',o,f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x+i}/{y+j}.png']);a=np.asarray(Image.open(o).convert('RGB')).astype(float);return a[...,0]*256+a[...,1]+a[...,2]/256-32768
    with P(8) as p:R=list(p.map(g,J))
    s=2*r+1;H=np.zeros((s*256,s*256),'f4')
    for (i,j),h in zip(J,R):H[(j+r)*256:(j+r+1)*256,(i+r)*256:(i+r+1)*256]=h
    m=40075016*math.cos(math.radians(lat))/2**z/256;np.savez(f'dem/{name}.npz',h=H,m=m);print(name,H.min(),H.max(),m,H.shape)
grab('him',27.96,86.89,12,3)
grab('hills',30.35,78.05,12,3)
