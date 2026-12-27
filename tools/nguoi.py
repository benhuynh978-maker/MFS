# Ghép người cho khoang khách Hạc 220 từ tài nguyên MakeHuman (CC0): thân theo tuổi và dáng, mặc quần áo, tóc, rút 163 xương còn 29, gộp ảnh một tấm 1024.
# python -I tools/nguoi.py <thư mục mh> <thư mục ra> [mã người...]   rồi chạy node tools/nguoi.mjs để giảm lưới và đóng gói
import sys, os, json, glob, numpy as np
from PIL import Image, ImageFilter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
sys.stdout.reconfigure(encoding='utf8'); MH, RA = sys.argv[1], sys.argv[2]; SRC, SYS = MH + '/src/', MH + '/sys/'; N = 1024
BONES = ['hips', 'spine', 'chest', 'neck', 'head'] + [b + s for s in 'LR' for b in ['sh', 'ua', 'fa', 'ft', 'ha', 'fi', 'fj', 'th']] + [b + s for s in 'LR' for b in ['tg', 'cf', 'fo', 'to']]
# Khớp gốc của từng xương rút gọn trong bộ xương đầy đủ
GOC = {'hips': 'spine05', 'spine': 'spine04', 'chest': 'spine02', 'neck': 'neck01', 'head': 'head', 'sh': 'clavicle', 'ua': 'upperarm01', 'fa': 'lowerarm01', 'ft': 'lowerarm02', 'ha': 'wrist', 'fi': 'finger3-1', 'fj': 'finger3-2', 'th': 'finger1-1', 'tg': 'upperleg01', 'cf': 'lowerleg01', 'fo': 'foot', 'to': 'toe2-1'}
def ve(b):  # xương đầy đủ về xương rút gọn
    n, s = (b[:-2], b[-1]) if b[-2:] in ('.L', '.R') else (b, '')
    if n in ('root', 'spine05', 'pelvis'): return 'hips'
    if n in ('spine04', 'spine03'): return 'spine'
    if n in ('spine02', 'spine01', 'breast'): return 'chest'
    if n.startswith('neck'): return 'neck'
    if n in ('clavicle', 'shoulder01'): return 'sh' + s
    if n.startswith('upperarm'): return 'ua' + s
    if n == 'lowerarm01': return 'fa' + s
    if n == 'lowerarm02': return 'ft' + s
    if n == 'wrist' or n.startswith('metacarpal'): return 'ha' + s
    if n.startswith('finger1'): return 'th' + s
    if n.startswith('finger'): return ('fi' if n.endswith('-1') else 'fj') + s
    if n.startswith('upperleg'): return 'tg' + s
    if n.startswith('lowerleg'): return 'cf' + s
    if n == 'foot': return 'fo' + s
    if n.startswith('toe'): return 'to' + s
    return 'head'
def obj(f, only=None):
    V, U, F, FT, g = [], [], [], [], ''
    for l in open(f, encoding='utf8'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': V.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': U.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': g = p[1]
        elif p[0] == 'f' and (only is None or g == only):
            q = [x.split('/') for x in p[1:]]; a = [int(x[0]) - 1 for x in q]; t = [int(x[1]) - 1 for x in q]
            for k in range(1, len(a) - 1): F.append([a[0], a[k], a[k + 1]]); FT.append([t[0], t[k], t[k + 1]])
    return np.array(V), np.array(U), np.array(F), np.array(FT)
BV, BU, BF, BT = obj(SRC + '3dobjs/base.obj', 'body'); BN = len(BV)
RIG = json.load(open(SRC + 'rigs/default.mhskel')); W0 = json.load(open(SRC + 'rigs/default_weights.mhw'))['weights']
BW = np.zeros((BN, len(BONES)))
for b, L in W0.items():
    k = BONES.index(ve(b))
    for i, w in L: BW[i, k] += w
BW[BW.sum(1) == 0, BONES.index('hips')] = 1; BW /= BW.sum(1, keepdims=True)
def target(n):
    D = np.zeros((BN, 3))
    for l in open(SRC + 'targets/' + ('' if n.startswith('expression') else 'macrodetails/') + n + '.target', encoding='utf8'):
        if l[0] != '#' and len(q := l.split()) == 4: D[int(q[0])] = [float(x) for x in q[1:]]
    return D
def than(sex, ages, race, mus=0, wt=0, prop=0, cuoi=.3):
    """ages: {'young': .5, 'old': .5}; mus, wt từ -1 tới 1"""
    V = BV.copy(); M = {'averagemuscle': 1 - abs(mus), ('maxmuscle' if mus > 0 else 'minmuscle'): abs(mus)}; W = {'averageweight': 1 - abs(wt), ('maxweight' if wt > 0 else 'minweight'): abs(wt)}
    for a, ka in ages.items():
        for r, kr in race.items(): V += ka * kr * target(f'{r}-{sex}-{a}')
        for m, km in M.items():
            for w, kw in W.items():
                if km * kw > 0:
                    V += ka * km * kw * target(f'universal-{sex}-{a}-{m}-{w}')
                    if prop: V += ka * km * kw * prop * target(f'proportions/{sex}-{a}-{m}-{w}-idealproportions')
    # Mặt gốc hơi cau: nới chân mày, nhấc khoé miệng, mở mắt cho bình thản
    for r in race:
        for n, k in dict({'mouth-corner-puller': cuoi, 'eyebrows-left-inner-up': .85, 'eyebrows-right-inner-up': .85, 'eyebrows-left-up': .25, 'eyebrows-right-up': .25}).items(): V += race[r] * k * target(f'expression/units/{r}/{n}')
    return V
def clo(f):
    """Đọc mhclo: mỗi đỉnh bám ba đỉnh thân cộng độ lệch theo cỡ người"""
    I, W, D, sc, dl, md = [], [], [], {}, set(), ''; o = ''
    for l in open(f, encoding='utf8'):
        p = l.split()
        if not p or p[0][0] == '#': continue
        if p[0] in ('x_scale', 'y_scale', 'z_scale'): sc[p[0][0]] = (int(p[1]), int(p[2]), float(p[3])); continue
        if p[0] == 'obj_file': o = p[1]; continue
        if p[0] in ('verts', 'delete_verts', 'weights'): md = p[0]; continue
        if md == 'verts' and p[0].lstrip('-').isdigit():
            if len(p) == 1: I.append([int(p[0])] * 3); W.append([1, 0, 0]); D.append([0, 0, 0])
            elif len(p) >= 9: I.append([int(x) for x in p[:3]]); W.append([float(x) for x in p[3:6]]); D.append([float(x) for x in p[6:9]])
        elif md == 'delete_verts':
            k = 0
            while k < len(p):
                if k + 2 < len(p) and p[k + 1] == '-': dl.update(range(int(p[k]), int(p[k + 2]) + 1)); k += 3
                elif p[k].isdigit(): dl.add(int(p[k])); k += 1
                else: k += 1
    return np.array(I), np.array(W), np.array(D), sc, dl, os.path.dirname(f) + '/' + o
def mac(V, c):
    I, W, D, sc, _, _ = c; S = np.array([abs(V[sc[a][0], i] - V[sc[a][1], i]) / sc[a][2] if a in sc else 1 for i, a in enumerate('xyz')])
    return (V[I] * W[:, :, None]).sum(1) + D * S, (BW[I] * np.clip(W, 0, None)[:, :, None]).sum(1)
def phap(V, F):
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); o = np.zeros_like(V)
    for k in range(3): np.add.at(o, F[:, k], n)
    return o / np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-12)
def lien(n, F):
    return connected_components(coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 0]], np.r_[F[:, 1], F[:, 2]])), shape=(n, n)), directed=False)[1]
def anh(f, mode='RGB', n=2048):
    i = Image.open(f).convert(mode); i = i.reduce(i.width // n) if i.width > n else i; return np.asarray(i).astype(np.float32) / 255
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, 1) ** (1 / 2.4) - .055)
REF = .36  # độ sáng trung bình của phần nhuộm màu, shader chia lại
P = dict(da=0, ao=1, quan=2, giu=3, toc=4, trong=5)
# Quần áo: thành phần liền khối -> loại nhuộm
CL = {'female_casualsuit01': {0: 'ao*', 1: 'quan'}, 'female_elegantsuit01': {1: 'ao', 0: 'quan'}, 'male_casualsuit01': {0: 'ao', 1: 'quan'}, 'male_casualsuit02': {1: 'ao*', 0: 'quan'}, 'male_casualsuit03': {0: 'ao', 1: 'quan'}, 'male_casualsuit04': {0: 'ao*', 1: 'quan'}, 'male_casualsuit05': {1: 'ao', 0: 'ao', 2: 'trong', 3: 'quan'}, 'male_casualsuit06': {0: 'ao*', 1: 'quan'}, 'male_elegantsuit01': {1: 'ao', 0: 'quan'}}
class Tam:  # gom các mảnh của một người
    def __init__(s): s.G = []
    def them(s, V, U, F, FT, W, part, img, dens, nrm=None, k=2): s.G.append(dict(k=k, V=V, U=U, F=F, FT=FT, W=W, part=part, img=img, dens=dens, N=phap(V, F) if nrm is None else nrm))
def mau_ao(ten, d, U, F, FT, comp, cl):
    """Ảnh vải: nhân bóng khuất, ngả sáng theo nếp gồ, chia cho màu trung bình của phần nhuộm"""
    f = SYS + f'clothes/{ten}/{ten}_'; c = lin(anh(f + 'diffuse.png', n=1024)[:, :, :3]); H, Wd = c.shape[:2]; ao = anh(f + 'ao.png', 'L', 1024) if os.path.exists(f + 'ao.png') else np.ones((H, Wd), np.float32)
    if ao.shape != (H, Wd): ao = np.asarray(Image.fromarray((ao * 255).astype(np.uint8)).resize((Wd, H))).astype(np.float32) / 255
    sh = np.ones((H, Wd), np.float32)
    if os.path.exists(f + 'normal.png'):
        n = anh(f + 'normal.png', n=1024) * 2 - 1
        if n.shape[:2] != (H, Wd): n = np.stack([np.asarray(Image.fromarray(((n[:, :, k] + 1) * 127.5).astype(np.uint8)).resize((Wd, H))) for k in range(3)], 2).astype(np.float32) / 127.5 - 1
        sh = np.clip(1 + .55 * n[:, :, 1] - .35 * (1 - np.clip(n[:, :, 2], 0, 1)), .35, 1.5)
    out = np.empty_like(c); out[:] = REF
    for k, loai in cl.items():
        soc = loai == 'ao' and ten in ('male_casualsuit03', 'female_elegantsuit01') or loai == 'trong'  # áo sọc: dịu bớt
        m = comp[F[:, 0]] == k; u = U[FT[m]]; msk = Image.new('L', (Wd, H)); from PIL import ImageDraw; dr = ImageDraw.Draw(msk)
        for t in u: dr.polygon([(x * Wd, (1 - y) * H) for x, y in t], fill=255)
        ms = np.asarray(msk) > 0; mr = np.asarray(msk.filter(ImageFilter.MaxFilter(5))) > 0; q = c
        if loai[-1] == '*': q = np.empty_like(c); q[:] = .3 * (.94 + .12 * np.random.default_rng(1).random((H, Wd, 1), np.float32))  # áo in hình: thay bằng vải trơn
        v = q * (ao ** .9 * sh)[:, :, None]
        if ten == 'male_elegantsuit01': g = c.max(2) < .06; tb = v[ms & g].mean(0); sang = np.asarray(Image.fromarray(((~g) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0; out[mr] = np.where(sang[:, :, None], np.clip(c * 1.0, 0, .75), v / np.maximum(tb, 1e-3) * REF)[mr]; continue
        tb = v[ms].mean(0); t = v / np.maximum(tb, 1e-3); g = t.mean(2, keepdims=True); m_ = .42 if soc else .45 if loai == 'quan' and 'casual' in ten else 1; t = np.clip(g + (t - g) * m_, 1e-3, 9) ** m_; out[mr] = (t / t[ms].mean() * REF)[mr]
    return srgb(np.clip(out, 0, 1))
_c = {}
def doc(k, f):
    if k not in _c: _c[k] = f()
    return _c[k]
def nep(V, N, T):
    """Da nằm sát hoặc trồi khỏi vải thì ép xuống dưới mặt vải 7 mm, trừ đầu và bàn tay"""
    from scipy.spatial import cKDTree
    X = np.concatenate([g['V'] for g in T.G if g['k'] in (2, 3)]); Nx = np.concatenate([g['N'] for g in T.G if g['k'] in (2, 3)]); d, i = cKDTree(X).query(V, distance_upper_bound=.30); ok = np.isfinite(d); ok &= BW[:, BONES.index('head')] < .3; tay = BW[:, [BONES.index(b) for b in ('haL', 'haR', 'fiL', 'fiR', 'fjL', 'fjR', 'thL', 'thR')]].sum(1); mo = np.clip((.85 - tay) / .35, 0, 1)  # cổ tay nằm trong ống tay áo cũng phải ép, nhạt dần ra mu bàn tay
    ok &= mo > 0; j = i[ok]; h = ((V[ok] - X[j]) * Nx[j]).sum(1); V = V.copy(); V[ok] -= Nx[j] * (np.clip(h + .07, 0, .22) * mo[ok])[:, None]; return V
DA = {'old_asian_male': (.65, .40, .262), 'old_asian_female': (.64, .385, .245)}
def dung(o):
    np.random.seed(1); V = than(*o['than'], cuoi=o.get('cuoi', .3)); T = Tam(); dl = set(); ds = 1.0
    for ten in o['do']:
        c = doc(ten, lambda: clo(SYS + f'clothes/{ten}/{ten}.mhclo')); M = doc(ten + 'o', lambda: obj(c[5])); _, U, F, FT = M; X, W = mac(V, c); dl |= c[4]; comp = lien(len(X), F)
        nr = None
        if ten == 'male_casualsuit01':  # áo và quần dính liền một lưới: tách theo đảo ảnh, đảo nằm dưới thắt lưng là quần
            nr = phap(X, F); vi = np.zeros(len(U), int); vi[FT.reshape(-1)] = F.reshape(-1); X, W, nr, F = X[vi], W[vi], nr[vi], FT; cp = lien(len(X), F); comp = np.zeros(len(X), int)
            for q in np.unique(cp): comp[cp == q] = X[cp == q][:, 1].mean() < -.6
            print(ten, 'áo', (comp == 0).sum(), 'quần', (comp == 1).sum(), 'cao quần', X[comp == 1][:, 1].max().round(2), 'đáy áo', X[comp == 0][:, 1].min().round(2))
        if ten.startswith('shoes'):
            if o.get('vay'):  # mặc váy: bỏ phần vớ, giữ chân trần
                top = np.array([X[comp == k][:, 1].max() for k in range(comp.max() + 1)]); print(ten, 'cao từng mảnh', (top - X[:, 1].min()).round(2)); ct = X[:, 1].min() + o['vay']; k = X[F][:, :, 1].mean(1) < ct; F, FT = F[k], FT[k]; dl -= set(np.nonzero(V[:, 1] > ct - .15)[0].tolist()) & c[4]
            im = doc(ten + 'i', lambda: anh(SYS + f'clothes/{ten}/{ten}_diffuse.png')); T.them(X, U, F, FT, W, np.full(len(F), P['giu']), im, .17, k=3)
        else:
            cl = {k: 'ao*' if v == 'ao' and o.get('tron') else v for k, v in CL[ten].items()}; im = doc(ten + 'i' + str(o.get('tron')), lambda: mau_ao(ten, 0, U, F, FT, comp, cl)); pt = np.array([P[cl.get(k, 'ao').strip('*')] for k in comp[F[:, 0]]]); keep = np.ones(len(F), bool)
            if ten == 'male_elegantsuit01':  # sơ mi, cà vạt, cổ tay áo: giữ màu gốc theo đảo ảnh
                dg = doc('vest', lambda: anh(SYS + 'clothes/male_elegantsuit01/male_elegantsuit01_diffuse.png', n=1024)[:, :, :3].max(2)); cu = lien(len(U), FT)[FT[:, 0]]; uc = U[FT].mean(1); lm = dg[np.clip(((1 - uc[:, 1]) * 1023).astype(int), 0, 1023), np.clip((uc[:, 0] * 1023).astype(int), 0, 1023)]
                for k in np.unique(cu): 
                    if lm[cu == k].mean() > .33 or (.36 < uc[cu == k, 0].mean() < .50 and uc[cu == k, 1].mean() > .84): pt[cu == k] = P['giu']
            if o.get('boao') is not None: keep = ~np.isin(comp[F[:, 0]], o['boao'])
            T.them(X, U, F[keep], FT[keep], W, pt[keep], im, .74, nr)
    kp = np.ones(BN, bool); kp[list(dl)] = False; m = kp[BF].any(1); g = glob.glob(SYS + f"skins/{o['da']}/*diffuse*.png")[0]; cao = V[:, 1][np.unique(BF)].max(); nb = BW[BF].mean(1); hd = nb[:, [BONES.index('head'), BONES.index('neck')]].sum(1) > .5
    NB_ = phap(V, BF); V = V.copy(); V0 = V.copy(); lui = ~kp; V[lui] -= NB_[lui] * .09; V = nep(V, NB_, T); da = anh(g)
    if o['da'] in DA:  # da người già trong ảnh gốc ngả cam: kéo màu giữa về cùng tông các mẫu khác
        L = lin(da[:, :, :3]); q = L[::4, ::4].reshape(-1, 3); da = srgb(np.clip(L * (np.array(DA[o['da']], np.float32) / np.median(q[q[:, 0] > .15], 0)), 0, 1)).astype(np.float32)
    if o.get('toc'):  # da đầu nằm sát tóc: ép xuống 7 mm cho khỏi chọc thủng tóc
        from scipy.spatial import cKDTree
        h = o['toc']; c = doc(h, lambda: clo(SYS + f'hair/{h}/{h}.mhclo')); FH = doc(h + 'o', lambda: obj(c[5]))[2]; XH = mac(V0, c)[0]; q = XH[FH]; ey = mac(V0, doc('low-poly', lambda: clo(SYS + 'eyes/low-poly/low-poly.mhclo')))[0][:, 1].mean()
        d = cKDTree(np.concatenate([XH[np.unique(FH)], q.mean(1), (q[:, 0] + q[:, 1]) / 2, (q[:, 1] + q[:, 2]) / 2, (q[:, 2] + q[:, 0]) / 2])).query(V)[0]; w = np.clip((.24 - d) / .10, 0, 1) * np.clip((V[:, 1] - ey - .30) / .15, 0, 1) * BW[:, BONES.index('head')]; V -= NB_ * (w * .07)[:, None]
    if o.get('vay'):  # da chân trong ảnh gốc sạm đỏ hơn tay: kéo về cùng màu
        from PIL import ImageDraw; ch = nb[:, [21, 22, 25, 26]].sum(1) > .5; ta = nb[:, [6, 7, 14, 15]].sum(1) > .5; ms = []
        for q in (ch, ta):
            i = Image.new('L', da.shape[1::-1]); d = ImageDraw.Draw(i)
            for u in BU[BT[q]]: d.polygon([(x * da.shape[1], (1 - y) * da.shape[0]) for x, y in u], fill=255)
            ms.append(np.asarray(i.filter(ImageFilter.GaussianBlur(3))).astype(np.float32)[:, :, None] / 255)
        L = lin(da); tb = [(L * m).sum((0, 1)) / m.sum() for m in ms]; print('chân', tb[0].round(3), 'tay', tb[1].round(3)); da = srgb(np.clip(L * (1 + ms[0] * (tb[1] / tb[0] * .94 - 1)), 0, 1)).astype(np.float32)
    T.them(V, BU, BF[m & hd], BT[m & hd], BW, np.zeros((m & hd).sum(), int), da, 1.0, phap(V, BF), 0); T.them(V, BU, BF[m & ~hd], BT[m & ~hd], BW, np.zeros((m & ~hd).sum(), int), da, .95, phap(V, BF), 1)
    V = V0
    if o.get('toc'):
        h = o['toc']; c = doc(h, lambda: clo(SYS + f'hair/{h}/{h}.mhclo')); _, U, F, FT = doc(h + 'o', lambda: obj(c[5])); X, W = mac(V, c); im = doc(h + 'i', lambda: anh(glob.glob(SYS + f'hair/{h}/*diffuse.png')[0], 'RGBA', 1024)).copy(); a = im[:, :, 3] > .5; L = lin(im[:, :, :3]); L = L @ np.array([.3, .6, .1], np.float32); tb = L[a].mean(); L = np.clip((L / tb) ** .8 * .30, .02, 1); L[~(im[:, :, 3] > .1)] = .2; im[:, :, :3] = srgb(L)[:, :, None]
        k = np.ones(len(F), bool); cp = lien(len(X), F)
        if o.get('bui'):  # búi tóc: bỏ đuôi, sau này gắn một búi tròn
            for q in np.unique(cp): 
                if X[cp == q][:, 1].min() < X[:, 1].max() - 2.3: k[cp[F[:, 0]] == q] = False
        if o.get('ngan'): X = X.copy(); y0 = V[J('neck02____head'), 1].mean() + .35; l = X[:, 1] < y0; X[l, 1] = y0 + (X[l, 1] - y0) * o['ngan']  # cắt ngang vai
        if h in ('bob02', 'short03'):  # lọn mái che kín một mắt: vén sang thái dương
            e = mac(V, doc('low-poly', lambda: clo(SYS + 'eyes/low-poly/low-poly.mhclo')))[0]; ey, zf = e[:, 1].mean(), e[:, 2].max(); g = np.clip((ey + .55 - X[:, 1]) / .40, 0, 1) * np.clip((X[:, 2] - zf + .75) / .35, 0, 1); g = g * g * (3 - 2 * g); b = (g > .5) & (np.abs(X[:, 0]) < .55); s = np.sign(X[b][:, 0].mean()) if b.any() else 1
            q = np.where(np.sign(X[:, 0]) == 0, s, np.sign(X[:, 0])); q = np.where(np.abs(X[:, 0]) < .12, s, q); X = X.copy(); X[:, 0] += g * (q * np.maximum(np.abs(X[:, 0]), .60 + .22 * np.abs(X[:, 0])) - X[:, 0]); X[:, 2] -= g * np.clip(.85 - np.abs(X[:, 0]), 0, .3) * .5
        W = W * 0; W[:, BONES.index('head')] = 1
        lo = X[:, 1] < V[J('neck02____head'), 1].mean() + .1  # tóc dài: phần dưới cổ theo ngực
        if lo.any(): t = np.clip((V[J('neck02____head'), 1].mean() + .3 - X[:, 1]) / .9, 0, 1); W[:, BONES.index('head')] = 1 - t; W[:, BONES.index('chest')] = t
        T.them(X, U, F[k], FT[k], W, np.full(k.sum(), P['toc']), im, .46, k=4)
    for loai, ten, mat, part, den in [q for q in [('eyes', 'low-poly', f"eyes/materials/{o.get('mat', 'brown')}_eye.png", 'giu', .16), ('eyebrows', o.get('may', 'eyebrow001'), None, 'toc', .34), ('eyelashes', 'eyelashes01', None, 'toc', .07)] if q[0] != 'eyelashes' or o['than'][0] == 'female']:
        c = doc(ten, lambda: clo(SYS + f'{loai}/{ten}/{ten}.mhclo')); _, U, F, FT = doc(ten + 'o', lambda: obj(c[5])); X, W = mac(V, c); W = W * 0; W[:, BONES.index('head')] = 1; im = anh(SYS + (mat or f'{loai}/{ten}/{ten}.png'), 'RGBA')
        if loai == 'eyebrows':  # chân mày: trộn sẵn vào màu da quanh đó cho mép mềm, khỏi cắt cứng theo độ trong
            from scipy.spatial import cKDTree
            hv = np.unique(BF[m & hd]); uv1 = np.zeros((len(V), 2)); uv1[BF.reshape(-1)] = BU[BT.reshape(-1)]; q = uv1[hv[cKDTree(V[hv]).query(X)[1]]]; h, w = da.shape[:2]; mau = np.median(da[np.clip(((1 - q[:, 1]) * h).astype(int), 0, h - 1), np.clip((q[:, 0] * w).astype(int), 0, w - 1), :3], 0); part = 'da'
            al = np.asarray(Image.fromarray((im[:, :, 3] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3.5))).astype(np.float32) / 255; al = np.clip(al * 1.25, 0, .82)[:, :, None]; im = im.copy(); im[:, :, :3] = mau * (1 - al) + np.array(o.get('mauMay', (.17, .135, .115)), np.float32) * al; im[:, :, 3] = np.clip(al[:, :, 0] / .10, 0, 1)
        elif loai != 'eyes': im = im.copy(); im[:, :, :3] = .22
        else:
            im = im.copy(); im[:, :, 3] = 1
            if 'mat' not in o: g = im[:, :, :3].mean(2, keepdims=True); s = np.clip((im[:, :, :3].max(2, keepdims=True) - im[:, :, :3].min(2, keepdims=True) - .10) / .12, 0, 1) * (g < .62); im[:, :, :3] = im[:, :, :3] * (1 - s) + (g * .42 * np.array([1.10, .98, .88], np.float32)) * s  # mống mắt gốc ngả đỏ
        T.them(X, U, F, FT, W, np.full(len(F), P[part]), im, den, k={'eyes': 5, 'eyebrows': 6, 'eyelashes': 7}[loai])
        if loai == 'eyes': mt = X
    if o.get('kinh'): kinh(V, T, mt, o['kinh'])
    if o.get('khau'): khau(V, T, mt)
    return V, T
J = lambda n: RIG['joints'][n]
def goi(T):
    """Tìm đảo UV từng mảnh, xếp vào một tấm"""
    R = []
    for gi, g in enumerate(T.G):
        L = lien(len(g['U']), g['FT']); cu = L[g['FT'][:, 0]]; H, W = g['img'].shape[:2]; B = []
        for k in np.unique(cu): u = g['U'][g['FT'][cu == k]].reshape(-1, 2); B.append([u[:, 0].min(), u[:, 1].min(), u[:, 0].max(), u[:, 1].max(), {k}])
        ch = True
        while ch:  # gộp đảo chồng nhau
            ch = False
            for i in range(len(B)):
                for j in range(i + 1, len(B)):
                    a, b = B[i], B[j]; ox = min(a[2], b[2]) - max(a[0], b[0]); oy = min(a[3], b[3]) - max(a[1], b[1])
                    if ox > 0 and oy > 0 and ox * oy > .45 * min((a[2] - a[0]) * (a[3] - a[1]), (b[2] - b[0]) * (b[3] - b[1])): B[i] = [min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3]), a[4] | b[4]]; B.pop(j); ch = True; break
                if ch: break
        for b in B: R.append(dict(g=gi, b=b, w=max((b[2] - b[0]) * W, 1) * g['dens'] * (2048 / W), h=max((b[3] - b[1]) * H, 1) * g['dens'] * (2048 / H)))
        g['cu'] = cu
    def xep(k):
        E = sorted(R, key=lambda r: -r['h']); sky = [(0, 0, N)]  # đường chân trời
        for r in E:
            w, h = int(np.ceil(r['w'] * k)) + 6, int(np.ceil(r['h'] * k)) + 6; best = None
            for i in range(len(sky)):
                x = sky[i][0]; 
                if x + w > N: break
                y, j, rem = 0, i, w
                while rem > 0: y = max(y, sky[j][1]); rem -= sky[j][2] - (0 if j > i else 0); j += 1
                if y + h <= N and (best is None or (y + h, x) < best[:2]): best = (y + h, x, y)
            if best is None: return False
            _, x, y = best; r['x'], r['y'], r['pw'], r['ph'] = x, y, w - 6, h - 6; ns = []
            for sx, sy, sw in sky:
                a, b = max(sx, x), min(sx + sw, x + w)
                if a >= b: ns.append((sx, sy, sw)); continue
                if sx < x: ns.append((sx, sy, x - sx))
                if sx + sw > x + w: ns.append((x + w, sy, sx + sw - x - w))
            ns.append((x, y + h, w)); ns.sort(); sky = []
            for q in ns:
                if sky and sky[-1][1] == q[1] and sky[-1][0] + sky[-1][2] == q[0]: sky[-1] = (sky[-1][0], q[1], sky[-1][2] + q[2])
                else: sky.append(q)
        return True
    lo, hi = .02, 2.0
    for _ in range(14): k = (lo + hi) / 2; lo, hi = (k, hi) if xep(k) else (lo, k)
    xep(lo); at = Image.new('RGBA', (N, N), (128, 110, 100, 255)); UV = [np.zeros((len(g['FT']), 3, 2)) for g in T.G]
    for r in R:
        g = T.G[r['g']]; b = r['b']; im = g['img']; H, W = im.shape[:2]; pw, ph = r['pw'], r['ph']; px, py = (b[2] - b[0]) * W / pw * 3, (b[3] - b[1]) * H / ph * 3
        box = (b[0] * W - px, (1 - b[3]) * H - py, b[2] * W + px, (1 - b[1]) * H + py); I = g.setdefault('I', None) or g.update(I=Image.fromarray((np.clip(np.pad(im, ((40, 40), (40, 40), (0, 0)), 'edge'), 0, 1) * 255).astype(np.uint8)).convert('RGBA')) or g['I']; box = [np.clip(box[0] + 40, 0, W + 80), np.clip(box[1] + 40, 0, H + 80), np.clip(box[2] + 40, 0, W + 80), np.clip(box[3] + 40, 0, H + 80)]
        q = I.resize((pw + 6, ph + 6), Image.LANCZOS, box=box); at.paste(q, (r['x'], r['y'])); m = np.isin(g['cu'], list(b[4])); u = g['U'][g['FT'][m]]
        UV[r['g']][m] = np.stack([(r['x'] + 3 + (u[:, :, 0] - b[0]) / (b[2] - b[0] + 1e-9) * pw) / N, (r['y'] + 3 + (b[3] - u[:, :, 1]) / (b[3] - b[1] + 1e-9) * ph) / N], 2)
    return at, UV, lo
def bui(V, T):
    """Búi tóc và khăn cổ cho tiếp viên nữ: hình tự dựng"""
    h = V[np.unique(BF)]; top = h[:, 1].max(); hd = h[h[:, 1] > top - 1.6]; zb = hd[:, 2].min(); cy = top - 1.05; A, Bq = 14, 9; X, U, F = [], [], []
    for i in range(Bq + 1):
        for j in range(A + 1): a, b = j / A * 2 * np.pi, (i / Bq - .5) * np.pi; r = .40 * (1 + .035 * np.sin(a * 5 + b * 3)); X.append([r * np.cos(b) * np.cos(a), cy + r * np.cos(b) * np.sin(a), zb - .13 + r * .72 * np.sin(b)]); U.append([j / A, i / Bq])
    for i in range(Bq):
        for j in range(A): p = i * (A + 1) + j; F += [[p, p + 1, p + A + 2], [p, p + A + 2, p + A + 1]]
    X, U, F = np.array(X), np.array(U), np.array(F); W = np.zeros((len(X), len(BONES))); W[:, 4] = 1; y = np.linspace(0, 1, 128)[:, None]; x = np.linspace(0, 1, 128)[None]; s = .30 + .10 * np.sin(y * 60 + 9 * np.sin(x * 6.28)) + .05 * np.sin(y * 171 + x * 20); im = np.ones((128, 128, 4), np.float32); im[:, :, :3] = s[:, :, None]; T.them(X, U, F, F, W, np.full(len(F), P['toc']), im, .05, k=8)
def kinh(V, T, mt, kieu):
    """Kính: hai gọng, cầu mũi, hai càng ra vành tai"""
    X, F = [], []; L = mt[mt[:, 0] > 0]; c = np.array([L[:, 0].mean(), L[:, 1].mean() - .03, L[:, 2].max() + .13]); w, h, r = (.27, .185, .022) if kieu == 1 else (.25, .225, .013)
    def ong(P, r, kin):
        n0 = len(X); n = len(P)
        for i in range(n):
            a, b = P[i - 1] if kin or i else P[i], P[(i + 1) % n] if kin or i < n - 1 else P[i]; d = (b - a) / np.linalg.norm(b - a); e = np.cross(d, [0, 1, .1]); e = np.cross(d, [1, 0, 0]) if np.linalg.norm(e) < .2 else e; e /= np.linalg.norm(e); f = np.cross(d, e)
            for j in range(4): X.append(P[i] + (e * np.cos(j * np.pi / 2) + f * np.sin(j * np.pi / 2)) * r)
        for i in range(n if kin else n - 1):
            for j in range(4): p, q = n0 + i * 4 + j, n0 + i * 4 + (j + 1) % 4; p2, q2 = n0 + (i + 1) % n * 4 + j, n0 + (i + 1) % n * 4 + (j + 1) % 4; F.extend([[p, q, q2], [p, q2, p2]])
    for s in (1, -1):
        A = np.arange(14) / 14 * 2 * np.pi; e = .62; ong([np.array([s * c[0] + w * np.sign(np.cos(a)) * abs(np.cos(a)) ** e, c[1] + h * np.sign(np.sin(a)) * abs(np.sin(a)) ** e, c[2] - .10 * max(0, (np.cos(a) * s * s) * (1 if s > 0 else -1) * s)]) for a in A], r, True)
        x = s * (c[0] + w); ong([np.array([x, c[1] + .06, c[2] - .08]), np.array([s * .70, c[1] + .06, c[2] - .30]), np.array([s * .745, c[1] + .04, c[2] - 1.0]), np.array([s * .74, c[1] - .16, c[2] - 1.22])], r * .9, False)
    ong([np.array([s * (c[0] - w), c[1] + .05, c[2] + (.02 if s == 0 else 0)]) for s in (1, -1)], r, False)
    X, F = np.array(X), np.array(F); W = np.zeros((len(X), len(BONES))); W[:, BONES.index('head')] = 1; im = np.ones((16, 16, 4), np.float32); im[:, :, :3] = .10 if kieu == 1 else .45; T.them(X, X[:, :2] * 0 + [[.5, .5]] + X[:, :2] * .01, F, F, W, np.full(len(F), P['giu']), im, .05, k=8)
def khau(V, T, mt):
    """Khẩu trang: lấy đúng mặt nạ dưới của khuôn mặt, đẩy ra và làm phẳng"""
    N = phap(V, BF); ey, zf = mt[:, 1].mean(), mt[:, 2].max(); hd = BW[:, BONES.index('head')] > .5; y = V[:, 1]; f = np.unique(BF); cam = V[f][(V[f][:, 1] < ey - .5) & (V[f][:, 2] > zf - .35) & (BW[f, BONES.index('head')] > .5)][:, 1].min(); vung = hd & (y < ey - .20) & (y > cam - .02) & (np.abs(V[:, 0]) < .60) & (V[:, 2] > zf - .75)
    F = BF[vung[BF].all(1)]; F = F[N[F].mean(1)[:, 2] > -.25]; id_ = np.unique(F); m = np.full(len(V), -1); m[id_] = np.arange(len(id_)); F = m[F]; X = V[id_] + N[id_] * .05; E = np.unique(np.sort(np.r_[F[:, :2], F[:, 1:], F[:, [0, 2]]], 1), axis=0); n = len(X)
    for _ in range(16): S = np.zeros_like(X); K = np.zeros(n); np.add.at(S, E[:, 0], X[E[:, 1]]); np.add.at(S, E[:, 1], X[E[:, 0]]); np.add.at(K, E[:, 0], 1); np.add.at(K, E[:, 1], 1); X = X * .5 + S / K[:, None] * .5; X[:, 2] = np.maximum(X[:, 2], V[id_][:, 2] + .035); X[:, 0] = np.sign(V[id_][:, 0]) * np.maximum(np.abs(X[:, 0]), np.abs(V[id_][:, 0]) + .03)
    U = np.stack([X[:, 0] * .6 + .5, (X[:, 1] - X[:, 1].min()) / np.ptp(X[:, 1])], 1); W = np.zeros((n, len(BONES))); W[:, BONES.index('head')] = 1; g = np.linspace(0, 1, 96)[:, None, None]; im = np.ones((96, 96, 4), np.float32); im[:, :, :3] = np.array([.70, .82, .88]) * (1 - .16 * np.exp(-((g * 4 % 1 - .5) / .10) ** 2)); T.them(X, U, F, F, W, np.full(len(F), P['giu']), im, .10, k=8)
def khan(V, T):
    nk = V[J('neck01____head')].mean(0); nh = V[J('neck02____head')].mean(0); bd = np.unique(BF); X, U, F = [], [], []; A, B = 40, 8; ax = (nh - nk) / np.linalg.norm(nh - nk)
    c0 = nk * .55 + nh * .45; q = V[bd]; q = q[(np.abs((q - c0) @ ax) < .35) & (np.linalg.norm(q - c0, axis=1) < 1.4)] - c0; q = q - np.outer(q @ ax, ax); an = np.arctan2(q[:, 2], q[:, 0]); rr = np.linalg.norm(q, axis=1); e1 = np.array([1, 0, 0.]); e2 = np.cross(e1, ax); e2 = -e2 if e2[2] < 0 else e2
    for i in range(A + 1):
        a = i / A * 2 * np.pi; d = np.abs((an - a + np.pi) % (2 * np.pi) - np.pi) < .25; R = (np.percentile(rr[d], 80) if d.any() else rr.mean()) + .07; f = max(0, np.sin(a)) ** 8
        for j in range(B + 1): b = j / B * 2 * np.pi; t = .085 * (1 + .25 * np.sin(a * 11 + b * 2)); p = c0 - ax * .28 * f + (e1 * np.cos(a) + e2 * np.sin(a)) * (R + .06 * f + t * np.cos(b)) + ax * (.24 * np.sin(b)); X.append(p); U.append([i / A, j / B])
    for i in range(A):
        for j in range(B): p = i * (B + 1) + j; F += [[p, p + B + 2, p + 1], [p, p + B + 1, p + B + 2]]
    k = len(X); fr = X[(A // 4) * (B + 1)]  # nút và hai vạt khăn
    for s in (-1, 1):
        n0 = len(X)
        for i in range(7):
            for j in range(5): t = i / 6; w = (.10 + .26 * t); X.append(np.array(fr) + np.array([s * (.05 + .34 * t) + (j / 4 - .5) * w, -.05 - .75 * t, .10 + .10 * np.sin(t * 3) + .03 * np.sin(j * 1.7 + t * 5)])); U.append([j / 4, t])
        for i in range(6):
            for j in range(4): p = n0 + i * 5 + j; F += [[p, p + 5, p + 6], [p, p + 6, p + 1]]
    X, U, F = np.array(X), np.array(U), np.array(F); W = np.zeros((len(X), len(BONES))); W[:, 2] = .6; W[:, 3] = .4; W[k:, 2] = 1; W[k:, 3] = 0; y = np.linspace(0, 1, 96)[:, None]; x = np.linspace(0, 1, 96)[None]; s = .36 * (1 + .12 * np.sin((x + y) * 40)); im = np.ones((96, 96, 4), np.float32); im[:, :, :3] = srgb(s)[:, :, None]; T.them(X, U, F, F, W, np.full(len(F), P['trong']), im, .055, k=8)
# Danh sách người. than = (giới, tuổi, chủng, cơ, cân, tỉ lệ)
A1 = {'asian': 1}; AC = {'asian': .75, 'caucasian': .25}; C1 = {'caucasian': 1}; TR, GI, TB = {'young': 1}, {'old': 1}, {'young': .5, 'old': .5}
Q = {
 'nam1': dict(cuoi=.45, than=('male', TR, A1, 0, -.35), do=['male_casualsuit04', 'shoes02'], da='young_asian_male', toc='short04'),
 'nam2': dict(than=('male', TR, AC, .2, 0), do=['male_casualsuit02', 'shoes04'], da='young_asian_male', toc='short02', may='eyebrow004'),
 'nam3': dict(than=('male', TB, A1, 0, .2), do=['male_casualsuit03', 'shoes01'], da='middleage_asian_male', toc='short01', may='eyebrow004', tron=1, kinh=1),
 'nam4': dict(than=('male', TB, AC, 0, .75), do=['male_casualsuit05', 'shoes04'], da='middleage_asian_male', toc='short02'),
 'nam5': dict(mauMay=(.50, .47, .44), than=('male', {'young': .75, 'old': .25}, A1, .1, 0), do=['male_elegantsuit01', 'shoes03'], da='middleage_asian_male', toc='short01'),
 'nam6': dict(than=('male', GI, A1, -.2, 0), do=['male_casualsuit01', 'shoes01'], da='old_asian_male', toc='short01', may='eyebrow004'),
 'nam7': dict(mauMay=(.33, .23, .16), than=('male', {'young': .7, 'old': .3}, C1, .3, .3), do=['male_casualsuit06', 'shoes01'], da='middleage_caucasian_male', toc='short02', mat='grey'),
 'nu1': dict(cuoi=.5, than=('female', TR, A1, -.1, -.3), do=['female_casualsuit01', 'shoes02'], da='young_asian_female', toc='long01', may='eyebrow010'),
 'nu2': dict(vay=1.12, than=('female', TR, AC, 0, -.1), do=['female_elegantsuit01', 'shoes03'], da='young_asian_female', toc='ponytail01', may='eyebrow010'),
 'nu3': dict(than=('female', TB, A1, 0, .3), do=['female_casualsuit01', 'shoes04'], da='middleage_asian_female', toc='long01', ngan=.30, may='eyebrow010'),
 'nu4': dict(mauMay=(.48, .45, .42), than=('female', GI, A1, -.2, .2), do=['male_casualsuit03', 'shoes04'], da='old_asian_female', toc='bob02', may='eyebrow010', kinh=2),
 'nu5': dict(than=('female', TR, A1, 0, .1), do=['male_casualsuit05', 'shoes02'], da='young_asian_female', toc='long01', ngan=.42, may='eyebrow010'),
 'nu6': dict(mauMay=(.36, .23, .16), than=('female', {'young': .8, 'old': .2}, C1, 0, .1), do=['male_casualsuit02', 'shoes02'], da='young_caucasian_female', toc='short03', may='eyebrow010', mat='green'),
 'nam8': dict(than=('male', TR, A1, 0, .1), do=['male_casualsuit02', 'shoes05'], da='young_asian_male', toc='short04', kinh=1),
 'nam9': dict(than=('male', TR, AC, 0, -.1), do=['male_casualsuit04', 'shoes06'], da='young_asian_male', toc='short02', khau=1),
 'nu7': dict(than=('female', TR, A1, 0, -.1), do=['male_casualsuit04', 'shoes05'], da='young_asian_female', toc='ponytail01', may='eyebrow010', khau=1),
 'nu8': dict(than=('female', TB, A1, 0, 0), do=['female_casualsuit01', 'shoes05'], da='middleage_asian_female', toc='short04', may='eyebrow010', kinh=2, cuoi=.5),
 'be2': dict(than=('female', {'child': 1}, A1, 0, 0), do=['male_casualsuit04', 'shoes06'], da='young_asian_female', toc='long01', may='eyebrow010', cuoi=.6),
 'be1': dict(cuoi=.5, than=('male', {'child': 1}, A1, 0, 0), do=['male_casualsuit04', 'shoes02'], da='young_asian_male', toc='short04'),
 'tvnu': dict(vay=1.12, cuoi=.75, than=('female', TR, AC, 0, -.2), do=['female_elegantsuit01', 'shoes03'], da='young_asian_female', toc='ponytail01', bui=1, tron=1, may='eyebrow010'),
 'tvnam': dict(cuoi=.55, than=('male', TR, A1, .1, 0), do=['male_elegantsuit01', 'shoes03'], da='young_asian_male', toc='short02', may='eyebrow004'),
}
for ten in (sys.argv[3:] or Q):
    o = Q[ten]; V, T = dung(o); [_c.pop(k) for k in list(_c) if isinstance(_c[k], np.ndarray)]
    if o.get('bui'): bui(V, T); khan(V, T)
    at, UV, k = goi(T); at.save(f'{RA}/{ten}.png'); out = {x: [] for x in ('p', 'n', 'u', 'm', 'k', 'j', 'w')}; idx = []; n0 = 0; gy = min(g['V'][np.unique(g['F'])][:, 1].min() for g in T.G)
    for g, uv in zip(T.G, UV):
        key = np.concatenate([g['F'].reshape(-1, 1).astype(np.float64), (uv.reshape(-1, 2) * 8192).round(), np.repeat(g['part'], 3)[:, None]], 1); _, f, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); vi = g['F'].reshape(-1)[f]; W = g['W'][vi]; j = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, j, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
        alpha = g['img'].shape[2] == 4 and (g['part'][0] == P['toc'] or g['k'] == 6); p = g['V'][vi].copy(); p[:, 1] -= gy; out['p'].append(p * .1); out['n'].append(g['N'][vi]); out['u'].append(uv.reshape(-1, 2)[f]); out['m'].append(np.repeat(g['part'], 3)[f]); out['k'].append(np.full(len(f), g['k'])); out['j'].append(j); out['w'].append(w); idx.append(inv.reshape(-1) + n0); n0 += len(f)
    E = {x: np.concatenate(v) for x, v in out.items()}; I = np.concatenate(idx); jt = []
    for b in BONES:
        g = GOC[b[:-1]] + '.' + b[-1] if b[-1] in 'LR' and b[:-1] in GOC else GOC[b]; q = V[J(g + '____head')].mean(0); q[1] -= gy; jt.append((q * .1).round(5).tolist())
    tip = {n + s: ((V[J(f'{b}.{s}____tail')].mean(0) - [0, gy, 0]) * .1).round(5).tolist() for s in 'LR' for n, b in [('fj', 'finger3-3'), ('th', 'finger1-3'), ('to', 'toe2-3')]}; tip['head'] = ((V[J('head____tail')].mean(0) - [0, gy, 0]) * .1).round(5).tolist()
    with open(f'{RA}/{ten}.raw', 'wb') as fo:
        for x, t in (('p', 'f4'), ('n', 'f4'), ('u', 'f4'), ('m', 'u1'), ('k', 'u1'), ('j', 'u1'), ('w', 'f4')): fo.write(E[x].astype(t).tobytes())
        fo.write(I.astype('u4').tobytes())
    json.dump(dict(ten=ten, nv=len(E['p']), ni=len(I), bones=BONES, j=jt, tip=tip, cao=float(E['p'][:, 1].max())), open(f'{RA}/{ten}.json', 'w')); print(ten, 'đỉnh', len(E['p']), 'tam giác', len(I) // 3, 'cao', round(float(E['p'][:, 1].max()), 3), 'tỉ lệ ảnh', round(k, 3), flush=True)
