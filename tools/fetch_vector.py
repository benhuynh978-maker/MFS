"""Tải OSM Việt Nam (Geofabrik) và dấu chân nhà Microsoft cho hai vùng sân bay."""
import urllib.request, sys, csv, io, os, math, concurrent.futures as cf
UA = {'User-Agent': 'flightsim-data-fetch/1.0'}
def get(url, dst):
    if os.path.exists(dst): return dst, 'có sẵn'
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r, open(dst + '.part', 'wb') as f:
        while b := r.read(1 << 20): f.write(b)
    os.replace(dst + '.part', dst); return dst, os.path.getsize(dst)
def qk(lon, lat, z=9):
    n = 2 ** z; x = int((lon + 180) / 360 * n); s = math.sin(math.radians(lat)); y = int((0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n)
    return ''.join(str(((x >> i) & 1) + 2 * ((y >> i) & 1)) for i in range(z - 1, -1, -1))
if __name__ == '__main__':
    jobs = [('https://download.geofabrik.de/asia/vietnam-latest.osm.pbf', 'data/raw/osm/vietnam.osm.pbf')]
    get('https://minedbuildings.z5.web.core.windows.net/global-buildings/dataset-links.csv', 'data/raw/bldg/links.csv')
    want = {qk(lo, la) for lo in (106.45, 106.65, 106.85, 107.0, 108.2, 108.37, 108.55) for la in (10.6, 10.8, 11.0, 11.6, 11.75, 11.95) if (lo < 107.1) == (la < 11.1)}
    for r in csv.DictReader(open('data/raw/bldg/links.csv', encoding='utf8')):
        if r['Location'] == 'Vietnam' and r['QuadKey'] in want: print(r['QuadKey'], r['Size'], r.get('UploadDate')); jobs.append((r['Url'], f"data/raw/bldg/{r['QuadKey']}.csv.gz"))
    with cf.ThreadPoolExecutor(4) as ex:
        for f in cf.as_completed([ex.submit(get, *j) for j in jobs]):
            try: print(*f.result(), flush=True)
            except Exception as e: print('LOI', repr(e)[:200], flush=True)
