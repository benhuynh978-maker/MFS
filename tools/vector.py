"""Trích OSM quanh hành lang bay: mặt nước (toàn vùng), đường và lớp phủ, nhà quanh hai sân bay. Ghi data/work/osm.pkl."""
import osmium, pickle, sys, numpy as np, time
from rasterio.warp import transform
sys.path.insert(0, 'tools')
from fetch_imagery import CRS
W, S, E, N = 106.30, 10.42, 108.80, 12.17; NEAR = [(106.40, 10.60, 106.95, 11.02), (108.10, 11.55, 108.65, 12.05)]
t = time.time(); out = dict(water=[], roads=[], land=[], bld=[], coast=[], power=[], place=[], rail=[], wline=[])
near = lambda x, y: any(a <= x <= c and b <= y <= d for a, b, c, d in NEAR); inb = lambda x, y: W <= x <= E and S <= y <= N
RD = {'motorway': 24, 'trunk': 18, 'primary': 14, 'secondary': 11, 'tertiary': 8.5, 'unclassified': 6, 'residential': 5.5, 'motorway_link': 8, 'trunk_link': 8, 'primary_link': 7, 'living_street': 4.5, 'service': 4}
KEEP = ('natural', 'landuse', 'leisure', 'waterway', 'building', 'highway', 'railway', 'power', 'place', 'aeroway')
fp = osmium.FileProcessor('data/raw/osm/vietnam.osm.pbf').with_locations().with_areas().with_filter(osmium.filter.KeyFilter(*KEEP))
for o in fp:
    T = o.tags
    if o.is_node():
        if 'place' in T and inb(o.location.lon, o.location.lat) and T['place'] in ('city', 'town', 'suburb', 'village', 'quarter'): out['place'].append((T.get('name', ''), T['place'], o.location.lon, o.location.lat, T.get('population')))
        if T.get('power') == 'tower' and near(o.location.lon, o.location.lat): out['power'].append((o.location.lon, o.location.lat))
        continue
    if o.is_way():
        try: c = [(n.lon, n.lat) for n in o.nodes]
        except osmium.InvalidLocationError: continue
        if not any(inb(*p) for p in (c[0], c[-1], c[len(c) // 2])): continue
        if T.get('natural') == 'coastline': out['coast'].append(c)
        elif 'highway' in T and T['highway'] in RD:
            big = RD[T['highway']] >= 8.5
            if big or any(near(*p) for p in (c[0], c[-1])) or T['highway'] in ('unclassified', 'residential'): out['roads'].append((T['highway'], T.get('lanes'), T.get('bridge') is not None, T.get('oneway') == 'yes', T.get('name'), c, T.get('lit')))
        elif T.get('railway') in ('rail', 'subway', 'light_rail'): out['rail'].append((T['railway'], T.get('bridge') is not None, c))
        elif T.get('waterway') in ('river', 'canal', 'stream'): out['wline'].append((T['waterway'], T.get('width'), c))
    elif o.is_area():
        k = T.get('natural'); lu = T.get('landuse'); wt = k == 'water' or T.get('waterway') == 'riverbank' or lu in ('reservoir', 'basin') ; b = 'building' in T
        if not (wt or b or lu or T.get('leisure') or k in ('wood', 'scrub', 'grassland', 'wetland', 'sand', 'bare_rock')): continue
        for r in o.outer_rings():
            try: c = [(n.lon, n.lat) for n in r]
            except osmium.InvalidLocationError: continue
            if not c or not any(inb(*p) for p in c[::max(1, len(c) // 6)]): continue
            inn = [[(n.lon, n.lat) for n in q] for q in o.inner_rings(r)] if wt else []
            if wt: out['water'].append((T.get('water') or T.get('waterway') or '', T.get('name'), c, inn))
            elif b:
                if near(*c[0]): out['bld'].append((T.get('building'), T.get('building:levels'), T.get('height'), T.get('name'), c))
            else:
                if near(*c[0]) or lu in ('forest',) or k == 'wood': out['land'].append((lu or T.get('leisure') or k, T.get('name'), c))
def xy(c): x, y = transform('EPSG:4326', CRS, [p[0] for p in c], [p[1] for p in c]); return np.array([x, y], 'f4').T
def conv(c):  # gộp mọi điểm rồi đổi một lần cho nhanh
    n = [len(a) for a in c]; f = [p for a in c for p in a]; q = xy(f) if f else np.zeros((0, 2), 'f4'); r = []; o = 0
    for k in n: r.append(q[o:o + k]); o += k
    return r
res = {}
res['coast'] = conv(out['coast']); r = conv([a[5] for a in out['roads']]); res['roads'] = [(*a[:5], r[i], a[6]) for i, a in enumerate(out['roads'])]; r = conv([a[2] for a in out['rail']]); res['rail'] = [(*a[:2], r[i]) for i, a in enumerate(out['rail'])]
r = conv([a[2] for a in out['wline']]); res['wline'] = [(*a[:2], r[i]) for i, a in enumerate(out['wline'])]; r = conv([a[2] for a in out['water']]); res['water'] = [(*a[:2], r[i], conv(a[3])) for i, a in enumerate(out['water'])]; r = conv([a[2] for a in out['land']]); res['land'] = [(*a[:2], r[i]) for i, a in enumerate(out['land'])]
r = conv([a[4] for a in out['bld']]); res['bld'] = [(*a[:4], r[i]) for i, a in enumerate(out['bld'])]; res['power'] = conv([out['power']])[0] if out['power'] else []; q = conv([[(p[2], p[3]) for p in out['place']]])[0]; res['place'] = [(p[0], p[1], float(q[i][0]), float(q[i][1]), p[4]) for i, p in enumerate(out['place'])]
pickle.dump(res, open('data/work/osm.pkl', 'wb')); print({k: len(v) for k, v in res.items()}, round(time.time() - t), 's')
