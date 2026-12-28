// Bộ biên dịch lưới: chạy một lần sau khi dựng xong một nhóm hình, trước khi đưa lên GPU. Hình ra y hệt, chỉ đổi cách xếp dữ liệu.
//  1. Gộp đỉnh trùng: vị trí, màu, uv phải giống từng bit; pháp tuyến lệch dưới 1/2000 thì coi là một.
//  2. Chia lưới lớn thành khối theo không gian, để phần nằm ngoài tầm nhìn hoặc ngoài một lớp bóng khỏi phải tính.
//  3. Sắp tam giác theo bộ đệm đỉnh của GPU, sắp đỉnh theo thứ tự dùng, chỉ mục 16 bit khi đủ chỗ.
// Lưới sửa đỉnh lúc chạy thì đặt geometry.userData.dong = 1, bộ này bỏ qua. Sửa nhầm mảng cũ của lưới đã biên dịch thì báo lỗi ngay, không im lặng.
import * as THREE from 'three';
const KHOI = 8192, CACHE = 24;
{ const P = THREE.BufferAttribute.prototype, d = Object.getOwnPropertyDescriptor(P, 'needsUpdate'); Object.defineProperty(P, 'needsUpdate', { ...d, set(v) { if (v && this.daGop) throw new Error('Lưới đã biên dịch mà còn sửa mảng đỉnh cũ: đặt geometry.userData.dong = 1 lúc dựng'); d.set.call(this, v); } }); }
const F = new Float32Array(1), B = new Int32Array(F.buffer);
// Mỗi thuộc tính thành các từ 32 bit để so. Pháp tuyến làm tròn, còn lại giữ nguyên bit (gộp -0 với +0)
function tu(a, ten, n) {
  const s = a.itemSize, A = a.array, W = new Int32Array(n * s); if (ten === 'normal' && A instanceof Float32Array) { for (let i = 0; i < W.length; i++) W[i] = Math.round(A[i] * 2000); return W; }
  if (A instanceof Float32Array) { for (let i = 0; i < W.length; i++) { F[0] = A[i]; W[i] = B[0] === -2147483648 ? 0 : B[0]; } return W; } for (let i = 0; i < W.length; i++) W[i] = A[i]; return W;
}
// Trả về bảng đỉnh cũ -> đỉnh mới và danh sách đỉnh giữ lại
export function han(at, n) {
  const K = Object.keys(at), W = K.map(k => tu(at[k], k, n)), S = K.map(k => at[k].itemSize); let cap = 16; while (cap < n * 2) cap *= 2; const T = new Int32Array(cap).fill(-1), R = new Uint32Array(n), G = []; const m = cap - 1;
  for (let i = 0; i < n; i++) {
    let h = 2166136261; for (let q = 0; q < W.length; q++) { const w = W[q], s = S[q]; for (let k = i * s, e = k + s; k < e; k++) { h = Math.imul(h ^ w[k], 16777619); h ^= h >>> 15; } } h = Math.imul(h ^ h >>> 13, 1540483477) & m;
    for (;;) { const c = T[h]; if (c < 0) { T[h] = R[i] = G.length; G.push(i); break; } const j = G[c]; let ok = true; for (let q = 0; ok && q < W.length; q++) { const w = W[q], s = S[q]; for (let k = 0; k < s; k++) if (w[i * s + k] !== w[j * s + k]) { ok = false; break; } } if (ok) { R[i] = c; break; } h = h + 1 & m; }
  } return { R, G };
}
// Tipsify (Sander, Nehab, Barczak 2007): xếp tam giác quanh đỉnh còn nằm trong bộ đệm
export function xep(I, nv, K = CACHE) {
  const nt = I.length / 3, L = new Uint32Array(nv + 1); for (const v of I) L[v + 1]++; for (let i = 0; i < nv; i++) L[i + 1] += L[i]; const A = new Uint32Array(I.length), c = L.slice(0, nv), live = new Uint32Array(nv); for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const v = I[t * 3 + k]; A[c[v]++] = t; live[v]++; }
  const C = new Uint32Array(nv), E = new Uint8Array(nt), O = new Uint32Array(I.length), D = [], N = []; let o = 0, s = K + 1, cur = 0, f = 0; while (cur < nv && !live[cur]) cur++; f = cur < nv ? cur : -1;
  while (f >= 0) {
    N.length = 0; for (let a = L[f]; a < L[f + 1]; a++) { const t = A[a]; if (E[t]) continue; for (let k = 0; k < 3; k++) { const v = I[t * 3 + k]; O[o++] = v; D.push(v); N.push(v); live[v]--; if (s - C[v] > K) C[v] = s++; } E[t] = 1; }
    let n = -1, m = -1; for (const v of N) if (live[v] > 0) { const p = s - C[v] + 2 * live[v] <= K ? s - C[v] : 0; if (p > m) { m = p; n = v; } }
    if (n < 0) { while (D.length) { const d = D.pop(); if (live[d] > 0) { n = d; break; } } if (n < 0) { while (cur < nv && !live[cur]) cur++; n = cur < nv ? cur : -1; } } f = n;
  } return O;
}
// Chia danh sách tam giác theo trục dài nhất của tâm, tới khi mỗi khối không quá max tam giác
function chia(I, P, max, giu) {
  const n = I.length / 3, C = new Float32Array(n * 3); for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { const v = I[t * 3 + k] * 3; for (let d = 0; d < 3; d++) C[t * 3 + d] += P[v + d] / 3; } const ra = [];
  const di = L => { if (L.length <= max) { ra.push(L); return; } const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const t of L) for (let d = 0; d < 3; d++) { const v = C[t * 3 + d]; if (v < lo[d]) lo[d] = v; if (v > hi[d]) hi[d] = v; } let a = 0; for (let d = 1; d < 3; d++) if (hi[d] - lo[d] > hi[a] - lo[a]) a = d; if (!(hi[a] > lo[a])) { ra.push(L); return; } L.sort((x, y) => C[x * 3 + a] - C[y * 3 + a] || x - y); const h = L.length >> 1; di(L.slice(0, h)); di(L.slice(h)); };
  di(Uint32Array.from({ length: n }, (_, i) => i)); return ra.map(L => { if (giu) L.sort(); const J = new Uint32Array(L.length * 3); L.forEach((t, i) => { J[i * 3] = I[t * 3]; J[i * 3 + 1] = I[t * 3 + 1]; J[i * 3 + 2] = I[t * 3 + 2]; }); return J; });
}
const lay = (at, V, n) => { const o = {}; for (const k in at) { const a = at[k], s = a.itemSize, A = new a.array.constructor(n * s); for (let i = 0; i < n; i++) { const v = V[i] * s, w = i * s; for (let q = 0; q < s; q++) A[w + q] = a.array[v + q]; } o[k] = new THREE.BufferAttribute(A, s, a.normalized); } return o; };
const duoc = g => g && !g.userData.gop && !g.userData.dong && !g.isInstancedBufferGeometry && !Object.keys(g.morphAttributes).length && g.attributes.position && g.drawRange.start === 0 && g.drawRange.count === Infinity && Object.values(g.attributes).every(a => a.isBufferAttribute && !a.isInstancedBufferAttribute && a.usage === THREE.StaticDrawUsage);
// giu: giữ nguyên thứ tự vẽ của tam giác, cho lớp trong suốt không ghi độ sâu (lớp vẽ sau đè lớp vẽ trước)
// Biên dịch một lưới. tach > 0: được chia khối, trả về mảng geometry; không thì mảng một phần tử (chính g, dữ liệu mới)
export function gop(g, tach = 0, giu = false) {
  if (!duoc(g)) return [g]; const at = g.attributes, n = at.position.count, cu = g.index, m = cu ? cu.count : n; if (m < 3) return [g]; const { R, G } = han(at, n); let I = new Uint32Array(m - m % 3), e = 0;
  for (let t = 0; t + 2 < m; t += 3) { const a = R[cu ? cu.array[t] : t], b = R[cu ? cu.array[t + 1] : t + 1], c = R[cu ? cu.array[t + 2] : t + 2]; if (a === b || b === c || a === c) continue; I[e++] = a; I[e++] = b; I[e++] = c; } if (!e) return [g]; I = I.subarray(0, e);
  let P = at.position.array; if (tach && e / 3 > tach * 1.5) { const Q = new Float32Array(G.length * 3); G.forEach((v, i) => { Q[i * 3] = P[v * 3]; Q[i * 3 + 1] = P[v * 3 + 1]; Q[i * 3 + 2] = P[v * 3 + 2]; }); P = Q; }
  const ra = (tach && e / 3 > tach * 1.5 ? chia(I, P, tach, giu) : [I]).map(J => {
    const M = new Int32Array(G.length).fill(-1), V = []; let nv = 0; const L = new Uint32Array(J.length); for (let i = 0; i < J.length; i++) { const v = J[i]; if (M[v] < 0) M[v] = nv++; L[i] = M[v]; } const O = giu ? L : xep(L, nv), D = new Int32Array(nv).fill(-1), U = new Uint32Array(nv); { let k = 0; for (let i = 0; i < J.length; i++) U[L[i]] = J[i]; for (let i = 0; i < O.length; i++) { const v = O[i]; if (D[v] < 0) { D[v] = k; V[k++] = G[U[v]]; } O[i] = D[v]; } }
    return { at: lay(at, V, nv), I: new THREE.BufferAttribute(nv < 65536 ? new Uint16Array(O) : O, 1) };
  });
  for (const k in at) at[k].daGop = 1; if (cu) cu.daGop = 1; return ra.map((q, i) => { const h = i ? new THREE.BufferGeometry() : g; h.attributes = {}; for (const k in q.at) h.setAttribute(k, q.at[k]); h.setIndex(q.I); h.groups = []; h.userData.gop = 1; h.boundingSphere = h.boundingBox = null; h.computeBoundingSphere(); return h; });
}
// Biên dịch mọi lưới trong nhóm. Lưới lớn đứng yên được tách thành các mảnh con nằm dưới lưới gốc: vật liệu, đổ bóng, lớp, ẩn hiện, ma trận đều theo gốc
const THEO = o => Object.fromEntries(['material', 'castShadow', 'receiveShadow', 'renderOrder'].map(k => [k, { get: () => o[k], set() {}, configurable: true }]));
export function* gonDan(root, { tach = KHOI } = {}) {
  const L = [], dung = new Map(); root.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) { L.push(o); dung.set(o.geometry, (dung.get(o.geometry) || 0) + 1); } });
  for (const o of L) {
    if (o.geometry.userData.gop || Array.isArray(o.material)) continue; const rieng = dung.get(o.geometry) === 1 && !o.isInstancedMesh && o.frustumCulled !== false, giu = o.material.transparent || !o.material.depthWrite, M = gop(o.geometry, rieng && (!giu || o.userData.motLop) ? tach : 0, giu);
    for (let i = 1; i < M.length; i++) { const q = new THREE.Mesh(M[i], o.material); q.layers = o.layers; Object.defineProperties(q, THEO(o)); q.matrixAutoUpdate = false; q.userData.manh = o; o.add(q); } yield;
  }
}
// Bản nhẹ cho đồ ở xa: dồn đỉnh về lưới ô vuông cạnh c mét (mỗi ô lấy trung bình), tam giác nào sập thì bỏ. Màu, pháp tuyến giữ theo đỉnh gốc.
export function rutGon(g, c) {
  const P = g.attributes.position, n = P.count, I = g.index?.array, m = I ? I.length : n, K = new Map(), O = new Int32Array(n), S = []; for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = Math.round(x / c) + '_' + Math.round(y / c) + '_' + Math.round(z / c); let j = K.get(k); if (j === undefined) { K.set(k, j = S.length); S.push([0, 0, 0, 0]); } O[i] = j; const s = S[j]; s[0] += x; s[1] += y; s[2] += z; s[3]++; }
  const V = [], co = new Set(); for (let t = 0; t + 2 < m; t += 3) { const a = I ? I[t] : t, b = I ? I[t + 1] : t + 1, d = I ? I[t + 2] : t + 2, A = O[a], B = O[b], D = O[d]; if (A === B || B === D || A === D) continue; const q = [A, B, D].sort((u, v) => u - v).join() + huongMat(S, A, B, D); if (co.has(q)) continue; co.add(q); V.push(a, b, d); }
  const at = lay(g.attributes, V, V.length), Q = at.position.array; V.forEach((v, i) => { const s = S[O[v]]; Q[i * 3] = s[0] / s[3]; Q[i * 3 + 1] = s[1] / s[3]; Q[i * 3 + 2] = s[2] / s[3]; }); const h = new THREE.BufferGeometry(); for (const k in at) h.setAttribute(k, at[k]); h.computeBoundingSphere(); return gop(h)[0];
}
// Hai tam giác trùng ba đỉnh nhưng quay ngược mặt là hai mặt của một tấm mỏng, phải giữ cả hai
const huongMat = (S, a, b, c) => { const m = Math.min(a, b, c); while (a !== m) [a, b, c] = [b, c, a]; return b < c ? '+' : '-'; };
// Đồ ngay trước mặt (buồng lái, khoang) che gần hết màn hình: vẽ trước để thế giới phía sau khỏi tô những điểm bị che
export const veTruoc = root => root.traverse(o => { if (o.isMesh && !o.userData.manh && o.renderOrder === 0 && [].concat(o.material).every(m => !m.transparent && m.depthWrite)) o.renderOrder = -1; });
// Lớp độ sâu: vẽ trước mỗi lưới một lượt chỉ ghi độ sâu, để công thức sáng nặng phía sau chỉ chạy đúng một lần cho mỗi điểm ảnh dù ghế, hộc chồng nhau nhiều lớp.
// duoc(vật liệu): nơi gọi nói rõ vật liệu nào không dời đỉnh, không bỏ điểm. Bản độ sâu là con của lưới gốc nên đi theo mọi chuyển động, ẩn hiện, số bản sao. Gọi sau khi đã gộp lưới
const SAU = {}, sauMat = side => SAU[side] ||= Object.assign(new THREE.MeshBasicMaterial({ side, colorWrite: false }), { name: 'dosau', onBeforeCompile: s => { s.vertexShader = 'invariant gl_Position;\n' + s.vertexShader; }, customProgramCacheKey: () => 'dosau' });
export const lopSau = (root, duoc) => { const L = []; root.traverse(o => { const m = o.material; if (o.isMesh && !o.userData.manh && !Array.isArray(m) && !m.transparent && m.depthWrite && !m.polygonOffset && !(m.alphaTest > 0) && !Object.keys(o.geometry.morphAttributes).length && o.renderOrder <= 0 && duoc(m, o)) L.push(o); });
  for (const o of L) { let c; if (o.isInstancedMesh) { c = new THREE.InstancedMesh(o.geometry, sauMat(o.material.side), 1); for (const k of ['count', 'instanceMatrix']) Object.defineProperty(c, k, { get: () => o[k], set() {} }); } else c = new THREE.Mesh(o.geometry, sauMat(o.material.side)); c.name = 'dosau'; c.renderOrder = -3; c.frustumCulled = o.frustumCulled; c.matrixAutoUpdate = false; c.raycast = () => {}; c.layers = o.layers; if (Object.hasOwn(o, 'intersectsFrustum')) c.intersectsFrustum = o.intersectsFrustum; o.add(c); } return L.length; };
export const gonNhom = (root, o) => { for (const _ of gonDan(root, o)); return root; };
