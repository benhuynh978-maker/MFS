"""Vẽ lại các ô ảnh nền có vạch vào bến đã kéo về đúng tim (hàm lead trong src/game/taxi.js), ghi thành t/L<ô>.webp. Chỉ máy có geom.line nạp các ô này.
Chạy: .venv/Scripts/python tools/detail_lead.py   (gọi Node để lấy vạch)"""
import sys, json, pickle, subprocess, concurrent.futures as cf
sys.path.insert(0, 'tools')
import detail as D
JS = "import('./tools/shift.mjs').then(async({APT})=>{const {lead}=await import('./src/game/taxi.js'),L=lead(APT),o={};for(const k in APT)o[k]=APT[k].marksC.map((m,i)=>[m,L[k].marksC[i]]).filter(([a,b])=>JSON.stringify(a)!==JSON.stringify(b)).map(v=>[v,APT[k].o]);console.log(JSON.stringify(o))})"
def moved(): return json.loads(subprocess.run(['node', '-e', JS], capture_output=True, text=True, check=True).stdout.strip().splitlines()[-1])
def init(mv):
    D.init(); D.OUT = 'data/world/t/L'
    for k, L in mv.items():
        m = D.S['m' + k]
        for (a, b), o in L:
            P = [a[1][0][0] + o[0], a[1][0][1] + o[1]]; n = [i for i, q in enumerate(m) if q[0] == a[0] and len(q[1]) == len(a[1]) and abs(q[1][0][0] - P[0]) < .02 and abs(q[1][0][1] - P[1]) < .02]; assert len(n) == 1, (k, P, n)
            mv_ = lambda r: [(x + o[0], y + o[1]) for x, y in r]; m[n[0]] = (b[0], mv_(b[1]), [mv_(h) for h in b[2] or []])
        D.S['t' + k] = D.STRtree([D.Polygon(q) for _, q, _h in m])
def ten(a):   # tile() ghi ra OUT/l_i_j, nên đặt OUT rồi đổi tên bằng cách nối chuỗi
    return D.tile(a)
if __name__ == '__main__':
    import os, glob, shutil
    mv = moved()
    # chỉ vùng vạch thật sự đổi: phần khác nhau giữa hình cũ và mới
    df = D.unary_union([D.Polygon([(x + o[0], y + o[1]) for x, y in a[1]], [[(x + o[0], y + o[1]) for x, y in h] for h in a[2] or []]).buffer(0).symmetric_difference(D.Polygon([(x + o[0], y + o[1]) for x, y in b[1]], [[(x + o[0], y + o[1]) for x, y in h] for h in b[2] or []]).buffer(0)).buffer(.3) for L in mv.values() for (a, b), o in L])
    meta = json.load(open('data/world/meta.json')); J = []
    for q in meta['detail']:
        l, i, j = map(int, q.split('_'))
        if l > -3: continue
        sz = 5120 * 2. ** l; x, y = D.X0 + i * sz, D.Y1 - j * sz
        if df.intersects(D.box(x, y - sz, x + sz, y)): J.append((l, i, j))
    shutil.rmtree('data/world/t/L', ignore_errors=True); os.makedirs('data/world/t/L')
    with cf.ProcessPoolExecutor(4, initializer=init, initargs=(mv,)) as ex: sz = sum(ex.map(ten, J))
    for f in glob.glob('data/world/t/L*.webp'): os.remove(f)
    for f in glob.glob('data/world/t/L/*.webp'): os.replace(f, 'data/world/t/L' + os.path.basename(f))
    os.rmdir('data/world/t/L'); meta['lead'] = [f'{l}_{i}_{j}' for l, i, j in J]; json.dump(meta, open('data/world/meta.json', 'w')); print(len(J), 'ô', round(sz / 1e6, 1), 'MB')
