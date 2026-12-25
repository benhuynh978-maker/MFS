"""Sửa cảnh sân bay cho máy có geom.line (máy khác giữ như cũ), ghi vào data/world/meta.json, khoá aptL:
off: các đoạn trong roads.bin nằm đè sân đỗ, đường lăn, đường băng (đường công vụ OSM) để ẩn đi;
signs: biển nằm trong mặt đường, kèm chỗ mới sát mép ngoài; mép xa hơn 30 m thì bỏ biển. wig: đèn gác nằm trong mặt đường, bỏ. Chạy: .venv/Scripts/python tools/apt_lead.py"""
import json, pickle, numpy as np
from shapely.geometry import LineString, Point
from shapely.ops import unary_union, nearest_points
from shapely.strtree import STRtree
A = pickle.load(open('data/work/apt.pkl', 'rb')); J = json.load(open('data/world/apt.json')); M = json.load(open('data/world/meta.json')); R = np.fromfile('data/world/roads.bin', '<i2').reshape(-1, 8).astype('f8')
af = {k: unary_union([a['taxi'], a['rwyP'], a['apron']]) for k, a in A.items()}; off = []; L = {}
for k, s, n, big in M['roads']:
    x, y = M['x0'] + (k % 64) * 5120, M['y1'] - (k // 64) * 5120
    for q, P in af.items():
        a, b, c, d = P.bounds
        if x > c or x + 5120 < a or y < b or y - 5120 > d: continue
        In = P.buffer(1)
        for i in range(s, s + n):
            r = R[i]; l = LineString([(x + r[0] * .25, y + r[1] * .25), (x + r[2] * .25, y + r[3] * .25)])
            if r[6] < 2000 and l.length and l.intersects(In) and l.intersection(In).length > .25 * l.length: off.append(i)
def move(P, p, gap):   # chỗ gần nhất cách mép mặt đường gap mét
    return [round(v, 2) for v in nearest_points(P.buffer(gap).exterior if P.geom_type == 'Polygon' else P.buffer(gap).boundary, Point(p))[0].coords[0]]
for k, a in J.items():
    o = a['o']; P = af[k]; out = {'signs': [], 'wig': []}
    for i, s in enumerate(a['signs']):
        p = (s['p'][0] + o[0], s['p'][1] + o[1])
        if P.contains(Point(p)): q = move(P, p, 3); out["signs"].append([i, round(q[0] - o[0], 2), round(q[1] - o[1], 2)] if np.hypot(q[0] - p[0], q[1] - p[1]) < 30 else [i])
    for i, l in enumerate(a['lights']):
        if l[0] != 'wig': continue
        p = (l[1] + o[0], l[2] + o[1])
        if P.contains(Point(p)): out["wig"].append(i)
    L[k] = out; print(k, out)
off = sorted(set(off)); M['aptL'] = {'off': off, **L}; json.dump(M, open('data/world/meta.json', 'w')); print('ẩn', len(off), 'đoạn đường')
