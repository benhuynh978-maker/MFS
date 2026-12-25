import pickle, sys, cairo, numpy as np, math
from shapely.geometry import MultiPolygon
sys.path.insert(0, 'tools'); from fetch_imagery import X0, Y1
k, x0, y0, x1, y1, W, out = sys.argv[1], *map(float, sys.argv[2:7]), sys.argv[7]; W = int(W); A = pickle.load(open('data/work/apt.pkl', 'rb'))[k]
ox, oy = A['rwy'][0]['p']; x0 += ox; x1 += ox; y0 += oy; y1 += oy; s = W / (x1 - x0); H = int((y1 - y0) * s); S = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H); c = cairo.Context(S); c.set_source_rgb(.25, .35, .2); c.paint()
M = np.load('data/work/mosaic.npy', mmap_mode='r'); i0, i1, j0, j1 = int((x0 - X0) / 10), int((x1 - X0) / 10), int((Y1 - y1) / 10), int((Y1 - y0) / 10); a = (255 * (np.asarray(M[j0:j1, i0:i1]) / 255.) ** .45).astype('u1'); b = np.zeros((*a.shape[:2], 4), 'u1'); b[..., :3] = a[..., ::-1]; q = cairo.ImageSurface.create_for_data(b, cairo.FORMAT_RGB24, a.shape[1], a.shape[0]); c.save(); c.scale(10 * s, 10 * s); c.set_source_surface(q); c.paint(); c.restore()
P = lambda p: ((p[0] - x0) * s, H - (p[1] - y0) * s)
def fill(g, col):
    for p in (g.geoms if hasattr(g, 'geoms') else [g]):
        if p.is_empty or p.geom_type != 'Polygon': continue
        for r in [p.exterior, *p.interiors]:
            for i, v in enumerate(r.coords): (c.line_to if i else c.move_to)(*P(v))
            c.close_path()
        c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD); c.set_source_rgba(*col); c.fill()
fill(A['apron'], (.6, .6, .6, .55)); fill(A['shoulder'], (.3, .3, .3, .6)); fill(A['taxi'], (.5, .5, .55, .7)); fill(A['rwyP'], (.2, .2, .2, .8))
c.set_font_size(11)
for l in A['lines']:
    for i, v in enumerate(l['pts']): (c.line_to if i else c.move_to)(*P(v))
    c.set_source_rgb(*((1, .9, .1) if l['kind'] == 'taxiway' else (1, .5, 0))); c.set_line_width(1.5); c.stroke()
    if l['ref']: c.move_to(*P(l['pts'][len(l['pts']) // 2])); c.set_source_rgb(0, 1, 1); c.show_text(l['ref'])
for b in A['bld']:
    for i, v in enumerate(b['pts']): (c.line_to if i else c.move_to)(*P(v))
    c.set_source_rgba(.2, .4, 1, .7); c.fill(); c.move_to(*P(b['pts'][0])); c.set_source_rgb(1, 1, 1); c.show_text((b['ref'] or b['kind']))
for j in A['jet']:
    for i, v in enumerate(j): (c.line_to if i else c.move_to)(*P(v))
    c.set_source_rgb(1, 0, 1); c.set_line_width(3); c.stroke()
for t in A['stand']:
    x, y = P(t['p']); c.set_source_rgb(1, 0, 0); c.arc(x, y, 3, 0, 7); c.fill(); c.move_to(x + 3, y); c.show_text(t['ref'])
    if t['hdg'] is not None: a = math.radians(t['hdg']); c.move_to(x, y); c.line_to(x - math.sin(a) * 30 * s, y + math.cos(a) * 30 * s); c.set_line_width(2); c.stroke()
for h in A['hold']: x, y = P(h); c.set_source_rgb(0, 1, 0); c.rectangle(x - 3, y - 3, 6, 6); c.fill()
S.write_to_png(out)
