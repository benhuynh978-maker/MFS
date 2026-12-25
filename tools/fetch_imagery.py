"""Cắt ảnh Sentinel-2 (TCI, 10 m) từ COG công khai về lưới Mercator ngang của game. Mỗi cảnh một tiến trình, chạy lại thì bỏ qua cảnh đã xong."""
import sys, os, json, time, concurrent.futures as cf
import numpy as np
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_HTTP_MULTIRANGE='YES', GDAL_HTTP_MERGE_CONSECUTIVE_RANGES='YES', VSI_CACHE='TRUE', GDAL_CACHEMAX='96', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='2', AWS_NO_SIGN_REQUEST='YES')
import rasterio
from rasterio.vrt import WarpedVRT
from rasterio.transform import from_origin
from rasterio.enums import Resampling
from rasterio.windows import Window
from rasterio.warp import transform_bounds
CRS = '+proj=tmerc +lat_0=11.3 +lon_0=107.5 +k=1 +x_0=0 +y_0=0 +ellps=WGS84 +units=m +no_defs'
RES, TILE = 10, 5120
X0, X1, Y0, Y1 = -25 * TILE, 28 * TILE, -17 * TILE, 18 * TILE       # m, bội số của ô 5120 m
W, H = (X1 - X0) // RES, (Y1 - Y0) // RES
OUT = 'data/work'
def scene(a):
    key, url = a; dst = f'{OUT}/{key}.tif'
    if os.path.exists(dst): return key, 'có sẵn'
    t = time.time(); tmp = dst + '.part.tif'
    with rasterio.open(url) as src:
        b = transform_bounds(src.crs, CRS, *src.bounds)
        c0, c1 = max(0, int((b[0] - X0) // RES // 512 * 512)), min(W, int(-(-(b[2] - X0) // RES // 512) * 512))
        r0, r1 = max(0, int((Y1 - b[3]) // RES // 512 * 512)), min(H, int(-(-(Y1 - b[1]) // RES // 512) * 512))
        if c1 <= c0 or r1 <= r0: return key, 'ngoài vùng'
        tr = from_origin(X0 + c0 * RES, Y1 - r0 * RES, RES, RES); w, h = c1 - c0, r1 - r0
        with WarpedVRT(src, crs=CRS, transform=tr, width=w, height=h, resampling=Resampling.cubic, src_nodata=0, nodata=0) as v, rasterio.open(tmp, 'w', driver='GTiff', width=w, height=h, count=3, dtype='uint8', crs=CRS, transform=tr, nodata=0, tiled=True, blockxsize=512, blockysize=512, compress='zstd', zstd_level=3, BIGTIFF='YES') as o:
            for r in range(0, h, 1024):
                for c in range(0, w, 2048):
                    win = Window(c, r, min(2048, w - c), min(1024, h - r)); o.write(v.read(window=win), window=win)
    os.replace(tmp, dst); return key, f'{w}x{h} {time.time() - t:.0f}s'
if __name__ == '__main__':
    cand = json.load(open('data/raw/s2_candidates.json')); jobs = []
    for k, v in cand.items():
        for n, s in enumerate(v[:2 if k in ('MGRS-48PXS', 'MGRS-48PXT') else 1]): jobs.append((f'{k[5:]}_{n}', s[4]))
    with cf.ProcessPoolExecutor(4) as ex:
        fs = [ex.submit(scene, j) for j in jobs]
        for f in cf.as_completed(fs):
            try: print(*f.result(), flush=True)
            except Exception as e: print('LOI', repr(e)[:300], flush=True)
