"""Nhà Microsoft (ODbL) + tầng cao OSM -> data/work/city_<sân>.npy: x, y, dài, rộng, góc, cao, r, g, b, loại."""
import shapely, shapely.ops, shapely.geometry, gzip, re, sys, json, pickle, time, numpy as np, concurrent.futures as cf
sys.path.insert(0, 'tools')
from fetch_imagery import CRS, X0, Y1
from rasterio.warp import transform
AR = {'VVTS': dict(c=(106.652, 10.8185), full=6800, box=(106.585, 10.690, 106.80, 10.905), big=330), 'VVDL': dict(c=(108.367, 11.7515), full=9500, box=(108.27, 11.66, 108.47, 11.84), big=0)}
NUM = re.compile(rb'-?\d+\.\d+')
def scan(f):
    out = []
    with gzip.open(f, 'rb') as h:
        for ln in h:
            i = ln.find(b'[[['); 
            if i < 0: continue
            a = ln[i + 3:i + 60].split(b',', 2); lon = float(a[0]); lat = float(a[1].strip(b'] '))
            for k, v in AR.items():
                b = v['box']
                if b[0] < lon < b[2] and b[1] < lat < b[3]:
                    n = NUM.findall(ln[i:ln.find(b']]]')]); hm = re.search(rb'"height":\s*(-?[\d.]+)', ln); out.append((k, np.array(n, 'f8').reshape(-1, 2), float(hm.group(1)) if hm else -1)); break
    return out
def rect(p):  # hình chữ nhật bao nhỏ nhất theo hướng các cạnh
    e = np.diff(p, axis=0); L = np.hypot(*e.T); best = None
    for k in np.argsort(-L)[:5]:
        if L[k] < .5: continue
        u = e[k] / L[k]; R = np.array([u, [-u[1], u[0]]]); q = p @ R.T; lo, hi = q.min(0), q.max(0); s = hi - lo; A = s[0] * s[1]
        if best is None or A < best[0]: best = (A, (R.T @ ((lo + hi) / 2)), s, np.arctan2(u[1], u[0]))
    return best
PAL = np.array([[.10, .17, .29], [.27, .10, .065], [.36, .36, .35], [.22, .205, .18], [.52, .52, .50], [.15, .24, .19], [.33, .17, .10]]) ; PW = [.12, .20, .27, .22, .10, .03, .06]
def roof(a, rng):  # màu mái: pha màu ảnh vệ tinh với bảng mái tôn, bê tông. Trị số phản xạ x 255 / 0,3558
    n = len(a); c = np.clip(a[:, 6:9] / 255 * .3558, 0, .36); p = PAL[rng.choice(7, n, p=PW)] * rng.uniform(.75, 1.2, (n, 1)); g = c.mean(1, keepdims=True) / np.maximum(p.mean(1, keepdims=True), .01); k = np.where(a[:, 9:10] == 1, .75, .42); o = c * k + p * np.clip(g, .6, 1.5) * (1 - k); return np.clip(o / .3558 * 255, 0, 255)
if __name__ == '__main__':
    t = time.time(); import glob; O = pickle.load(open('data/work/osm.pkl', 'rb')); M = np.load('data/work/mosaic.npy', mmap_mode='r'); AP = pickle.load(open('data/work/apt.pkl', 'rb')); from shapely.geometry import Point; from shapely.strtree import STRtree; from shapely.prepared import prep
    with cf.ProcessPoolExecutor(6) as ex: R = [r for q in ex.map(scan, glob.glob('data/raw/bldg/*.csv.gz')) for r in q]
    print('đọc', len(R), round(time.time() - t), 's'); tall = []
    for b in O['bld']:
        try: h = float(b[2].split()[0]) if b[2] else float(b[1]) * 3.4 if b[1] else 0
        except ValueError: h = 0
        if h: tall.append((b[4].mean(0), h, b[4]))
    from scipy.spatial import cKDTree; TT = cKDTree(np.array([a[0] for a in tall]))
    for k, v in AR.items():
        G = [r for r in R if r[0] == k]; n = [len(g[1]) for g in G]; P = np.concatenate([g[1] for g in G]); X, Y = transform('EPSG:4326', CRS, P[:, 0], P[:, 1]); P = np.c_[X, Y]; cx, cy = [a[0] for a in transform('EPSG:4326', CRS, [v['c'][0]], [v['c'][1]])]; keep = prep(AP[k]['taxi'].union(AP[k]['rwyP']).union(AP[k]['apron']).buffer(12)); own = prep(shapely.ops.unary_union([shapely.geometry.Polygon(b['pts']).buffer(6) for b in AP[k]['bld'] if len(b['pts']) > 3])); rng = np.random.default_rng(3); out = []; o = 0; seen = set()
        for g, m in zip(G, n):
            p = P[o:o + m]; o += m; r = rect(p)
            if r is None: continue
            A, c, s, a = r; d = np.hypot(c[0] - cx, c[1] - cy); far = d > v['full']
            if A < 14 or (far and A < v['big']): continue
            q = (round(c[0] / 2), round(c[1] / 2))
            if q in seen: continue
            seen.add(q)
            if d < 5200 and (keep.contains(Point(*c)) or own.contains(Point(*c))): continue
            j, i = int((Y1 - c[1]) / 10), int((c[0] - X0) / 10); col = np.asarray(M[j, i], 'f4'); w, l = min(s), max(s); rr = rng.random(); dc = np.hypot(c[0] - (-88350 if k == 'VVTS' else 1e9), c[1] + 57300) if k == 'VVTS' else 1e9
            if k == 'VVTS': h = (4.2 if rr < .25 else 7.4 if rr < .5 else 10.8 if rr < .78 else 14.2 if rr < .93 else 17.8) if A < 260 else (6.5 + rr * 5 if rr < .62 else 14 + (rr - .62) * 70) if A < 1500 else 8 + rr * 7
            else: h = (4 if rr < .55 else 7.2 if rr < .88 else 10.6) if A < 260 else 5 + rr * 5
            if g[2] > 3: h = g[2]
            e, t_ = TT.query(c, distance_upper_bound=14)
            if np.isfinite(e): h = tall[t_][1]
            elif k == 'VVTS' and dc < 2600 and A > 180: h = max(h, 9 + rng.gamma(1.3, 9))
            kind = 1 if h > 26 else 2 if A > 700 and h < 16 else 0; out.append((*c, l, w, a if s[0] >= s[1] else a + np.pi / 2, h, *col, kind))
        for c, h, p in tall:  # toà cao trong OSM mà thiếu ở Microsoft
            if h > 45 and v['box'] and abs(c[0] - cx) < 16000 and abs(c[1] - cy) < 16000 and (round(c[0] / 2), round(c[1] / 2)) not in seen:
                r = rect(np.asarray(p, 'f8')); 
                if r and not any(abs(c[0] - q[0]) < 14 and abs(c[1] - q[1]) < 14 for q in out[-4000:] if q[5] > 40): out.append((*r[1], max(r[2]), min(r[2]), r[3] if r[2][0] >= r[2][1] else r[3] + np.pi / 2, h, 120, 120, 120, 1))
        a = np.array(out, 'f4'); a[:, 6:9] = roof(a, rng); np.save(f'data/work/city_{k}.npy', a); print(k, len(G), '->', len(a), 'cao>45:', int((a[:, 5] > 45).sum()), 'max', a[:, 5].max(), round(time.time() - t), 's')
