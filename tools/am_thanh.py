# Cắt, lọc, ghép tiếng riêng của máy này cho Hạc 220 từ thư mục người chơi tự gom, ghi vào assets/rieng/a321 (tệp ogg và danh_sach.json vào git và bản web; nguon_may.json ghi nguồn từng tiếng, ngoài git).
# Chạy: .venv/Scripts/python -X utf8 tools/am_thanh.py [tên nhóm...]   Nguồn: CC_TIENG (mặc định D:/CatCanh-amthanh). Không sửa, không xoá tệp gốc.
# Mỗi tiếng ghi rõ lấy từ tệp nào, giây nào. Tiếng tự chế nằm ở tools/che_tieng.py, có trong git.
import sys, os, glob, json, subprocess, hashlib, numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, stft, istft, lfilter
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); G = os.environ.get('CC_TIENG', 'D:/CatCanh-amthanh'); O = os.environ.get('CC_RA', R + '/assets/rieng/a321'); SR = 48000
SRC = dict(alarm='Alerts*/*.mp3', apu1='apu_khoidong/A320*.mp3', apu2='apu_khoidong/Tol*.mp3', fan1='breakfan/A320*.mp3', fan2='breakfan/X-*.mp3', flap='canhta_khoang/*.mp3', cargo='cua_hang/*.mp3', battle='dongco_catcanh_ngoai/A320*.mp3',
  to1='dongco_catcanh_ngoai/airbus-*.mp3', idle='dongco_idle_ngoai/Idle*.mp3', cfm='dongco_noi_ngoai/A320-214*.mp3', ge90='dongco_tat_ngoai/*.mp3', ding='loa_dingdong/*.mp3', ptu='ptu_sua/*.mp3',
  phx='*full flight*/Airbus*.mp3', corfu='*full flight*/BIG*.mp3', blr='*full flight*/*Bengaluru*.mp3', bos='*full flight*/*Boston*.mp3', lhr='*full flight*/*Heathrow*.mp3', cabin='khoang_baybang/*.mp3')
def wav(k, a, b):
    f = glob.glob(f'{G}/{SRC[k]}')
    if not f: raise FileNotFoundError(SRC[k])
    r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(max(0, a - .5)), '-i', f[0], '-t', str(b - a + 1), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout; x = np.frombuffer(r, np.float32).reshape(-1, 2).astype(float); o = int((a - max(0, a - .5)) * SR); return x[o:o + int((b - a) * SR)].copy()
def flt(x, t, f, n=2): return sosfiltfilt(butter(n, f, t, fs=SR, output='sos'), x, axis=0)
hp = lambda x, f, n=2: flt(x, 'high', f, n)
lp = lambda x, f, n=2: flt(x, 'low', f, n)
def eq(x, *P): # chỉnh từng dải: (tần số, dB, bề rộng quãng tám), không lệch pha
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6; g = np.zeros_like(f)
    for F, d, w in P: g += d * np.exp(-(np.log2(f / F) / w) ** 2)
    return np.fft.irfft(X * 10 ** (g / 20)[:, None], len(x), axis=0)
def clean(x, noise, k=1.6, floor=.06, n=2048): # trừ phổ: noise là đoạn chỉ có nền
    o = np.zeros_like(x)
    for c in range(x.shape[1]):
        N = np.sqrt((abs(stft(noise[:, c], SR, nperseg=n)[2]) ** 2).mean(1))[:, None]; _, _, X = stft(x[:, c], SR, nperseg=n, noverlap=n * 3 // 4); m = np.maximum(floor, 1 - (k * N / (abs(X) + 1e-9)) ** 2); m = np.sqrt(np.clip(m, 0, 1)); m = (m + np.roll(m, 1, 0) + np.roll(m, -1, 0) + np.roll(m, 1, 1) + np.roll(m, -1, 1)) / 5
        y = istft(X * m, SR, nperseg=n, noverlap=n * 3 // 4)[1]; o[:, c] = np.pad(y, (0, max(0, len(x) - len(y))))[:len(x)]
    return o
def even(x, w=1.5): # san bằng chỗ to nhỏ chậm để vòng lặp không phập phồng
    e = (x ** 2).mean(1); k = int(w * SR); c = np.cumsum(np.pad(e, (k // 2 + 1, k - k // 2), 'reflect')); m = np.sqrt((c[k:] - c[:-k])[:len(x)] / k + 1e-14); return x * (np.sqrt((e).mean()) / m)[:, None]
def loop(x, f=1.0): # gối đuôi vào đầu, công suất đều
    n = int(f * SR); t = np.linspace(0, np.pi / 2, n)[:, None]; y = x[:-n].copy(); y[:n] = x[:n] * np.sin(t) + x[-n:] * np.cos(t); return y
def fade(x, a=.004, b=.03):
    x = x.copy(); n, m = int(a * SR), int(b * SR); x[:n] *= np.linspace(0, 1, n)[:, None]; x[-m:] *= np.linspace(1, 0, m)[:, None] ** 2; return x
def kw(x): y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0); return lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], y, axis=0)
def lufs(x): # độ to theo tai người, cổng -30 dB so với chỗ to nhất
    y = (kw(x) ** 2).sum(1) * (2 if x.shape[1] == 1 else 1); n = 4800; k = max(1, len(y) // n); b = np.array([y[i * n:(i + 1) * n].mean() for i in range(k)]) + 1e-14; return -.691 + 10 * np.log10(b[b > b.max() * 1e-2].mean())
def norm(x, L): return x * 10 ** ((L - lufs(x)) / 20)
def speech(k, a, b, bg=None, L=-20):
    x = wav(k, a - .02, b + .04)
    if bg: x = clean(hp(x, 200, 4), hp(wav(k, *bg), 200, 4), 2.0, .02)
    x = hp(x.mean(1, keepdims=True), 170, 2); return norm(fade(x, .006, .035), L)
gap = lambda s, c=1: np.zeros((int(s * SR), c))
def tex(x, sec, n=16384, seed=1): # kéo dài một đoạn nền ngắn: giữ nguyên phổ trung bình, pha ngẫu nhiên, nối vòng khít
    g = np.random.default_rng(seed); L = int(sec * SR); o = np.zeros((L, 2)); h = min(n, len(x) // 2 * 2); f = np.fft.rfftfreq(h, 1 / SR); F = np.fft.rfftfreq(L, 1 / SR)
    for c in range(2):
        w = np.hanning(h); P = np.mean([abs(np.fft.rfft(x[i:i + h, c] * w)) ** 2 for i in range(0, len(x) - h + 1, max(1, h // 4))], 0); o[:, c] = np.fft.irfft(np.sqrt(np.interp(F, f, P)) * np.exp(2j * np.pi * g.random(len(F))) * g.rayleigh(1, len(F)), L)
    return o
def ghi(f, x): # ghi từng khúc: libsndfile sập khi nhận một lượt quá dài
    with sf.SoundFile(f, 'w', SR, x.shape[1], format='OGG', subtype='VORBIS') as o:
        for i in range(0, len(x), 4096): o.write(x[i:i + 4096].astype('float32'))
def bogiong(x, tu=70, w=.9): # bỏ lời nói lẫn trong tiếng máy: máy đổi chậm nên lấy trung vị theo thời gian từng tần số, chỗ nào vọt lên trên mức đó là lời nói
    from scipy.ndimage import median_filter
    n = 8192; h = 1024; o = np.zeros_like(x)
    for c in range(x.shape[1]):
        f, _, X = stft(x[:, c], SR, nperseg=n, noverlap=n - h); A = abs(X); M = median_filter(A, size=(1, int(w * SR / h) | 1)); M = np.minimum(M, np.sort(np.stack([np.roll(M, k, 1) for k in (-60, -30, 0, 30, 60)]), 0)[2] * 1.5); m = np.minimum(1, M / (A + 1e-12)); m[f < tu] = 1
        y = istft(X * m, SR, nperseg=n, noverlap=n - h)[1]; o[:, c] = np.pad(y, (0, max(0, len(x) - len(y))))[:len(x)]
    return o
OUT = {}
def nhom(f): OUT[f.__name__] = f; return f
LV = -23 # mọi vòng lặp ghi cùng độ to này, game nhân hệ số sau

@nhom
def loimay(S): # Lời máy và chuông cảnh báo
    for k, a, b in [('2500', 78.50, 79.62), ('1000', 80.64, 81.35), ('500', 81.48, 82.09), ('400', 82.30, 82.96), ('minimum', 83.03, 83.62), ('300', 83.78, 84.44), ('200', 84.52, 85.14), ('hundredAbove', 85.27, 85.92), ('100', 86.12, 86.68), ('50', 89.50, 89.91), ('40', 90.06, 90.52), ('30', 90.66, 91.09), ('20', 91.30, 91.75), ('retard', 92.00, 92.72), ('10', 94.83, 95.25), ('5', 95.50, 96.04), ('speed', 11.62, 13.51), ('prioR', 37.66, 38.63), ('prioL', 38.76, 39.60)]: S('c_' + k, speech('alarm', a, b), f'alarm {a}-{b}')
    bg = (20.94, 22.0) # chỗ chỉ có tiếng nền buồng lái
    for k, P in dict(pullup=[(23.44, 24.02)], sinkrate=[(22.05, 22.53)], terrain=[(32.07, 33.11)], gear=[(34.09, 35.08)], flaps=[(35.98, 36.90)], dontsink=[(28.68, 29.34)], glideslope=[(17.84, 18.54)]).items(): S('c_' + k, speech('alarm', *P[0], bg), f'alarm {P[0]}')
    m = lambda a, b: wav('alarm', a, b).mean(1, keepdims=True)
    S('w_crc', norm(loop(m(52.10, 54.12), .02), -20), 'alarm 52.1-54.1', 1); S('w_sc', norm(fade(m(43.552, 44.06), .001, .06), -19), 'alarm 43.55-44.06'); S('w_cchord', norm(loop(m(42.34, 43.50), .15), -21), 'alarm 42.3-43.5', 1)
    S('w_cav', norm(fade(m(40.245, 41.455), .002, .01), -18), 'alarm 40.25-41.46'); S('w_tri', norm(fade(m(41.685, 42.262), .001, .004), -20), 'alarm 41.7-42.26'); S('w_stall', norm(fade(m(8.93, 10.13), .003, .02), -18), 'alarm 8.93-10.13'); S('w_buz', norm(fade(m(58.06, 59.90), .003, .01), -24), 'alarm 58.1-59.9')

@nhom
def buonglai(S): # Nút bấm, tiếng đóng điện BAT 1, BAT 2, EXT PWR, quạt máy điện tử
    N = wav('corfu', 117.05, 117.6); c = lambda a, b, L: norm(fade(hp(clean(wav('corfu', a, b), N, 1.5, .02), 45), .002, .04), L)
    for i, (a, b, d, e) in enumerate([(115.12, 115.27, 115.32, 115.47), (117.64, 117.80, 117.845, 117.99), (119.64, 119.80, 119.905, 120.07)]): S(f'pb{i}', c(a, b, -24), f'corfu {a}'); S(f'pr{i}', c(d, e, -28), f'corfu {d}')
    S('bat1', c(116.20, 116.75, -22), 'corfu 116.2'); S('bat2', c(118.72, 119.32, -22), 'corfu 118.7'); S('extpwr', c(120.97, 121.95, -20), 'corfu 121.0-121.95')
    S('n_pin', norm(tex(hp(np.concatenate([wav('corfu', 118.05, 118.6), wav('corfu', 120.15, 120.8)]), 50), 9), LV), 'corfu 118.05-118.6, 120.15-120.8, kéo dài', 1); S('n_dien', norm(tex(hp(wav('corfu', 122.05, 123.3), 50), 11, seed=2), LV), 'corfu 122.05-123.3, kéo dài', 1)
    S('n_quat', norm(loop(even(hp(wav('corfu', 126.6, 137.2), 40)), 1.2), LV), 'corfu 126.6-137.2', 1)

@nhom
def dongco(S): # Động cơ nghe từ buồng lái và từ ngoài
    for k, a, b in [('e_idle', 5, 30), ('e_to', 244.2, 253.5), ('e_climb', 299, 312.5)]: S(k, norm(loop(even(hp(wav('phx', a, b), 38)), 1.4), LV), f'phx {a}-{b}', 1)
    S('e_start', norm(fade(lp(hp(bogiong(wav('lhr', 33, 78)), 35), 1300, 4), .8, 3), LV), 'lhr 33-78, đã bỏ lời nói')
    S('x_start', norm(fade(hp(wav('battle', 12.05, 52.4), 40), .8, 3), LV), 'battle 12-52.4 (CFM56, vạch N2 141 Hz)'); S('x_idle', norm(loop(even(hp(wav('battle', 45.6, 52.5), 40)), 1), LV), 'battle 45.6-52.5', 1)
    S('x_to', norm(loop(even(hp(wav('battle', 113.6, 121.6), 40)), 1.2), LV), 'battle 113.6-121.6', 1); S('x_roar', norm(loop(even(hp(wav('battle', 198.6, 206), 30), .8), 1.2), LV), 'battle 198.6-206', 1)

@nhom
def apu(S):
    S('a_start', norm(fade(hp(wav('apu1', .2, 41), 60), .5, 2), LV), 'apu1 0.2-41'); S('a_run', norm(loop(even(hp(wav('apu1', 37.6, 43.1), 60)), 1), LV), 'apu1 37.6-43.1', 1); S('fan', norm(loop(even(hp(wav('fan1', .4, 10.5), 50)), 1), LV), 'fan1 0.4-10.5', 1)

@nhom
def cokhi(S): # Cánh tà, PTU, cửa hàng, chạm bánh, đảo chiều, lăn
    f = clean(hp(wav('flap', .8, 15.4), 200, 4), hp(wav('flap', 15.6, 18.5), 200, 4), 1.5, .03); q = lambda a, b: f[int((a - .8) * SR):int((b - .8) * SR)]; z = 10 ** ((LV - lufs(q(3, 11))) / 20)
    S('f_on', fade(q(1.0, 3.6), .05, .5) * z, 'flap 1.0-3.6'); S('f_run', loop(even(q(3.0, 11.2)), 1) * z, 'flap 3.0-11.2', 1); S('f_off', fade(q(11.1, 14.9), .3, .3) * z, 'flap 11.1-14.9')
    p = lambda a, b: hp(lp(wav('ptu', a, b), 9000), 110, 3); z = 10 ** ((LV - lufs(p(11, 20))) / 20); S('p_on', fade(p(7.05, 10.75), .05, .15) * z, 'ptu 7.05-10.75'); S('p_run', loop(p(8.45, 9.95), .25) * z, 'ptu 8.45-9.95, mô tơ chạy liền', 1)
    for i, t in enumerate([12.63, 13.77, 15.32, 17.28, 20.46, 25.44]): S(f'p_b{i}', fade(p(t - .13, t + .27), .02, .10) * z, f'ptu {t - .13:.2f}-{t + .27:.2f}, một tiếng sủa')
    S('h_bom', norm(loop(even(hp(wav('cargo', 6, 22.6), 60)), 1), LV), 'cargo 6-22.6', 1); S('h_khoa', norm(fade(hp(clean(wav('cargo', 25.55, 26.5), wav('cargo', 24, 25.4), 1.4, .03), 60), .005, .3), -20), 'cargo 25.6')
    S('cham', norm(fade(hp(wav('phx', 725.02, 727.4), 28), .004, 1.8), -14), 'phx 725.0-727.4'); S('dao', norm(loop(even(hp(wav('phx', 734.5, 746.4), 30)), 1.2), LV), 'phx 734.5-746.4', 1); S('lan', norm(loop(even(hp(wav('phx', 726.6, 731.7), 30), .8), .8), LV), 'phx 726.6-731.7', 1)

@nhom
def khoang(S): # Khoang khách, gió
    S('gio', norm(loop(even(hp(wav('phx', 373.2, 384.8), 35)), 1.2), LV), 'phx 373.2-384.8', 1); S('k_bay', norm(loop(even(hp(wav('cabin', *KB), 35), 3), 2), LV), f'cabin {KB}', 1); S('k_to', norm(loop(even(hp(wav('to1', 10.5, 25.6), 35)), 1.2), LV), 'to1 10.5-25.6', 1)
    S('ding2', norm(fade(wav('ding', 1.485, 3.62).mean(1, keepdims=True), .002, .15), -20), 'ding 1.49-3.62'); S('ding1', norm(fade(wav('ding', 2.50, 3.62).mean(1, keepdims=True), .004, .15), -20), 'ding 2.5-3.62')
MOT = set('e_start x_start x_idle x_to x_roar a_start a_run fan f_on f_run f_off p_on p_run p_b0 p_b1 p_b2 p_b3 p_b4 p_b5 h_bom h_khoa bat1 bat2 extpwr pb0 pb1 pb2 pr0 pr1 pr2'.split())
KB = (2082, 2114)

if __name__ == '__main__':
    os.makedirs(O, exist_ok=True); J = O + '/nguon_may.json'; D = json.load(open(J, encoding='utf8')) if os.path.exists(J) else {}
    for n in sys.argv[1:] or OUT:
        def S(k, x, nguon, lap=0):
            if k in MOT: L = lufs(x); x = norm(x.mean(1, keepdims=True), L) # một kênh cho nhẹ bộ nhớ, game tự đặt trái phải
            p = abs(x).max(); x = x * min(1, .98 / p); f = f'{O}/{k}.ogg'; ghi(f, x); D[k] = dict(s=round(len(x) / SR, 3), lap=lap, L=round(float(lufs(x)), 1), nguon=nguon)
            print(f'{k:14} {len(x) / SR:6.2f}s {D[k]["L"]:6.1f} LUFS đỉnh {min(p, .98):.2f}  {nguon}')
        try: OUT[n](S)
        except FileNotFoundError as e: print('Bỏ nhóm', n, 'thiếu', e)
        json.dump(D, open(J, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
        json.dump({k: {a: b for a, b in v.items() if a != 'nguon'} for k, v in D.items()}, open(O + '/danh_sach.json', 'w', encoding='utf8'), ensure_ascii=False, indent=0) # bản đưa lên git không kèm ghi chú nguồn; ghi chú đầy đủ ở nguon_may.json (ngoài git)
    print(len(D), 'tiếng', sum(os.path.getsize(p) for p in glob.glob(O + '/*.ogg')) // 1024, 'KB')
