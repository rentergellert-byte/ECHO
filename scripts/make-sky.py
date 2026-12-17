"""Generate a tile-free photographic deep-space plate from seeded dust fields."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

W, H = 2400, 1500
rng = np.random.default_rng(200607)
y, x = np.mgrid[0:H, 0:W].astype('float32')
x /= W
y /= H

def noise(grid):
    small = Image.fromarray(rng.integers(0, 255, (grid, round(grid*W/H)), dtype='uint8'))
    return np.asarray(small.resize((W,H), Image.Resampling.BICUBIC), dtype='float32') / 255

n = sum(weight*(noise(size)-.5) for weight,size in [(1,7),(.57,17),(.34,39),(.23,84),(.15,190),(.08,480)])
vein = y - (.86-.69*x+.08*np.sin(x*10)+.20*n)
cloud = np.exp(-(vein/.155)**2) * np.maximum(0, n+.31)**1.5
mist = np.exp(-((x-.15)/.43)**2-((y-.57)/.47)**2)
base = np.ones((H,W,3), dtype='float32')*[5.4,8.6,16.2]
base += mist[:,:,None]*[2.2,4.5,7.7]
warm = np.exp(-((x-.76)/.38)**2)
base += cloud[:,:,None] * (np.array([25,34,48])[None,None,:] + warm[:,:,None]*[15,1,-10])
base += (n*.9 + rng.normal(0,.65,(H,W)))[:,:,None]

def star(cx,cy,s,brightness,col,flare=False):
    radius = int(max(3,s*(14 if flare else 5)))
    posx, posy = int(cx*W), int(cy*H)
    x0,x1,y0,y1=max(0,posx-radius),min(W,posx+radius+1),max(0,posy-radius),min(H,posy+radius+1)
    xx,yy=np.meshgrid(np.arange(x0,x1)-cx*W, np.arange(y0,y1)-cy*H)
    rr=(xx*xx+yy*yy)/s**2
    val=np.exp(-rr*1.25) + .065*np.exp(-rr*.14)
    if flare:
        val += .16*np.exp(-np.abs(xx)/(.38*s)-np.abs(yy)/(s*3.5))
        val += .14*np.exp(-np.abs(yy)/(.4*s)-np.abs(xx)/(s*3.8))
    base[y0:y1,x0:x1] += val[:,:,None]*np.array(col)*brightness

colors=np.array([[.81,.87,1],[.98,.93,.86],[.82,.91,.98],[1,.98,.94],[.77,.83,1]])
for i in range(7200):
    sx,sy=rng.random(2)
    if rng.random()<.43 and cloud[int(sy*H),int(sx*W)]<.08: continue
    strong=rng.random()**5
    star(sx,sy,.43+.84*strong,13+109*strong,colors[rng.integers(len(colors))])
for i in range(42):
    star(*rng.random(2),rng.uniform(.9,1.6),rng.uniform(75,165),colors[rng.integers(len(colors))],True)
# Slender, far-off galaxy in the upper right field.
dx=(x-.779)*W
dy=(y-.186)*H
u=dx*.91-dy*.41
v=dx*.41+dy*.91
gal=np.exp(-np.sqrt((u/26)**2+(v/4.4)**2))*1.05
base += gal[:,:,None]*[87,77,69]
target = Path(__file__).resolve().parents[1] / 'public/art/deep-field.webp'
target.parent.mkdir(parents=True,exist_ok=True)
Image.fromarray(np.clip(base,0,255).astype('uint8')).save(target,quality=92,method=6)

