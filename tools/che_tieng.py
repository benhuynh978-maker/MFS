# Tiếng tự chế cho Hạc 220: ghi vào assets/sfx (có trong git, bản web dùng được). Chạy: .venv/Scripts/python -X utf8 tools/che_tieng.py
# Cách làm: vật cứng va nhau = nhiều dao động riêng tắt dần cộng một nhát nhiễu ngắn; dòng khí, bánh lăn = nhiễu tạo dạng theo phổ đã đo ở mẫu; máy quay = vạch theo vòng quay.
import os, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); O = R + '/assets/sfx'; SR = 48000; g = np.random.default_rng(220)
from am_thanh import lufs, ghi
N = lambda s: int(s * SR)
def nz(s): return g.standard_normal(N(s))
def bp(x, a, b, n=2, vong=0): # vong: lọc cho vòng lặp khít
    s = butter(n, [a, b], 'band', fs=SR, output='sos'); return sosfiltfilt(s, np.tile(x, 3))[len(x):2 * len(x)] if vong else sosfilt(s, x)
def modes(s, F, t0=0): # F: (tần số, độ to, thời gian tắt)
    t = np.arange(N(s)) / SR - t0; y = np.zeros(len(t)); on = t >= 0
    for f, a, d in F: y[on] += a * np.exp(-t[on] / d) * np.sin(2 * np.pi * f * t[on] + g.random() * .6)
    return y
def burst(s, a, b, d, t0=0, up=.0008):
    t = np.arange(N(s)) / SR - t0; e = np.where(t >= 0, np.exp(-np.maximum(t, 0) / d) * np.minimum(1, np.maximum(t, 0) / up), 0); return bp(nz(s), a, b) * e
def pho(s, P, seed=0): # nhiễu vòng khít theo bao phổ P: (Hz, dB mỗi quãng tám)
    r = np.random.default_rng(seed); n = N(s); f = np.fft.rfftfreq(n, 1 / SR); f[0] = 1; d = np.interp(np.log2(f), np.log2([p[0] for p in P]), [p[1] for p in P]) - 10 * np.log10(f); X = 10 ** (d / 20) * r.rayleigh(1, len(f)) * np.exp(2j * np.pi * r.random(len(f))); X[0] = 0; return np.fft.irfft(X, n)
D = {}
def S(k, x, L, y, lap=0):
    x = np.asarray(x, float); x = x[:, None] if x.ndim == 1 else x
    if not lap: m = N(.02); x = x.copy(); x[-m:] *= np.linspace(1, 0, m)[:, None]
    x = x * 10 ** ((L - lufs(x)) / 20); p = abs(x).max(); x *= min(1, .97 / p); ghi(f'{O}/{k}.ogg', x); D[k] = dict(s=round(len(x) / SR, 3), lap=lap, L=round(float(lufs(x)), 1), nguon='tự chế: ' + y); print(f'{k:8} {len(x) / SR:5.2f}s {D[k]["L"]:6.1f} đỉnh {min(p, .97):.2f}  {y}')
if __name__ == '__main__':
    os.makedirs(O, exist_ok=True)
    # Càng: cửa khoang bật mở, ba nhát khoá. Tấm vỏ lớn kêu trầm 45-180 Hz, chốt thép kêu 400-1700 Hz, tắt nhanh vì gắn chặt vào thân
    S('g_cua', modes(.8, [(47, 1, .11), (71, .8, .09), (118, .5, .06), (196, .25, .04), (410, .08, .025)]) + 1.1 * burst(.8, 60, 500, .05) + 1.0 * burst(.8, 200, 900, .035, .004) + .4 * burst(.8, 700, 3500, .02, .012) + .5 * burst(.8, 50, 300, .07, .13), -18, 'cửa càng')
    S('g_khoa', modes(.9, [(39, 1, .13), (62, .9, .11), (97, .6, .08), (163, .35, .05), (433, .16, .05), (871, .09, .035), (1640, .05, .02)]) + 1.3 * burst(.9, 45, 420, .055) + 1.6 * burst(.9, 200, 1100, .03, .001) + .9 * burst(.9, 900, 6000, .016, .002) + .5 * burst(.9, 80, 900, .03, .085), -16, 'khoá càng')
    n = 8; t = np.arange(N(n)) / SR; hy = sum(a * np.sin(2 * np.pi * round(f * n) / n * t + p) for f, a, p in [(300, .5, 0), (600, .28, 1), (900, .2, 2), (1200, .08, .5), (2400, .04, 1)]) # bơm EDP 9 pít-tông, dòng dầu làm tiếng rên hơi run
    a = pho(n, [(30, 6), (63, 10), (125, 9), (250, 5), (500, 1), (1000, -4), (2000, -10), (8000, -26), (20000, -50)], 3); S('g_chay', hy * (1 + .12 * np.sin(2 * np.pi * 5 * t)) * .22 + a / a.std(), -23, 'dầu ép càng và gió vào hốc', 1)
    # Rung khi kéo tấm cản, thả càng: phổ theo mẫu phx (phần gió 63-250 Hz), biên độ run ngẫu nhiên 6-14 Hz
    m = np.fft.irfft(np.where((np.fft.rfftfreq(N(8), 1 / SR) > 5) & (np.fft.rfftfreq(N(8), 1 / SR) < 15), np.exp(2j * np.pi * g.random(N(8) // 2 + 1)), 0), N(8)); m /= m.std(); S('rung', pho(8, [(20, 8), (40, 12), (63, 13), (125, 9), (250, 2), (500, -5), (1000, -10), (4000, -22), (20000, -50)], 5) * np.maximum(.25, 1 + .38 * m), -23, 'gió đập vào tấm cản, càng', 1)
    # Mưa: mỗi giọt là một cú gõ rất ngắn lên kính dày, cỡ giọt phân bố theo luật mũ, cộng nền rào rào của vô số giọt nhỏ
    n = 9; L = N(n); x = np.zeros((L, 2))
    for _ in range(int(n * 330)):
        z = min(1, g.exponential(.22)); f = 5200 * (1 - .62 * z) * g.uniform(.75, 1.3); k = N(.012); q = np.arange(k) / SR; h = z ** 1.6 * (np.exp(-q / (.0009 + .0022 * z)) * np.sin(2 * np.pi * f * q) + .5 * g.standard_normal(k) * np.exp(-q / .0005) + .6 * z * np.exp(-q / .004) * np.sin(2 * np.pi * 480 * q)); p = g.random(); i = (g.integers(L) + np.arange(k)) % L; x[i, 0] += h * np.sqrt(1 - p); x[i, 1] += h * np.sqrt(p)
    b = np.stack([pho(n, [(100, -16), (300, -7), (800, -2), (2000, 3), (4000, 5), (8000, 2), (16000, -8), (20000, -20)], s) for s in (7, 8)], 1); S('mua', x / x.std() * .55 + b / b.std() * .8, -23, 'mưa trên kính', 1)
    # Gạt mưa: mô tơ điện 24 vạch, lưỡi cao su rê trên kính rồi "cụp" ở cuối hành trình
    n = .5; t = np.arange(N(n)) / SR; v = np.sin(np.pi * t / n) ** .7; ph = 2 * np.pi * np.cumsum(120 + 170 * v) / SR; S('gat', .05 * v * (np.sin(ph) + .5 * np.sin(2 * ph) + .3 * np.sin(5 * ph)) + v * bp(nz(n), 700, 3800) * .16 * (1 + .5 * np.sin(2 * np.pi * 46 * t)) + modes(n, [(92, .5, .03), (240, .3, .02), (780, .1, .012)], n - .07) + .25 * burst(n, 300, 2500, .012, n - .07), -22, 'một lượt gạt mưa')
    # Cần và núm. Phổ, độ dài đặt theo ba tiếng nút đo ở mẫu Corfu (tắt trong 10-20 ms, nhiều tiếng cao), vật nặng hơn thì trầm và dài hơn
    S('can', modes(.3, [(88, 1, .035), (173, .7, .026), (420, .28, .009), (1130, .12, .005), (2700, .1, .005)], .004) + 1.3 * burst(.3, 180, 1500, .012, .003) + 2.2 * burst(.3, 900, 9000, .006, .003) + .5 * modes(.3, [(130, 1, .025), (610, .4, .012), (2100, .2, .006)], .095) + 1.4 * burst(.3, 900, 9000, .005, .095), -20, 'cần càng, phanh đỗ')
    S('nac', modes(.25, [(140, .8, .022), (330, .6, .014), (900, .25, .006), (2300, .15, .004)], .003) + 1.0 * burst(.25, 250, 1500, .008, .002) + 1.8 * burst(.25, 900, 10000, .004, .002) + .55 * modes(.25, [(180, .8, .018), (1250, .4, .008), (3100, .2, .004)], .07) + 1.2 * burst(.25, 1200, 11000, .0035, .07), -22, 'cần cánh tà, phanh gió vào khấc')
    for i in range(3): r = g.uniform(.93, 1.08); S(f'num{i}', modes(.05, [(180 * r, .10, .006), (1900 * r, .16, .003), (4300 * r, .5, .002), (7600 * r, .5, .0015)], .001) + 1.6 * burst(.05, 2800, 14000, .0016, .001, .0002), -30, 'núm xoay một khấc'); S(f'tg{i}', modes(.12, [(150 * r, .22, .010), (980 * r, .16, .006), (2350 * r, .35, .004), (5200 * r, .5, .003)], .002) + 2.0 * burst(.12, 1800, 13000, .0026, .002, .0002) + .9 * burst(.12, 1000, 9000, .002, .028, .0002), -25, 'công tắc gạt')
    S('khe', modes(.4, [(34, 1, .05), (58, .8, .045), (110, .3, .025), (240, .1, .02)], .004) + .5 * burst(.4, 40, 300, .03, .004), -20, 'bánh qua khe tấm bê tông')
    S('cuak', modes(.9, [(56, 1, .08), (93, .8, .06), (187, .4, .04), (520, .15, .03)], .30) + .8 * burst(.9, 60, 700, .035, .30) + .9 * burst(.9, 300, 3500, .018, .30) + .10 * bp(nz(.9), 400, 3000) * np.clip(np.arange(N(.9)) / SR / .3, 0, 1) * (np.arange(N(.9)) / SR < .3) + .35 * modes(.9, [(310, .5, .02), (1200, .4, .012), (2900, .2, .006)], .58) + .4 * burst(.9, 700, 6000, .006, .58), -19, 'cửa khách đóng và tay khoá')
    # Xe kéo: máy dầu 6 xi-lanh, 750 vòng/phút, 37,5 lần nổ mỗi giây, từng lần nổ to nhỏ hơi khác nhau
    n = 8; L = N(n); y = np.zeros(L); K = 300
    for i in range(K): k = N(.09); q = np.arange(k) / SR; a = 1 + .16 * g.standard_normal() + (.18 if i % 6 == 0 else 0); y[(int(i * L / K + g.normal() * 14) + np.arange(k)) % L] += a * np.exp(-q / .011) * (np.sin(2 * np.pi * 76 * q) + .5 * np.sin(2 * np.pi * 151 * q + .7) + .22 * np.sin(2 * np.pi * 420 * q) + .12 * g.standard_normal(k))
    S('xekeo', y / y.std() + .35 * (lambda b: b / b.std())(pho(n, [(80, 3), (300, 2), (1200, 0), (4000, -7), (16000, -25), (20000, -40)], 9)), -23, 'máy dầu xe kéo', 1)
    n = 6; t = np.arange(N(n)) / SR; bi = ((t % 1) < .42) * np.minimum(1, np.minimum(t % 1, .42 - t % 1).clip(0) / .006); y = sum(a * np.sin(2 * np.pi * f * t) for f, a in [(100, .5), (200, .8), (300, .25), (600, .2), (1450, .1), (2900, .05)]); S('ong', y * .25 + .5 * pho(n, [(60, 4), (250, 4), (1000, 0), (4000, -10), (20000, -40)], 11) / pho(n, [(60, 4), (250, 4), (1000, 0), (4000, -10), (20000, -40)], 11).std() * .3 + bi * .3 * (np.sin(2 * np.pi * 1250 * t) + .25 * np.sin(2 * np.pi * 3750 * t)), -23, 'mô tơ ống lồng và còi bíp', 1)
    # Nổ máy, từng giai đoạn một lớp. Vạch của lớp quay lấy đúng tỉ số đo ở bản thu buồng lái: 1, 2, 6,4 và 12,8 lần vòng quay N2 (100 % = 14.460 vòng/phút, đo ở 60 %: 145, 290, 930, 1.850 Hz)
    n = 6; t = np.arange(N(n)) / SR; q = lambda f: round(f * n) / n; f0 = 241 * .5; w = lambda k: np.sin(2 * np.pi * q(f0 * k) * t + k); z1 = lambda x: x / x.std()
    S('st_quay', z1(.8 * w(1) + 1.0 * w(2) + .35 * w(3) + .75 * w(6.4) * (1 + .15 * np.sin(2 * np.pi * q(1.5) * t)) + .42 * w(12.8) + .16 * w(19.2)) + .25 * z1(bp(nz(n), 500, 1100, 2, 1)), -23, 'rô to N2 đang quay, thu ở 50 % N2', 1)
    S('st_hoi', pho(n, [(40, -8), (160, 2), (420, 4), (1000, 1), (2600, -5), (7000, -18), (20000, -45)], 21), -23, 'khí nén thổi qua tua bin khởi động', 1)
    S('st_chay', z1(pho(n, [(25, 0), (45, 5), (110, 4), (260, -4), (700, -16), (20000, -60)], 22)) * (1 + .3 * z1(bp(nz(n), 3, 9, 1, 1))), -23, 'buồng đốt vừa bén lửa', 1)
    S('st_mo', modes(1.4, [(74, 1, .07), (131, .7, .05), (305, .3, .025), (840, .12, .012)], .01) + .9 * burst(1.4, 150, 1200, .02, .01) + .5 * burst(1.4, 180, 2600, .35, .03, .12), -20, 'van khởi động mở, khí ùa vào')
    S('st_lua', 1.0 * burst(2.6, 28, 120, .55, .02, .18) + .5 * burst(2.6, 90, 380, .35, .05, .15) + .4 * modes(2.6, [(43, 1, .5), (67, .6, .35)], .06), -20, 'bén lửa: một hơi ùm trầm')
    S('st_ngat', modes(1.0, [(88, 1, .05), (164, .6, .035), (420, .25, .015), (1150, .12, .008)], .01) + .8 * burst(1.0, 200, 1800, .015, .01) + .3 * burst(1.0, 500, 4000, .16, .03, .01), -20, 'van khởi động đóng ở 50 % N2')
    json.dump(D, open(O + '/danh_sach.json', 'w', encoding='utf8'), ensure_ascii=False, indent=0); print(len(D), 'tiếng', sum(os.path.getsize(f'{O}/{k}.ogg') for k in D) // 1024, 'KB')
