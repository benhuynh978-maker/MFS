// Bộ xương 29 khớp và phép giải tư thế. Thuần số, chạy được trong Node.
// Trục riêng của người: x sang trái, y lên, z ra trước mặt; gốc dưới sàn, giữa hai bàn chân. Quay về hướng h thì trước mặt là (sin h, cos h) trên (x, s).
const { sin, cos, sqrt, abs, max, min, PI, hypot, acos, atan2 } = Math, D = PI / 180; export const cl = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = t => (t = cl(t, 0, 1), t * t * (3 - 2 * t)), wrap = a => a - 2 * PI * Math.round(a / 2 / PI);
export const NB = 29, HIP = 0, SPI = 1, CHE = 2, NEC = 3, HEA = 4, ARM = [5, 13], LEG = [21, 25]; // tay: vai, bắp, cẳng, cổ tay xoay, bàn, đốt gần, đốt xa, ngón cái; chân: đùi, ống, bàn, mũi
const PAR = [-1, 0, 1, 2, 3]; for (const a of ARM) PAR.push(2, a, a + 1, a + 2, a + 3, a + 4, a + 5, a + 4); for (const a of LEG) PAR.push(0, a, a + 1, a + 2); export { PAR };
// Tham số tư thế: hông (vị trí, chúi, xoay, nghiêng), lưng, đầu; mỗi tay 14 số, mỗi chân 5 số
export const P = { hx: 0, hy: 1, hz: 2, hp: 3, hw: 4, hr: 5, sp: 6, sw: 7, sr: 8, np: 9, nw: 10, nr: 11, A: [12, 26], F: [40, 45] }, NP = 50; // tay: đích cổ tay 3, hướng khuỷu 3, hướng ngón 3, phía ngón cái 3, nắm, nhún vai; chân: ức bàn chân 3, xoay, nhấc gót
const v3 = () => new Float64Array(3);
// Khung ba trục từ hướng d và hướng phụ r (hàng: d, r, d×r)
function khung(o, dx, dy, dz, rx, ry, rz) { let l = 1 / (sqrt(dx * dx + dy * dy + dz * dz) || 1); dx *= l; dy *= l; dz *= l; let k = rx * dx + ry * dy + rz * dz; rx -= k * dx; ry -= k * dy; rz -= k * dz; l = sqrt(rx * rx + ry * ry + rz * rz); if (l < 1e-6) { rx = abs(dy) < .9 ? 0 : 1; ry = abs(dy) < .9 ? 1 : 0; rz = 0; k = rx * dx + ry * dy; rx -= k * dx; ry -= k * dy; rz -= k * dz; l = sqrt(rx * rx + ry * ry + rz * rz); } l = 1 / l; rx *= l; ry *= l; rz *= l; o[0] = dx; o[1] = dy; o[2] = dz; o[3] = rx; o[4] = ry; o[5] = rz; o[6] = dy * rz - dz * ry; o[7] = dz * rx - dx * rz; o[8] = dx * ry - dy * rx; return o; }
// Áo khoác dày: ngồi nhích ra trước từng này mét kẻo lưng áo xuyên lưng ghế
const DAY = { nam4: .050, nu5: .040, nam6: .035, nam5: .015, nu4: .020, be2: .010 };
export class Rig {
  // d: { j: [[x, y, z] x29], tip, cao }
  constructor(d) {
    const J = this.J = new Float64Array(NB * 3); d.j.forEach((q, i) => J.set(q, i * 3)); this.cao = d.cao; this.day = DAY[d.ten] || 0; const at = i => [J[i * 3], J[i * 3 + 1], J[i * 3 + 2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => hypot(...a); this.K = new Float64Array(NB * 9); this.at = at;
    const K = (i, d, r) => { const o = new Float64Array(9); khung(o, ...d, ...r); this.K.set(o, i * 9); }; for (let i = 0; i < NB; i++) K(i, [0, 1, 0], [0, 0, 1]);
    this.tay = ARM.map((a, k) => { const s = k ? 'R' : 'L', S = at(a + 1), E = at(a + 2), H = at(a + 4), F = at(a + 5), G = at(a + 6), T = at(a + 7), tip = d.tip['fj' + s], tt = d.tip['th' + s], ref = [0, 0, 1]; K(a + 1, sub(E, S), ref); K(a + 2, sub(H, E), ref); K(a + 3, sub(H, E), sub(T, H)); K(a + 4, sub(F, H), sub(T, H)); K(a + 5, sub(G, F), sub(T, H)); K(a + 6, sub(tip, G), sub(T, H)); K(a + 7, sub(tt, T), sub(F, H)); return { u: len(sub(E, S)), f: len(sub(H, E)), h: len(sub(F, H)), g: len(sub(G, F)) + len(sub(tip, G)), S }; });
    this.chan = LEG.map((a, k) => { const H = at(a), N = at(a + 1), A = at(a + 2), B = at(a + 3); K(a, sub(N, H), [0, 0, -1]); K(a + 1, sub(A, N), [0, 0, -1]); return { u: len(sub(N, H)), f: len(sub(A, N)), H, A, B, bx: B[0] - A[0], by: B[1] - A[1], bz: B[2] - A[2], ya: A[1], yb: B[1] }; });
    this.hip = at(0); this.vai = at(ARM[0] + 1); this.L = this.chan[0].u + this.chan[0].f; this.hy = this.hip[1]; this.hj = this.chan[0].H[1]; this.wx = abs(this.chan[0].H[0]); this.arm = this.tay[0].u + this.tay[0].f; this.R = new Float64Array(NB * 9); this.X = new Float64Array(NB * 3);
  }
}
const KH = new Float64Array(9), T9 = new Float64Array(9), T9b = new Float64Array(9);
// R[i] = (khung đích)^T (khung gốc): đưa trục gốc về trục đích. R lưu theo hàng
function huong(rig, i, dx, dy, dz, rx, ry, rz) { khung(KH, dx, dy, dz, rx, ry, rz); const K = rig.K, R = rig.R, k = i * 9; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) R[k + a * 3 + b] = KH[a] * K[k + b] + KH[3 + a] * K[k + 3 + b] + KH[6 + a] * K[k + 6 + b]; }
// Quay thêm theo trục người: chúi (về trước), xoay (sang trái), nghiêng
function euler(o, p, w, r) { const a = cos(p), b = sin(p), c = cos(w), d = sin(w), e = cos(r), f = sin(r); /* Ry Rx Rz */ o[0] = c * e + d * b * f; o[1] = -c * f + d * b * e; o[2] = d * a; o[3] = a * f; o[4] = a * e; o[5] = -b; o[6] = -d * e + c * b * f; o[7] = d * f + c * b * e; o[8] = c * a; }
function nhan(R, i, j, m) { const a = j * 9, k = i * 9; for (let r = 0; r < 3; r++) { const x = R[a + r * 3], y = R[a + r * 3 + 1], z = R[a + r * 3 + 2]; for (let c = 0; c < 3; c++) R[k + r * 3 + c] = x * m[c] + y * m[3 + c] + z * m[6 + c]; } }
// Đặt gốc khớp con theo khớp cha
function noi(rig, i, p = PAR[i]) { const { J, R, X } = rig, a = J[i * 3] - J[p * 3], b = J[i * 3 + 1] - J[p * 3 + 1], c = J[i * 3 + 2] - J[p * 3 + 2], k = p * 9; X[i * 3] = X[p * 3] + R[k] * a + R[k + 1] * b + R[k + 2] * c; X[i * 3 + 1] = X[p * 3 + 1] + R[k + 3] * a + R[k + 4] * b + R[k + 5] * c; X[i * 3 + 2] = X[p * 3 + 2] + R[k + 6] * a + R[k + 7] * b + R[k + 8] * c; }
// Hai khúc: từ A tới đích T, khớp giữa lồi về phía pole. Ghi hướng khúc một, hai và trục gập vào G
const G = new Float64Array(9); function hai(A, tx, ty, tz, u, f, px, py, pz) {
  let dx = tx - A[0], dy = ty - A[1], dz = tz - A[2], d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-6; const m = (u + f) * .9995, n = abs(u - f) + .02, e = cl(d, n, m); dx /= d; dy /= d; dz /= d; let k = px * dx + py * dy + pz * dz; px -= k * dx; py -= k * dy; pz -= k * dz; k = sqrt(px * px + py * py + pz * pz); if (k < 1e-5) { px = 0; py = 0; pz = 1; k = dz; px -= k * dx; py -= k * dy; pz -= k * dz; k = sqrt(px * px + py * py + pz * pz) || 1; } px /= k; py /= k; pz /= k;
  const ca = (u * u + e * e - f * f) / (2 * u * e), sa = sqrt(max(0, 1 - ca * ca)), ux = dx * ca + px * sa, uy = dy * ca + py * sa, uz = dz * ca + pz * sa; G[0] = ux; G[1] = uy; G[2] = uz; G[3] = (dx * e - ux * u) / f; G[4] = (dy * e - uy * u) / f; G[5] = (dz * e - uz * u) / f; /* trục gập = d1 × (−pole) */ G[6] = -(uy * pz - uz * py); G[7] = -(uz * px - ux * pz); G[8] = -(ux * py - uy * px); return d - e;
}
const Q = v3();
// q: tham số tư thế. Kết quả ở rig.R (hướng tuyệt đối trong trục người) và rig.X (vị trí khớp)
export function solve(rig, q) {
  const { R, X } = rig; X[0] = q[0]; X[1] = q[1]; X[2] = q[2]; euler(T9, q[3], q[4], q[5]); for (let i = 0; i < 9; i++) R[i] = T9[i];
  euler(T9, q[6] * .45, q[7] * .4, q[8] * .45); nhan(R, 1, 0, T9); noi(rig, 1); euler(T9, q[6] * .55, q[7] * .6, q[8] * .55); nhan(R, 2, 1, T9); noi(rig, 2); euler(T9, q[9] * .4, q[10] * .4, q[11] * .45); nhan(R, 3, 2, T9); noi(rig, 3); euler(T9, q[9] * .6, q[10] * .6, q[11] * .55); nhan(R, 4, 3, T9); noi(rig, 4);
  for (let k = 0; k < 2; k++) {
    const a = ARM[k], o = P.A[k], t = rig.tay[k], sd = k ? -1 : 1; noi(rig, a); const c = a * 3, dy = q[o + 1] - X[c + 1], up = cl((dy + .04) / .5, 0, 1) * .42 + q[o + 13], fw = cl((q[o + 2] - X[c + 2]) / .7, -.3, 1) * .16; euler(T9, 0, -sd * fw, sd * up); nhan(R, a, 2, T9); noi(rig, a + 1); const b = (a + 1) * 3; Q[0] = X[b]; Q[1] = X[b + 1]; Q[2] = X[b + 2]; hai(Q, q[o], q[o + 1], q[o + 2], t.u, t.f, q[o + 3], q[o + 4], q[o + 5]);
    const ax = G[6], ay = G[7], az = G[8], f0 = G[3], f1 = G[4], f2 = G[5]; huong(rig, a + 1, G[0], G[1], G[2], ay * G[2] - az * G[1], az * G[0] - ax * G[2], ax * G[1] - ay * G[0]); noi(rig, a + 2); const rx = ay * f2 - az * f1, ry = az * f0 - ax * f2, rz = ax * f1 - ay * f0; huong(rig, a + 2, f0, f1, f2, rx, ry, rz); noi(rig, a + 3);
    const hx = q[o + 6], hy = q[o + 7], hz = q[o + 8], tx = q[o + 9], ty = q[o + 10], tz = q[o + 11]; let w = tx * f0 + ty * f1 + tz * f2, e0 = tx - w * f0, e1 = ty - w * f1, e2 = tz - w * f2; w = 1 / (sqrt(e0 * e0 + e1 * e1 + e2 * e2) || 1); huong(rig, a + 3, f0, f1, f2, rx * .8 + e0 * w, ry * .8 + e1 * w, rz * .8 + e2 * w); noi(rig, a + 4); huong(rig, a + 4, hx, hy, hz, tx, ty, tz); noi(rig, a + 5);
    // ngón gập quanh trục từ ngón cái sang ngón út
    const g = q[o + 12]; euler(T9, 0, 0, 0); truc(rig, a + 5, a + 4, g * 1.15, sd); noi(rig, a + 6); truc(rig, a + 6, a + 5, g * 1.5, sd); noi(rig, a + 7); truc(rig, a + 7, a + 4, g * .45, sd);
  }
  for (let k = 0; k < 2; k++) {
    const a = LEG[k], o = P.F[k], t = rig.chan[k], w = q[o + 3], p = q[o + 4], c = cos(w), s = sin(w), cp = cos(p), sp = sin(p); noi(rig, a); // cổ chân = ức bàn chân trừ khúc bàn chân đã xoay và nhấc
    const bz = t.bz, by = t.by, yy = by * cp - bz * sp, zz = by * sp + bz * cp, ax = q[o] - (t.bx * c + zz * s), ay = q[o + 1] + t.yb - yy, az = q[o + 2] - (-t.bx * s + zz * c); Q[0] = X[a * 3]; Q[1] = X[a * 3 + 1]; Q[2] = X[a * 3 + 2]; hai(Q, ax, ay, az, t.u, t.f, s * .9 + (k ? -.10 : .10), .25, c * .9);
    const x = G[6], y = G[7], z = G[8]; huong(rig, a, G[0], G[1], G[2], y * G[2] - z * G[1], z * G[0] - x * G[2], x * G[1] - y * G[0]); noi(rig, a + 1); huong(rig, a + 1, G[3], G[4], G[5], y * G[5] - z * G[4], z * G[3] - x * G[5], x * G[4] - y * G[3]); noi(rig, a + 2); euler(T9, p, w, 0); for (let i = 0; i < 9; i++) R[(a + 2) * 9 + i] = T9[i]; noi(rig, a + 3); euler(T9, min(0, p), w, 0); for (let i = 0; i < 9; i++) R[(a + 3) * 9 + i] = T9[i];
  }
}
// Quay khớp i thêm góc g so với khớp cha p quanh trục ngang bàn tay
function truc(rig, i, p, g, sd) { const K = rig.K, k = (ARM[0] + 4) * 9, b = (sd > 0 ? ARM[0] + 4 : ARM[1] + 4) * 9; void k; const x = K[b + 3], y = K[b + 4], z = K[b + 5], c = cos(-g * sd), s = sin(-g * sd), t = 1 - c; T9b[0] = t * x * x + c; T9b[1] = t * x * y - s * z; T9b[2] = t * x * z + s * y; T9b[3] = t * x * y + s * z; T9b[4] = t * y * y + c; T9b[5] = t * y * z - s * x; T9b[6] = t * x * z - s * y; T9b[7] = t * y * z + s * x; T9b[8] = t * z * z + c; nhan(rig.R, i, p, T9b); }
// Ghi ma trận da vào bảng: mỗi xương 12 số (3 hàng). Đặt người tại (x, y, z) quay h, tỉ lệ k
export function ghi(rig, out, o, x, y, z, h, k) {
  const { R, X, J } = rig, c = cos(h) * k, s = sin(h) * k; for (let i = 0; i < NB; i++) { const r = i * 9, t = i * 3, a = J[t], b = J[t + 1], d = J[t + 2], tx = X[t] - (R[r] * a + R[r + 1] * b + R[r + 2] * d), ty = X[t + 1] - (R[r + 3] * a + R[r + 4] * b + R[r + 5] * d), tz = X[t + 2] - (R[r + 6] * a + R[r + 7] * b + R[r + 8] * d);
    out[o] = c * R[r] + s * R[r + 6]; out[o + 1] = c * R[r + 1] + s * R[r + 7]; out[o + 2] = c * R[r + 2] + s * R[r + 8]; out[o + 3] = c * tx + s * tz + x; out[o + 4] = k * R[r + 3]; out[o + 5] = k * R[r + 4]; out[o + 6] = k * R[r + 5]; out[o + 7] = k * ty + y; out[o + 8] = -s * R[r] + c * R[r + 6]; out[o + 9] = -s * R[r + 1] + c * R[r + 7]; out[o + 10] = -s * R[r + 2] + c * R[r + 8]; out[o + 11] = -s * tx + c * tz + z; o += 12; }
}
// Chép tư thế đã nướng (ma trận trong trục người) ra chỗ đứng
export function chep(src, i, out, o, x, y, z, h, k) { const c = cos(h) * k, s = sin(h) * k; for (let b = 0; b < NB; b++, i += 12, o += 12) { for (let j = 0; j < 4; j++) { const p = src[i + j], q = src[i + 4 + j], r = src[i + 8 + j]; out[o + j] = c * p + s * r; out[o + 4 + j] = k * q; out[o + 8 + j] = -s * p + c * r; } out[o + 3] += x; out[o + 7] += y; out[o + 11] += z; } }

// ---- Tư thế mẫu ----
const set = (q, o, ...v) => { for (let i = 0; i < v.length; i++) q[o + i] = v[i]; };
// Tay buông: đung đưa a (mét ra trước), khuỷu hơi gập
export function tayBuong(rig, q, k, a = 0, co = 0) { const sd = k ? -1 : 1, t = rig.tay[k], L = (t.u + t.f), S = rig.vai, y = sqrt(max(.01, (L * .975) ** 2 - a * a)) - abs(a) * .10 - co; set(q, P.A[k], sd * (abs(S[0]) + .028) + q[0], q[1] - rig.hy + S[1] - y, S[2] - rig.hip[2] + a + .015 + q[2], sd * .35, -.1, -1, -sd * .06, -1, .10 + a * .7, -sd * .28, .05, 1, .30, 0); }
export function dungYen(rig, q, t = 0, ph = 0) {
  const b = sin(t * 1.45 + ph), w = sin(t * .23 + ph * 1.7), ws = sm(w * .9 + .5) * 2 - 1; q.fill(0); q[0] = ws * .022; q[1] = rig.hy - .010 - .006 * abs(ws); q[3] = .015; q[5] = -ws * .035; q[6] = -.02 + b * .010; q[7] = .03 * sin(t * .17 + ph); q[8] = ws * .045; q[9] = .06 + .03 * sin(t * .31 + ph * 2); q[10] = .22 * sin(t * .19 + ph * 3) * sm(sin(t * .11 + ph) * 2); q[11] = .02 * w; tayBuong(rig, q, 0, .012 + .008 * b); tayBuong(rig, q, 1, .004 - .008 * b); for (let k = 0; k < 2; k++) { const sd = k ? -1 : 1; set(q, P.F[k], sd * (rig.wx + .012), 0, rig.chan[k].B[2] - rig.hip[2], sd * .14, 0); }
}
export const NGOI = ['dui', 'dan', 'xem', 'ngu', 'ta', 'ngo'];
// Ngồi. y: cao mặt nệm, lui: hông lùi sau tâm bao nhiêu, nga: độ ngả lưng, sd: bên cửa sổ (+1 trái người ngồi)
export function ngoi(rig, q, kieu, t = 0, ph = 0, o = {}) {
  const { y = .475, nga = .21, sd = 1 } = o, lui = (o.lui ?? .10) - rig.day, b = sin(t * 1.35 + ph), w = sin(t * PI / 4 + ph), g = rig.tay[0].h, hy = y + .098 * rig.cao / 1.65, dx = rig.wx + .025, zt = rig.chan[0].u; q.fill(0); q[1] = hy + (rig.hy - rig.hj) * .8; q[2] = -lui; q[3] = -nga; q[6] = .02 + b * .012; q[9] = nga + .03 + .02 * w; q[10] = .04 * w; const kz = -lui + zt * .985, top = hy + .075;
  for (let k = 0; k < 2; k++) { const s = k ? -1 : 1, o = P.A[k]; set(q, P.F[k], s * (dx + .03), 0, kz + .06 + (k ? .03 : 0) * sin(ph), s * .12, 0);
    if (kieu === 0) set(q, o, s * (dx + .035), top + .043, -lui + zt * (k ? .50 : .56), s * .7, -.3, -.6, -s * .26, -.20, 1, -s, .1, 0, .42, .05);
    else if (kieu === 1) set(q, o, s * .055, top + .045 + b * .003, -lui + zt * .40 + (k ? .02 : 0), s * .9, -.35, -.3, -s * .75, -.22, .62, -s * .25, .9, .5, .5, 0);
    else if (kieu === 2) k ? set(q, o, -.105, top + .185 + b * .004, -lui + zt * .56, -.7, -.7, -.3, .92, .12, .10, -.08, .80, .55, .13, 0) : set(q, o, dx + .035, top + .043, -lui + zt * .50, .7, -.3, -.6, -.26, -.20, 1, -1, .1, 0, .42, .05);
    else if (kieu === 3) set(q, o, s * .07, top + .040 + b * .005, -lui + zt * .36, s * .9, -.35, -.3, -s * .70, -.30, .60, -s * .3, .8, .5, .42, 0);
    else if (kieu === 4) s === sd ? set(q, o, s * (dx + .03), top + .035, -lui + zt * .46, s * .7, -.3, -.6, -s * .2, -.20, 1, -s, .1, 0, .42, .05) : set(q, o, s * .262, y + .248, -lui + .190, s * .45, -.45, -.8, -s * .03, -.10, 1, -s * .9, .35, 0, .16, .05);
    else set(q, o, s * (dx + .02), top + .035, -lui + zt * (k ? .50 : .42), s * .7, -.3, -.6, -s * .25, -.2, 1, -s, .1, 0, .3, 0); }
  if (kieu === 2) { q[9] = nga + .40 + .03 * w; q[6] += .06; q[10] = .03 * w; } else if (kieu === 3) { q[9] = nga + .16 + .02 * b; q[11] = -sd * .30; q[10] = sd * .12; q[3] -= .04; } else if (kieu === 5) { q[10] = sd * (.85 + .08 * w); q[9] = nga - .02; q[7] = sd * .10; }
}
