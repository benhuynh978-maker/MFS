"""Hình học hai sân bay từ OSM + AIP -> data/work/apt.pkl (shapely, toạ độ thế giới mét) và data/world/apt.json cho game."""
import json, sys, math, pickle, numpy as np
sys.path.insert(0, 'tools')
from fetch_imagery import CRS
from rasterio.warp import transform
from shapely.geometry import LineString, Polygon, Point, MultiPolygon, box
from shapely.ops import unary_union, linemerge
def xy(lon, lat): x, y = transform('EPSG:4326', CRS, lon, lat); return list(zip(x, y))
dms = lambda s: (lambda a, b: int(a[:-4]) + int(a[-4:-2]) / 60 + float(a[-2:] + '.' + b) / 3600)(*(s.split('.') + ['0'])[:2])
RW = {'VVTS': [('07L', '25R', ('104854.07', '1063813.65'), ('104929.48', '1063947.43'), 0), ('07R', '25L', ('104840.93', '1063812.58'), ('104925.37', '1064010.31'), 769)], 'VVDL': [('09', '27', ('114508.15', '1082049.03'), ('114513.84', '1082236.20'), 0)]}
TW = {'S5': 45, 'S1': 60, 'P1': 30, 'P2': 38, 'P5': 29, 'P6': 26, 'S6': 34, 'S7': 25, 'S9': 25, 'V': 25, 'V1': 38}
def load(k):
    d = json.load(open(f'data/raw/{k}.json', encoding='utf8'))['elements']; W = []; N = []
    for e in d:
        t = e.get('tags') or {}
        if e['type'] == 'node': N.append((t, xy([e['lon']], [e['lat']])[0]))
        else: g = [p for p in e['geometry'] if p]; W.append((t, xy([p['lon'] for p in g], [p['lat'] for p in g])))
    return W, N
def poly(c): p = Polygon(c); return p if p.is_valid else p.buffer(0)
def close(g, r): return g.buffer(r, 12).buffer(-r, 12)
def build(ap):
    W, N = load(ap.lower()); A = {'id': ap, 'rwy': []}; rw = []
    for a, b, ta, tb, disp in RW[ap]:
        p, q = xy([dms(ta[1]), dms(tb[1])], [dms(ta[0]), dms(tb[0])]); A['rwy'].append(dict(a=a, b=b, p=p, q=q, disp=disp, len=math.dist(p, q))); rw.append(LineString([p, q]))
    A['rwyP'] = unary_union([l.buffer(22.5, cap_style=2) for l in rw]); A['rwyS'] = unary_union([LineString([l.interpolate(-0), l.interpolate(l.length)]).buffer(30, cap_style=2) for l in rw]); bp = []
    for l in rw:
        (x0, y0), (x1, y1) = l.coords; u = np.array([x1 - x0, y1 - y0]) / l.length; bp += [LineString([(x0 - u[0] * 60, y0 - u[1] * 60), (x0, y0)]).buffer(30, cap_style=2), LineString([(x1, y1), (x1 + u[0] * 60, y1 + u[1] * 60)]).buffer(30, cap_style=2)]
    A['blast'] = unary_union(bp); A['lines'] = [dict(ref=t.get('ref'), kind=t['aeroway'], pts=c) for t, c in W if t.get('aeroway') in ('taxiway', 'taxilane') and len(c) > 1]
    A['apron'] = unary_union([poly(c) for t, c in W if t.get('aeroway') == 'apron' and t.get('surface') != 'ground' and len(c) > 3] + ([] if ap == 'VVTS' else []))
    tx = [LineString(l['pts']).buffer((TW.get(l['ref'], 23) if l['kind'] == 'taxiway' else 20) / 2, 8, cap_style=1 if l['kind'] == 'taxiway' else 2) for l in A['lines'] if not (l['kind'] == 'taxilane' and A['apron'].contains(LineString(l['pts'])))]
    tw = close(unary_union(tx + [A['rwyP']]), 16).difference(A['rwyP']); A['taxi'] = tw; A['shoulder'] = close(tw.buffer(7.5, 4), 8).difference(tw)
    bp = unary_union([poly(c) for t, c in W if t.get('aeroway') in ('terminal', 'hangar') and len(c) > 3]); A['apron'] = close(unary_union([A['apron'], tw, bp]), 15).intersection(A['apron'].buffer(45)).difference(unary_union([tw, bp, A['rwyP']])).buffer(-.05); A['shoulder'] = A['shoulder'].difference(A['apron'])
    A['bld'] = [dict(kind=t.get('aeroway'), name=t.get('name') or '', ref=t.get('ref') or '', lv=t.get('building:levels'), pts=c) for t, c in W if t.get('aeroway') in ('terminal', 'hangar', 'tower')]; A['jet'] = [c for t, c in W if t.get('aeroway') == 'jet_bridge']; A['heli'] = [c for t, c in W if t.get('aeroway') == 'helipad']
    A['hold'] = [p for t, p in N if t.get('aeroway') == 'holding_position']; A['wind'] = [p for t, p in N if t.get('aeroway') == 'windsock']; A['fence'] = [c for t, c in W if t.get('aeroway') == 'aerodrome']
    st = []
    for t, p in N:
        if t.get('aeroway') != 'parking_position': continue
        best = None
        for l in A['lines']:
            for s in (0, 1):
                c = l['pts'][::-1] if s else l['pts']; d = math.dist(c[-1], p)
                if d < 14 and (best is None or d < best[0]):
                    i = len(c) - 2
                    while i > 0 and math.dist(c[i], c[-1]) < 12: i -= 1
                    best = (d, math.degrees(math.atan2(c[-1][0] - c[i][0], c[-1][1] - c[i][1])) % 360)
        st.append(dict(ref=t.get('ref') or '', p=p, hdg=best and best[1]))
    A['stand'] = st; return A
def smooth(c, n=2):
    c = [tuple(p) for p in c]
    for _ in range(n):
        if len(c) < 3: return c
        o = [c[0]]
        for a, b in zip(c, c[1:]):
            d = math.dist(a, b); k = min(.25, 9 / max(d, .01)); o += [(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k), (b[0] - (b[0] - a[0]) * k, b[1] - (b[1] - a[1]) * k)]
        c = o + [c[-1]]
    return c
HD = {'9': 160, '10': 160, '11': 160, '12': 160, '13': 160, '14': 160, '15': 160, '16': 160, '29': 275, '30': 275, '31': 275, '32': 275, '33': 95, '34': 95, '35': 95, '36': 95}
def frame(p, q): u = np.array([q[0] - p[0], q[1] - p[1]]); u = u / np.hypot(*u); return u, np.array([-u[1], u[0]])   # n = trái
def strip(p, q, w): u, n = frame(p, q); p, q = np.array(p), np.array(q); return [tuple(p + n * w / 2), tuple(q + n * w / 2), tuple(q - n * w / 2), tuple(p - n * w / 2)]
def dashes(l, w, on, off, a=0, b=None):
    o = []; s = a; b = l.length if b is None else b
    while s < b - .2: p, q = l.interpolate(s), l.interpolate(min(s + on, b)); o.append(strip(p.coords[0], q.coords[0], w)); s += on + off
    return o
def deco(ap, A):
    MK, TX, LT, SG = [], [], [], []; Y, W, R, K = 'Y', 'W', 'R', 'K'; add = lambda c, P: MK.append((c, [tuple(map(float, v)) for v in P])); lt = lambda t, p, h=.3, d=None: LT.append((t, float(p[0]), float(p[1]), h, d))
    for r in A['rwy']:
        P, Q = np.array(r['p']), np.array(r['q']); L = r['len']; u, n = frame(P, Q); at = lambda s, v: P + u * s + n * v; bar = lambda c, s0, s1, v, w: add(c, [at(s0, v - w / 2), at(s1, v - w / 2), at(s1, v + w / 2), at(s0, v + w / 2)]); d0 = r['disp']
        for v in (-22.05, 22.05): bar(W, 0, L, v, .9)
        s = d0 + 60
        while s < L - 80: bar(W, s, s + 30, 0, .9 if ap == 'VVTS' else .45); s += 50
        for name, o, sg in ((r['a'], d0, 1), (r['b'], L, -1)):
            f = lambda s: o + sg * s
            for i in range(6):
                for k in (-1, 1): bar(W, f(6), f(36), k * (2.7 + i * 3.6), 1.8)
            hd = math.degrees(math.atan2(u[0] * sg, u[1] * sg)) % 360; TX.append((name[:2], *at(f(54), 0), hd, 15, W)); 
            if len(name) > 2: TX.append((name[2], *at(f(76) if False else f(74), 0), hd, 13, W))
            for k in (-1, 1):
                bar(W, f(400), f(460), k * 14, 10)
                for z in (150, 300, 600, 750, 900): bar(W, f(z), f(z + 22.5), k * 10.5, 3)
        if d0:
            bar(W, d0 - 1.8, d0, 0, 45); s = 40
            while s < d0 - 60: bar(W, s, s + 26, 0, .9); add(W, [at(s + 26, -2.4), at(s + 36, 0), at(s + 26, 2.4), at(s + 28, 0)]); s += 70
        # Đèn đường băng
        dirs = lambda sg: math.degrees(math.atan2(u[0] * sg, u[1] * sg)) % 360
        for s in np.arange(0, L + 1, 60):
            for v in (-24, 24): lt('edge', at(s, v), .35, (dirs(1), 'Y' if s > L - 600 else 'R' if s < d0 - 1 else 'W', 'Y' if s - d0 < 600 and s >= d0 - 1 else 'W'))
        if ap == 'VVTS':
            for s in np.arange(d0 + 7.5, L, 15):
                col = lambda rem, i: 'W' if rem > 900 else 'R' if rem <= 300 or i % 2 else 'W'; lt('rcl', at(s, .6), .02, (dirs(1), col(L - s, int(s / 15)), col(s - d0, int(s / 15))))
        for o, sg, als in ((d0, 1, 420 if ap == 'VVTS' else 900), (L, -1, 750 if r['b'] == '25R' else 900 if ap == 'VVTS' else 420)):
            hd = dirs(sg); f = lambda s: o + sg * s; full = als >= 750
            for v in np.arange(-22.5, 22.6, 2.5 if full else 3.5): lt('thr', at(f(-.8), v), .3, hd); 
            for v in np.arange(-21, 21.1, 6): lt('end', at((0 if sg > 0 else L) - sg * 1.2, v), .3, hd)
            for k in (-1, 1): 
                for i in range(5): lt('thr', at(f(-.8), k * (25 + i * 2.5)), .3, hd)
            if full and ap == 'VVTS':
                for s in np.arange(60, 900, 60):
                    for k in (-1, 1): 
                        for i in range(3): lt('tdz', at(f(s), k * (9 + i * 1.5)), .02, hd)
            onr = d0 if sg > 0 else 0
            for s in np.arange(30 if full else 60, als + 1, 30 if full else 60):
                h = .3 if s < onr else min(1 + max(0, s - 60 - onr) * .004, 4)
                for v in ((-2, -1, 0, 1, 2) if full else (-1.5, 0, 1.5)): lt('als', at(f(-s), v), h, hd)
                if abs(s - 300) < 1 or (full and abs(s - 150) < 1 and als >= 900 and ap == 'VVTS'):
                    for k in (-1, 1):
                        for i in range(8 if s > 200 else 4): lt('als', at(f(-s), k * (4.5 + i * 1.5)), h, hd)
                if full and s >= 300: lt('flash', at(f(-s), 0), h + .2, (hd, float(s / als)))
                if r['b'] == '25L' and sg < 0 and s <= 270:
                    for k in (-1, 1):
                        for i in range(3): lt('alsr', at(f(-s), k * (9 + i * 1.5)), h, hd)
            for i in range(4): lt('papi', at(f(400 - 18), (1 if sg > 0 else -1) * (22.5 + 15 + (3 - i) * 9)), .7, (hd, i))
    rwl = unary_union([LineString([r['p'], r['q']]) for r in A['rwy']]); rwz = rwl.buffer(24, cap_style=2); lines = [dict(l, pts=smooth(l['pts'])) for l in A['lines']]; A['slines'] = lines; seen = []
    for l in lines:
        g = LineString(l['pts']).difference(rwl.buffer(1.2))
        for q in (g.geoms if hasattr(g, 'geoms') else [g]):
            if q.length < 1: continue
            for wd, c in ((.42, K), (.17, Y)):
                b = q.buffer(wd / 2, cap_style=2, join_style=1, resolution=2)
                for z in (b.geoms if hasattr(b, 'geoms') else [b]):
                    MK.append((c, [z.exterior.coords[:-1], [i.coords[:-1] for i in z.interiors]]))
            if ap == 'VVTS' and l['kind'] == 'taxiway' and (l['ref'] or '')[:1] not in ('Y',):
                for s in np.arange(4, q.length, 15): p = q.interpolate(s).coords[0]; e = q.interpolate(min(s + 1, q.length)).coords[0]; b0 = q.interpolate(max(0, s - 1)).coords[0]; lt('tcl', p, .02, math.degrees(math.atan2(e[0] - b0[0], e[1] - b0[1])) % 360)
    out = unary_union([A['taxi'], A['apron'], rwz]).buffer(.5).buffer(-.5)
    for p in (A['taxi'].geoms if hasattr(A['taxi'], 'geoms') else [A['taxi']]):
        for ring in [p.exterior, *p.interiors]:
            for off in (.35, .75):
                g = LineString(ring.coords).buffer(off + .075, resolution=3).difference(LineString(ring.coords).buffer(off - .075, resolution=3)).intersection(p).difference(rwz.buffer(4)).difference(A['apron'].buffer(6))
                for z in (g.geoms if hasattr(g, 'geoms') else [g]):
                    if z.geom_type == 'Polygon' and z.area > .3: MK.append((Y, [z.exterior.coords[:-1], [i.coords[:-1] for i in z.interiors]]))
    for p in (out.geoms if hasattr(out, 'geoms') else [out]):
        for ring in [p.exterior, *p.interiors]:
            l = LineString(ring.coords)
            for s in np.arange(6, l.length, 40):
                q = l.interpolate(s)
                if rwz.distance(q) > 5 and A['apron'].distance(q) > 5: a = l.interpolate(max(0, s - .5)); b = l.interpolate(min(l.length, s + .5)); nx, ny = b.y - a.y, a.x - b.x; m = math.hypot(nx, ny) or 1; o = 1.6; c = Point(q.x + nx / m * o, q.y + ny / m * o); c = c if not out.contains(c) else Point(q.x - nx / m * o, q.y - ny / m * o); lt('tedge', (c.x, c.y), .35)
    # Vạch chờ
    A['holds'] = []
    pts = list(A['hold'])
    if ap == 'VVDL':
        for l in lines:
            g = LineString(l['pts']); x = g.intersection(rwl.buffer(82, cap_style=2).exterior if hasattr(rwl.buffer(82, cap_style=2), 'exterior') else rwl.buffer(82).boundary)
            for q in (x.geoms if hasattr(x, 'geoms') else [x]):
                if not q.is_empty and q.geom_type == 'Point': pts.append((q.x, q.y))
    for h in pts:
        b = min(lines, key=lambda l: LineString(l['pts']).distance(Point(h)) + (0 if l['ref'] else .5)); g = LineString(b['pts']); s = g.project(Point(h)); c = g.interpolate(s); e = g.interpolate(min(s + 2, g.length)); f = g.interpolate(max(0, s - 2)); u = np.array([e.x - f.x, e.y - f.y]); u /= np.hypot(*u) or 1; c = np.array([c.x, c.y]); rr = min(A['rwy'], key=lambda r: LineString([r['p'], r['q']]).distance(Point(c))); L = LineString([rr['p'], rr['q']]); d = L.distance(Point(c)); t = L.interpolate(L.project(Point(c))); 
        if np.dot(u, [t.x - c[0], t.y - c[1]]) < 0: u = -u
        n = np.array([-u[1], u[0]]); w = 40
        cross = LineString([tuple(c - n * w), tuple(c + n * w)]).intersection(A['taxi'].buffer(-.9))
        if hasattr(cross, 'geoms'): cross = min(cross.geoms, key=lambda q: q.distance(Point(c)))
        if cross.is_empty or cross.length < 6: continue
        a0, a1 = [float(np.dot(np.array(v) - c, n)) for v in (cross.coords[0], cross.coords[-1])]; a0, a1 = min(a0, a1), max(a0, a1); rh = 55 < d < 140; name = f"{rr['a']}-{rr['b']}"; bq = lambda k, s0, s1, v0, v1: add(k, [c + u * s0 + n * v0, c + u * s1 + n * v0, c + u * s1 + n * v1, c + u * s0 + n * v1])
        A['holds'].append(dict(p=c.tolist(), u=u.tolist(), n=n.tolist(), a0=a0, a1=a1, rwy=name if rh else None, twy=b['ref'] or '', d=float(d)))
        if rh:
            bq(K, -1.35, 1.35, a0, a1)
            for k in (-1.05, -.45): bq(Y, k - .15, k + .15, a0, a1)
            for k in (.45, 1.05):
                v = a0
                while v < a1: bq(Y, k - .15, k + .15, v, min(v + .9, a1)); v += 1.8
            for side in (1, -1): bq(R, -8.2, -4.0, side * 5.5 - 4.6, side * 5.5 + 4.6); TX.append((name, *(c + u * -6.1 + n * side * 5.5), math.degrees(math.atan2(u[0], u[1])) % 360, 3.2, W))
            for v in np.arange(a0, a1 + .1, 3): lt('stop', c + u * -.3 + n * v, .02, math.degrees(math.atan2(-u[0], -u[1])) % 360)
            for v in (a0 - 3, a1 + 3): lt('wig', c + n * v, .9, math.degrees(math.atan2(-u[0], -u[1])) % 360)
        else:
            v = a0
            while v < a1: bq(Y, -.15, .15, v, min(v + .9, a1)); v += 1.8
            for v in (-1.5, 0, 1.5): lt('ihp', c + n * v, .02, math.degrees(math.atan2(-u[0], -u[1])) % 360)
        for sd, v in (('L', a1 + 9.5), ('R', a0 - 9.5)): SG.append(dict(p=(c + n * v).tolist(), hdg=math.degrees(math.atan2(-u[0], -u[1])) % 360, rwy=name if rh else None, twy=b['ref'] or '', kind='hold'))
    # Bến đỗ
    for t in A['stand']:
        if t['hdg'] is None: t['hdg'] = HD.get(t['ref'])
        if t['hdg'] is None and t['ref'].isdigit(): v = int(t['ref']); t['hdg'] = 94.4 if 17 <= v <= 22 else 340 if 1 <= v <= 8 else 5 if 23 <= v <= 25 or 37 <= v <= 40 or 47 <= v <= 49 else 185 if 26 <= v <= 28 or 41 <= v <= 46 or 50 <= v <= 54 else 160 if 84 <= v <= 86 else None
        elif t['ref'] in ('17', '18', '19', '20', '21', '22'): t['hdg'] = 94.4
        if t['hdg'] is None: t['hdg'] = 160.0 if t['ref'].endswith('M') else 5.0
        a = math.radians(t['hdg']); u = np.array([math.sin(a), math.cos(a)]); n = np.array([-u[1], u[0]]); p = np.array(t['p']); bq = lambda k, s0, s1, v0, v1: add(k, [p + u * s0 + n * v0, p + u * s1 + n * v0, p + u * s1 + n * v1, p + u * s0 + n * v1])
        if not any(LineString(l['pts']).distance(Point(p - u * 12)) < 1.5 for l in lines): bq(K, -46, 1, -.21, .21); bq(Y, -46, 1, -.085, .085)
        bq(Y, -.15, .15, -2.5, 2.5); 
        for sv in (-1, 1): bq(R, -40, 7, sv * 19.2 - .1, sv * 19.2 + .1)
        bq(R, 6.8, 7, -19.2, 19.2); bq(K, -9.4, -5.2, 2.2, 6.4); TX.append((t['ref'], *(p - u * 7.3 + n * 4.3), t['hdg'], 2.8, Y))
    for b in A['bld']:
        if b['kind'] != 'terminal' or len(b['pts']) < 4: continue
        for off, w, dash in ((9, .2, 0), (12.5, .15, 1), (16, .2, 0)):
            g = Polygon(b['pts']).buffer(off, join_style=2).exterior.intersection(A['apron'].buffer(-1))
            for q in (g.geoms if hasattr(g, 'geoms') else [g]):
                if q.is_empty or q.length < 15: continue
                if dash: [add(W, z) for z in dashes(q, w, 3, 4)]
                else: z = q.buffer(w / 2, cap_style=2, join_style=2); [MK.append((W, [y.exterior.coords[:-1], [i.coords[:-1] for i in y.interiors]])) for y in (z.geoms if hasattr(z, 'geoms') else [z])]
    A['marks'], A['texts'], A['lights'], A['signs'] = MK, TX, LT, SG
def stands_dl(A):
    ll = {2: ('114459.09', '1082204.29'), 3: ('114459.18', '1082206.14'), 4: ('114459.29', '1082207.62'), 5: ('114459.39', '1082209.37'), 6: ('114459.47', '1082210.85'), 7: ('114459.57', '1082212.85')}; pt = {k: xy([dms(v[1])], [dms(v[0])])[0] for k, v in ll.items()}; u, n = frame(A['rwy'][0]['p'], A['rwy'][0]['q']); hd = math.degrees(math.atan2(-n[0], -n[1])) % 360; pt[1] = tuple(np.array(pt[2]) - u * 48); pt[8] = tuple(np.array(pt[7]) + u * 45); pt[9] = tuple(np.array(pt[8]) + u * 45); A['stand'] = [dict(ref=str(k), p=tuple(map(float, v)), hdg=hd) for k, v in sorted(pt.items())]
    ap = unary_union([LineString(l['pts']).buffer(26, cap_style=2) for l in A['lines'] if any(LineString(l['pts']).distance(Point(v['p'])) < 30 for v in A['stand'])] + [Point(v['p']).buffer(28) for v in A['stand']]); A['apron'] = unary_union([A['apron'], ap.buffer(30).buffer(-30)]); A['apron'] = A['apron'].difference(unary_union([Polygon(b['pts']) for b in A['bld'] if len(b['pts']) > 3])); A['taxi'] = A['taxi'].difference(A['apron'])
if __name__ == '__main__':
    R = {k: build(k) for k in RW}; stands_dl(R['VVDL']); rnd = lambda v: [round(float(q), 2) for q in v]; J = {}
    for k, A in R.items():
        deco(k, A); o = A['rwy'][0]['p']; loc = lambda p: rnd((p[0] - o[0], p[1] - o[1])); near = [[c, [loc(v) for v in P]] for c, P in A['marks'] if not (isinstance(P[0], (list, tuple)) and len(P) == 2 and isinstance(P[1], list) and hasattr(P[0], '__len__') and len(P[0]) > 2)]
        cx = [[c, [loc(v) for v in P[0]], [[loc(v) for v in h] for h in P[1]]] for c, P in A['marks'] if len(P) == 2 and len(P[0]) > 2]
        J[k] = dict(o=list(o), rwy=[dict(a=r['a'], b=r['b'], p=loc(r['p']), q=loc(r['q']), disp=r['disp'], len=r['len']) for r in A['rwy']], marks=near, marksC=cx, lights=[[t, *loc((x, y)), h, d] for t, x, y, h, d in A['lights']], signs=[dict(s, p=loc(s['p'])) for s in A['signs']], stands=[dict(ref=s['ref'], p=loc(s['p']), hdg=round(s['hdg'], 1)) for s in A['stand']], holds=[dict(h, p=loc(h['p'])) for h in A['holds']], bld=[dict(b, pts=[loc(p) for p in b['pts']]) for b in A['bld']], jet=[[loc(p) for p in j] for j in A['jet']], lines=[dict(ref=l['ref'], kind=l['kind'], pts=[loc(p) for p in l['pts']]) for l in A['slines']], wind=[loc(p) for p in A['wind']])
        import collections; print(k, 'taxi', round(A['taxi'].area), 'apron', round(A['apron'].area), 'bến', len(A['stand']), 'chờ', [(h['twy'], h['rwy']) for h in A['holds'] if h['rwy']], 'vạch', len(near), len(cx), 'đèn', collections.Counter(l[0] for l in A['lights']))
    pickle.dump(R, open('data/work/apt.pkl', 'wb')); json.dump(J, open('data/world/apt.json', 'w'), separators=(',', ':')); import os; print(os.path.getsize('data/world/apt.json') // 1024, 'KB')
