// Máy bay thân hẹp hai động cơ, hình dáng tự dựng. Trục cục bộ: x phải, y lên, z ngược hướng bay. Gốc trùng gốc mô hình vật lý.
import * as THREE from 'three'; import { V, loft, lathe, cyl, tube, merge, mesh, canvasTex, toCreasedNormals } from '../../../world/kit.js'; import { fuselage, finTex, wingTex, COL, FL, horns } from './livery.js'; import { clamp } from '../../../systems/atmos.js'; import { cabin } from './cabin.js';
import { Airframe, body, wing, hingeObj, mirror, D, S, lerp, cs, thk, up, lo, wuv } from '../../../exterior/airframe.js'; export { mirror };
export const NOSE = 18.2;
// s, đỉnh, đáy, nửa rộng
const PROF = [[0, -.62, -.70, .02], [.08, -.42, -.89, .235], [.3, -.20, -1.04, .43], [.7, .06, -1.20, .68], [1.2, .34, -1.36, .92], [1.75, .72, -1.48, 1.13], [2.3, 1.18, -1.57, 1.30], [2.9, 1.62, -1.63, 1.46], [3.6, 1.93, -1.68, 1.61], [4.6, 2.12, -1.72, 1.75], [6, 2.23, -1.75, 1.85], [7.6, 2.25, -1.76, 1.88], [25.5, 2.25, -1.76, 1.88], [28, 2.25, -1.52, 1.83], [31, 2.22, -.86, 1.60], [34, 2.12, .02, 1.17], [36.6, 1.98, .72, .74], [38.6, 1.78, 1.12, .38], [39.5, 1.62, 1.28, .17]];
const F = body(NOSE, PROF, (s, t, b) => s < 7.6 ? lerp((t + b) / 2, .25, clamp(s / 7.6, 0, 1)) : s > 25.5 ? (t + b) / 2 + (0.25 - (2.25 - 1.76) / 2) * clamp(1 - (s - 25.5) / 6, 0, 1) : .25); export const { pT, pB, pW, fusePt } = F;
// Mặt bằng cánh theo sải y: mép trước, dây cung, cao, dày, xoắn
const W = wing({ Y: [1.2, 1.88, 5.8, 16.7], L: [6.35, 5.35, 3.12, -2.55], C: [8.6, 7.75, 5.25, 1.62], T: [.155, .15, .125, .105], u0: -1.02, y0: 1.88, dih: 6, tw: [1.6, -1.8, 15.5] }), FY = [4.05, 7.3, 10.4], { at, WL } = W; export const { wp, ring } = W;
const K = { NOSE, FL, F, W, gear: { nose: 14.2, main: [-1.35, 2.86], top: [-1.55, -1.0], drop: 3.12, rw: [.345, .565], tw: [.2, .4], gap: [.19, .43], bay: [3.05, 5.35], oy: 0, well: [.72, 1.35, 2.12, 1.86, -.25] }, fin: { Z0: 1.95, Z1: 9.45, L0: -11.3, L1: -17.35, C0: 6.6, C1: 2.0, w: -9.6 }, dorsal: { f: [-6.8, -11.6], y: 2.18, h: 1.05 }, hs: { piv: -17.1, y: 1.25, r: .35, b: 7.17, L0: -14.9, L1: -18.75, C0: 4.35, C1: 1.35, dih: 7 } };
export class Plane extends Airframe {
  constructor() {
    super(K, fuselage(), wingTex(), finTex(), COL.green); const { M } = this, G = this.group; this.shell(s => s < .12 ? .02 : s < 1 ? .07 : s < 8 ? .22 : s < 25 ? 1.2 : .5);
    this.add(loft([.17, .15, .11].map((r, i) => Array.from({ length: 20 }, (_, j) => S(NOSE - FL - i * .03, Math.cos(j / 20 * 6.2832) * r, 1.45 + Math.sin(j / 20 * 6.2832) * r))), { caps: true, flip: true }), M.hot);
    // Bầu cánh dưới bụng
    this.both(loft(cs(7.4, -6.2, 26).map((f, i) => { const t = i / 25, k = Math.sin(Math.PI * clamp(t, .001, .999)) ** .55; return Array.from({ length: 20 }, (_, j) => { const a = -Math.PI / 2 + j / 19 * Math.PI * .5; return S(f, Math.cos(a) * lerp(1.2, 2.12, k), -.25 + Math.sin(a) * lerp(1.42, 1.86, k)); }); }), { closed: false, uv: () => [.1, .1], flip: true }), M.green);
    // Cánh: hộp chính cắt sẵn chỗ slat, flap
    const B = [[1.2, 1.95, 0, 1], [1.95, 5.75, .0, .735], [5.75, 11.75, .11, .735], [11.75, 15.7, .11, .77], [15.7, 16.7, 0, 1]], box_ = B.map(([a, b, x0, x1]) => loft(cs(a, b, Math.max(3, Math.ceil((b - a) * 1.5))).map(y => ring(y, x0, x1)), { caps: true, uv: wuv, crease: .5 })); this.both(merge(box_).toNonIndexed(), M.wing);
    // Cánh vểnh
    { const a = 16.7, r = [], n = 12; for (let i = 0; i <= n; i++) { const t = i / n, ang = t * 78 * D, rad = .9, y = a + Math.sin(ang) * rad + Math.max(0, t - .55) * .25, z = (1 - Math.cos(ang)) * rad + (t > .5 ? (t - .5) * 2 * 1.55 : 0), c = lerp(1.62, .55, t), le = at(WL, a) - t * 1.75, zz = wp(a, .3, true).y - .05 + z, N = 14; const cn = V(-Math.sin(ang), Math.cos(ang), 0), R_ = []; for (let k = N - 1; k >= 0; k--) { const x = k / (N - 1), p = S(le - x * c, y, zz); R_.push(p.addScaledVector(cn, up(x, .1) * c)); } for (let k = 1; k < N; k++) { const x = k / (N - 1), p = S(le - x * c, y, zz); R_.push(p.addScaledVector(cn, lo(x, .1) * c)); } r.push(R_); } this.both(loft(r, { caps: true, uv: () => [.5, .02] }), M.green); this.tip = [at(WL, a) - .6, a + .8, wp(a, .3, true).y + .35]; }
    this.pair('flapI', W.te(1.98, 5.72, .70)); this.pair('flapO', W.te(5.78, 11.7, .70)); this.pair('ail', W.te(11.8, 15.66, .77)); this.pair('slat1', W.slat(5.8, 9.0)); this.pair('slat2', W.slat(9.06, 12.3)); this.pair('slat3', W.slat(12.36, 15.68));
    this.pair('krug', (() => { const rg = cs(2.15, 4.0, 3).map(y => [.015, .05, .09, .09, .05, .015].map((x, i) => wp(y, x, false, i < 3 ? .004 : -.02))); return hingeObj(rg, wp(2.15, .015, false), wp(4.0, .015, false)); })());
    [[2.4, 3.95], [6.0, 7.35], [7.4, 8.75], [8.8, 10.15], [10.2, 11.55]].forEach(([a, b], i) => this.pair('sp' + i, W.spo(a, b))); for (const y of FY) this.pair('fair' + y, W.fair(y));
    this.engines(); this.tail(); this.gear(); this.lights();
    // Ăng-ten, ống pitot, gạt nước, cửa kính buồng lái
    for (const [s, t] of [[9.5, 1], [17, 1], [21.5, -1]]) { const p = fusePt(s, t > 0 ? Math.PI / 2 : -Math.PI / 2); this.add(loft([0, 1].map(k => [[.22, 0], [.05, .018], [-.2, 0], [.05, -.018]].map(([f, r]) => S(-p.z + f * (1 - k * .4) - k * .12, r, p.y + t * k * .33))), { caps: true, flip: t < 0 }), M.white); }
    for (const [s, a] of [[2.55, -.18], [2.85, -.32]]) for (const k of [1, -1]) { const p = fusePt(s, a); p.x *= k; this.add(merge([cyl(p, p.clone().add(V(k * .1, 0, 0)), .012), cyl(p.clone().add(V(k * .1, 0, .02)), p.clone().add(V(k * .1, 0, -.2)), .012, .008)]), M.metal); }
    // Cần gạt nước nằm nghỉ ở chân kính trước
    for (const k of [1, -1]) { const P = [[1.47, 2.78, .03], [1.50, 2.45, .05], [1.60, 1.95, .045], [1.70, 1.45, .035]].map(([s, q, h]) => { const p = fusePt(s, q / 1.95), c = fusePt(s, Math.PI / 2); p.y += h; p.z -= h * .8; p.x *= k; return p; }); this.add(merge([tube(P, .011, 14, 6), cyl(P[1].clone().lerp(P[2], .2), P[3], .018, .012, 6), cyl(P[0].clone().add(V(0, -.05, .03)), P[0].clone().add(V(0, .015, 0)), .028)]), M.dark); }
    this.cab = cabin(); G.add(this.cab);
  }
  engines() {
    const { M } = this, add = (g, m, p) => this.add(g, m, p), Y = 4.83, H = -1.50, F = 6.85; for (const s of [1, -1]) {
      const g = new THREE.Group(); g.position.copy(S(F, Y * s, H)); this.group.add(g); const sq = (pts, o) => { const q = lathe(pts, 56, o), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i); if (y < -.55) p.setY(i, y + (Math.abs(y) - .55) * .28 * clamp(1.6 - z * .7, 0, 1)); } return toCreasedNormals(q, .7); };
      const lip = sq([[.20, .775], [.08, .80], [.0, .87], [.0, .90], [.05, .96], [.16, 1.0], [.28, 1.02]]), cowl = sq([[.28, 1.02], [.8, 1.075], [1.5, 1.08], [2.2, 1.03], [2.9, .93], [3.35, .84], [3.36, .815]]), inner = sq([[.2, .775], [.5, .775], [.9, .785], [1.05, .79]], { flip: false }), core = lathe([[2.2, .62], [3.3, .60], [3.9, .50], [4.35, .40], [4.36, .375], [3.9, .36]]), plug = lathe([[3.7, .30], [4.3, .24], [4.9, .04], [4.93, .0]]), duct = lathe([[3.36, .815], [2.6, .84], [1.3, .80]], 48, { flip: true });
      add(lip, M.metal, g); const cm = mesh(cowl, M.green); g.add(cm); add(inner, M.metal, g); add(core, M.hot, g); add(plug, M.hot, g); add(duct, M.dark, g); add(lathe([[1.06, .79], [1.07, .2]], 40, { flip: false }), M.dark, g); this.cowl ||= []; this.cowl.push(cm);
      this.fan(g, 24, 1, .78);
      // Giá treo
      const py = loft([[H + .92, 6.0, 1.5], [H + 1.12, 5.5, .2], [-.78 + (Y - 1.88) * .105 + .02, 3.95, -1.9]].map(([u, a, b]) => cs(0, 1, 9).map(t => [t, 1]).concat(cs(1, 0, 9).slice(1, -1).map(t => [t, -1])).map(([t, k]) => S(lerp(a, b, t), Y * s + k * .19 * Math.sin(Math.PI * clamp(t * .92 + .04, 0, 1)) ** .7, u))), { caps: true }); const pm = mesh(s > 0 ? py : py, M.wing); pm.material = M.wing; this.group.add(pm); M.wing.side = THREE.DoubleSide;
      const lg = mesh(new THREE.PlaneGeometry(1.25, .8), this.logo ||= new THREE.MeshStandardMaterial({ transparent: true, roughness: .3, map: canvasTex(256, 164, (c) => horns(c, 84, 110, 92)), polygonOffset: true, polygonOffsetFactor: -2 }), false); { const q = lg.geometry = new THREE.PlaneGeometry(1.0, .62, 10, 8), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const z = 1.55 + p.getX(i) * -s * -1 * (s > 0 ? -1 : 1) * s, a = p.getY(i) / 1.09 + .22; p.setXYZ(i, Math.cos(a) * 1.086 * s, Math.sin(a) * 1.086, 1.55 + p.getX(i) * -s * 1); } q.computeVertexNormals(); } lg.position.set(0, 0, 0); g.add(lg);
    }
  }
  cabPow(ac) { return ac.elec.bus[0] || ac.elec.bus[1]; } logoOn(ac) { return ac.sw.logoLt === 'ON'; }
  lights() { // vị trí đèn (cục bộ) cho lights.js đọc
    const [f, y, u] = this.tip; this.L = { navL: S(f + .25, -y, u - .4), navR: S(f + .25, y, u - .4), tail: S(-21.35, 0, 1.45), strobeL: S(f + .1, -y, u - .4), strobeR: S(f + .1, y, u - .4), beaconT: S(1.0, 0, 2.38), beaconB: S(1.5, 0, -1.98), ldgL: S(5.05, -2.25, -.78), ldgR: S(5.05, 2.25, -.78), rtL: S(5.2, -2.05, -.86), rtR: S(5.2, 2.05, -.86), taxi: S(14.34, 0, -2.12), logoL: S(-16.4, -4.2, 1.85), logoR: S(-16.4, 4.2, 1.85) }; this.beacons(); }
  // Cập nhật từ lõi: surf (flap, le, gear, spoiler), cánh lái, N1
  update(ac, f, dt) {
    const s = ac.surf, fl = s.flap, a = clamp(fl <= 1 ? fl * 2.5 : fl <= 5 ? 2.5 + (fl - 1) * 2 : fl <= 15 ? 10.5 + (fl - 5) * .85 : 19 + (fl - 15) * .84, 0, 40) * D, ext = clamp(fl <= 1 ? fl * .25 : fl <= 5 ? .25 + (fl - 1) * .1 : fl <= 15 ? .65 + (fl - 5) * .025 : .9 + (fl - 15) * .004, 0, 1);
    const rot = (...a) => this.rot(...a); const e = f.surf;
    rot('flapI', a, ext * .95, -ext * .12); rot('flapO', a, ext * .72, -ext * .10); rot('ail', k => clamp(-e.a * k * 20 * D * 1 + (fl > 1 ? 0 : 0), -.36, .36)); for (const y of FY) rot('fair' + y, a * .62, 0, 0);
    const le = clamp(s.le ?? 0, 0, 1), full = fl > 5.5 ? 1 : .55; for (const n of ['slat1', 'slat2', 'slat3']) rot(n, -le * full * 24 * D * 1, -le * full * .34, -le * full * .13); rot('krug', le * 105 * D);
    for (let i = 0; i < 5; i++) rot('sp' + i, k => { const r = i && !s.gndSpoiler ? clamp(e.a * k, 0, 1) * (Math.abs(e.a) > .12 ? .32 : 0) : 0; return -clamp((s.gndSpoiler ? 1 : (i ? s.spoiler * .62 : 0)) + r, 0, 1) * 55 * D; });
    this.rud.p.quaternion.setFromAxisAngle(this.rud.ax, -(e.r || 0) * 24 * D); for (const q of this.stab) { q.piv.rotation.x = (ac.sw.stabTrim - 4) * 1.0 * D * -1 * -1; q.p.quaternion.setFromAxisAngle(q.ax, -(e.e || 0) * 22 * D); }
    this.tickFans([ac.engines[1], ac.engines[0]], 5175, dt); this.tickGear(s, f, dt);
  }
}
