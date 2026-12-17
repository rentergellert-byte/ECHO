"""Bake seamless densities for the two slowly drifting layers of pink starlight."""
from pathlib import Path

import numpy as np
from PIL import Image


def noise(x, y, columns, rows, rng):
    """Smooth, periodic lattice noise so advection has no visible loop seam."""
    grid = rng.random((rows, columns)).astype(np.float32)
    px, py = x*columns, y*rows
    ix, iy = np.floor(px).astype(int), np.floor(py).astype(int)
    fx, fy = px-ix, py-iy
    fx, fy = fx*fx*(3-2*fx), fy*fy*(3-2*fy)
    low = (1-fx)*grid[iy % rows, ix % columns] + fx*grid[iy % rows, (ix+1) % columns]
    high = (1-fx)*grid[(iy+1) % rows, ix % columns] + fx*grid[(iy+1) % rows, (ix+1) % columns]
    return (1-fy)*low + fy*high


size = 512
v, u = (np.mgrid[:size, :size].astype(np.float32) + .5) / size
output = Path(__file__).resolve().parents[1] / 'public' / 'art'
for name, seed, colour, floor, gain in [
    ('far', 1201, (191, 135, 174), .035, .21),
    ('near', 2006, (241, 177, 203), .012, .14),
]:
    rng = np.random.default_rng(seed)
    x = u + .095*(noise(u, v, 5, 2, rng)-.5)
    y = v + .29*(noise(u, v, 4, 2, rng)-.5)
    cloud = (.49*noise(x, y, 6, 2, rng) + .30*noise(x, y, 13, 4, rng)
             + .16*noise(x, y, 23, 7, rng) + .05*noise(x, y, 47, 13, rng))
    density = floor + gain*np.clip((cloud-.19)/.72, 0, 1)**1.45
    rgba = np.empty((size, size, 4), dtype=np.uint8)
    rgba[:, :, :3] = colour
    rgba[:, :, 3] = (255*density + rng.random((size, size))).astype(np.uint8)
    Image.fromarray(rgba).save(output / f'pink-fan-{name}.webp', lossless=True, method=6)
