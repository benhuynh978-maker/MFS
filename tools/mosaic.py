"""Ghép 16 cảnh Sentinel-2 thành một nền liền: cân màu theo vùng chồng, trộn mềm ở mép, tránh mây.
Bước 1 tính trên lưới 160 m, bước 2 ghi data/work/mosaic.tif 10 m. TCI tuyến tính theo phản xạ (255 = 0.3558)."""
import sys, glob, os, numpy as np, rasterio, time
from rasterio.windows import Window
from rasterio.transform import from_origin
from scipy import ndimage as nd
sys.path.insert(0, 'tools')
from fetch_imagery import CRS, RES, X0, Y1, W, H
K = 16; LW, LH = W // K, H // K
PRI = {'48PXT_1': 1.0, '48PXS_1': 1.0, '48PXT_0': .02, '48PXS_0': .02}
def low():
    ks, A, V = [], [], []
    for p in sorted(glob.glob('data/work/4*.tif')):
        if 'part' in p: continue
        with rasterio.open(p) as s:
            a = s.read(out_shape=(3, s.height // K, s.width // K), resampling=rasterio.enums.Resampling.average).astype('f4'); c, r = round((s.transform.c - X0) / RES / K), round((Y1 - s.transform.f) / RES / K)
        g = np.zeros((3, LH, LW), 'f4'); g[:, r:r + a.shape[1], c:c + a.shape[2]] = a; ks.append(os.path.basename(p)[:-4]); A.append(g); V.append(g.min(0) > 3)
    return ks, np.array(A), np.array(V)
def main():
    t = time.time(); ks, A, V = low(); n = len(ks); print(ks)
    wt = np.zeros((n, LH, LW), 'f4')
    for i, k in enumerate(ks):
        # cả khung ngoài không tính là mép cảnh
        v = np.pad(nd.binary_erosion(nd.binary_closing(np.pad(V[i], 8, mode='edge'), iterations=2), iterations=2), 0)[8:-8, 8:-8]
        d = nd.distance_transform_edt(np.pad(v, 200, mode='edge'))[200:-200, 200:-200]; lum = A[i].mean(0); cloud = nd.binary_dilation((A[i].min(0) > 150) & (lum > 165), iterations=6)
        wt[i] = np.clip(d / 40, 0, 1) ** 1.5 * PRI.get(k, .5) * np.where(cloud, .01, 1); V[i] = v & ~cloud
    # Cân màu: hệ số nhân và cộng cho từng cảnh, từng kênh
    G = np.ones((n, 3)); O = np.zeros((n, 3))
    for c in range(3):
        rows, rhs = [], []
        for i in range(n):
            for j in range(i + 1, n):
                m = V[i] & V[j] & (A[i].mean(0) < 140) & (A[j].mean(0) < 140) & (A[i][2] < A[i][1] * 1.05)
                if m.sum() < 60: continue
                a, b = A[i][c][m], A[j][c][m]; w = min(1, (m.sum() / 2000) ** .5)
                for q in (10, 30, 50, 70, 90):
                    r = np.zeros(2 * n); r[i] = np.percentile(a, q); r[n + i] = 20; r[j] = -np.percentile(b, q); r[n + j] = -20; rows.append(r * w); rhs.append(0)
        for i in range(n):
            r = np.zeros(2 * n); r[i] = 40; rows.append(r); rhs.append(40); r = np.zeros(2 * n); r[n + i] = 90; rows.append(r); rhs.append(0)
        x = np.linalg.lstsq(np.array(rows), np.array(rhs), rcond=None)[0]; f = 1 / np.average(x[:n], weights=V.sum((1, 2))); G[:, c] = x[:n] * f; O[:, c] = x[n:] * 20 * f
    for i, k in enumerate(ks): print(k, G[i].round(2), O[i].round(1), 'phủ', round(float((wt[i] > 0).mean()), 3))
    s = wt.sum(0); print('ô không có ảnh', int((s <= 0).sum())); lo = sum(wt[i] * (A[i] * G[i][:, None, None] + O[i][:, None, None]) for i in range(n)) / np.maximum(s, 1e-6)
    from PIL import Image; Image.fromarray((255 * np.clip(lo / 160, 0, 1) ** (1 / 2.2)).astype('u1').transpose(1, 2, 0)).save('data/work/mosaic_low.png'); np.save('data/work/wt.npy', wt)
    if '--full' not in sys.argv: return
    np.lib.format.open_memmap('data/work/mosaic.npy', mode='w+', dtype='u1', shape=(H, W, 3)).flush(); np.savez('data/work/cal.npz', G=G, O=O, ks=ks)
    import concurrent.futures as cf
    with cf.ProcessPoolExecutor(5) as ex: list(ex.map(strip, range(0, H, 1024)))
    print('xong', round(time.time() - t), 's')
def strip(r):
    z = np.load('data/work/cal.npz'); G, O, ks = z['G'], z['O'], list(z['ks']); wt = np.load('data/work/wt.npy', mmap_mode='r'); out = np.load('data/work/mosaic.npy', mmap_mode='r+'); B = 1024
    for c in range(0, W, B):
        h, w = min(B, H - r), min(B, W - c); acc = np.zeros((3, h, w), 'f4'); sw = np.zeros((h, w), 'f4'); r0, c0 = max(0, r // K - 2), max(0, c // K - 2)
        for i, k in enumerate(ks):
            p = np.asarray(wt[i, r0:(r + h) // K + 2, c0:(c + w) // K + 2])
            if p.max() <= 0: continue
            with rasterio.open(f'data/work/{k}.tif') as s_: a = s_.read(window=Window(c - round((s_.transform.c - X0) / RES), r - round((Y1 - s_.transform.f) / RES), w, h), boundless=True, fill_value=0).astype('f4')
            ys = (np.arange(h) + r + .5) / K - .5 - r0; xs = (np.arange(w) + c + .5) / K - .5 - c0; q = nd.map_coordinates(p, np.meshgrid(ys, xs, indexing='ij'), order=1, mode='nearest') * (a.max(0) > 0)
            acc += q * (a * G[i][:, None, None].astype('f4') + O[i][:, None, None].astype('f4')); sw += q
        out[r:r + h, c:c + w] = np.clip(acc / np.maximum(sw, 1e-6) + .5, 1, 255).astype('u1').transpose(1, 2, 0)
if __name__ == '__main__': main()
