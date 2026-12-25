"""Terrarium z12 -> lưới độ cao 40 m (Int16, đề-xi-mét) theo CRS của game. Làm mượt nhiễu nhà cửa ở đồng bằng."""
import sys, glob, os, re, numpy as np, math
from PIL import Image
from scipy import ndimage as nd
from rasterio.warp import transform
sys.path.insert(0, 'tools')
from fetch_imagery import CRS, X0, Y1, W, H
S = 40; NX, NY = W * 10 // S + 1, H * 10 // S + 1
fs = [f for f in glob.glob('data/raw/dem/**/*.png', recursive=True)]; T = {}
for f in fs:
    m = [int(x) for x in re.findall(r'\d+', os.path.relpath(f, 'data/raw/dem'))]; T[(m[-2], m[-1])] = f
xs, ys = [k[0] for k in T], [k[1] for k in T]; x0, y0 = min(xs), min(ys); G = np.zeros(((max(ys) - y0 + 1) * 256, (max(xs) - x0 + 1) * 256), 'f4')
for (x, y), f in T.items(): a = np.asarray(Image.open(f).convert('RGB')).astype('f4'); G[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
out = np.zeros((NY, NX), 'f4'); n = 2 ** 12 * 256
for r in range(0, NY, 256):
    h = min(256, NY - r); X, Y = np.meshgrid(X0 + np.arange(NX) * S, Y1 - (np.arange(h) + r) * S); lo, la = transform(CRS, 'EPSG:4326', X.ravel(), Y.ravel()); lo, la = np.array(lo), np.radians(np.array(la))
    px = (lo + 180) / 360 * n - x0 * 256 - .5; py = (1 - np.log(np.tan(la) + 1 / np.cos(la)) / math.pi) / 2 * n - y0 * 256 - .5; out[r:r + h] = nd.map_coordinates(G, [py, px], order=1, mode='nearest').reshape(h, NX)
out = np.maximum(out, 0); md = nd.median_filter(out, 5); out = np.where(np.abs(out - md) > 22, md, out); sm = nd.gaussian_filter(nd.minimum_filter(nd.gaussian_filter(out, 1), 3), 5); rough = nd.gaussian_filter(np.abs(out - nd.gaussian_filter(out, 12)), 8); k = np.clip((45 - sm) / 20, 0, 1) * np.clip((9 - rough) / 4, 0, 1); out = out * (1 - k) + sm * k
np.save('data/work/height.npy', out); print(NX, NY, out.min(), out.max())
