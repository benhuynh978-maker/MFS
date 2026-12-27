// Khoang khách Hạc 220: vỏ trong ôm theo đường bao thân, trần, hộc, dải nút trên đầu, thảm, ghế. Số đo và chỗ đặt lấy ở plan.js.
import * as THREE from 'three'; import { V, loft, lathe, cyl, box, rbox } from '../../../world/kit.js'; import { F, NOSE, SAN, WINY, PITCH, DOORS } from '../exterior/form.js'; import { ROWS, BINS } from './plan.js'; import { cab, CB, EM, T } from './mat.js'; import { J, HUE, napGhe, triple, tripleDec, pair, pairDec } from './parts.js'; import { dec, atlas } from './decal.js'; import { furnish } from './furnish.js'; import * as SP from './space.js'; import { Ong } from './jet.js';
const lerp = (a, b, t) => a + (b - a) * t, cl = (v, a, b) => Math.max(a, Math.min(b, v)), D = Math.PI / 180;
export const S0 = 3.76, S1 = 38.1, WS = Array.from({ length: 54 }, (_, i) => 6.2 + i * PITCH), okWin = s => !DOORS.some(d => Math.abs(d.s - s) < .66);
// Nửa bề ngang mặt trong của vách tại (s, cao trên sàn h)
export const wx = (s, h) => { const y = h + SAN, t = F.pT(s), b = F.pB(s), c = F.mid(s, t, b), k = (y - c) / (y > c ? t - c : c - b); return F.pW(s) * Math.sqrt(Math.max(0, 1 - k * k)) - lerp(.13, .085, cl((h - 1.0) / .55, 0, 1)); };
export const Z = s => s - NOSE, P3 = (x, h, s) => V(x, h + SAN, Z(s));
// Mảng vách phẳng theo thân: hàng theo cao, cột theo dọc
const patch = (sd, s0, s1, H, d = 0, ns = 2) => loft(H.map(h => Array.from({ length: ns + 1 }, (_, i) => { const s = lerp(s0, s1, i / ns); return P3(sd * (wx(s, h) - d), h, s); })), { closed: false, crease: .9, flip: sd < 0 });
const rr = (w, h, r, n = 6) => { const P = []; for (const [cx, cy, a] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let i = 0; i <= n; i++) { const t = (a + i / n * 90) * D; P.push([cx * (w / 2 - r) + Math.cos(t) * r, cy * (h / 2 - r) + Math.sin(t) * r]); } return P; };
const WH = WINY - SAN, seq = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)), DADO = .34, TOP = 1.56;
// Vách có cửa sổ: một ô 0,533 m, lỗ bo tròn thụt ra kính ngoài
function winCell(L, sd, s0) {
  const at = ([z, y], d = 0) => P3(sd * (wx(s0 + z, WH + y) - d), WH + y, s0 + z), hw = PITCH / 2, lo = -.40, hi = .42;
  const I = rr(.292, .412, .115, 11), O = I.map(([a, b]) => { const k = Math.min(hw / Math.max(1e-4, Math.abs(a)), (b > 0 ? hi : -lo) / Math.max(1e-4, Math.abs(b))); return [a * k, b * k]; });
  // góc ô chữ nhật: kéo điểm gần góc nhất vào đúng góc
  for (const [x, y] of [[hw, hi], [-hw, hi], [-hw, lo], [hw, lo]]) { let q = 0, bd = 9; O.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; q = i; } }); O[q] = [x, y]; }
  L.push(T(loft([0, .12, .4, .7, 1].map(t => I.map((p, i) => at([lerp(p[0], O[i][0], t), lerp(p[1], O[i][1], t)], .006 * Math.exp(-t * 6)))), { crease: 1.2, flip: sd > 0 }), HUE.tuong, .62, 5));
  L.push(T(loft([[.292, .412, .115, .006], [.280, .400, .110, .004], [.266, .386, .104, -.012], [.254, .374, .100, -.040], [.248, .366, .098, -.075], [.240, .356, .098, -.105], [.232, .342, .098, -.128]].map(([w, h, r, d]) => rr(w, h, r, 11).map(p => at(p, d))), { crease: 1, flip: sd < 0 }), '#efece2', .5));
}
// Rèm kéo cửa sổ: tấm mỏng chạy trong rãnh, mép dưới có tay nắm. Gốc ở mép trên ô kính
const shade = () => J([T(box(.004, 1, .270, 0, -.5, 0), '#e4e0d4', .6), T(rbox(.010, .016, .110, .003, -.006, -.992, 0), '#d3cfc2', .45)]);
export class Cabin {
  // dan: dựng dần, gọi lam() từng lát ở vòng lặp khung hình; xong thì this.xong = true
  constructor(dan) { this.xong = false; this.it = this.lam(); if (!dan) this.het(); }
  het() { while (!this.xong) this.it.next(); return this; }
  *lam() {
    yield* napGhe(); this.group = new THREE.Group(); this.group.name = 'khoang'; this.group.visible = false; const m = this.m = cab(new THREE.MeshStandardMaterial()), t = this.tex = atlas(); this.md = cab(new THREE.MeshStandardMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: 2 })); this.md.depthWrite = false;
    const sh = new Uint8Array(54 * 2 * 4); this.sh = sh; for (let i = 0; i < 108; i++) sh[i * 4] = [0, 0, 0, 0, 26, 0, 60, 0, 0, 110, 0, 18, 0][(i * 7) % 13]; const q = this.tSh = new THREE.DataTexture(sh, 54, 2, THREE.RGBAFormat); q.minFilter = q.magFilter = THREE.NearestFilter; q.needsUpdate = true; CB.tShade.value = q; this.lod = []; yield* this.shell(m); yield; this.seats(m); this.bins(m); yield; this.psu(m); yield; this.items = yield* furnish(this); this.items.push(...this.binItems()); this.byId = Object.fromEntries(this.items.map(q => [q.id, q])); this.space = { ...SP, san: SAN, Z0: -NOSE }; this.xong = true;
  }
  add(L, m, cast = false) { const o = new THREE.Mesh(J(L), m); o.castShadow = cast; o.receiveShadow = true; this.group.add(o); return o; }
  inst(g, m, M, cast = true) { const o = new THREE.InstancedMesh(g, m, Math.max(1, M.length)); M.forEach((q, i) => o.setMatrixAt(i, q)); o.count = M.length; o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; this.group.add(o); return o; }
  // Món có ba mức chi tiết: mỗi khung hình chọn lại theo khoảng cách
  many(gs, m, M, R, cast = [true, false, false]) { const o = gs.map((g, i) => this.inst(g, m, M, cast[i])); this.lod.push({ o, M, R, p: M.map(q => V(0, 0, 0).setFromMatrixPosition(q)) }); return o; }
  *shell() {
    const L = [], wall = (sd, s0, s1, H, d = 0) => L.push(T(patch(sd, s0, s1, H, d, Math.max(2, Math.ceil((s1 - s0) / .4))), HUE.tuong, .62, 5));
    for (const sd of [-1, 1]) {
      yield; WS.forEach(s => { if (okWin(s)) winCell(L, sd, s); else for (const d of DOORS.slice(1, 3)) if (Math.abs(d.s - s) < .66) { const e = d.w / 2 + .04, a = s - PITCH / 2, b = s + PITCH / 2, l = Math.min(b, d.s - e), r = Math.max(a, d.s + e); if (l > a) wall(sd, a, l, seq(.57, 1.39, 6)); if (b > r) wall(sd, r, b, seq(.57, 1.39, 6)); } });
      const z0 = WS[0] - PITCH / 2, z1 = WS[53] + PITCH / 2, segs = []; let a = S0; for (const d of DOORS) { segs.push([a, d.s - d.w / 2 - .04]); a = d.s + d.w / 2 + .04; } segs.push([a, S1]);
      for (const [p, q] of segs) { // chân vách, phần trên cửa sổ, vách trơn hai đầu
        L.push(T(patch(sd, p, q, [0, .03, .30, DADO], .010, Math.ceil((q - p) / .5)), '#8f9187', .8, 1)); L.push(T(patch(sd, p, q, [DADO, DADO + .012, DADO + .02], .012, Math.ceil((q - p) / .5)), '#cfcabc', .5)); wall(sd, p, q, seq(DADO + .015, .572, 2)); wall(sd, p, q, [1.388, 1.45, 1.52, 1.60, 1.68]);
        const u = Math.max(p, S0), v = Math.min(q, z0); if (v > u) wall(sd, u, v, seq(.57, 1.39, 6)); const u2 = Math.max(p, z1); if (q > u2) wall(sd, u2, q, seq(.57, 1.39, 6));
        // khe gió hồi sát sàn
        const n = Math.floor((q - p) / PITCH); for (let i = 0; i < n; i++) { const c = p + (i + .5) * (q - p) / n; for (let k = 0; k < 4; k++) L.push(T(patch(sd, c - .17, c + .17, [.055 + k * .022, .064 + k * .022], .0125, 1), '#3b3d39', .9)); } }
      // đường ghép tấm vách mỗi hai cửa sổ
      for (let i = 0; i < 54; i += 2) { const s = WS[i] - PITCH / 2; if (DOORS.some(d => Math.abs(d.s - s) < .5)) continue; L.push(T(patch(sd, s - .0022, s + .0022, seq(.36, 1.5, 8), .0015, 1), '#a9a598', .8)); }
    }
    // Trần giữa: cong nhẹ, gờ hai bên, dải đèn giấu trong khe
    const cx = [-.575, -.56, -.50, -.40, -.2, 0, .2, .40, .50, .56, .575], cy = [2.118, 2.135, 2.158, 2.182, 2.196, 2.20, 2.196, 2.182, 2.158, 2.135, 2.118]; const nS = 33; for (let i = 0; i < nS; i++) { const a = lerp(S0, S1, i / nS), b = lerp(S0, S1, (i + 1) / nS); L.push(T(loft([a, b].map(s => cx.map((x, k) => P3(x, cy[k], s))), { closed: false, crease: .8 }), '#f1efe8', .7, 5, EM.tran)); }
    for (const sd of [-1, 1]) { L.push(T(loft([S0, S1].map(s => [[.575, 2.118], [.578, 2.150], [.60, 2.178], [.70, 2.182], [.78, 2.13]].map(([x, h]) => P3(sd * x, h, s))), { closed: false, crease: .5 }), '#f1efe8', .7, 0, EM.tran)); }
    yield; this.add(L, this.m); yield;
    // Sàn: thảm lối đi hai màu, ray ghế, vệt dạ quang dẫn đường
    const G = [], fl = (x0, x1, s0, s1, c, k = 3, r = .95, h = 0) => G.push(T(loft([s0, s1].map(s => [x0, x1].map(x => P3(x, h, s))), { closed: false }), c, r, k)); fl(-1.95, 1.95, S0, 5.64, '#5d6058', 5, .55); fl(-1.95, 1.95, 34.36, S1, '#5d6058', 5, .55); fl(-1.95, 1.95, 5.64, 34.36, '#39443f'); fl(-.235, .235, 10.76, 34.36, '#2c3632', 3, .95, .0012); for (const sd of [-1, 1]) { for (const x of [.245]) G.push(T(box(.007, .003, 23.5, sd * x, SAN + .002, Z(22.5)), '#d8e6b8', .6, 0, EM.san)); }
    this.add(G, this.m);
  }
  seats(m) {
    const A = ROWS.filter(r => r.zone !== 'biz'), g = [1, -1].map(sd => [0, 1, 2].map(l => triple(l, sd))); this.tri = g[0].map(q => q.attributes.position.count / 3);
    for (const sd of [-1, 1]) this.many(g[sd < 0 ? 0 : 1], m, A.map(r => new THREE.Matrix4().makeTranslation(sd * (r.o - r.w / 2), SAN, Z(r.s)).multiply(new THREE.Matrix4().makeScale(r.w / 1.58, 1, 1))), [3.0, 7.5]);
    const U = ROWS.filter(r => r.zone === 'biz'), u = [1, -1].map(sd => [0, 1, 2].map(l => pair(l, sd))), at = r => new THREE.Matrix4().makeTranslation(r[0] * (r[1].o - r[1].w / 2), SAN, Z(r[1].s)); this.two = u[0].map(q => q.attributes.position.count / 3); for (const sd of [-1, 1]) this.many(u[sd < 0 ? 0 : 1], m, U.map(r => at([sd, r])), [3.2, 7.5]); this.many([pairDec()], this.md, [-1, 1].flatMap(sd => U.map(r => at([sd, r]))), [6.5], [false])[0].renderOrder = 2;
    this.dc = this.many([tripleDec()], this.md, [-1, 1].flatMap(sd => A.map(r => new THREE.Matrix4().makeTranslation(sd * (r.o - r.w / 2), SAN, Z(r.s)).multiply(new THREE.Matrix4().makeScale(r.w / 1.58, 1, 1)))), [6.5], [false])[0]; this.dc.renderOrder = 2;
  }
  bins(m) {
    const E = BINS.filter(b => b.s0 > 10), len = E[0].s1 - E[0].s0 - .006, z0 = -len / 2, z1 = len / 2;
    const face = [[.900, 1.652], [.892, 1.664], [.886, 1.70], [.8855, 1.74], [.884, 1.78], [.8775, 1.825], [.866, 1.87], [.849, 1.916], [.825, 1.962], [.796, 2.006], [.762, 2.046], [.720, 2.084], [.672, 2.112]];
    // Cánh hộc: vỏ cong, tay nắm chìm ở giữa mép dưới; gốc ở bản lề trên
    const HG = [.690, 2.112], rows = z => face.map(([x, h]) => V(x - HG[0], h - HG[1], z)), inn = z => [...face].reverse().map(([x, h]) => V(x - HG[0] + .022, h - HG[1] - .004, z)), dg = (n, det) => J([T(loft([z0 + .002, z0 + .010, ...(n ? [0] : []), z1 - .010, z1 - .002].map((z, i, a) => { const e = i === 0 || i === a.length - 1 ? .006 : 0; return [...rows(z).map(p => p.add(V(e, 0, 0))), ...inn(z)]; }), { caps: true, crease: .7 }), '#ece9df', .36), ...(det ? [T(rbox(.012, .034, .170, .008, .894 - HG[0], 1.700 - HG[1], 0), '#8f8c83', .5), T(rbox(.014, .022, .150, .006, .888 - HG[0], 1.697 - HG[1], 0), '#d9d5c8', .35)] : [])]);
    // Thân hộc: đáy, lưng, nóc, hai vách bên
    const body = J([T(loft([z0, z1].map(z => [[.900, 1.650], [.915, 1.636], [1.03, 1.632], [1.03, 1.66], [.915, 1.668]].map(([x, h]) => V(x, h, z))), { crease: .5, caps: true }), '#ece9df', .45), T(loft([z0, z1].map(z => [[.915, 1.668], [1.40, 1.660], [1.41, 1.70], [1.40, 1.87], [1.21, 2.00], [1.04, 2.08], [.80, 2.13], [.69, 2.118]].map(([x, h]) => V(x, h, z))), { closed: false, crease: .5 }), '#b9b6ab', .7), ...[z0, z1].map(z => T(new THREE.ShapeGeometry(new THREE.Shape([[.905, 1.655], [1.40, 1.655], [1.41, 1.70], [1.40, 1.87], [1.21, 2.00], [1.04, 2.08], [.80, 2.13], [.69, 2.118], [.762, 2.046], [.825, 1.962], [.866, 1.87], [.884, 1.78]].map(p => new THREE.Vector2(...p)))).translate(0, 0, z), '#c9c6bb', .6))]);
    const mir = new THREE.Matrix4().makeScale(-1, 1, 1), at = (b, x = 0, h = 0) => { const q = new THREE.Matrix4().makeTranslation(x, h + SAN, Z((b.s0 + b.s1) / 2)); return b.side < 0 ? mir.clone().multiply(q) : q; }, sc = b => new THREE.Matrix4().makeScale(1, 1, (b.s1 - b.s0 - .006) / len);
    this.inst(body, m, BINS.map(b => at(b).multiply(sc(b))), false); this.binM = (b, v) => at(b, ...HG).multiply(new THREE.Matrix4().makeRotationZ(-1.22 * v * v * (3 - 2 * v))).multiply(sc(b)); this.binD = this.many([dg(1, 1), dg(0, 0)], m, BINS.map(b => this.binM(b, 0)), [9], [false, false]);
  }
  binItems() { const l = this.lod.find(q => q.o === this.binD); return BINS.map((b, i) => ({ id: b.id, name: 'Hộc hành lý', kind: 'hoc', p: [b.side * .86, 1.74, (b.s0 + b.s1) / 2], T: .8, r: .46, v: 0, to: 0, b, pose: v => { l.M[i] = this.binM(b, v); this.key = null; } })); }
  open(id) { return this.byId[id]?.v ?? 0; }
  // Chạy các món đang mở đóng
  tick(dt, app) { const d = app.sim.ac.doors; for (const q of this.items) { if (q.kind === 'cua' || q.kind === 'thoat') q.to = d[q.id] ? 1 : 0; if (q.v === q.to) continue; q.v = q.to > q.v ? Math.min(q.to, q.v + dt / q.T) : Math.max(q.to, q.v - dt / q.T); q.pose(q.v); } this.items.forEach(q => q.arm?.(app.sim.ac.slide)); for (let i = 0; i < 8; i++) CB.uDoor.value[i] = this.byId[`${(i >> 1) + 1}${i & 1 ? 'R' : 'L'}`].v; }
  label(q, app) { const mo = q.to < .5; if (q.kind === 'cua' || q.kind === 'thoat') return `${mo ? 'Mở' : 'Đóng'} ${q.name.toLowerCase()}${mo && app.sim.ac.slide ? ', đang gài cầu trượt' : ''}`; return `${q.kind === 'xe' ? mo ? 'Kéo' : 'Đẩy' : q.kind === 'ghetv' ? mo ? 'Hạ' : 'Gập' : q.kind === 'rem' ? mo ? 'Kéo kín' : 'Mở' : mo ? 'Mở' : 'Đóng'} ${q.name.toLowerCase()}`; }
  // Bấm dùng một món. Trả về câu nhắc nếu không làm được
  use(q, app) {
    const { sim } = app, { ac, env } = sim, mo = q.to < .5; if (q.kind === 'cua' || q.kind === 'thoat') { if (!env.onGround || ac.air?.diff > .3) return 'Cửa bị chênh áp ghì chặt, không mở được khi đang bay.'; if (mo && sim.f.gs > .3) return 'Máy bay đang chạy, không mở cửa.'; if (mo && ac.slide && !(performance.now() - this.hoi < 5000 && this.hoiQ === q)) { this.hoi = performance.now(); this.hoiQ = q; return 'Cửa đang gài cầu trượt, mở là bung. Nhấn U lần nữa nếu thật sự muốn thoát hiểm.'; } if (mo && ac.slide) this.bung?.(q, app); ac.doors[q.id] = mo; app.audio?.khoang?.('cua', mo, q); return; }
    if (q.kind === 'ck' && mo && ac.sw.ckptDoor === 'LOCK' && app.walk.p.s > 3.8) return 'Buồng lái đang khoá cửa (COCKPIT DOOR ở LOCK).'; if (q.kind === 'wc' && q.ban && mo) return 'Nhà vệ sinh đang có người.'; q.to = mo ? 1 : 0; app.audio?.khoang?.(q.kind, mo, q);
  }
  psu(m) {
    // Tấm đáy dưới hộc chạy suốt, mỗi hàng một cụm: đèn đọc, ba núm gió, nút gọi, loa, biển báo
    const L = [], sl = x => lerp(1.632, 1.590, (x - 1.03) / .43); for (const sd of [-1, 1]) for (const [a, b] of [[5.70, 10.68], [10.78, 34.34]]) { const n = Math.ceil((b - a) / .5); L.push(T(loft([1.03, 1.45].map(x => seq(a, b, n).map(s => P3(sd * Math.min(x, wx(s, 1.60) + .02), sl(x), s))), { closed: false }), '#dcd8cc', .55)); L.push(T(loft([[1.450, 1.590], [1.452, 1.572], [1.462, 1.562], [1.49, 1.560]].map(([x, h]) => seq(a, b, n).map(s => P3(sd * Math.min(x, wx(s, 1.57) + .03), h, s))), { closed: false, crease: .5 }), '#e6e2d6', .5)); L.push(T(loft([[1.462, 1.5605], [1.488, 1.5585]].map(([x, h]) => seq(a, b, n).map(s => P3(sd * Math.min(x, wx(s, 1.57) + .02), h, s))), { closed: false }), '#ffffff', .5, 0, EM.hat)); }
    this.add(L, m);
    const tilt = Math.atan2(.042, .43), U = g => g.rotateZ(-tilt).translate(1.235, 1.611, 0), G = [T(U(rbox(.375, .016, .300, .008, 0, -.004, 0)), '#e2ded2', .5), T(U(box(.372, .002, .0022, 0, -.0125, -.045)), '#8c897e', .8), T(U(box(.372, .002, .0022, 0, -.0125, .060)), '#8c897e', .8)];
    for (const k of [-1, 0, 1]) { const x = k * .105; G.push(T(U(lathe([[0, .028], [.005, .028], [.008, .024], [.004, .019]], 22).rotateX(Math.PI / 2).translate(x, -.012, .105)), '#6d6b64', .4), T(U(new THREE.CircleGeometry(.019, 18).rotateX(Math.PI / 2).translate(x, -.0135, .105)), '#fff6e2', .3, 0, EM.doc)); G.push(T(U(lathe([[0, .030], [.006, .030], [.011, .025], [.012, .019], [.022, .015], [.026, .010], [.027, 0]], 22).rotateX(Math.PI / 2).translate(x, -.012, .007)), '#b5b2a8', .35), T(U(lathe([[.0265, .006], [.028, 0]], 14).rotateX(Math.PI / 2).translate(x, -.012, .007)), '#1b1c1d', .6)); }
    G.push(T(U(rbox(.040, .006, .026, .003, .150, -.013, -.090)), '#cfd4d6', .3)); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) G.push(T(U(cyl(V(-.150 + i * .009, -.0118, -.108 + j * .009), V(-.150 + i * .009, -.0126, -.108 + j * .009), .0024, .0024, 6)), '#1b1c1d', .8));
    const g = J(G), R = ROWS, ps = r => r.s + (r.zone === 'biz' ? .42 : .26), mir = new THREE.Matrix4().makeScale(-1, 1, 1), at = (r, sd) => { const q = new THREE.Matrix4().makeTranslation(0, SAN, Z(ps(r))); return sd < 0 ? mir.clone().multiply(q) : q; }; this.inst(g, m, [-1, 1].flatMap(sd => R.map(r => at(r, sd))), false);
    // Biển và số hàng
    const B = []; for (const r of R) for (const sd of [-1, 1]) { const z = Z(ps(r)), p = g => g.rotateX(Math.PI / 2).rotateY(Math.PI).rotateZ(-sd * tilt).translate(sd * 1.235, 1.611 - .0128 + SAN, z); B.push(T(p(dec('day', .062, .036, sd * .035, .090)), '#ffffff', .3, 0, EM.day), T(p(dec('thuoc', .062, .036, -sd * .040, .090)), '#ffffff', .3, 0, EM.thuoc)); const w = dec('h' + r.r + (sd < 0 ? 'L' : 'R'), .150, .036).rotateX(.0).rotateY(-sd * Math.PI / 2).rotateZ(sd * .167).translate(sd * .8835, 1.684 + SAN, Z(ps(r) + .04)); B.push(T(w, '#ffffff', .5)); } this.add(B, this.md).renderOrder = 2;
  }
  // cam: điểm nhìn theo trục máy bay; fw: hướng nhìn. Chọn mức chi tiết, cập nhật ánh sáng
  update(cam, fw, o) {
    const k = cam.x.toFixed(1) + '|' + cam.z.toFixed(1) + '|' + Math.round(fw.x * 8) + '|' + Math.round(fw.z * 8) + '|' + Math.round(fw.y * 6); if (k !== this.key) { this.key = k; for (const l of this.lod) { const n = l.o.map(() => 0); l.p.forEach((p, i) => { const dx = p.x - cam.x, dy = p.y + .6 - cam.y, dz = p.z - cam.z, d = Math.hypot(dx, dz); if (d > 1.9 && dx * fw.x + dy * fw.y + dz * fw.z < .30 * d - .9) { if (d > 3) return; } let j = l.R.findIndex(r => d < r); if (j < 0) { j = l.o.length - 1; if (l.R.length > j) return; } l.o[j].setMatrixAt(n[j]++, l.M[i]); }); l.o.forEach((q, j) => { q.count = n[j]; q.instanceMatrix.needsUpdate = true; }); } }
    this.light(o);
  }
  // Đèn khoang giữ nguyên độ sáng cảm nhận dù mắt đang chỉnh theo ngoài trời
  light({ exposure, sun, inv, on = 1, mood = 1, day = 1, signs = {} }) {
    CB.uCb.value.copy(inv); CB.uCbI.value.setFromMatrix4(inv).transpose(); CB.uSunL.value.copy(sun).transformDirection(inv); const k = on * mood / Math.max(.02, exposure); CB.uCeil.value.setRGB(1.0, .955, .88).multiplyScalar(2.3 * k); CB.uWash.value.setRGB(1.0, .93, .82).multiplyScalar(1.9 * k); CB.uFill.value.setRGB(1, .97, .91).multiplyScalar(.95 * k + .065 * day); CB.uDay.value = 4.2; const e = CB.uEmi.value, x = 1 / Math.max(.02, exposure); e[EM.day] = signs.belt ? 2.2 * x : 0; e[EM.thuoc] = signs.smoke !== false ? 2.2 * x : 0; e[EM.exit] = 1.6 * x; e[EM.doc] = .0; e[EM.goi] = 0; e[EM.san] = .02 * x; e[EM.bep] = 1.2 * x; e[EM.wc] = 1.2 * x; e[EM.den] = 3.0 * x; CB.uNoi.value.setRGB(1, .965, .90).multiplyScalar(1.55 * x + .16 * day);
  }
  // Gọi mỗi khung khi khoang đang hiện: đổi máy quay, mặt trời sang trục máy bay
  frame(app, cam, gfx, sun) {
    const g = this.group, C = gfx.camera; this.inv ||= new THREE.Matrix4(); this.inv.copy(g.parent.matrixWorld).invert(); C.updateMatrixWorld(); const p = V(0, 0, 0).applyMatrix4(this.inv), fw = C.getWorldDirection(V(0, 0, 0)).transformDirection(this.inv), { ac } = app.sim, on = app.plane.cabPow(ac) ? 1 : 0;
    gfx.aoK = 0; CB.uIn.value = 1; this.tick(Math.min(.1, app.dt0 || .016), app); this.update(p, fw, { exposure: gfx.exposure, sun: gfx.sunDir, inv: this.inv, on: app.cabOn ?? on, day: 1 - (app.dem ?? 0), signs: { belt: ac.cab.belts, smoke: ac.cab.smoke } }); app.khach?.hien(Math.min(.1, app.dt0 || .016), p, fw); void cam; void sun;
  }
  // Ống lồng và phòng chờ của bến đang đậu: ống áp hẳn thì dựng dần, ống rời thì cất. Trả về true khi đã đi qua được
  noi(app, ms) {
    const { ops, sim: { f } } = app, xa = q => Math.hypot(f.x - q.o.x, f.y - q.o.y), a = app.apts?.length > 1 && xa(app.apts[1]) < xa(app.apts[0]) ? app.apts[1] : ops.a, b = a?.B?.find(q => q.s.ref === (a === ops.a ? ops.s : a.own)?.ref), ap = b && b.cua && b.k > .999 && b.want !== 0 && f.gs < .1, key = ap ? `${a.id}|${f.x.toFixed(1)}|${f.y.toFixed(1)}|${f.hdg.toFixed(1)}` : '';
    if (key !== this.ongK) { this.catOng(); this.ongK = key; if (key) { const L = Math.hypot(b.a[0] - b.fix[1][0], b.a[1] - b.fix[1][1]), ax = [(b.a[0] - b.fix[1][0]) / L, (b.a[1] - b.fix[1][1]) / L]; this.ong = new Ong(this, { fix: b.fix, p: { x: f.x - a.o.x, y: f.y - a.o.y, hdg: f.hdg, h: f.h }, hA: a.sanGa(b.a[0] + ax[0] * 3, b.a[1] + ax[1] * 3, b.h), hR: b.h + a.Z, ref: b.s.ref, ng: (e => [e[1], e[5], e[9]])(app.plane.group.matrixWorld.elements) }); this.ong.it = this.ong.dung(); this.ong.B = b; this.ong.A = a; this.ong.axA = ax; } }
    const o = this.ong; if (!o) return false; if (!o.nhom) { const t = performance.now(); while (!o.xong && performance.now() - t < ms) o.it.next(); if (o.xong) { const n = o.nhom = new THREE.Group(), me = (g, m, r) => { const q = new THREE.Mesh(g, m); q.receiveShadow = true; q.frustumCulled = false; if (r) q.renderOrder = r; n.add(q); return q; }; n.name = 'ong'; me(o.g, this.m); me(o.dg, this.md, 2); this.mv ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42 }); o.vo = me(o.vg, this.mv); o.vo.castShadow = true; for (const q of o.man_()) n.add(q); o.viet(this.chu || { chuyen: 'SL 361', den: 'Đà Lạt', gio: '08:30', cho: 'Chờ lên máy bay', phu: 'Quý khách vui lòng ngồi chờ', tt: 'Chờ lên' }); n.visible = false; app.plane.group.add(n); app.gfx.nap(n); } } return !!o.nhom;
  }
  // Hiện phần nối thay cho ống lồng thường của sân, hoặc trả lại
  hienOng(on) { const o = this.ong; if (!o?.nhom || o.on === on) return; o.on = on; o.nhom.visible = on; o.A.anOng(o.B, on, on ? { a: o.B.a, ax: o.axA, h: o.o.hA } : null); }
  catOng() { const o = this.ong; if (!o) return; this.hienOng(false); o.nhom?.removeFromParent(); for (const q of [o.mCong, o.mGio]) if (q) { q.t.dispose(); q.m.material.dispose(); q.m.geometry.dispose(); } for (const k of ['g', 'dg', 'vg']) o[k]?.dispose(); this.ong = null; }
  dispose() { this.catOng(); this.tSh?.dispose(); this.tex?.dispose(); }
}
