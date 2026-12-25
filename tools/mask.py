"""Từ osm.pkl: mặt nước 10 m (water.npy), nền sáng đêm 40 m (night.bin), chấm đèn đường (lights.bin)."""
import sys, pickle, json, time, numpy as np, concurrent.futures as cf
sys.path.insert(0, 'tools')
from fetch_imagery import X0, Y1, W, H
from rasterio.features import rasterize
from rasterio.transform import from_origin
from shapely.geometry import Polygon, LineString, box
from shapely.ops import polygonize, unary_union
from shapely.strtree import STRtree
from shapely import wkb
from scipy.ndimage import gaussian_filter
B, K = 2560, 3
def block(a):
    j, i, gs = a; g = [wkb.loads(x) for x in gs]; h, w = min(B, H - j), min(B, W - i)
    if not g: return j, i, np.zeros((h, w), 'u1')
    m = rasterize(g, (h * K, w * K), transform=from_origin(X0 + i * 10, Y1 - j * 10, 10 / K, 10 / K), dtype='u1'); return j, i, (m.reshape(h, K, w, K).mean((1, 3)) * 255 + .5).astype('u1')
def sea(coast):
    L = [LineString(c) for c in coast if len(c) > 1]; fr = box(X0 - 50, Y1 - H * 10 - 50, X0 + W * 10 + 50, Y1 + 50); u = unary_union([l.intersection(fr.buffer(4000)) for l in L] + [fr.exterior]); P = [p for p in polygonize(u) if fr.contains(p.representative_point())]; T = STRtree(P); v = np.zeros(len(P))
    for l in L:  # quy ước OSM: nước nằm bên phải chiều vẽ
        c = np.array(l.coords)
        for k in range(0, len(c) - 1, max(1, len(c) // 60)):
            d = c[k + 1] - c[k]; n = np.hypot(*d)
            if n < 1: continue
            m = (c[k] + c[k + 1]) / 2
            for s in (1, -1):
                q = m + s * np.array([d[1], -d[0]]) / n * 4; from shapely.geometry import Point
                for t in T.query(Point(q)):
                    if P[t].contains(Point(q)): v[t] += s
    return [p for p, s in zip(P, v) if s > 0]
if __name__ == '__main__':
    t = time.time(); O = pickle.load(open('data/work/osm.pkl', 'rb')); S = sea(O['coast']); print('biển', len(S), round(sum(p.area for p in S) / 1e6), 'km2'); G = list(S)
    for k, n, c, inn in O['water']:
        if len(c) > 3:
            p = Polygon(c, [q for q in inn if len(q) > 3]); p = p if p.is_valid else p.buffer(0)
            if not p.is_empty: G.append(p)
    for k, w, c in O['wline']:
        try: w = float(w)
        except (TypeError, ValueError): w = {'river': 16, 'canal': 9}.get(k, 0)
        if w >= 6 and len(c) > 1: G.append(LineString(c).buffer(w / 2, 2))
    T = STRtree(G); J = []
    for j in range(0, H, B):
        for i in range(0, W, B): b = box(X0 + i * 10, Y1 - (j + B) * 10, X0 + (i + B) * 10, Y1 - j * 10); J.append((j, i, [q.wkb for q in (G[k].intersection(b) for k in T.query(b)) if not q.is_empty]))
    M = np.lib.format.open_memmap('data/work/water.npy', 'w+', 'u1', (H, W))
    with cf.ProcessPoolExecutor(4) as ex:
        for j, i, a in ex.map(block, J): M[j:j + a.shape[0], i:i + a.shape[1]] = a
    M.flush(); print('nước', round(float((M[::4, ::4] > 127).mean() * 100), 2), '%', round(time.time() - t), 's')
    # Đèn đêm
    h4, w4 = H // 4, W // 4; tr = from_origin(X0, Y1, 40, 40); R = O['roads']; WT = {'motorway': 1, 'trunk': 1, 'primary': .9, 'secondary': .75, 'tertiary': .55, 'unclassified': .3, 'residential': .32, 'living_street': .3, 'service': .12}
    ln = lambda f: [(LineString(r[5]), v) for r in R if len(r[5]) > 1 and (v := f(r))]
    cnt = np.zeros((h4, w4), 'f4')
    for r in R:
        c = np.asarray(r[5]); d = np.hypot(*np.diff(c, axis=0).T); n = np.maximum(1, (d / 40).astype(int)); q = np.concatenate([np.linspace(c[k], c[k + 1], n[k], endpoint=False) for k in range(len(d))]) if len(d) else c; x = ((q[:, 0] - X0) / 40).astype(int); y = ((Y1 - q[:, 1]) / 40).astype(int); ok = (x >= 0) & (x < w4) & (y >= 0) & (y < h4); np.add.at(cnt, (y[ok], x[ok]), 1)
    den = np.clip(gaussian_filter(cnt, 6) / .55, 0, 1) ** 1.3; near_ = np.clip(gaussian_filter(cnt, 2) / .7, 0, 1); rd = rasterize(sorted(ln(lambda r: int(WT.get(r[0], .3) * 255)), key=lambda a: a[1]), (h4, w4), transform=tr, dtype='u1', all_touched=True).astype('f4') / 255
    big = rasterize([(g, 1) for g, v in ln(lambda r: r[0] in ('motorway', 'trunk', 'primary'))], (h4, w4), transform=tr, dtype='u1').astype('f4'); lum = gaussian_filter(rd, .7) * (den * .9 + .02) + den * near_ * .22 + big * (.10 + .4 * den); lum[M[2::4, 2::4][:h4, :w4] > 127] *= .15; np.clip(lum ** .5 * 255, 0, 255).astype('u1').tofile('data/world/night.bin')
    hm = np.load('data/work/height.npy'); rng = np.random.default_rng(7); P = []
    for r in R:
        big_ = r[0] in ('motorway', 'trunk', 'primary', 'secondary'); st = 38 if big_ else 46; c = np.asarray(r[5], 'f8'); d = np.hypot(*np.diff(c, axis=0).T) if len(c) > 1 else np.zeros(0); L = d.sum()
        if L < 20: continue
        s = np.arange(rng.uniform(0, st), L, st); cu = np.r_[0, np.cumsum(d)]; x = np.interp(s, cu, c[:, 0]); y = np.interp(s, cu, c[:, 1]); i = ((x - X0) / 40).astype(int); j = ((Y1 - y) / 40).astype(int); ok = (i >= 0) & (i < w4) & (j >= 0) & (j < h4); x, y, i, j = x[ok], y[ok], i[ok], j[ok]; p = den[j, i] * (1.6 if big_ else .55) + (.18 if big_ else 0); k = rng.random(len(x)) < p; k &= (r[0] != 'service')
        if k.any(): P.append(np.c_[x[k], y[k], hm[np.minimum(j[k], hm.shape[0] - 1), np.minimum(i[k], hm.shape[1] - 1)] + 9, np.full(k.sum(), 1 if big_ else 0)])
    P = np.concatenate(P); n0 = len(P)
    if n0 > 420000: P = P[rng.random(n0) < 420000 / n0]
    j, i = np.where(rng.random(den.shape) < den * near_ * .16); k = rng.permutation(len(i))[:170000]; i, j = i[k], j[k]; P = np.r_[P, np.c_[X0 + (i + rng.random(len(i))) * 40, Y1 - (j + rng.random(len(i))) * 40, hm[np.minimum(j, hm.shape[0] - 1), np.minimum(i, hm.shape[1] - 1)] + rng.uniform(3, 16, len(i)), rng.integers(2, 6, len(i))]]
    C = 10240; ck = ((P[:, 0] - X0) // C).astype(int) + ((Y1 - P[:, 1]) // C).astype(int) * 64; o = np.argsort(ck, kind='stable'); P, ck = P[o], ck[o]; u, s = np.unique(ck, return_index=True); e = np.r_[s[1:], len(P)]; P.astype('<f4').tofile('data/world/lights.bin'); mt = json.load(open('data/world/meta.json')); mt['night'] = [w4, h4]; mt['lights'] = [[int(a), int(b), int(c)] for a, b, c in zip(u, s, e - s)]; mt['lightC'] = C; json.dump(mt, open('data/world/meta.json', 'w')); print('đèn', n0, len(P), round(time.time() - t), 's')
