"""Tìm và cắt cảnh Sentinel-2 lấp khe giữa hai quỹ đạo ở phía đông Sài Gòn."""
import json, urllib.request, sys
sys.path.insert(0, 'tools')
from fetch_imagery import scene
if __name__ == '__main__':
    out = {}; lats = () if "--cut" in sys.argv else (10.55, 10.85)
    for lat in lats:
        q = dict(collections=['sentinel-2-l2a'], intersects=dict(type='Point', coordinates=[106.90, lat]), datetime='2022-11-01T00:00:00Z/2026-04-30T00:00:00Z', limit=100, query={'eo:cloud_cover': {'lt': 6}})
        r = urllib.request.Request('https://earth-search.aws.element84.com/v1/search', json.dumps(q).encode(), {'Content-Type': 'application/json', 'User-Agent': 'flightsim-data-fetch/1.0'})
        for f in json.load(urllib.request.urlopen(r, timeout=60))['features']:
            p = f['properties']; g = p.get('grid:code', '')
            if p['datetime'][5:7] in ('11', '12', '01', '02', '03'): out.setdefault(g, {})[f['id']] = (round(p['eo:cloud_cover'], 2), p.get('s2:nodata_pixel_percentage'), p['datetime'][:10], f['assets']['visual']['href'])
    for g, v in out.items():
        for k, s in sorted(v.items(), key=lambda a: a[1][0])[:6]: print(g, k, *s)
    if '--cut' in sys.argv:
        import concurrent.futures as cf
        B = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/48/P/%s/2024/1/S2B_48P%s_20240127_0_L2A/TCI.tif'
        with cf.ProcessPoolExecutor(2) as ex: print(list(ex.map(scene, [('48PXS_2', B % ('XS', 'XS')), ('48PXT_2', B % ('XT', 'XT'))])))
