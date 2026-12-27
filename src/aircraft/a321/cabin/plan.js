// Khoang khách Hạc 220: số đo, ghế, hộc, vách, đường đi. Dữ liệu thuần, hình và mô phỏng khách cùng đọc ở đây.
// Trục: x sang phải, s mét từ mũi về sau. Hướng h: 0 nhìn về đuôi, bước tới là (sin h, cos h). Nguồn từng số ở CABIN.md.
const IN = .0254;
export const FLOOR = .06, HALF = 1.815, DOOR = [{ s: 5.07, w: .81 }, { s: 13.9, w: .76 }, { s: 24.85, w: .76 }, { s: 36.6, w: .81 }], SIDE = 1.97;
// Khu ghế: s mép trước hàng đầu, p bước ghế, d chiều sâu ghế khi dựng thẳng
export const ZONES = [
  { id: 'biz', rows: [1, 2, 3, 4], s: 6.15, p: 45 * IN, d: .75 },
  { id: 'fwd', rows: [10, 11, 12], s: 11.12, p: 32 * IN, d: .65 },
  { id: 'mid', rows: [14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25], s: 14.35, p: 33 * IN, d: .65 },
  { id: 'aft', rows: [26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36], s: 25.35, p: 32 * IN, d: .65 }];
// Cụm ghế: w bề rộng cả cụm, o mép ngoài cách tim
const PACK = (z, r) => z.id === 'biz' ? { w: 1.45, o: 1.795, L: ['A', 'C'], R: ['F', 'D'] } : { ...(r >= 35 ? { w: 1.50, o: 1.79 } : { w: 1.58, o: HALF }), L: ['A', 'B', 'C'], R: ['F', 'E', 'D'] };
export const ROWS = ZONES.flatMap(z => z.rows.map((r, i) => ({ r, zone: z.id, s: z.s + i * z.p, d: z.d, pitch: z.p, ...PACK(z, r) })));
// Ghế: x tim ghế, s mép trước, k thứ tự tính từ lối đi (0 sát lối đi)
export const SEATS = ROWS.flatMap((q, ri) => [-1, 1].flatMap(sd => { const N = sd < 0 ? q.L : q.R, n = N.length, w = q.w / n; return N.map((l, j) => ({ id: q.r + l, r: q.r, ri, l, side: sd, k: n - 1 - j, x: sd * (q.o - w * (j + .5)), w, s: q.s, d: q.d, zone: q.zone })); }));
// Hộc: 5 hộc mỗi bên ở thương gia, 22 ở phổ thông, mỗi hộc 3 vali xếp dọc
export const BINS = [[5.72, 10.70, 5], [10.79, 34.26, 22]].flatMap(([a, b, n]) => Array.from({ length: n }, (_, i) => ({ s0: a + (b - a) / n * i, s1: a + (b - a) / n * (i + 1) }))).flatMap((b, i) => [-1, 1].map(sd => ({ id: `${sd < 0 ? 'L' : 'R'}${i + 1}`, side: sd, ...b, cap: 3 })));
export const slotS = (b, j) => b.s0 + (b.s1 - b.s0) * (j + .5) / b.cap;
// Khối đứng trên sàn, chắn từ sàn lên trần: x0 x1 s0 s1
const R = (id, x0, x1, s0, s1) => ({ id, x0, x1, s0, s1 });
export const SOLID = [R('wcF', -HALF, -.45, 3.76, 4.67), R('galF', .45, HALF, 3.76, 4.67), R('par1L', -HALF, -.36, 5.61, 5.67), R('par1R', .36, HALF, 5.61, 5.67), R('par2L', -HALF, -.36, 10.70, 10.76), R('par2R', .36, HALF, 10.70, 10.76),
  R('wcA1', -HALF, -.40, 34.39, 35.20), R('wcA2', -HALF, -.40, 35.20, 36.0), R('wcA3', .40, HALF, 34.39, 35.20), R('galA', .40, HALF, 35.20, 36.0), R('galAft', -1.4, 1.4, 37.1, 38.1),
  // Vách thân hai bên, chừa ô cửa 1L khi có ống áp
  R('wallL1', -SIDE, -HALF, 3.76, DOOR[0].s - DOOR[0].w / 2), R('wallL2', -SIDE, -HALF, DOOR[0].s + DOOR[0].w / 2, 38.1), R('wallR', HALF, SIDE, 3.76, 38.1)];
export const SEATBOX = ROWS.flatMap(q => [-1, 1].map(sd => ({ r: q.r, ...(sd < 0 ? { x0: -q.o, x1: -q.o + q.w } : { x0: q.o - q.w, x1: q.o }), s0: q.s, s1: q.s + q.d })));
// Nhóm gọi lên: thương gia, rồi từ đuôi lên mũi
export const GROUP = { biz: 0, aft: 1, mid: 2, fwd: 3 }, GROUPNAME = ['Hạng thương gia', 'Nhóm 1, hàng 26 đến 36', 'Nhóm 2, hàng 14 đến 25', 'Nhóm 3, hàng 10 đến 12'];
export const ROWX = .10; // đứng ở lối đi ngang hàng nào thì tim người ở s hàng đó cộng chừng này

// ---- Đường đi ----
// Bo góc một đường gấp khúc rồi lấy mẫu đều. pts: [x, s, bán kính bo tại đỉnh đó]
export function path(pts, step = .04) {
  const raw = [[pts[0][0], pts[0][1]]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i], a = pts[i - 1], b = pts[i + 1], l1 = Math.hypot(a[0] - px, a[1] - py), l2 = Math.hypot(b[0] - px, b[1] - py), u = [(a[0] - px) / l1, (a[1] - py) / l1], v = [(b[0] - px) / l2, (b[1] - py) / l2], c = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));
    if (Math.PI - c < .01) { raw.push([px, py]); continue; } let r = pts[i][2] ?? .6, t = r / Math.tan(c / 2); const m = Math.min(l1, l2) * .49; if (t > m) { t = m; r = t * Math.tan(c / 2); }
    const bx = u[0] + v[0], by = u[1] + v[1], bl = Math.hypot(bx, by), q = r / Math.sin(c / 2), ox = px + bx / bl * q, oy = py + by / bl * q, A = [px + u[0] * t, py + u[1] * t], a0 = Math.atan2(A[1] - oy, A[0] - ox), B = [px + v[0] * t, py + v[1] * t]; let da = Math.atan2(B[1] - oy, B[0] - ox) - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const n = Math.max(2, Math.ceil(Math.abs(da) * r / .02)); for (let k = 0; k <= n; k++) { const w = a0 + da * k / n; raw.push([ox + Math.cos(w) * r, oy + Math.sin(w) * r]); }
  }
  raw.push([pts.at(-1)[0], pts.at(-1)[1]]);
  const cum = [0]; for (let i = 1; i < raw.length; i++) cum.push(cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const len = cum.at(-1), n = Math.ceil(len / step), X = new Float64Array(n + 1), S = new Float64Array(n + 1); let j = 0;
  for (let i = 0; i <= n; i++) { const u = len * i / n; while (j < raw.length - 2 && cum[j + 1] < u) j++; const f = (u - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]); X[i] = raw[j][0] + (raw[j + 1][0] - raw[j][0]) * f; S[i] = raw[j][1] + (raw[j + 1][1] - raw[j][1]) * f; }
  const k = n / len, at = (u, o = {}) => { const w = Math.max(0, Math.min(n - 1e-6, u * k)), i = w | 0, f = w - i, dx = X[i + 1] - X[i], ds = S[i + 1] - S[i]; o.x = X[i] + dx * f; o.s = S[i] + ds * f; const e = Math.min(1e-9 + 3, 3), a = Math.max(0, i - e), b = Math.min(n, i + 1 + e); o.h = Math.atan2(X[b] - X[a], S[b] - S[a]); return o; };
  return { len, X, S, n, at, near(x, s) { let bu = 0, bd = 1e9; for (let i = 0; i < n; i++) { const ax = X[i + 1] - X[i], as = S[i + 1] - S[i], f = Math.max(0, Math.min(1, ((x - X[i]) * ax + (s - S[i]) * as) / (ax * ax + as * as))), d = (X[i] + ax * f - x) ** 2 + (S[i] + as * f - s) ** 2; if (d < bd) { bd = d; bu = i + f; } } return { u: bu / k, d: Math.sqrt(bd) }; } };
}
// Phòng chờ theo trục riêng: X từ vách phía ống đi vào nhà ga, Y sang ngang. Ống ở (0, 0)
export const ROOM = { depth: 13.7, half: 9, feeders: [[6.4, -1], [8.7, -1], [11, -1], [8.7, 1]], bench: { off: .85, y0: 1.9, dy: .8, n: 8 }, turn: 12.5, split: 4.8, lane: .62, scan: 2.1, merge: .7, hall: [[16, 12.2], [12.5, 12.2]] };
// Vị trí ống: đổi toạ độ sân (x đông, y bắc) sang (x, s) của máy bay. jet: đường ống trong dữ liệu sân bay, p: { x, y, hdg } gốc máy bay, nose: mét từ gốc tới mũi
export function bridge(jet, p, nose) { const h = p.hdg * Math.PI / 180; return jet.slice(0, -1).map(q => { const dx = q[0] - p.x, dy = q[1] - p.y; return [dx * Math.cos(h) - dy * Math.sin(h), nose - (dx * Math.sin(h) + dy * Math.cos(h))]; }); }
// Ống mẫu khi không có sân bay (đo từ bến 18 Tân Sơn Nhất và bến 3 Liên Khương, xem kiểm thử)
export const JET = { VVTS: { jet: [[2695.87, 39], [2685.4, 39.55], [2680.25, 39.82], [2655.06, 22.84], [2654.73, 17.67]], p: [2635.2, 16.26], hdg: 94.4 }, VVDL: { jet: [[2359.92, -306.27], [2358.84, -285.67], [2341.04, -259.49]], p: [2335.84, -268.54], hdg: 176.7 } };

// Dựng mạng đường: trục chính một mạch từ hành lang tới cuối khoang, bốn nhánh ghế chờ nhập vào, hai cửa soát vé tách rồi nhập
export function net(tube) {
  const d = DOOR[0], o = tube[0], q = tube[1], L = Math.hypot(q[0] - o[0], q[1] - o[1]), ax = [(o[0] - q[0]) / L, (o[1] - q[1]) / L], ay = [-ax[1], ax[0]], W = (X, Y, r) => [o[0] + ax[0] * X + ay[0] * Y, o[1] + ax[1] * X + ay[1] * Y, r];
  const out = [...tube.slice(1).map(v => [v[0], v[1], 1.0]), [-SIDE - 2.4, d.s, .9], [0, d.s, .5], [0, 36.3]], M = ROOM, main = b => path([W(...M.hall[0]), W(...M.hall[1], .9), W(M.turn, 0, .9), W(M.split, 0, .5), W(M.split - .9, b * M.lane, .5), W(M.merge + .9, b * M.lane, .5), W(M.merge, 0, .5), W(0, 0), ...out]);
  const a = main(1), b = main(-1), uOf = (X, Y, p = a) => { const w = W(X, Y); return p.near(w[0], w[1]).u; }, r = .6;
  const feed = M.feeders.map(([X, sd]) => { const m = uOf(X - 1.3, 0), len = M.bench.y0 + M.bench.dy * (M.bench.n - 1) + .9, p = path([W(X, sd * len), W(X, 0, r), W(X - 1.7, 0)]); return { p, m, u0: m + .4 - p.len, X, sd }; });
  const bench = feed.flatMap((f, i) => Array.from({ length: M.bench.n }, (_, j) => [-1, 1].map(e => { const Y = f.sd * (M.bench.y0 + M.bench.dy * j), w = W(f.X + e * M.bench.off, Y), l = W(f.X, Y), bg = W(f.X + e * M.bench.off, Y + f.sd * .36); return { f: i, x: w[0], s: w[1], h: Math.atan2(l[0] - w[0], l[1] - w[1]), u: f.u0 + f.p.near(l[0], l[1]).u, bx: bg[0], bs: bg[1] }; })).flat());
  // Đường ra: đi ngược trục chính, qua một cửa soát vé
  const back = path([[0, 36.3], [0, d.s, .5], [-SIDE - 2.4, d.s, .9], ...tube.slice(1).reverse().map(v => [v[0], v[1], 1.0]), W(0, 0), W(M.merge, 0, .5), W(M.merge + .9, M.lane, .5), W(M.split - .9, M.lane, .5), W(M.split, 0, .5), W(M.turn, 0, .9), W(...M.hall[1], .9), W(...M.hall[0])]);
  const uC = a.len - 36.3, dC = 36.3; // trong lối đi: u = uC + s khi lên, u = dC - s khi xuống
  const mainA = { p: a, u0: 0 }, mainB = { p: b, u0: 0 }, lanes = feed.map((q, i) => ({ p: q.p, u0: q.u0, m: q.m, f: i }));
  return { mainA, mainB, lanes, W, a, b, feed, bench, back, uC, dC, uS: uOf(M.split, 0), uM: uOf(M.merge, 0), uScan: uOf(M.scan, M.lane), uGive: a.near(-.62, d.s).u, uDoor: a.near(-SIDE - .6, d.s).u, dDoor: back.near(-SIDE - .6, d.s).u, dGive: back.near(-.62, d.s).u };
}
export const NET = id => { const j = JET[id], D = Math.PI / 180, h = j.hdg * D; return net(bridge(j.jet, { x: j.p[0] - Math.sin(h) * 15.55, y: j.p[1] - Math.cos(h) * 15.55, hdg: j.hdg }, 20.62)); };
