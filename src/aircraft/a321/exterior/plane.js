// Vỏ ngoài Hạc 220: thân 44,5 m, cánh có tấm chắn đầu cánh, năm cánh tà trước, cánh tà sau hai khe, động cơ tròn với đảo chiều bốn cửa bật.
import * as THREE from 'three'; import { V, loft, lathe, cyl, tube, plate, merge, mesh, canvasTex } from '../../../world/kit.js'; import { COL, horns } from '../../../world/brand.js'; import { wingTex } from '../../../exterior/paint.js'; import { clamp } from '../../../systems/atmos.js';
import { Airframe, D, S, lerp, cs, wuv } from '../../../exterior/airframe.js'; import { skin, finTex, PANES } from './livery.js'; import { NOSE, FL, F, W, R, fusePt } from './form.js'; import { cabin } from './cabin.js';
const { at, wp, ring, WL } = W, FY = [6.32, 9.1, 11.9], SP = [[3.7, 6.2], [6.6, 8.1], [8.15, 9.65], [9.7, 11.2], [11.25, 12.75]], SL = [[2.4, 5.1], [6.25, 8.7], [8.76, 11.2], [11.26, 13.7], [13.76, 16.3]], E = { y: 5.75, f: 4.75, u: -1.62 };
const K = { NOSE, FL, F, W, gear: { nose: 15.55, main: [-1.35, 3.80], top: [-1.35, -.98], drop: 3.42, rw: [.375, .584], tw: [.22, .45], gap: [.25, .465], bay: [3.95, 6.3], oy: .17, well: [.92, 1.35, 2.18, 1.66, -.15] }, fin: { flip: true, Z0: 2.25, Z1: 8.43, L0: -16.6, L1: -21.75, C0: 5.75, C1: 1.85, w: -9.5 }, dorsal: { f: [-13.9, -18.1], y: 2.46, h: .64, w: [[0, .02], [.3, .08], [.6, .10], [.72, .07], [.85, .03], [1, .01]] }, hs: { piv: -20.9, y: 1.50, r: .30, b: 6.22, L0: -18.75, L1: -22.35, C0: 4.0, C1: 1.35, dih: 6 } };
export class Plane extends Airframe {
  constructor() {
    super(K, skin(), wingTex(), finTex(), COL.green); const { M } = this, G = this.group; this.shell(s => s < .12 ? .02 : s < 1 ? .07 : s < 7 ? .20 : s < 30 ? 1.2 : .5);
    this.add(loft([.215, .20, .15].map((r, i) => Array.from({ length: 20 }, (_, j) => S(NOSE - FL - i * .04, Math.cos(j / 20 * 6.2832) * r, 1.815 + Math.sin(j / 20 * 6.2832) * r * 1.08))), { caps: true, flip: true }), M.hot);
    // Bầu bụng ôm gốc cánh
    this.both(loft(cs(6.6, -7.4, 28).map((f, i) => { const t = i / 27, k = Math.sin(Math.PI * clamp(t, .001, .999)) ** .5; return Array.from({ length: 20 }, (_, j) => { const a = -Math.PI / 2 + j / 19 * Math.PI * .5; return S(f, Math.cos(a) * lerp(1.3, 2.18, k), -.15 + Math.sin(a) * lerp(1.38, 1.67, k)); }); }), { closed: false, uv: () => [.1, .1], flip: true }), M.green);
    // Hộp cánh, chừa chỗ cho cánh tà trước và sau
    this.both(merge([[1.0, 2.1, 0, 1], [2.1, 2.38, 0, .70], [2.38, 5.12, .11, .70], [5.12, 6.23, 0, .70], [6.23, 6.38, .11, .70], [6.38, 12.95, .11, .70], [12.95, 16.32, .11, .76], [16.32, 16.95, 0, 1]].map(([a, b, x0, x1]) => loft(cs(a, b, Math.max(3, Math.ceil((b - a) * 1.5))).map(y => ring(y, x0, x1)), { caps: true, uv: wuv, crease: .5 }))).toNonIndexed(), M.wing);
    // Tấm chắn đầu cánh hình mũi tên, chĩa lên và chĩa xuống
    { const y = 16.95, u = wp(y, .4, true).y - .05, L = at(WL, y), fe = dir => loft([[0, 0], [.35, .02], [.75, .055], [1, .09]].map(([t, o]) => { const h = dir > 0 ? .86 : .56, a = lerp(L + .02, L - 1.25, t), b = lerp(L - 1.56, L - 1.72, t), w = lerp(.055, .018, t); return Array.from({ length: 16 }, (_, j) => { const q = j / 16 * 6.2832; return S((a + b) / 2 + Math.cos(q) * (a - b) / 2, y + o * dir * 1.2 + Math.sin(q) * w, u + dir * h * t); }); }), { caps: true, crease: .7, flip: dir > 0, uv: () => [.5, .02] }); this.both(merge([fe(1), fe(-1)]), M.green); this.tip = [L - .25, y, u]; }
    SL.forEach(([a, b], i) => this.pair('slat' + i, W.slat(a, b)));
    // Cánh tà sau: tấm chính chạy lùi, tấm nhỏ ở mép sau gập thêm
    this.tabs = []; for (const [n, a, b] of [['flapI', 2.12, 6.34], ['flapO', 6.44, 12.9]]) { const L = this.pair(n, W.te(a, b, .70, .70, .885)), t = W.te(a, b, .88), q = this.pair(n + 'T', t); q.forEach((k, i) => { k.p.position.sub(L[i].p.position); L[i].p.add(k.p); this.tabs.push(k); }); delete this.mv[n + 'T']; }
    this.pair('ail', W.te(13.02, 16.28, .76)); SP.forEach(([a, b], i) => this.pair('sp' + i, W.spo(a, b))); for (const y of FY) this.pair('fair' + y, W.fair(y));
    this.engines(); this.tail(); this.gear(); this.lights();
    // Ăng-ten, ống đo tốc độ, gạt nước nằm ở chân kính
    for (const [s, t] of [[8.6, 1], [16.5, 1], [25, 1], [22.5, -1], [12, -1]]) { const p = fusePt(s, t > 0 ? Math.PI / 2 : -Math.PI / 2); this.add(loft([0, 1].map(k => [[.22, 0], [.05, .018], [-.2, 0], [.05, -.018]].map(([f, r]) => S(-p.z + f * (1 - k * .4) - k * .12, r, p.y + t * k * .31))), { caps: true, flip: t < 0 }), M.white); }
    for (const [s, a] of [[3.1, -.27], [3.1, -.42], [4.0, -.54]]) for (const k of [1, -1]) { const p = fusePt(s, a); p.x *= k; this.add(merge([cyl(p, p.clone().add(V(k * .1, -.01, 0)), .012), cyl(p.clone().add(V(k * .1, -.01, .02)), p.clone().add(V(k * .1, -.01, -.2)), .012, .008)]), M.metal); }
    { const [a, b, c, d] = PANES[0], pt = (u, v, h, k) => { const e = [0, 1].map(i => lerp(lerp(a[i], b[i], u), lerp(d[i], c[i], u), v)), ang = e[1] / R, p = fusePt(e[0], ang); return V((p.x + Math.cos(ang) * h * .6) * k, p.y + h * .8, p.z - h * .8); }; for (const k of [1, -1]) { const P = [[.09, -.20, .020], [.26, -.10, .026], [.60, -.045, .026], [.93, -.02, .020]].map(([u, v, h]) => pt(u, v, h, k)); this.add(merge([tube(P, .0065, 14, 6), cyl(P[1].clone().lerp(P[2], .2), P[3], .009, .006, 6), cyl(P[0].clone().add(V(0, -.05, .03)), P[0].clone().add(V(0, .010, 0)), .018)]), M.dark); } }
    this.cab = cabin(); G.add(this.cab);
  }
  engines() {
    const { M } = this; this.revs = []; for (const s of [1, -1]) {
      const g = new THREE.Group(), add = (q, m) => this.add(q, m, g); g.position.copy(S(E.f, E.y * s, E.u)); this.group.add(g); const lp = (p, o) => lathe(p, 60, o);
      add(lp([[.24, .87], [.10, .895], [.01, .965], [0, 1.0], [.05, 1.055], [.18, 1.10], [.34, 1.13]]), M.metal); add(lp([[.34, 1.13], [.95, 1.175], [1.7, 1.18], [2.02, 1.155], [2.03, 1.12]]), M.green); add(lp([[3.0, .985], [3.05, 1.01], [3.5, .905], [3.51, .88]]), M.green); add(lp([[2.0, 1.02], [2.6, 1.0], [3.06, .94]]), M.dark); add(lp([[.24, .87], [.55, .865], [.95, .875], [1.12, .88]], { flip: false }), M.metal);
      add(lp([[2.3, .69], [3.4, .67], [4.05, .56], [4.62, .44], [4.63, .415], [4.05, .40]]), M.hot); add(lp([[3.9, .34], [4.55, .27], [5.2, .04], [5.23, 0]]), M.hot); add(lp([[3.51, .88], [2.7, .92], [1.35, .885]], { flip: true }), M.dark); add(lathe([[1.10, .88], [1.11, .22]], 40, { flip: false }), M.dark); this.fan(g, 36, 1.12, .82);
      // Bốn cửa đảo chiều: đóng thì phẳng với vỏ, mở thì vểnh ra chặn luồng quạt
      const rv = []; for (let i = 0; i < 4; i++) { const m = (i + .5) * Math.PI / 2, zs = cs(0, 1, 7), row = (t, o) => Array.from({ length: 13 }, (_, j) => { const a = m + (j / 12 - .5) * (Math.PI / 2 - .10), z = lerp(2.03, 3.04, t), r = lerp(1.155, 1.008, t ** 1.25) - o; return V(Math.cos(a) * r, Math.sin(a) * r, z); }), geo = loft([...zs.map(t => row(t, 0)), ...zs.reverse().map(t => row(t, .05))], { closed: false, crease: .4, flip: true }), h = V(Math.cos(m) * 1.0, Math.sin(m) * 1.0, 2.62), p = new THREE.Group(); geo.translate(-h.x, -h.y, -h.z); p.position.copy(h); (M.cowl2 ||= Object.assign(M.green.clone(), { side: THREE.DoubleSide })); p.add(mesh(geo, M.cowl2)); g.add(p); rv.push({ p, ax: V(-Math.sin(m), Math.cos(m), 0) }); } this.revs.push(rv);
      // Giá treo, vây tạo xoáy phía thân
      const top = wp(E.y, .1, false).y; this.add(loft([[E.u + 1.0, 4.0, -.2], [E.u + 1.2, 3.3, -1.5], [top + .03, .95, -2.5]].map(([u, a, b]) => cs(0, 1, 9).map(t => [t, 1]).concat(cs(1, 0, 9).slice(1, -1).map(t => [t, -1])).map(([t, k]) => S(lerp(a, b, t), E.y * s + k * .20 * Math.sin(Math.PI * clamp(t * .92 + .04, 0, 1)) ** .7, u))), { caps: true }), M.wing); M.wing.side = THREE.DoubleSide;
      { const a = s > 0 ? Math.PI - .62 : .62, q = plate([[0, 0], [.85, 0], [.85, .22], [.55, .24]], .012, .003).rotateY(-Math.PI / 2).rotateZ(a - Math.PI / 2).translate(Math.cos(a) * 1.16, Math.sin(a) * 1.16, .75); add(q, M.green); }
      // Dấu hãng trên vỏ động cơ, phía ngoài
      { const q = new THREE.PlaneGeometry(1.0, .62, 10, 8), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getY(i) / 1.18 + .20; p.setXYZ(i, Math.cos(a) * 1.186 * s, Math.sin(a) * 1.186, 1.32 - p.getX(i) * s); } q.computeVertexNormals(); g.add(mesh(q, this.logo ||= new THREE.MeshStandardMaterial({ transparent: true, roughness: .3, map: canvasTex(256, 164, c => horns(c, 84, 110, 92)), polygonOffset: true, polygonOffsetFactor: -2 }), false)); }
    }
  }
  cabPow(ac) { return ac.elec.ac.some(Boolean) && ac.sw.commercial !== 'OFF'; } logoOn(ac) { return ac.cab.logo; }
  lights() {
    const [f, y, u] = this.tip; this.L = { navL: S(f, -y - .03, u), navR: S(f, y + .03, u), tail: S(NOSE - FL - .1, 0, 1.9), strobeL: S(f - .2, -y - .04, u), strobeR: S(f - .2, y + .04, u), beaconT: S(2.0, 0, 2.66), beaconB: S(-.5, 0, -1.95), ldgL: S(2.75, -2.6, -1.28), ldgR: S(2.75, 2.6, -1.28), rtL: S(15.7, -.18, -2.0), rtR: S(15.7, .18, -2.0), taxi: S(15.72, 0, -2.2), logoL: S(-20.6, -3.9, 2.0), logoR: S(-20.6, 3.9, 2.0) }; this.beacons();
    // Hai đèn hạ cánh thò ra dưới gốc cánh
    this.ldg = [-1, 1].map(s => { const p = new THREE.Group(); p.position.copy(S(2.7, 2.6 * s, -1.20)); p.add(mesh(lathe([[-.02, 0], [0, .09], [.10, .10], [.12, 0]], 24), this.M.glass)); this.group.add(p); return p; });
  }
  update(ac, f, dt) {
    const s = ac.surf, e = f.surf, fl = s.flap, a = fl * D, x = clamp(fl <= 10 ? fl * .06 : .6 + (fl - 10) * .027, 0, 1), tab = clamp(fl - 8, 0, 20) * 1.1 * D, sl = s.slat / 27, gs = s.gs ?? 0, sb = s.spoiler || 0;
    this.rot('flapI', a, x * .80, -x * .13); this.rot('flapO', a, x * .62, -x * .11); for (const q of this.tabs) q.p.quaternion.setFromAxisAngle(q.ax, tab * q.s); for (const y of FY) this.rot('fair' + y, a * .7);
    this.rot('ail', k => clamp(-e.a * k * 22 * D + (fl > .5 ? 5 * D : 0), -.44, .44)); SL.forEach((_, i) => this.rot('slat' + i, -s.slat * D * .95, -sl * .33, -sl * .14));
    SP.forEach((_, i) => this.rot('sp' + i, k => -Math.min(50, Math.max(gs * 50, i >= 1 && i <= 3 ? sb * 40 : 0) + (i ? clamp(e.a * k - .12, 0, 1) * 35 * (1 - gs) : 0)) * D));
    this.rud.p.quaternion.setFromAxisAngle(this.rud.ax, -(e.r || 0) * 25 * D); for (const q of this.stab) { q.piv.rotation.x = -ac.sw.pitchTrim * D; q.p.quaternion.setFromAxisAngle(q.ax, -(e.e || 0) * 24 * D); }
    this.revs.forEach((r, i) => { const v = ac.engines[i ? 0 : 1].rev || 0; for (const q of r) q.p.quaternion.setFromAxisAngle(q.ax, -v * 52 * D); }); this.ldg.forEach((p, i) => { p.rotation.x = -(1 - ac.cab.land[i]) * 1.4; });
    this.tickFans([ac.engines[1], ac.engines[0]], 5000, dt); this.tickGear(s, f, dt);
  }
}
