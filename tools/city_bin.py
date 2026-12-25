"""city_<sân>.npy -> data/world/city_<sân>.bin. Thêm nhà Đà Lạt vào VVDL; bỏ nhà giữa sông, trong dải đèn tiếp cận và tại chỗ công trình dựng riêng."""
import sys, json, os, numpy as np
sys.path.insert(0, 'tools')
import city
from fetch_imagery import CRS, X0, Y1
from rasterio.warp import transform
# chỗ dựng riêng trong src/world/landmarks.js: x, y, bán kính
OWN = [(-85107, -55764, 62), (-87013, -58317, 46), (-86881, -57895, 42), (-87723, -58229, 72), (-87606, -57427, 42), (-88011, -57745, 60)]
if __name__ == '__main__':
    M = np.load('data/work/mosaic.npy', mmap_mode='r'); WM = np.load('data/work/water.npy', mmap_mode='r'); A = json.load(open('data/world/apt.json', encoding='utf8')); ST = []
    for a in A.values():
        o = a['o']
        for r in a['rwy']:
            p, q = np.array(r['p']) + o, np.array(r['q']) + o; u = (q - p) / np.hypot(*(q - p)); ST += [(p, -u), (q, u)]
    def keep(c):
        i = np.clip(((c[:, 0] - X0) / 10).astype(int), 0, WM.shape[1] - 1); j = np.clip(((Y1 - c[:, 1]) / 10).astype(int), 0, WM.shape[0] - 1); o = np.array([WM[a, b] for a, b in zip(j, i)]) < 150; w = int((~o).sum())
        for x, y, r in OWN: o &= np.hypot(c[:, 0] - x, c[:, 1] - y) > r
        n = int(o.sum())
        for p, u in ST: d = c[:, :2] - p; s = d @ u; t = np.abs(d @ [-u[1], u[0]]); o &= ~((s > -20) & (s < 930) & (t < 45 + s * .03))
        return o, w, n - int(o.sum())
    f = 'data/work/city_DLAT.npy'
    if not os.path.exists(f):
        city.AR = {'DLAT': dict(box=(108.385, 11.885, 108.515, 11.995))}; R = city.scan('data/raw/bldg/132213230.csv.gz'); P = np.concatenate([r[1] for r in R]); X, Y = transform('EPSG:4326', CRS, P[:, 0], P[:, 1]); P = np.c_[X, Y]; o = 0; out = []; rng = np.random.default_rng(5)
        for r in R:
            p = P[o:o + len(r[1])]; o += len(r[1]); g = city.rect(p)
            if g is None or g[0] < 22: continue
            S, c, s, a = g; rr = rng.random(); h = (4.2 if rr < .3 else 7.4 if rr < .7 else 10.8 if rr < .93 else 14.2) if S < 300 else 7 + rr * 11
            if r[2] > 3: h = r[2]
            i, j = int((c[0] - X0) / 10), int((Y1 - c[1]) / 10); out.append((*c, max(s), min(s), a if s[0] >= s[1] else a + np.pi / 2, h, *np.asarray(M[j, i], 'f4'), 2 if S > 1200 else 0))
        a = np.array(out, 'f4'); a[:, 6:9] = city.roof(a, rng); np.save(f, a); print('Đà Lạt', len(R), len(a))
    for k, L in (('VVTS', ['VVTS']), ('VVDL', ['VVDL', 'DLAT'])):
        a = np.concatenate([np.load(f'data/work/city_{q}.npy') for q in L]); o, w, s = keep(a); a = a[o]; a.astype('<f4').tofile(f'data/world/city_{k}.bin'); print(k, len(a), a.nbytes // 1000000, 'MB; bỏ giữa nước', w, 'dải tiếp cận', s)
