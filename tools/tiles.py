"""Cắt nền ảnh thành cây tứ phân ô 512 px: L0 = 5120 m (10 m/px) tới L3 = 40960 m. Kênh alpha = 255 - mặt nước. Ghi cả height.bin."""
import sys, os, numpy as np, json, concurrent.futures as cf
from PIL import Image
sys.path.insert(0, 'tools')
from fetch_imagery import X0, Y1, W, H
OUT = 'data/world/t'; LUT = (255 * (np.arange(256) / 255) ** (1 / 2.2) + .5).astype('u1')
def job(a):
    l, i, j = a; M = np.load('data/work/mosaic.npy', mmap_mode='r'); s = 512 << l; y0, x0 = j * s, i * s
    if y0 >= H or x0 >= W: return 0
    a = np.asarray(M[y0:y0 + s, x0:x0 + s]); wp = 'data/work/water.npy'; w = np.asarray(np.load(wp, mmap_mode='r')[y0:y0 + s, x0:x0 + s]) if os.path.exists(wp) else np.zeros(a.shape[:2], 'u1')
    if a.shape[:2] != (s, s): p = ((0, s - a.shape[0]), (0, s - a.shape[1])); a = np.pad(a, p + ((0, 0),), mode='edge'); w = np.pad(w, p, mode='edge')
    if l: k = 1 << l; a = a.reshape(512, k, 512, k, 3).mean((1, 3)); w = w.reshape(512, k, 512, k).mean((1, 3))
    im = np.dstack([LUT[np.clip(a, 0, 255).astype('u1')], 255 - np.asarray(w).astype('u1')]); f = f'{OUT}/{l}_{i}_{j}.webp'; Image.fromarray(im, 'RGBA').save(f, quality=84, method=2, exact=True, alpha_quality=90); return os.path.getsize(f)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); J = [(l, i, j) for l in range(4) for i in range(-(-W // (512 << l))) for j in range(-(-H // (512 << l)))]
    h = np.load('data/work/height.npy'); np.clip(h * 10, 0, 32767).astype('<i2').tofile('data/world/height.bin'); mp = 'data/world/meta.json'; mt = json.load(open(mp)) if os.path.exists(mp) else {}; mt.update(x0=X0, y1=Y1, nx=h.shape[1], ny=h.shape[0], step=40, w=W * 10, h=H * 10); json.dump(mt, open(mp, 'w'))
    with cf.ProcessPoolExecutor(8) as ex: s = list(ex.map(job, J, chunksize=8))
    print(len(J), 'ô', round(sum(s) / 1e6), 'MB')
