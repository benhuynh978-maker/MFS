"""Tải ô độ cao Terrarium z12 cho hành lang TP.HCM - Đà Lạt. Chạy lại thì chỉ tải ô còn thiếu."""
import math, os, sys, urllib.request, concurrent.futures as cf
W, S, E, N, Z = 106.3, 10.45, 108.8, 12.15, 12
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
tx = lambda lon: int((lon + 180) / 360 * 2**Z)
ty = lambda lat: int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * 2**Z)
jobs = [(x, y) for x in range(tx(W), tx(E) + 1) for y in range(ty(N), ty(S) + 1)]
def get(j):
    x, y = j; f = f'{out}/{Z}_{x}_{y}.png'
    if os.path.exists(f) and os.path.getsize(f) > 100: return 0
    for _ in range(3):
        try:
            b = urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png', timeout=20).read()
            open(f + '.tmp', 'wb').write(b); os.replace(f + '.tmp', f); return len(b)
        except Exception as e: err = e
    print('LOI', j, err); return -1
with cf.ThreadPoolExecutor(12) as ex: r = list(ex.map(get, jobs))
print(len(jobs), 'o,', sum(v < 0 for v in r), 'loi,', round(sum(max(v, 0) for v in r) / 1e6, 1), 'MB')
