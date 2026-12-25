"""Mật độ cây 40 m (trees.bin, u8) suy từ ảnh Sentinel-2: xanh sẫm = tán cây, trừ mặt nước, mặt cứng và nội khu sân bay."""
import sys, json, pickle, time, numpy as np, concurrent.futures as cf
sys.path.insert(0, 'tools')
from fetch_imagery import X0, Y1, W, H
LUT = (np.arange(256) / 255.) ** 2.2 * .3558
def block(j):
    M = np.load('data/work/mosaic.npy', mmap_mode='r'); Wt = np.load('data/work/water.npy', mmap_mode='r'); a = LUT[np.asarray(M[j:j + 256])]; r, g, b = a[..., 0], a[..., 1], a[..., 2]; w = np.asarray(Wt[j:j + 256]) / 255.
    q = g / (r + .0012); f = np.clip((q - 1.12) / .45, 0, 1) * np.clip((.040 - g) / .022, 0, 1) * np.clip((g / (b + .0008) - 1.05) / .25, 0, 1); u = np.clip((g - r * .98) / .012, 0, 1) * np.clip((.066 - g) / .022, 0, 1) * np.clip((g - b * .95) / .008, 0, 1) * .7; v = np.maximum(f, u) * (w < .2); return j, v.reshape(v.shape[0] // 4, 4, W // 4, 4).mean((1, 3))
if __name__ == '__main__':
    t = time.time(); D = np.zeros((H // 4, W // 4), 'f4')
    with cf.ProcessPoolExecutor(8) as ex:
        for j, v in ex.map(block, range(0, H, 256)): D[j // 4:j // 4 + v.shape[0]] = v
    from rasterio.features import rasterize; from rasterio.transform import from_origin; from shapely.geometry import LineString, MultiPoint, Polygon
    A = json.load(open('data/world/apt.json', encoding='utf8')); G = []
    for a in A.values():
        o = a['o']
        for r in a['rwy']: G.append(LineString([[r['p'][0] + o[0], r['p'][1] + o[1]], [r['q'][0] + o[0], r['q'][1] + o[1]]]).buffer(230, cap_style='flat'))
        for l in a['lines']:
            if len(l['pts']) > 1: G.append(LineString([[p[0] + o[0], p[1] + o[1]] for p in l['pts']]).buffer(70))
        for b in a['bld']: G.append(Polygon([[p[0] + o[0], p[1] + o[1]] for p in b['pts']]).buffer(15))
    m = rasterize(G, D.shape, transform=from_origin(X0, Y1, 40, 40), all_touched=True, dtype='u1'); D[m > 0] = 0; q = (D * 255 + .5).astype('u1'); q.tofile('data/world/trees.bin'); J = json.load(open('data/world/meta.json')); J['trees'] = [W // 4, H // 4]; json.dump(J, open('data/world/meta.json', 'w'))
    from PIL import Image; Image.fromarray(q[::4, ::4]).save('data/work/trees_view.png'); print(round(float(D.mean()), 3), round(time.time() - t), 's')
    for n, (x, y) in {'VVTS': A['VVTS']['o'], 'VVDL': A['VVDL']['o']}.items(): i, j = int((x - X0) / 40), int((Y1 - y) / 40); print(n, D[j - 150:j + 150, i - 150:i + 150].mean())
