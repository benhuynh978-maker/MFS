"""Lưới đường (roads.bin) cho đèn đường và xe chạy, cùng cầu thật (bridges.json). Nguồn: OSM (ODbL).
roads.bin: Int16 x 8 mỗi đoạn: x0,y0,x1,y1 (0,25 m, gốc ô 5120 m), h0,h1 (dm; cầu: cao tuyệt đối, đường: 0), rộng (dm) + 1000 nếu một chiều + 2000 nếu cầu, sáng*100 + cấp."""
import sys, json, pickle, time, numpy as np
sys.path.insert(0, 'tools')
from fetch_imagery import X0, Y1, W, H
from scipy.ndimage import gaussian_filter
from shapely.geometry import LineString
from shapely.ops import linemerge
C = 5120; t = time.time(); O = pickle.load(open('data/work/osm.pkl', 'rb')); R = O['roads']; hm = np.load('data/work/height.npy', mmap_mode='r'); WM = np.load('data/work/water.npy', mmap_mode='r'); w4, h4 = W // 4, H // 4
CL = {'motorway': 6, 'trunk': 5, 'primary': 4, 'secondary': 3, 'tertiary': 2}; LW = 3.4
def hgt(x, y): return hm[np.clip(((Y1 - y) / 40).astype(int), 0, hm.shape[0] - 1), np.clip(((x - X0) / 40).astype(int), 0, hm.shape[1] - 1)]
def cls(k): return CL.get(k.replace('_link', ''), 1 if k != 'service' else 0)
def wid(r):
    try: n = float(str(r[1]).split(';')[0])
    except ValueError: n = 0
    c = cls(r[0]); return max(n, {6: 2, 5: 2, 4: 2, 3: 2, 2: 2}.get(c, 0)) * LW + 1.2 if c >= 2 else 6. if c else 4.
cnt = np.zeros((h4, w4), 'f4')
for r in R:
    c = np.asarray(r[5]); d = np.hypot(*np.diff(c, axis=0).T); n = np.maximum(1, (d / 40).astype(int)); q = np.concatenate([np.linspace(c[k], c[k + 1], n[k], endpoint=False) for k in range(len(d))]) if len(d) else c; x = ((q[:, 0] - X0) / 40).astype(int); y = ((Y1 - q[:, 1]) / 40).astype(int); ok = (x >= 0) & (x < w4) & (y >= 0) & (y < h4); np.add.at(cnt, (y[ok], x[ok]), 1)
den = np.clip(gaussian_filter(cnt, 6) / .55, 0, 1) ** 1.3; print('mật độ', round(time.time() - t))
# Cầu: nối các đoạn cùng tên, cùng cấp, cùng chiều; bỏ cầu ngắn
apt = [(-92500, -52800), (93900, 50300)]; G = {}
for i, r in enumerate(R):
    if r[2] and len(r[5]) > 1 and cls(r[0]) >= 2: G.setdefault((r[4] or '', cls(r[0]), r[3], round(wid(r), 1)), []).append(i)
BR = []; used = set()
def rise(name, L):
    for k, v in {'Phú Mỹ': 47, 'Sài Gòn': 11, 'Ba Son': 14, 'Thủ Thiêm': 13, 'Long Thành': 34, 'Nhơn Trạch': 32, 'Đồng Nai': 12, 'Bình Khánh': 57, 'Cầu cạn': 9, 'Cao tốc': 7, 'cao tốc': 7, 'vành đai': 8}.items():
        if k in name: return v
    return min(9.5, 3 + L * .011)
for (nm, c, ow, w), I in G.items():
    L = [LineString(np.asarray(R[i][5], 'f8')) for i in I]; m = linemerge(L) if len(L) > 1 else L[0]
    for g in (m.geoms if hasattr(m, 'geoms') else [m]):
        if g.length < 150: continue
        # giữ chiều đi của đoạn gốc
        p = np.array(g.coords); i0 = min(I, key=lambda i: np.hypot(*(np.asarray(R[i][5][0]) - p[0])) if True else 0); q = np.asarray(R[i0][5]); 
        n = max(2, int(g.length / 24) + 1); s = np.linspace(0, g.length, n); P = np.array([g.interpolate(a).coords[0] for a in s]); a, b = float(hgt(P[:1, 0], P[:1, 1])[0]), float(hgt(P[-1:, 0], P[-1:, 1])[0]); near = min(np.hypot(P[0, 0] - x, P[0, 1] - y) for x, y in apt)
        top = rise(nm, g.length); ramp = min(g.length * .5, 1000 if 'Phú Mỹ' in nm else top / .045 * 1.5); e = np.minimum(s, g.length - s) / max(ramp, 1); e = np.clip(e, 0, 1); hh = np.maximum(np.maximum(a, .5) + (np.maximum(b, .5) - np.maximum(a, .5)) * s / g.length, 0) + .5 + top * (e * e * (3 - 2 * e)); gr = np.maximum(hgt(P[:, 0], P[:, 1]), 0); hh = np.maximum(hh, gr + .4)
        BR.append(dict(n=nm, w=round(float(w), 1), c=c, ow=int(ow), d=round(float(near)), p=[[round(float(x), 1), round(float(y), 1), round(float(h), 1)] for (x, y), h in zip(P, hh)]))
        for i in I:
            if LineString(np.asarray(R[i][5])).distance(g) < .1: used.add(i)
print('cầu', len(BR), sum(len(b['p']) for b in BR), round(time.time() - t))
S = []
def add(p, h, w, ow, br, lum, c):
    a, b = p[:-1], p[1:]; S.append(np.c_[a, b, h[:-1], h[1:], np.full(len(a), min(w * 10, 900) + 1000 * ow + 2000 * br), lum * 100 // 1 * 10 + c])
for i, r in enumerate(R):
    c = cls(r[0]);
    if i in used or len(r[5]) < 2: continue
    g = LineString(np.asarray(r[5], 'f8')).simplify(2.0); p = np.array(g.coords); d = np.hypot(*np.diff(p, axis=0).T)
    if d.sum() < 12: continue
    if d.max() > 130:
        p = np.concatenate([np.linspace(p[k], p[k + 1], max(1, int(np.ceil(d[k] / 110))), endpoint=False) for k in range(len(d))] + [p[-1:]])
    m = (p[:-1] + p[1:]) / 2; ix = np.clip(((m[:, 0] - X0) / 40).astype(int), 0, w4 - 1); iy = np.clip(((Y1 - m[:, 1]) / 40).astype(int), 0, h4 - 1); u = den[iy, ix]
    lum = np.clip({0: .10, 1: .34, 2: .55, 3: .75, 4: .9, 5: 1, 6: .9}[c] * u + (.10 if c >= 5 else 0) * (u > .02), 0, 1); k = (lum > .035) if c < 4 else np.ones(len(lum), bool)
    if not k.any(): continue
    z = np.zeros(len(p)); n0 = len(S); add(p, z, wid(r), int(r[3]), 0, lum, c); S[n0] = S[n0][k]
for b in BR:
    p = np.array(b['p']); add(p[:, :2], p[:, 2] * 10 + 3, b['w'], b['ow'], 1, np.full(len(p) - 1, .95 if b['c'] >= 3 else .6), b['c'])
S = np.concatenate(S); ci = ((S[:, 0] - X0) // C).astype(int); cj = ((Y1 - S[:, 1]) // C).astype(int); ok = (ci >= 0) & (cj >= 0) & (ci < W * 10 // C + 1) & (cj < H * 10 // C + 1); S, ci, cj = S[ok], ci[ok], cj[ok]; key = ci + cj * 64
# trong ô: đường lớn trước để bớt đường nhỏ ở xa
o = np.lexsort((-(S[:, 7] % 10), key)); S, key, ci, cj = S[o], key[o], ci[o], cj[o]; ox, oy = X0 + ci * C, Y1 - cj * C; A = np.empty((len(S), 8), '<i2')
for a, b in ((0, ox), (2, ox)): A[:, a] = np.clip((S[:, a] - b) * 4, -32000, 32000)
for a, b in ((1, oy), (3, oy)): A[:, a] = np.clip((S[:, a] - b) * 4, -32000, 32000)
A[:, 4:] = np.clip(S[:, 4:], -32000, 32000); A.tofile('data/world/roads.bin'); u, s = np.unique(key, return_index=True); e = np.r_[s[1:], len(A)]; big = [int((S[a:b, 7] % 10 >= 2).sum()) for a, b in zip(s, e)]
J = json.load(open('data/world/meta.json')); J['roads'] = [[int(a), int(b), int(c - b), d] for a, b, c, d in zip(u, s, e, big)]; json.dump(J, open('data/world/meta.json', 'w')); json.dump(BR, open('data/world/bridges.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); print('đoạn', len(A), A.nbytes // 1000000, 'MB', len(u), 'ô', round(time.time() - t), 's')
