"""Ô ảnh chi tiết quanh sân bay: nền Sentinel + đường + mái nhà + mặt đường băng, vạch sơn. Mức -1 (5 m/px) tới -6 (0,156 m/px). Alpha 204 = mặt cứng."""
import sys, os, json, math, pickle, glob, numpy as np, cairo, concurrent.futures as cf, time
sys.path.insert(0, 'tools')
from fetch_imagery import X0, Y1, W, H
from PIL import Image
from shapely.geometry import box, Polygon, LineString, Point
from shapely.strtree import STRtree
from shapely.ops import unary_union
from scipy.ndimage import map_coordinates
OUT = 'data/world/t'; LUT = (255 * (np.arange(1024) / 1023) ** (1 / 2.2) + .5).astype('u1'); N = 512
S = {}
TB = np.random.default_rng(5).random((1024, 1024), 'f4')
def hsh(i, j, s=0): return TB[(j + s * 37) & 1023, (i + s * 101) & 1023]
def noise(x, y, sc, s=0):
    x, y = (x / sc).astype('f8'), (y / sc).astype('f8'); i, j = np.floor(x), np.floor(y); f, g = (x - i).astype('f4'), (y - j).astype('f4'); i = i.astype('i4') + s * 101; j = j.astype('i4') + s * 37; f *= f * (3 - 2 * f); g *= g * (3 - 2 * g); j0, j1, i0, i1 = j & 1023, (j + 1) & 1023, i & 1023, (i + 1) & 1023
    a, b, c, d = TB[j0, i0], TB[j0, i1], TB[j1, i0], TB[j1, i1]; a = a + (b - a) * f; c = c + (d - c) * f; return a + (c - a) * g
def init():
    S['A'] = pickle.load(open('data/work/apt.pkl', 'rb')); S['M'] = np.load('data/work/mosaic.npy', mmap_mode='r'); S['Wt'] = np.load('data/work/water.npy', mmap_mode='r'); O = pickle.load(open('data/work/osm.pkl', 'rb')); WD = {'motorway': 24, 'trunk': 18, 'primary': 14, 'secondary': 11, 'tertiary': 8.5, 'unclassified': 6, 'residential': 5, 'motorway_link': 8, 'trunk_link': 8, 'primary_link': 7, 'living_street': 4, 'service': 4}
    b = [a['rwy'][0]['p'] for a in S['A'].values()]; near = lambda c: any(abs(c[0][0] - q[0]) < 13000 and abs(c[0][1] - q[1]) < 12000 for q in b); S['R'] = sorted([(WD.get(r[0], 5), r[5]) for r in O['roads'] if len(r[5]) > 1 and near(r[5])], key=lambda r: r[0]); S['RT'] = STRtree([LineString(r[1]) for r in S['R']])
    S['C'] = {}
    for a in S['A'].values():
        bl = [Polygon(b['pts']).buffer(0) for b in a['bld'] if len(b['pts']) > 3]; a['af'] = unary_union([a['taxi'], a['rwyP'], a['apron']]); a['br'] = a['blast'].union(a['rwyS']); a['yard'] = unary_union([b.buffer(38) for b in bl if b.area > 300]).difference(a['af']).simplify(.5); a['grass'] = unary_union([a['taxi'], a['rwyP']]).buffer(150, 4).difference(a['apron'].buffer(10, 4)).difference(a['yard']).simplify(3)
    for k in S['A']:
        a = np.load(f'data/work/city_{k}.npy'); o = np.argsort(a[:, 0]); S['C'][k] = a[o]
        m = []
        for c, P in S['A'][k]['marks']:
            h = P[1] if len(P) == 2 and len(P[0]) > 2 else []; q = P[0] if len(P) == 2 and len(P[0]) > 2 else P; m.append((c, q, h))
        S['m' + k] = m; S['t' + k] = STRtree([Polygon(q) for c, q, h in m])
def surf(fmt=cairo.FORMAT_A8): return cairo.ImageSurface(fmt, N, N)
def arr(s): s.flush(); return np.frombuffer(s.get_data(), 'u1').reshape(N, s.get_stride())[:, :N].astype('f4') / 255
def path(c, g):
    for p in (g.geoms if hasattr(g, 'geoms') else [g]):
        if p.geom_type != 'Polygon' or p.is_empty: continue
        for r in [p.exterior, *p.interiors]:
            q = r.coords; c.move_to(*q[0]); [c.line_to(*v) for v in q[1:]]; c.close_path()
    c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD); c.fill()
def mask(g, cx): s = surf(); c = cairo.Context(s); c.set_matrix(cx); path(c, g); return arr(s)
COL = {'Y': (.62, .40, .035), 'W': (.60, .60, .57), 'R': (.42, .035, .025), 'K': (.022, .022, .022)}
def tile(a):
    l, i, j = a; r = 10 * 2. ** l; sz = N * r; x0 = X0 + i * sz; y1 = Y1 - j * sz; bx = box(x0 - 2 * r, y1 - sz - 2 * r, x0 + sz + 2 * r, y1 + 2 * r); px = x0 + (np.arange(N) + .5) * r; py = y1 - (np.arange(N) + .5) * r; X, Y = np.meshgrid(px, py); cx = cairo.Matrix(1 / r, 0, 0, -1 / r, -x0 / r, y1 / r)
    k = min(S['A'], key=lambda k: abs(S['A'][k]['rwy'][0]['p'][0] - x0)); A = S['A'][k]; u0 = (X - X0) / 10 - .5; v0 = (Y1 - Y) / 10 - .5; i0, j0 = int(u0.min()) - 3, int(v0.min()) - 3; M = np.asarray(S['M'][j0:int(v0.max()) + 5, i0:int(u0.max()) + 5]).astype('f4'); im = np.stack([map_coordinates(M[..., q], [v0 - j0, u0 - i0], order=2, mode='nearest') for q in range(3)], -1); im = np.clip(im / 255 * .3558, .004, .3558); wt = map_coordinates(np.asarray(S['Wt'][j0:int(v0.max()) + 5, i0:int(u0.max()) + 5]).astype('f4'), [v0 - j0, u0 - i0], order=1, mode='nearest') / 255; hard = np.zeros((N, N), 'f4')
    # nền: thêm chi tiết cỏ, đất
    g = im.mean(-1, keepdims=True); veg = np.clip((im[..., 1:2] - im[..., 0:1] * .93) / .02, 0, 1); d = (noise(X, Y, 23) - .5) * .30 + (noise(X, Y, 6.5, 1) - .5) * .30
    if r < 1.3: d = d + (noise(X, Y, 1.7, 2) - .5) * .35 * min(1, .9 / r + .2)
    if r < .4: d = d + (noise(X, Y, .5, 3) - .5) * .35
    im = im * (1 + d[..., None] * np.clip(1.2 - g * 3, .3, 1))
    P0 = np.array(A['rwy'][0]['p']); Q0 = np.array(A['rwy'][0]['q']); U = (Q0 - P0) / np.hypot(*(Q0 - P0)); s = (X - P0[0]) * U[0] + (Y - P0[1]) * U[1]; t = -(X - P0[0]) * U[1] + (Y - P0[1]) * U[0]
    af = A['af']; dist = af.distance(bx)
    if dist < 260:   # cỏ sân bay: pha xanh nhiệt đới với đất đỏ
        z = mask(A['grass'].intersection(bx), cx); pn = noise(X, Y, 61, 7) * .6 + noise(X, Y, 19, 8) * .4; gr = np.stack([.060 + .075 * pn, .092 + .045 * pn, .028 + .03 * pn], -1) * (1 + d[..., None] * .9); q = z * np.clip(1.35 - noise(X, Y, 140, 9) * .8, .5, .93); im = im * (1 - q[..., None]) + gr * q[..., None]
    def comp(m, c): nonlocal im; im = im * (1 - m[..., None]) + c * m[..., None]
    if A['yard'].distance(bx) < 1: m = mask(A['yard'].intersection(bx), cx); comp(m * .92, np.array([.17, .165, .152], 'f4') * (1 + d[..., None] * .5)); hard = np.maximum(hard, m)
    # đường phố
    for wx, col in ((1.35, (.20, .185, .16)), (1, (.092, .090, .086))):
        sf = surf(); c = cairo.Context(sf); c.set_matrix(cx); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND); n = 0
        for q in sorted(S['RT'].query(bx)):
            w, p = S['R'][q]
            if l == -1 and w < 5: continue
            c.move_to(*map(float, p[0])); [c.line_to(float(v[0]), float(v[1])) for v in p[1:]]; c.set_line_width(max(w * wx, r * 1.1)); c.stroke(); n += 1
        if n: mm = arr(sf) * .85; hard = np.maximum(hard, mm * (wx == 1)); comp(mm, np.array(col, 'f4') * (1 + d[..., None] * .5))
    if n and r < 1.5:
        sf = surf(); c = cairo.Context(sf); c.set_matrix(cx); c.set_dash([3, 5])
        for q in S['RT'].query(bx):
            w, p = S['R'][q]
            if w < 8: continue
            c.move_to(*map(float, p[0])); [c.line_to(float(v[0]), float(v[1])) for v in p[1:]]; c.set_line_width(.18); c.stroke()
        comp(arr(sf) * .8, np.array([.5, .5, .47], 'f4'))
    # mái nhà
    C = S['C'][k]; a0, a1 = np.searchsorted(C[:, 0], [x0 - 60, x0 + sz + 60]); C = C[a0:a1]; C = C[(C[:, 1] > y1 - sz - 60) & (C[:, 1] < y1 + 60)]
    if len(C):
        sf = cairo.ImageSurface(cairo.FORMAT_ARGB32, N, N); c = cairo.Context(sf)
        for x, y, L, w, an, h, cr, cg, cb, kd in C.tolist():
            c.set_matrix(cx); c.translate(x, y); c.rotate(an); c.set_source_rgb(cr / 255, cg / 255, cb / 255); c.rectangle(-L / 2, -w / 2, L, w); c.fill()
        sf.flush(); q = np.frombuffer(sf.get_data(), 'u1').reshape(N, N, 4).astype('f4') / 255; al = q[..., 3:4]; rf = q[..., 2::-1] * .3558; im = im * (1 - al * .92) + rf * .92 * (.85 + noise(X, Y, 3, 5)[..., None] * .3); im = im
    # mặt sân bay
    if dist < 80:
        conc = k == 'VVTS'; slab = np.floor(s / 7.5), np.floor(t / 7.5); tone = hsh(slab[0].astype('i4'), slab[1].astype('i4'), 4); st = noise(X, Y, 37, 11) * .5 + noise(X, Y, 9, 12) * .3 + noise(X, Y, 2.2, 13) * .2; fine = (noise(X, Y, .55, 14) - .5) * .12 if r < .7 else 0
        jm = np.minimum(np.abs((s / 7.5) % 1 - .5) * 7.5, np.abs((t / 7.5) % 1 - .5) * 7.5); jm = 3.75 - np.maximum(np.abs(((s / 7.5) % 1) - .5) * 7.5, np.abs(((t / 7.5) % 1) - .5) * 7.5); jt = np.clip((.03 + r * .5 - jm) / r, 0, 1) * min(1, .05 / r) * .75
        asp = lambda b, kk=1: (np.array([.098, .096, .092], 'f4') * b)[None, None] * (1 + ((st - .5) * .55 + fine)[..., None] * kk); con = lambda b: (np.array([.262, .250, .226], 'f4') * b)[None, None] * (1 + ((tone - .5) * .085 + (st - .5) * .38 + fine)[..., None]) * (1 - jt[..., None])
        m = mask(A['br'].intersection(bx), cx); comp(m, asp(.85)); hard = np.maximum(hard, m); m = mask(A['shoulder'].intersection(bx), cx); comp(m, asp(.8)); hard = np.maximum(hard, m); m = mask(A['apron'].intersection(bx), cx); comp(m, con(1.0) if conc else con(.88)); hard = np.maximum(hard, m); mt = mask(A['taxi'].intersection(bx), cx); comp(mt, con(.93) if conc else asp(1.05)); hard = np.maximum(hard, mt); m = mask(A['rwyP'].intersection(bx), cx); comp(m, con(.72) if conc else asp(1.0)); hard = np.maximum(hard, m)
        # vệt lốp, dầu
        for rr in A['rwy']:
            P, Q = np.array(rr['p']), np.array(rr['q']); L = rr['len']; u = (Q - P) / L; s2 = (X - P[0]) * u[0] + (Y - P[1]) * u[1]; t2 = np.abs(-(X - P[0]) * u[1] + (Y - P[1]) * u[0])
            if t2.min() > 24: continue
            pr = lambda z: np.clip(np.exp(-((z - 420) / 300) ** 2) * (z > 40), 0, 1); q = np.maximum(pr(s2 - rr['disp']), pr(L - s2)) ; lat = np.exp(-((t2 - 3.1) / 1.5) ** 2) + .55 * np.exp(-((t2 - 5) / 2.6) ** 2) + .25 * np.exp(-(t2 / 9) ** 2); streak = .55 + .9 * noise(s2, t2 * 0 + (-(X - P[0]) * u[1] + (Y - P[1]) * u[0]), 60, 21) * noise(s2 / 60, (-(X - P[0]) * u[1] + (Y - P[1]) * u[0]) * 2.2, 1, 22); rb = np.clip(q * lat * streak * (.8 if conc else .55), 0, .82) * (t2 < 22.5); comp(rb, np.array([.030, .030, .031], 'f4'))
        sf = surf(); c = cairo.Context(sf); c.set_matrix(cx)
        for ln in A['slines']:
            if not LineString(ln['pts']).intersects(bx.buffer(5)): continue
            for w, a_ in ((7.5, .10), (4.2, .12), (1.6, .14)): c.set_source_rgba(0, 0, 0, a_); c.set_line_width(w); c.move_to(*ln['pts'][0]); [c.line_to(*v) for v in ln['pts'][1:]]; c.stroke()
        comp(arr(sf) * mt.clip(0, 1) * (.5 + st) , np.array([.07, .065, .06], 'f4')) if conc else None
        for sd in A['stand']:
            if abs(sd['p'][0] - x0 - sz / 2) > sz / 2 + 50 or abs(sd['p'][1] - y1 + sz / 2) > sz / 2 + 50: continue
            an = math.radians(sd['hdg']); fx, fy = math.sin(an), math.cos(an); ss = (X - sd['p'][0]) * fx + (Y - sd['p'][1]) * fy; tt = -(X - sd['p'][0]) * fy + (Y - sd['p'][1]) * fx; o = np.zeros((N, N), 'f4')
            for (e, f, rad) in ((-8.5, 4.8, 2.0), (-8.5, -4.8, 2.0), (0, 0, 1.0), (-15.6, 2.9, 1.7), (-15.6, -2.9, 1.7)): o = np.maximum(o, np.exp(-(((ss - e) / rad / 1.5) ** 2 + ((tt - f) / rad) ** 2)) * .6)
            comp(o * np.clip(noise(X, Y, 1.3, 31) * 1.6 - .3, 0, 1), np.array([.05, .046, .042], 'f4'))
        # vạch
        sf = cairo.ImageSurface(cairo.FORMAT_ARGB32, N, N); c = cairo.Context(sf); mk = S['m' + k]; ids = sorted(S['t' + k].query(bx)); ids = [q for q in ids if mk[q][0] == 'K'] + [q for q in ids if mk[q][0] != 'K']
        for q in ids:
            cl, p, h = mk[q]; c.set_matrix(cx); c.set_source_rgb(*[min(1, v / .7) for v in COL[cl]])
            for rg in [p, *h]: c.move_to(*rg[0]); [c.line_to(*v) for v in rg[1:]]; c.close_path()
            c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD); c.fill()
        c.select_font_face('Arial', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
        for tx, x, y, hd, sz_, cl in A['texts']:
            if abs(x - x0 - sz / 2) > sz / 2 + 25 or abs(y - y1 + sz / 2) > sz / 2 + 25: continue
            c.set_matrix(cx); c.translate(x, y); c.rotate(-math.radians(hd)); big = sz_ > 9; c.scale(.62 if big else 1, -1); c.set_font_size(sz_ / .72); e = c.text_extents(tx); c.set_source_rgb(*[min(1, v / .7) for v in COL[cl]]); c.move_to(-e.x_bearing - e.width / 2, -e.y_bearing - e.height / 2); c.show_text(tx)
        sf.flush(); q = np.frombuffer(sf.get_data(), 'u1').reshape(N, N, 4).astype('f4') / 255; al = q[..., 3:4] * (.93 - np.clip(noise(X, Y, .9, 41) * noise(X, Y, 7, 42) * 1.7 - .35, 0, .55))[..., None]; pc = q[..., 2::-1] / np.maximum(q[..., 3:4], 1e-3) * .7; im = im * (1 - al) + pc * al * (.92 + .16 * st[..., None])
    al = np.where(wt > .3, 1 - wt, 1 - .2 * hard); im8 = LUT[(np.clip(im / .3558, 0, 1) * 1023).astype('i4')]; f = f'{OUT}/{l}_{i}_{j}.webp'; Image.fromarray(np.dstack([im8, (np.clip(al, 0, 1) * 255 + .5).astype('u1')]), 'RGBA').save(f, quality=86 if l < -3 else 84, method=1, exact=True, alpha_quality=85); return os.path.getsize(f)
def plan():
    A = pickle.load(open('data/work/apt.pkl', 'rb')); need = {l: set() for l in range(-6, 0)}
    for k, a in A.items():
        pv = a['taxi'].union(a['rwyP']).union(a['apron']); cen = LineString([a['rwy'][0]['p'], a['rwy'][0]['q']]).buffer(1); R = {-6: pv.buffer(6), -5: pv.buffer(70), -4: pv.buffer(420), -3: pv.buffer(1500), -2: cen.buffer(4200), -1: cen.buffer(7600)}
        for l, g in R.items():
            sz = 512 * 10 * 2. ** (l + 1); b = g.bounds
            for i in range(int((b[0] - X0) // sz), int((b[2] - X0) // sz) + 1):
                for j in range(int((Y1 - b[3]) // sz), int((Y1 - b[1]) // sz) + 1):
                    if g.intersects(box(X0 + i * sz, Y1 - (j + 1) * sz, X0 + (i + 1) * sz, Y1 - j * sz)): need[l] |= {(i * 2 + p, j * 2 + q) for p in (0, 1) for q in (0, 1)}
    for l in range(-6, -1):   # cha phải có mặt
        need[l + 1] |= {(p * 2 + a, q * 2 + b) for i, j in need[l] for p, q in [(i >> 2, j >> 2)] for a in (0, 1) for b in (0, 1)}
    return [(l, *t) for l in need for t in sorted(need[l])]
if __name__ == '__main__':
    J = plan(); t = time.time(); sel = sys.argv[1:] 
    if sel: J = [q for q in J if str(q[0]) in sel]
    import collections; print(collections.Counter(q[0] for q in J))
    with cf.ProcessPoolExecutor(7, initializer=init) as ex: sz = sum(ex.map(tile, J, chunksize=6))
    m = json.load(open('data/world/meta.json')); m['detail'] = [f'{l}_{i}_{j}' for l, i, j in plan()]; json.dump(m, open('data/world/meta.json', 'w')); print(len(J), 'ô', round(sz / 1e6), 'MB', round(time.time() - t), 's')
