// Mũi Hạc 220 liền khối với buồng lái: vỏ quanh sáu ô kính được nắn về đúng mặt phẳng của từng ô, khoét lỗ thật, lắp nẹp, gioăng và lớp kính ngoài trong suốt.
// Ô kính trong khoang (cockpit/shell.js) và ô kính ngoài là một bộ số đo, cách nhau DAY mét bề dày, nên không còn chỗ nào của khung thò ra ngoài vỏ.
import * as THREE from 'three'; import { V, merge, mesh, loft } from '../../../world/kit.js'; import { lerp, planar, roundPoly } from '../../../cockpit/rig.js'; import { clamp } from '../../../systems/atmos.js'; import { F, NOSE, FL } from './form.js'; import { WINDOWS, AT, DAY } from '../cockpit/so.js';
const D = Math.PI / 180, A_ = V(...AT), { fusePt } = F, sm = t => t * t * (3 - 2 * t);
// Sáu ô kính trong toạ độ thân: mặt phẳng ngoài, hệ trục trong mặt phẳng, bốn cạnh, đường viền bo góc
export const O = WINDOWS.map((w, i) => {
  const f = planar(w), c = f.c.clone().add(A_), n = f.n.clone().multiplyScalar(f.n.dot(V(0, 1.25, .1).sub(f.c)) > 0 ? -1 : 1), h = DAY[i % 3], u = f.p[1].clone().sub(f.p[0]).normalize(), v = n.clone().cross(u), hai = p => [p.dot(u) - c.dot(u), p.dot(v) - c.dot(v)], g = f.p.map(p => p.clone().add(A_)), vien = roundPoly(g, n.clone().negate(), .024, 6);
  const canh = P => { const s = Math.sign(P.reduce((a, p, k) => { const q = P[(k + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)); return P.map((p, k) => { const q = P[(k + 1) % P.length], x = q[0] - p[0], y = q[1] - p[1], l = Math.hypot(x, y); return l < 1e-7 ? null : [s * y / l, -s * x / l, s * (p[0] * y - p[1] * x) / l]; }).filter(Boolean); };
  return { c, n, h, d: n.dot(c) + h, hai, goc: g, vien, tron: vien.map(([p]) => p), E4: canh(g.map(hai)), EN: canh(vien.map(([p]) => hai(p))) };
});
const xa = (E, x, y) => { let m = -1e9; for (const e of E) m = Math.max(m, e[0] * x + e[1] * y - e[2]); return m; };
// Pháp tuyến vỏ gốc tại (s, góc)
const phap = (s, a, p) => { const e = .004, b = fusePt(s + e, a).sub(p), c = fusePt(s, a + e).sub(p), n = c.cross(b).normalize(); return n.dot(V(p.x, p.y - F.mid(s, F.pT(s), F.pB(s)), .001)) < 0 ? n.negate() : n; };
// Điểm trên vỏ sau khi nắn: sát ô kính nào thì nằm đúng mặt phẳng ô đó, ra xa 20 cm thì về lại vỏ gốc, giữa hai ô thì chuyển dần
const GAN = .05, XA = .20;
export const nan = (s, a) => {
  const p = fusePt(s, a); if (s < 1.05 || s > 3.65 || p.y < .5) return p; const N = phap(s, a, p); let W = 0, T = 0, M = 0;
  for (const o of O) { const k = o.n.dot(N); if (k < .3) continue; const t = (o.d - o.n.dot(p)) / k; if (Math.abs(t) > .25) continue; const [x, y] = o.hai(p.clone().addScaledVector(N, t)), q = xa(o.E4, x, y); if (q > XA) continue; const w = 1 - sm(clamp((q - GAN) / (XA - GAN), 0, 1)), g = w / (Math.max(q - .03, 0) + .001) ** 2; W += g; T += g * t; M = Math.max(M, w); }
  return W ? p.addScaledVector(N, M * T / W) : p;
};
// Kéo điểm p (toạ độ buồng lái) vào cho nằm dưới mặt vỏ ít nhất SAU mét. Chỗ đã đủ sâu thì giữ nguyên
export const ep = (p, SAU = .004) => {
  const q = V(Math.abs(p.x), p.y + AT[1], p.z + AT[2]), g = (s, y, x) => { const t = F.pT(s), b = F.pB(s), c = F.mid(s, t, b); return Math.atan2((y - c) / (y > c ? t - c : c - b), x / F.pW(s)); }; let s = NOSE + q.z, a = g(s, q.y, q.x), o, N;
  for (let i = 0; i < 6; i++) { const e = .002; o = nan(s, a); const A = nan(s + e, a).sub(o).divideScalar(e), B = nan(s, a + e).sub(o).divideScalar(e), d = q.clone().sub(o), aa = A.dot(A), ab = A.dot(B), bb = B.dot(B), da = d.dot(A), db = d.dot(B), D_ = aa * bb - ab * ab; N = A.clone().cross(B).normalize(); if (Math.abs(D_) < 1e-9) break; s = clamp(s + clamp((da * bb - db * ab) / D_, -.1, .1), .3, 5); a += clamp((db * aa - da * ab) / D_, -.1, .1); }
  if (N.dot(V(o.x, o.y - F.mid(s, F.pT(s), F.pB(s)), -.3)) < 0) N.negate(); const h = q.sub(o).dot(N) + SAU; if (h <= 0 || h > .06) return p; return V(p.x - N.x * h * (p.x < 0 ? -1 : 1), p.y - N.y * h, p.z - N.z * h);
};
// Tam giác (mảng đỉnh [x,y,z,u,v,nx,ny,nz]) trừ đi một ô kính lồi: cắt lần lượt theo từng cạnh, giữ phần nằm ngoài
const tru = (o, P, ra) => {
  let L = P.map(p => { const [x, y] = o.hai(V(p[0], p[1], p[2])); return { p, x, y }; });
  for (const e of o.EN) { const s = L.map(q => e[0] * q.x + e[1] * q.y - e[2]), T = [], N = []; L.forEach((a, i) => { const j = (i + 1) % L.length, b = L[j], sa = s[i], sb = s[j]; (sa > 0 ? N : T).push(a); if (sa > 0 !== sb > 0) { const t = sa / (sa - sb), c = { p: a.p.map((v, k) => v + (b.p[k] - v) * t), x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; N.push(c); T.push(c); } }); if (N.length > 2) ra(N.map(q => q.p)); L = T; if (L.length < 3) return; }
};
// Cắt một tam giác theo mọi ô kính nằm sát nó rồi xuất các mảnh còn lại
const tam = (L, xuat) => { let D_ = [L]; for (const o of O) { const M = [], c = L.reduce((a, p) => [a[0] + p[0] / 3, a[1] + p[1] / 3, a[2] + p[2] / 3], [0, 0, 0]), r = o.n.x * c[0] + o.n.y * c[1] + o.n.z * c[2] - o.d; if (Math.abs(r) > .04 || L[0][5] * o.n.x + L[0][6] * o.n.y + L[0][7] * o.n.z < .5) continue; const [x, y] = o.hai(V(...c)); if (xa(o.E4, x, y) > .12) continue; for (const d of D_) tru(o, d, q => M.push(q)); D_ = M; } D_.forEach(xuat); };
// Thay đoạn mũi của vỏ gốc (lưới không chỉ mục, uv.x = s / FL) bằng lưới mịn đã nắn và khoét. nr: cho s, trả về vòng gần nhất của vỏ gốc; n: số múi quanh thân
export function khoet(g, nr, n = 72) {
  const s0 = nr(1.0), s1 = nr(3.7), a0 = 5 * D, a1 = 175 * D, at = g.attributes, C = at.position.count, giu = [], q = 2 * Math.PI / n, U = s => s / FL, Vv = a => (a + Math.PI / 2) / (2 * Math.PI), e = 1e-5;
  const trong = i => { let u0 = 9, u1 = -9, v0 = 9, v1 = -9; for (let k = 0; k < 3; k++) { const u = at.uv.getX(i + k), v = at.uv.getY(i + k); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } return u0 > U(s0) - e && u1 < U(s1) + e && v0 > Vv(a0) - e && v1 < Vv(a1) + e; };
  for (let i = 0; i < C; i += 3) if (!trong(i)) giu.push(i, i + 1, i + 2); const vong = []; for (let i = 0; i < C; i++) { const u = at.uv.getX(i); if (u > U(s0) - e && u < U(s1) + e && !vong.some(v => Math.abs(v - u) < e)) vong.push(u); } vong.sort((a, b) => a - b); const ss = vong.map(u => u * FL);
  const m = 5, S_ = ss.flatMap((s, i) => { if (i === ss.length - 1) return [s]; const h = Math.max(1, Math.round((ss[i + 1] - s) / (s > 2.4 && s < 2.75 ? .021 : .045))); /* trụ giữa hai ô bên chỉ rộng 7 cm nên chia mịn hơn */ return Array.from({ length: h }, (_, k) => lerp(s, ss[i + 1], k / h)); }), J = Math.round((a1 - a0) / q) * m, I = S_.length - 1, G = [];
  // Viền ngoài của mảnh nằm trên dây cung của lưới thưa kế bên nên hai lưới khít nhau
  const diem = (i, j) => { const s = S_[i], a = a0 + j / m * q; if (i === 0 || i === I) { const b = Math.floor(j / m) * m, t = (j - b) / m; return t ? fusePt(s, a0 + b / m * q).lerp(fusePt(s, a0 + (b / m + 1) * q), t) : fusePt(s, a); } if (j === 0 || j === J) { let k = 0; while (k < ss.length - 2 && s > ss[k + 1] + 1e-9) k++; return fusePt(ss[k], a).lerp(fusePt(ss[k + 1], a), (s - ss[k]) / (ss[k + 1] - ss[k])); } return nan(s, a); };
  for (let i = 0; i <= I; i++) G.push(Array.from({ length: J + 1 }, (_, j) => diem(i, j))); const phapN = (i, j) => { if (!i || i === I || !j || j === J) return phap(S_[i], a0 + j / m * q, fusePt(S_[i], a0 + j / m * q)); const n = G[i][j + 1].clone().sub(G[i][j - 1]).cross(G[i + 1][j].clone().sub(G[i - 1][j])).normalize(), p = G[i][j]; return n.dot(V(p.x, p.y - .3, -.2)) < 0 ? n.negate() : n; };
  const X = G.map((r, i) => r.map((p, j) => { const N = phapN(i, j); return [p.x, p.y, p.z, U(S_[i]), Vv(a0 + j / m * q), N.x, N.y, N.z]; })), P = [], xuat = L => { for (let k = 1; k + 1 < L.length; k++) P.push(L[0], L[k], L[k + 1]); };
  const chieu = (() => { const i = giu[0], p = [0, 1, 2].map(k => V().fromBufferAttribute(at.position, i + k)), nn = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])); return nn.dot(V().fromBufferAttribute(at.normal, i)) > 0; })();
  for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) { const [a, b, c, d] = [X[i][j], X[i][j + 1], X[i + 1][j], X[i + 1][j + 1]]; for (const t of [[a, c, b], [b, c, d]]) { const n1 = V(t[1][0] - t[0][0], t[1][1] - t[0][1], t[1][2] - t[0][2]).cross(V(t[2][0] - t[0][0], t[2][1] - t[0][1], t[2][2] - t[0][2])); tam(n1.dot(V(t[0][5], t[0][6], t[0][7])) > 0 === chieu ? t : [t[0], t[2], t[1]], xuat); } }
  const tong = giu.length + P.length, p = new Float32Array(tong * 3), nn = new Float32Array(tong * 3), uv = new Float32Array(tong * 2); giu.forEach((k, i) => { for (let d = 0; d < 3; d++) { p[i * 3 + d] = at.position.array[k * 3 + d]; nn[i * 3 + d] = at.normal.array[k * 3 + d]; } uv[i * 2] = at.uv.array[k * 2]; uv[i * 2 + 1] = at.uv.array[k * 2 + 1]; });
  P.forEach((r, k) => { const i = giu.length + k, l = Math.hypot(r[5], r[6], r[7]); for (let d = 0; d < 3; d++) { p[i * 3 + d] = r[d]; nn[i * 3 + d] = r[5 + d] / l; } uv[i * 2] = r[3]; uv[i * 2 + 1] = r[4]; }); const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(p, 3)); h.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); h.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return h;
}
// Áo lót buồng lái: mặt trong của chính lớp vỏ, khoét đúng sáu ô kính, thưa hơn và lùi vào 8 mm. Khe nào giữa các tấm ốp cũng chỉ nhìn thấy áo lót, không thấy trời, nắng cũng không lọt. Toạ độ buồng lái
export function aoLot(s0 = .74, s1 = 3.80, ns = 54, na = 112) {
  const P = [], G = Array.from({ length: ns + 1 }, (_, i) => Array.from({ length: na + 1 }, (_, j) => { const s = lerp(s0, s1, i / ns), a = (j / na * 2 - .5) * Math.PI, p = nan(s, a), N = phap(s, a, fusePt(s, a)); p.addScaledVector(N, -.008); return [p.x, p.y, p.z, 0, 0, N.x, N.y, N.z]; })), xuat = L => { for (let k = 1; k + 1 < L.length; k++) for (const q of [L[0], L[k], L[k + 1]]) P.push(q[0] - AT[0], q[1] - AT[1], q[2] - AT[2]); };
  for (let i = 0; i < ns; i++) for (let j = 0; j < na; j++) { const [a, b, c, d] = [G[i][j], G[i][j + 1], G[i + 1][j], G[i + 1][j + 1]]; tam([a, c, b], xuat); tam([b, c, d], xuat); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); return g;
}
// Nẹp kim loại, gioăng đen và tấm kính ngoài, gắn vào mũi
// Quay mọi tam giác của một vành ra phía n: hai bên mũi có chiều đi vòng ngược nhau nên không đoán sẵn được
const quay = (g, n) => { const p = g.attributes.position, a = new THREE.Vector3(), b = a.clone(), c = a.clone(); let t = 0; for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); t += b.cross(c).dot(n); } if (t < 0) for (const k in g.attributes) { const q = g.attributes[k], w = q.itemSize, A = q.array; for (let i = 0; i < q.count; i += 3) for (let j = 0; j < w; j++) { const x = A[(i + 1) * w + j]; A[(i + 1) * w + j] = A[(i + 2) * w + j]; A[(i + 2) * w + j] = x; } if (k === 'normal') { const n0 = new THREE.Vector3(); let d = 0; for (let i = 0; i < q.count; i++) d += n0.fromBufferAttribute(q, i).dot(n); if (d < 0) for (let i = 0; i < A.length; i++) A[i] = -A[i]; } } return g; };
export function kinhNgoai(M) {
  const nep = [], den = [], kinh = []; for (const o of O) {
    const vong = (r, h) => o.vien.map(([p, q]) => p.clone().addScaledVector(q, r).addScaledVector(o.n, o.h + h)), lp = R => quay(loft(R, { crease: .4 }).toNonIndexed(), o.n);
    nep.push(lp([vong(.020, -.008), vong(.020, .0022), vong(.0185, .0034), vong(.006, .0034), vong(.0045, .0024), vong(.0045, -.003)])); den.push(lp([vong(.0052, .0010), vong(.001, .0004), vong(-.009, -.0022), vong(-.0095, -.006)]));
    const L = vong(-.006, -.0035), c = o.c.clone().addScaledVector(o.n, o.h - .0035), P = []; L.forEach((p, i) => { const q = L[(i + 1) % L.length]; if (p.distanceTo(q) < 1e-6) return; P.push(c, p, q); }); const g = new THREE.BufferGeometry().setFromPoints(P), nn = new Float32Array(P.length * 3), uv = new Float32Array(P.length * 2); for (let i = 0; i < P.length; i++) o.n.toArray(nn, i * 3); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); kinh.push(quay(g, o.n));
  }
  return { nep: mesh(merge(nep), M.nep, false), den: mesh(merge(den), M.gioang, false), kinh: mesh(merge(kinh), M.kinh, false) };
}
