"""Hoạ tiết mặt đất lặp: R hạt mịn, G mảng cỏ đất, B mảng lớn, A lốm đốm đèn đêm. Và normal sóng nước."""
import numpy as np
from PIL import Image
r = np.random.default_rng(7); N = 1024; f = np.hypot(np.fft.fftfreq(N)[:, None], np.fft.fftfreq(N)[None]) * N
def band(lo, hi, p, s=None): w = np.where((f >= lo) & (f <= hi), np.maximum(f, 1) ** -p, 0); a = np.fft.ifft2(np.fft.fft2(r.standard_normal((N, N))) * w).real; return (a - a.mean()) / a.std()
u = lambda a, k=.18: (np.clip(.5 + a * k, 0, 1) * 255).astype('u1')
g = band(60, 512, .3) * .8 + band(8, 60, 1) * .6; b = band(3, 200, 1.1); c = band(1, 60, 1.5); s = np.clip(band(30, 200, .4) - 1.1, 0, 3) / 2
Image.fromarray(np.dstack([u(g), u(b), u(c), (np.clip(.25 + s, 0, 1) * 255).astype('u1')]), 'RGBA').save('data/world/ground.webp', quality=92, exact=True)
h = band(2, 160, 1.6); gx, gy = np.roll(h, -1, 1) - np.roll(h, 1, 1), np.roll(h, -1, 0) - np.roll(h, 1, 0); q = np.dstack([gx / gx.std(), gy / gy.std(), np.zeros((N, N))]); Image.fromarray(np.dstack([u(q[..., 0], .16), u(q[..., 1], .16), np.full((N, N), 128, 'u1')])).save('data/world/wave.webp', quality=92)
