// Đồ trong khoang khách: ghế phổ thông, ghế thương gia, hộc hành lý, dải nút trên đầu. Gốc mỗi món: sàn y = 0, x sang phải, z về đuôi.
import * as THREE from 'three'; import { V, loft, lathe, cyl, box, rbox as RB, plate, tube, mergeGeometries } from '../../../world/kit.js'; import { T, EM } from './mat.js'; import { dec } from './decal.js';
const lerp = (a, b, t) => a + (b - a) * t, cl = (v, a, b) => Math.max(a, Math.min(b, v)), sm = t => (t = cl(t, 0, 1), t * t * (3 - 2 * t));
// Màu khoang: xanh rừng, kem, vàng đất của hãng; nhựa xám ấm
export const HUE = { vai: '#25463e', vaiD: '#152c27', da: '#8f7d68', daD: '#5f5042', kem: '#ddd6c6', nhua: '#c9c5b9', nhuaD: '#8f8c83', den: '#1b1c1d', nhom: '#b9bcbd', vang: '#c9923d', do: '#b3271a', tuong: '#e6e2d6', go: '#7a5434' };
// Lật cho mặt hướng ra ngoài, để tính bóng khuất đúng phía
const out = g => { const p = g.attributes.position, a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0); let v = 0; for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); v += a.dot(b.clone().cross(c)); } if (v < 0) for (const k in g.attributes) { const A = g.attributes[k], n = A.itemSize, r = A.array; for (let i = 0; i < A.count; i += 3) for (let j = 0; j < n; j++) { const t = r[(i + 1) * n + j]; r[(i + 1) * n + j] = r[(i + 2) * n + j]; r[(i + 2) * n + j] = t; } if (k === 'normal') for (let i = 0; i < r.length; i++) r[i] = -r[i]; } return g; };
export const J = l => mergeGeometries(l.flat(9), false);
// Gộp đỉnh trùng khít từng bit thành lưới có chỉ mục: hình không đổi, bộ nhớ còn chừng một phần ba. Làm từng lát cho khỏi khựng khung hình
export function* gop(g) {
  if (g.index || !g.attributes.position) return g; const A = Object.values(g.attributes); if (A.some(a => a.array.BYTES_PER_ELEMENT !== 4 || a.isInstancedBufferAttribute)) return g;
  const n = g.attributes.position.count, U = A.map(a => new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.length)), Z = A.map(a => a.itemSize), K = A.length; let sz = 1024; while (sz < n * 1.5) sz *= 2; const B = new Int32Array(sz).fill(-1), I = new Uint32Array(n), giu = new Uint32Array(n); let m = 0;
  for (let i = 0; i < n; i++) {
    if (i % 6000 === 5999) yield; let h = 2166136261; for (let k = 0; k < K; k++) { const u = U[k], z = Z[k]; for (let c = 0; c < z; c++) { h = Math.imul(h ^ u[i * z + c], 16777619); h ^= h >>> 15; } } h &= sz - 1;
    for (;;) { const j = B[h]; if (j < 0) { B[h] = m; giu[m] = i; I[i] = m++; break; } const o = giu[j]; let ok = true; for (let k = 0; ok && k < K; k++) { const u = U[k], z = Z[k]; for (let c = 0; c < z; c++) if (u[i * z + c] !== u[o * z + c]) { ok = false; break; } } if (ok) { I[i] = j; break; } h = h + 1 & sz - 1; }
  }
  if (m > n * .9) return g; yield;
  const Q = []; for (const [t, a] of Object.entries(g.attributes)) { yield; const z = a.itemSize, s = a.array, d = new s.constructor(m * z); for (let i = 0; i < m; i++) for (let c = 0; c < z; c++) d[i * z + c] = s[giu[i] * z + c]; Q.push([t, new THREE.BufferAttribute(d, z, a.normalized)]); }
  for (const [t, a] of Q) g.setAttribute(t, a); g.setIndex(new THREE.BufferAttribute(m < 65536 ? new Uint16Array(I) : I, 1)); return g;
}
// Vòng tiết diện một miếng nệm: đáy phẳng, mặt trên theo hàm f(u), u từ -1 tới 1, góc bo r
const pad = (w, h, r, f, M = 16) => { const P = [], a = w / 2; r = Math.min(r, h / 2 - .001, a - .001); const c = (cx, cy, t0) => { for (let i = 0; i <= 3; i++) { const t = (t0 + i * 30) * Math.PI / 180; P.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } }; c(-a + r, -h + r, 180); c(a - r, -h + r, 270); c(a - r, -r + f(1), 0); for (let i = 1; i < M; i++) { const u = 1 - 2 * i / M; P.push([u * (a - r), f(u)]); } c(-a + r, -r + f(-1), 90); return P; };
// Nệm chạy dọc: stations [vị trí, thu nhỏ mép]
const cushion = (st, ring, place, o = {}) => out(loft(st.map(([t, k]) => ring(t, k).map(p => place(p, t))), { caps: true, crease: .75, ...o }));
const ends = (a, b, r, n) => { const L = [], Q = n > 2 ? [0, .12, .35, .68, 1] : n > 1 ? [0, .3, 1] : [.12, 1]; for (const q of Q) L.push([a + r * q, Math.sqrt(1 - (1 - q) ** 2)]); for (let i = 1; i < n; i++) L.push([lerp(a + r, b - r, i / n), 1]); for (const q of [...Q].reverse()) L.push([b - r * q, Math.sqrt(1 - (1 - q) ** 2)]); return L; };
const seam = (u, at, d = .0035, w = .02) => at.reduce((s, q) => s - d * Math.exp(-(((u - q) / w) ** 2)), 0);
// Bóng khuất nướng vào đỉnh: bắn tia vào các hộp che quanh món đồ
const RAY = Array.from({ length: 26 }, (_, i) => { const y = 1 - 2 * (i + .5) / 26, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
function* bakeG(g, boxes, { max = .7, floor = true, k = 1 } = {}) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, M = g.attributes.aM.array, C = new Map(), B = new Float64Array(boxes.flat()), nb = B.length, R9 = RAY.length, dn = new Float64Array(R9);
  for (let i = 0; i < P.length / 3; i++) {
    if (i % 900 === 899) yield; if (!(N[i * 3] ** 2 + N[i * 3 + 1] ** 2 + N[i * 3 + 2] ** 2 > .1)) { N[i * 3] = N[i * 3 + 2] = 0; N[i * 3 + 1] = 1; } /* tam giác suy biến */ const nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2], x = P[i * 3] + nx * .012, y = P[i * 3 + 1] + ny * .012, z = P[i * 3 + 2] + nz * .012;
    // Khoá số: vị trí tới 1 cm, pháp tuyến tới .1
    const key = ((((Math.round(x * 100) + 512) * 1024 + Math.round(y * 100) + 256) * 1024 + Math.round(z * 100) + 512) * 9261) + (Math.round(nx * 10) + 10) * 441 + (Math.round(ny * 10) + 10) * 21 + Math.round(nz * 10) + 10; let v = C.get(key);
    if (v === undefined) {
      let s = 0, w = 0; for (let r = 0; r < R9; r++) { const q = RAY[r]; dn[r] = q[0] * nx + q[1] * ny + q[2] * nz; }
      for (let r = 0; r < R9; r++) {
        const d = dn[r]; if (d <= .02) continue; w += d; const dx = 1 / (RAY[r][0] || 1e-9), dy = 1 / (RAY[r][1] || 1e-9), dz = 1 / (RAY[r][2] || 1e-9); let t = floor && dy < 0 ? Math.max(0, -y * dy) : 1e9; if (t > max) t = max;
        for (let b = 0; b < nb; b += 6) {
          let l = (B[b] - x) * dx, h = (B[b + 1] - x) * dx, a, e; if (l < h) { a = l; e = h; } else { a = h; e = l; } if (a > t || e < 0) continue;
          l = (B[b + 2] - y) * dy; h = (B[b + 3] - y) * dy; if (l > h) { const o = l; l = h; h = o; } if (l > a) a = l; if (h < e) e = h; if (a > e || a > t || e < 0) continue;
          l = (B[b + 4] - z) * dz; h = (B[b + 5] - z) * dz; if (l > h) { const o = l; l = h; h = o; } if (l > a) a = l; if (h < e) e = h; if (a <= e && a > .0005 && a < t) t = a;
        }
        s += d * (t >= max ? 1 : (t / max) ** .7);
      }
      v = w ? 1 - (1 - s / w) * k : 1; C.set(key, v);
    }
    M[i * 4 + 2] *= cl(v, .08, 1);
  }
  return g;
}
export const bake = (g, ...a) => { for (const _ of bakeG(g, ...a)) void _; return g; };
// Ghế dựng một lần rồi giữ lại. napGhe() dựng dần từng lát vài mili giây lúc người chơi còn ở màn hình đầu, để khi rời ghế lái không khựng
const KHO = new Map(), giu = f => (lod, side = 1) => { const k = f.name + lod + side; if (!KHO.has(k)) KHO.set(k, f(lod, side)); return KHO.get(k); };
export function* napGhe() { for (const f of [triple_, pair_]) for (const lod of [2, 1, 0]) for (const side of [1, -1]) { const k = f.name + lod + side; if (KHO.has(k)) continue; let q; const g = f(lod, side, undefined, (g, ...a) => (q = bakeG(g, ...a), g)); yield; for (const _ of q) yield _; KHO.has(k) || KHO.set(k, g); } }
const TILT = 12.5 * Math.PI / 180, HZ = .455, HY = .40; // độ ngả lưng, bản lề
const up = g => g.rotateX(TILT).translate(0, HY, HZ);
export const SW = .527; // bề rộng một ghế trong cụm

// Một chỗ ngồi phổ thông. lod 0 đầy đủ, 1 gọn, 2 xa
function eco(x, lod, w = SW) {
  const L = [], add = (g, ...a) => L.push(T(g.translate(x, 0, 0), ...a)), M = [18, 6, 2][lod], n = [5, 2, 1][lod], rbox = lod ? (w, h, d, r, ...p) => box(w, h, d, ...p.slice(0, 3)) : RB, cw = w - .062;
  // Nệm ngồi: mép trước tròn thoải, hai má hơi cao, hai đường chỉ dọc
  add(cushion(ends(-.004, .475, .034, n), (z, k) => { const h = .115 * (.45 + .55 * k); return pad(cw * (.93 + .07 * k), h, .03 * k + .004, u => .014 * u ** 4 + (lod ? 0 : seam(u, [-.56, .56])) * k - .012 * (1 - k), M).map(([a, b]) => [a, b - .055 * (1 - k)]); }, ([a, b], z) => V(a, .452 - .035 * z / .47 - .010 * Math.sin(z / .47 * 3.14) + b, z)), HUE.vai, .92, 1);
  // Lưng tựa: đệm thắt lưng nhô, hai má ôm, đường chỉ ngang
  add(up(cushion(ends(.02, .575, .026, n + 2), (y, k) => { const lum = .014 * Math.exp(-(((y - .17) / .09) ** 2)); return pad((cw + .004) * lerp(1, .955, y / .57) * (.95 + .05 * k), .062 * (.5 + .5 * k), .024 * k + .003, u => lum + .020 * Math.abs(u) ** 3.2 + (lod ? 0 : seam(u, [-.60, .60]) * k + (Math.abs(u) < .6 ? -.003 * Math.exp(-(((y - .30) / .007) ** 2)) : 0)), M); }, ([a, b], y) => V(a, y, -b - .066))), HUE.vai, .92, 1);
  // Tựa đầu da, hai cánh gập nhẹ, khăn phủ kem
  const hr = (e, y0, y1, ww, m) => up(cushion(ends(y0, y1, .022, Math.max(1, n - 1)), (y, k) => pad(ww * (.94 + .06 * k), .052 * (.5 + .5 * k) + e, .022 * k + .003, u => .030 * sm((Math.abs(u) - .55) / .45) - .003, M), ([a, b], y) => V(a, y, -b - .066 - e)));
  add(hr(0, .585, .782, cw * .93, M), HUE.daD, .5, 2); if (lod < 2) add(up(loft(Array.from({ length: 8 }, (_, i) => { const t = i / 7, y = lerp(.625, .800, t), r = t > .88 ? (t - .88) / .12 : 0; return Array.from({ length: 13 }, (_, j) => { const u = -1 + j / 6; return V(u * cw * .33, Math.min(y, .787) + r * .004, -.0685 - .0015 * Math.cos(u * 9) - .004 * t + r * .055); }); }), { closed: false, crease: 1 })), HUE.kem, .95, 1);
  // Vỏ lưng nhựa: hơi cong, mép bo
  add(up(cushion(ends(.0, .790, .018, n), (y, k) => pad((w - .05) * lerp(1, .90, sm((y - .45) / .34)) * (.97 + .03 * k), .034 * (.6 + .4 * k), .012, u => -.010 * u * u, lod ? 4 : 10), ([a, b], y) => V(a, y, b + .004))), HUE.nhua, .48);
  if (lod < 2) {
    // Bàn gập: khe tối quanh, mặt bàn, núm gài, tay đòn hai bên
    add(up(rbox(.424, .262, .006, .018, 0, .420, .006)), HUE.den, .8); add(up(rbox(.408, .246, .017, .016, 0, .420, .0145, lod ? 1 : 2)), HUE.nhua, .42); if (!lod) { add(up(rbox(.33, .16, .004, .012, 0, .412, .0235)), '#bdb9ad', .5); add(up(rbox(.060, .020, .012, .006, 0, .556, .013)), HUE.nhuaD, .35); add(up(cyl(V(0, .556, .010), V(0, .556, .024), .009, .008, 14)), HUE.nhom, .3, 4); }
    for (const s of [-1, 1]) add(up(box(.012, .34, .016, s * .222, .30, .010)), HUE.nhuaD, .5);
    // Khe tạp chí trên cao, thẻ an toàn và tạp chí ló ra
    add(up(rbox(.350, .100, .006, .012, 0, .650, .000)), HUE.den, .85); add(up(rbox(.350, .066, .014, .012, 0, .628, .0115)), HUE.nhua, .5); if (!lod) { add(up(rbox(.052, .016, .010, .004, .185, .735, .003)), HUE.nhuaD, .4); }
    // Túi lưới dưới: phồng, viền chun
    add(up(loft([.035, .06, .12, .19, .225, .235].map((y, i) => Array.from({ length: 9 }, (_, j) => { const u = -1 + j / 4; return V(u * .20, y, .006 + [.004, .020, .030, .026, .020, .012][i] * (1 - u ** 4)); })), { closed: false, crease: 1 })), HUE.vaiD, .85, 1); if (!lod) add(up(tube([V(-.20, .232, .012), V(-.1, .230, .026), V(.1, .230, .026), V(.20, .232, .012)], .005, 14, 6)), HUE.den, .8);
  }
  // Áo phao dưới ghế
  if (!lod) { add(rbox(.30, .055, .20, .012, 0, .318, .24), '#23282a', .8, 1); add(rbox(.030, .004, .05, .001, .10, .288, .13), HUE.do, .6, 1);
    // Dây an toàn vắt trên nệm, khoá kim loại
    const web = (p, q) => L.push(T(loft(p.map(([a, b, c], i) => { const e = p[Math.min(i + 1, p.length - 1)], f = p[Math.max(0, i - 1)], d = V(e[0] - f[0], 0, e[2] - f[2]).normalize(), m = V(-d.z, 0, d.x).multiplyScalar(.022); return [V(a + x - m.x, b, c - m.z), V(a + x + m.x, b, c + m.z), V(a + x + m.x, b - .003, c + m.z), V(a + x - m.x, b - .003, c - m.z)]; }), { caps: true, crease: .5 }), q, .85, 1));
    web([[-.215, .43, .42], [-.200, .470, .36], [-.14, .458, .30], [-.05, .452, .27], [.00, .452, .262]], '#2d3336'); web([[.215, .43, .42], [.205, .470, .37], [.16, .458, .33], [.10, .453, .31], [.055, .453, .30]], '#2d3336'); L.push(T(rbox(.062, .014, .048, .005).rotateY(.18).translate(x + .022, .458, .258), HUE.nhom, .28, 4), T(rbox(.040, .004, .030, .002).rotateY(.18).translate(x + .026, .466, .256), '#8b8e90', .35, 4), T(rbox(.052, .006, .040, .003).rotateY(-.25).translate(x + .038, .456, .297), HUE.nhom, .3, 4)); }
  return L;
}
// Tay ghế: gốc ở lưng, đầu tròn, nút ngả lưng phía trong
const arm = (x, lod, side) => { const rbox = RB, L = [T(cushion(ends(.085, .505, .020, lod ? 1 : 3), (z, k) => pad(.044 * (.8 + .2 * k), .036 * (.6 + .4 * k), .014, () => 0, lod ? 2 : 4), ([a, b], z) => V(x + a, .640 - .012 * (z - .1) + b, z)), HUE.nhuaD, .42)]; if (lod < 2) L.push(T(plate([[.40, .60], [.52, .62], [.54, .40], [.47, .36]], .018, .003).rotateY(-Math.PI / 2).translate(x + .009, 0, 0), HUE.nhuaD, .5)); if (!lod) L.push(T(cyl(V(x - side * .020, .622, .150), V(x - side * .026, .622, .150), .010, .009, 14), HUE.nhom, .3, 4), T(rbox(.034, .010, .30, .004, x, .638, .26), '#6f6d66', .6, 2)); return L; };
// Cụm ba ghế: x = 0 giữa cụm. side: lối đi ở phía nào (+1 là phía x dương)
// Ghế sát cửa sổ: vách cong vào ở ngang đầu, bóp phần tựa đầu lại cho khỏi ăn vào vách. sd: vách ở phía nào
const neVach = (L, x, sd) => { for (const g of [L].flat(9)) { const P = g.attributes.position.array; for (let i = 0; i < P.length; i += 3) { const y = P[i + 1]; if (y < .80) continue; const q = (P[i] - x) * sd, a = -.225 - .020 * sm((y - .80) / .3), m = lerp(.728, .660, (y - 1) / .23) - Math.abs(x), k = Math.min(1, (m - a) / .441) , e = sm((y - .80) / .12); P[i] = x + sd * lerp(q, a + (q + .225) * k, e); } } return L; };
function triple_(lod, side = 1, W = 1.58, bk_ = bake) {
  const rbox = RB, w = W / 3, X = [-w, 0, w], A = [-W / 2 + .023, -w / 2, w / 2, W / 2 - .023], L = [X.map((x, i) => i === (side > 0 ? 0 : 2) ? neVach(eco(x, lod, w), x, -side) : eco(x, lod, w)), A.map((x, i) => arm(x, lod, i < 2 ? -1 : 1))], add = (g, ...a) => L.push(T(g, ...a));
  // Khung đỡ: hai dầm ngang, chân ống chéo, thanh chắn hành lý, nắp ray
  if (lod < 2) for (const z of [.10, .40]) add(cyl(V(-W / 2 + .05, .335, z), V(W / 2 - .05, .335, z), .019, .019, lod ? 6 : 12), HUE.nhom, .35, 4);
  for (const x of [-W * .30, W * .30]) { add(cyl(V(x, .02, .075), V(x, .335, .10), .015, .015, lod ? 5 : 10), HUE.nhom, .35, 4); add(cyl(V(x, .02, .50), V(x, .335, .40), .015, .015, lod ? 5 : 10), HUE.nhom, .35, 4); if (lod < 2) { add(cyl(V(x, .05, .09), V(x, .31, .39), .011, .011, 8), HUE.nhom, .4, 4); add(rbox(.052, .030, .56, .008, x, .016, .285, 1), HUE.nhuaD, .55); } }
  if (lod < 2) add(tube([V(-W / 2 + .09, .30, .06), V(-W / 2 + .09, .13, .015), V(-W / 2 + .14, .10, .005), V(0, .10, .003), V(W / 2 - .14, .10, .005), V(W / 2 - .09, .13, .015), V(W / 2 - .09, .30, .06)], .008, lod ? 12 : 40, 6), HUE.nhom, .4, 4);
  // Má ngoài phía lối đi kín xuống dầm, có vạch vàng của hãng
  { const s = side, x = s * (W / 2 - .012); add(plate([[.02, .345], [.0, .42], [.10, .615], [.50, .615], [.545, .45], [.50, .33]], .012, .004).rotateY(-Math.PI / 2).translate(x + .006, 0, 0), HUE.nhua, .5); if (!lod) add(rbox(.003, .006, .36, .001, x + s * .0105, .585, .30), HUE.vang, .35, 4); }
  const g = J(L), B = X.flatMap(x => [[x - w / 2 + .035, x + w / 2 - .035, .335, .445, .01, .46], [x - w / 2 + .035, x + w / 2 - .035, .40, .80, .47, .56], [x - w / 2 + .04, x + w / 2 - .04, .80, 1.17, .56, .64], [x - w / 2 + .035, x + w / 2 - .035, .42, .82, .47 - .82, .57 - .82], [x - w / 2 + .04, x + w / 2 - .04, .82, 1.17, .56 - .82, .65 - .82], [x - w / 2 + .035, x + w / 2 - .035, .34, .45, .83, 1.28]]).concat(A.map(x => [x - .018, x + .018, .605, .638, .10, .50]));
  return lod < 2 ? bk_(g, B) : bk_(g, B.slice(0, 18), { k: .9 });
}
// Hình dán của cụm ghế: thẻ an toàn và tạp chí trong khe, sừng sao la trên khăn đầu
export const tripleDec = (W = 1.58) => J([-1, 0, 1].flatMap(k => { const x = k * W / 3, q = g => T(up(g).translate(x, 0, 0), '#ffffff', .45); return [q(dec('the', .118, .115, .062, .662, .30).translate(0, 0, .0052)), q(dec('bia', .128, .122, -.062, .664, .31).translate(0, 0, .0058)), q(dec('logo', .062, .062, 0, .712).rotateY(Math.PI).translate(0, 0, -.0755))]; }));
void lathe; void THREE; void EM;
// Cặp ghế thương gia: da nâu, vỏ lưng liền, bệ giữa ốp gỗ, đỡ chân gập dưới nệm. side: phía lối đi
function pair_(lod, side = 1, W = 1.45, bk_ = bake) {
  const L = [], add = (g, ...a) => L.push(T(g, ...a)), rb = lod ? (w, h, d, r, ...p) => box(w, h, d, ...p.slice(0, 3)) : RB, M = [20, 6, 2][lod], n = [6, 2, 1][lod], cw = .535, X = [-.375, .375], TB = 14 * Math.PI / 180, bk = g => g.rotateX(TB).translate(0, .42, .53);
  for (const x of X) { const A = (g, ...a) => add(g.translate(x, 0, 0), ...a);
    A(cushion(ends(-.005, .555, .045, n), (z, k) => pad(cw * (.94 + .06 * k), .150 * (.45 + .55 * k), .038 * k + .004, u => .020 * Math.abs(u) ** 3.5 + (lod ? 0 : seam(u, [-.62, .62], .005) * k), M).map(([a, b]) => [a, b - .06 * (1 - k)]), ([a, b], z) => V(a, .472 - .045 * z / .55 - (lod ? 0 : .005 * Math.exp(-(((z - .20) / .010) ** 2)) + .005 * Math.exp(-(((z - .38) / .010) ** 2))) + b, z)), HUE.da, .46, 2);
    A(bk(cushion(ends(.03, .62, .035, lod ? n : 18), (y, k) => { const rib = lod ? 0 : -.007 * Math.exp(-((((y + .02) % .115 - .0575) / .008) ** 2)) * (y > .09 && y < .56 ? 1 : 0); return pad(cw * lerp(1, .97, y / .6) * (.95 + .05 * k), .085 * (.5 + .5 * k), .034 * k + .003, u => .032 * Math.abs(u) ** 3 + (Math.abs(u) < .66 ? rib : 0) + (lod ? 0 : seam(u, [-.68, .68], .005) * k) + .012 * Math.exp(-(((y - .18) / .1) ** 2)), M); }, ([a, b], y) => V(a, y, -b - .095))), HUE.da, .46, 2);
    A(bk(cushion(ends(.635, .845, .030, Math.max(1, n - 2)), (y, k) => pad(cw * .86 * (.94 + .06 * k), .075 * (.5 + .5 * k), .030 * k + .003, u => .042 * sm((Math.abs(u) - .5) / .5) - .003, M), ([a, b], y) => V(a, y, -b - .100))), HUE.daD, .48, 2);
    if (lod < 2) A(bk(loft(Array.from({ length: 8 }, (_, i) => { const t = i / 7, y = lerp(.67, .862, t), r = t > .85 ? (t - .85) / .15 : 0; return Array.from({ length: 11 }, (_, j) => { const u = -1 + j / 5; return V(u * cw * .29, Math.min(y, .850) + r * .004, -.1035 - .0015 * Math.cos(u * 8) + r * .06); }); }), { closed: false, crease: 1 })), HUE.kem, .95, 1);
    // đỡ chân gập dưới nệm, đệm eo
    A(rb(.47, .24, .045, .02, 0, .27, .035), HUE.daD, .5, 2); if (!lod) { for (const s of [-1, 1]) A(RB(.05, .006, .36, .002).rotateY(s * .16).translate(s * .17, .473, .34), '#2d3336', .85, 1); A(RB(.075, .016, .055, .005, .02, .474, .235), HUE.nhom, .28, 4); A(RB(.34, .055, .22, .012, 0, .235, .28), '#23282a', .8, 1); } }
  // Vỏ lưng liền cả cặp, túi tạp chí, bàn để ly, khe chân của hàng sau
  add(bk(cushion(ends(-.02, .855, .035, n), (y, k) => pad((W - .03) * lerp(1, .93, sm((y - .4) / .45)) * (.98 + .02 * k), .060 * (.6 + .4 * k), .028, () => 0, lod ? 4 : 12), ([a, b], y) => V(a, y, b + .035))), HUE.kem, .42); for (const x of X) { const q = (g, ...a) => add(bk(g.translate(x, 0, 0)), ...a); if (lod < 2) { q(rb(.46, .012, .012, .004, 0, .60, .040), HUE.vang, .35, 4); q(rb(.42, .16, .020, .012, 0, .47, .040), HUE.daD, .5, 2); q(rb(.42, .20, .024, .014, 0, .17, .040), HUE.daD, .5, 2); } if (!lod) { q(RB(.17, .012, .012, .004, 0, .70, .040), HUE.nhuaD, .4); q(RB(.13, .10, .008, .010, 0, .755, .038), '#15181a', .15); } }
  // Bệ giữa và hai tay ngoài
  const bar = (x, w, y) => { add(cushion(ends(.03, .60, .028, lod ? 1 : 4), (z, k) => pad(w * (.88 + .12 * k), y - .20, .022, () => 0, lod ? 2 : 6), ([a, b], z) => V(x + a, y + b, z)), HUE.nhua, .45); add(rb(w - .02, .014, .36, .006, x, y + .004, .40), HUE.daD, .5, 2); }; bar(0, .165, .650); for (const s of [-1, 1]) bar(s * (W / 2 - .040), .072, .640);
  add(rb(.145, .010, .17, .008, 0, .655, .115), HUE.go, .22); if (!lod) { add(lathe([[0, .030], [.004, .030], [.004, .026], [-.004, .024]], 22).rotateX(-Math.PI / 2).translate(0, .660, .115), HUE.nhom, .25, 4); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) add(RB(.006, .016, .022, .002, s * .0835, .585, .16 + i * .032), HUE.den, .4); }
  add(rb(.004, .008, .42, .001, side * (W / 2 - .003), .60, .33), HUE.vang, .35, 4);
  for (const x of [-.46, 0, .46]) { add(rb(.05, .28, .34, .01, x, .14, .30), HUE.nhuaD, .5); if (lod < 2) add(rb(.08, .03, .62, .008, x, .015, .33), HUE.nhuaD, .55); } add(rb(W - .1, .07, .46, .012, 0, .275, .30), HUE.nhuaD, .55);
  const g = J(L), B = X.flatMap(x => [[x - .24, x + .24, .33, .465, .01, .54], [x - .25, x + .25, .44, .95, .55, .68], [x - .25, x + .25, .95, 1.27, .66, .78]]).concat([[-.08, .08, .2, .64, .04, .60], [-W / 2, -W / 2 + .07, .2, .63, .04, .60], [W / 2 - .07, W / 2, .2, .63, .04, .60], [-.68, .68, .24, .31, .07, .53]]); return bk_(g, B, { k: lod < 2 ? 1 : .9 });
}
export const pairDec = () => J([-1, 1].flatMap(k => { const q = g => T(g.rotateX(14 * Math.PI / 180).translate(k * .375, .42, .53), '#ffffff', .45); return [q(dec('the', .115, .10, -.07, .585, .37).translate(0, 0, .046)), q(dec('bia', .125, .11, .065, .590, .38).translate(0, 0, .0465)), q(dec('logo', .075, .075, 0, .765).rotateY(Math.PI).translate(0, 0, -.1085))]; }));
export const triple = giu(triple_), pair = giu(pair_);
