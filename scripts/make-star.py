from pathlib import Path
import numpy as np
from PIL import Image
# Linear-light point spread, with two unequal diffraction axes and blue/red wing separation.
size=256
axis=(np.arange(size)+.5-size/2)/(size/2)
x,y=np.meshgrid(axis,axis)
r=np.hypot(x,y)
base=np.exp(-r*r/.0028)*1.7+.55*np.exp(-r/.13)+.073*np.exp(-r/.40)
rgb=np.stack([base*.77,base*.86,base],axis=-1)
for angle,length,intensity,width in [(.09,.77,1.3,.009),(.09+np.pi/2,.64,1.2,.0086),(.85,.35,.31,.008),(-.70,.35,.29,.007)]:
    u=x*np.cos(angle)+y*np.sin(angle)
    v=-x*np.sin(angle)+y*np.cos(angle)
    ray=np.maximum(0,1-abs(u)/length)**1.7
    for c,offset in enumerate([-.004,0,.005]):
        rgb[:,:,c]+=intensity*ray*np.exp(-abs(v-offset*u)/(width+.009*(1-abs(u))))*[.96,.97,1][c]
rgb+=np.exp(-r*r/.00082)[:,:,None]*3
rgb=np.minimum(rgb,1)*np.clip(1-r**2,0,1)[:,:,None]
a=rgb.max(axis=-1)
out=np.dstack((rgb/np.maximum(a,.0001)[:,:,None],a))
dest=Path(__file__).resolve().parents[1]/'public/art/chapter-star.png'
Image.fromarray(np.uint8(np.clip(out,0,1)*255)).save(dest)

