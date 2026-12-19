"""Bake optical depth and sun transmission on a sky hemisphere.
Run on the build worker. No camera ray marching is needed on a phone.
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates

rng = np.random.default_rng(783)
# Periodic three-dimensional density fields at six spatial scales.
# Coordinates are in km. The field tiles every 32 km horizontally.
volumes = [rng.standard_normal((max(5,n//16),n,n),dtype=np.float32) for n in (6,14,32,71,156,336)]
detail = rng.standard_normal((768,768),dtype=np.float32)

def field(v,x,y,z):
    return map_coordinates(v,[y*(v.shape[0]-1),z*v.shape[1],x*v.shape[2]],mode='grid-wrap',order=1,prefilter=False)

def cloud(x,h,z):
    bulk=field(volumes[0],x,h,z)*.53+field(volumes[1],x,h,z)*.47
    fluff=field(volumes[2],x,h,z)*.32+field(volumes[3],x,h,z)*.19
    spikes=field(volumes[4],x,h,z)*.112+field(volumes[5],x,h,z)*.067
    crisp=map_coordinates(detail,[z*768,x*768+h*36],mode='grid-wrap',order=1,prefilter=False)
    vertical=(h-.31)
    cap=vertical*vertical*3+np.maximum(.11-h,0)*5
    return np.clip((bulk+fluff+spikes+crisp*.041-cap-.32)*2.75,0,1)

W,H=3072,832
atlas=np.zeros((H,W,3),dtype=np.uint8)
theta=((np.arange(W,dtype=np.float32)+.5)/W-.5)*(np.pi*2)
for start in range(0,H,32):
    print('sky rows',start,flush=True)
    lat=(np.arange(start,start+32,dtype=np.float32)[:,None]+.5)/H*.91
    sx,sz=np.sin(theta)/np.tan(lat),-np.cos(theta)/np.tan(lat)
    alpha=np.zeros_like(sx)
    light=np.zeros_like(sx)
    height=np.zeros_like(sx)
    steps=30
    jitter=rng.random(sx.shape,dtype=np.float32)
    for k in range(steps):
        h=(k+jitter)/steps
        x,z=sx*(1.56+h*1.18)/32,sz*(1.56+h*1.18)/32
        dens=cloud(x,h,z)
        weight=(1-alpha)*(1-np.exp(-dens*6.5/steps/(np.sin(lat)+.14)))
        active=(weight>.0004)&(lat>.026)
        X,Z,Y=x[active],z[active],h[active]
        sun=np.zeros_like(X)
        for d in (.045,.125,.265,.48):
            sun+=cloud(X-.0313*d,Y+d,Z+.0194*d)*(Y+d<1)
        lit=np.exp(-sun*.79)
        alpha+=weight
        light[active]+=weight[active]*lit
        height+=weight*h
    atlas[start:start+32]=np.uint8(np.clip(np.stack([alpha,light,height],axis=-1)*255,0,255))
dest=Path('materials/clouds.webp')
Image.fromarray(atlas).save(dest, quality=91,method=6)
print(dest,dest.stat().st_size)
