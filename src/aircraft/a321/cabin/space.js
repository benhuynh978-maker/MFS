// Chỗ đi được trong máy bay cho người chơi và máy quay tự do. Thuần số, chạy được trong Node. x sang phải, s mét từ mũi, h cao trên sàn khoang.
import { ROWS, HALF } from './plan.js';
import { DOORS, WINY, SAN, wins } from '../exterior/form.js';
export const BUONG = 3.76; // vách sau buồng lái
const EYE_R = .22, B = (x0, x1, s0, s1, h1 = 2.2, h0 = 0) => ({ x0, x1, s0, s1, h0, h1 });
// Nửa bề ngang đi được theo s (vách trong thót dần về đuôi)
const LIM = [[2.2, .30], [3.70, .30], [3.7001, 1.79], [33.4, 1.79], [35, 1.74], [36.6, 1.60], [38.1, 1.36]];
export const lim = s => { let i = 0; while (i < LIM.length - 2 && s > LIM[i + 1][0]) i++; const [a, u] = LIM[i], [b, v] = LIM[i + 1]; return u + (v - u) * Math.max(0, Math.min(1, (s - a) / (b - a))); };
export const floorAt = s => -.10 * Math.max(0, Math.min(1, (3.86 - s) / .16));
// Trần thật trên đầu, đo bằng tia chiếu trong game (27-12-2026), cao trên sàn khoang. Mỗi vùng một bảng: hàng theo s, cột theo |x|
const TX = [0, .21, .41, .61, .81, .95, 1.11, 1.31, 1.51, 1.65], TRAN = [
  [3.12, 3.755, [[3.12, [1.68, 1.67, 1.67, 1.65, 1.58, 1.51, 1.41, 1.26, 1.26, 1.26]]]], // buồng lái
  [3.755, 3.83, [[3.79, [1.78, 1.78, 1.78, 1.78, 1.78, 1.64, 1.64, 1.34, 1.30, 1.30]]]], // khung cửa buồng lái
  [3.83, 5.71, [[3.85, [2.19, 2.19, 2.10, 2.02, 1.90, 1.79, 1.64, 1.39, 1.30, 1.30]], [4.60, [2.19, 2.19, 2.18, 2.04, 2.04, 1.96, 1.84, 1.63, 1.31, 1.30]], [5.07, [2.05, 2.19, 2.18, 2.11, 2.09, 2.03, 1.91, 1.70, 1.50, 1.33]], [5.60, [2.12, 2.12, 2.01, 2.10, 2.09, 2.07, 1.98, 1.80, 1.54, 1.32]]]],
  [5.71, 34.36, [[6, [2.05, 2.12, 2.12, 2.11, 1.76, 1.63, 1.60, 1.59, 1.60, 1.40]]]], // dãy ghế: ra ngoài .67 m là dưới hộc
  [34.36, 38.2, [[34.4, [2.12, 2.12, 1.90, 1.83, 1.83, 1.83, 1.83, 1.59, 1.55, 1.38]], [36, [2.05, 2.18, 1.90, 2.04, 2.04, 2.03, 1.96, 1.59, 1.50, 1.27]], [37, [2.05, 2.18, 2.10, 2.08, 2.06, 2.00, 1.90, 1.55, 1.34, 1.26]]]]];
const noiS = (T, v) => { let i = 0; while (i < T.length - 2 && v > T[i + 1][0]) i++; const a = T[i], b = T[i + 1] || a, k = b === a ? 0 : Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0]))); return [a[1], b[1], k]; };
// Cao độ vật thấp nhất phía trên điểm (x, s), tính từ sàn khoang. ong: ống lồng và phòng chờ đang nối
export function tranAt(x, s, ong) {
  const u = Math.abs(x); if (ong && x < -1.55) { const c = DOORS[0], f = ong.san(x, s); return x > -1.98 ? c.h - .01 : f + (ong.XY(x, s)[0] > .3 ? 3.3 : 2.24); } /* khung cửa 1L, rồi trần ống, rồi trần phòng chờ */
  if (ong && x < -.95 && Math.abs(s - DOORS[0].s) < .40) return Math.max(DOORS[0].h - .01, tranAt(x, s)); // cửa 1L đang mở: phần vách ốp trong ô cửa không còn
  const Q = TRAN.find(q => s < q[1]) || TRAN[TRAN.length - 1], [A, B, k] = noiS(Q[2], s); let i = 0; while (i < TX.length - 2 && u > TX[i + 1]) i++; const e = Math.max(0, Math.min(1, (u - TX[i]) / (TX[i + 1] - TX[i]))), v = R => R[i] + (R[i + 1] - R[i]) * e; return v(A) + (v(B) - v(A)) * k;
}
export const KHE = .20; // từ mắt lên vật trên đầu: 12 cm tới đỉnh đầu, 8 cm cho khỏi chạm
// Mắt cao bao nhiêu trên sàn khoang khi muốn đứng cao h: xét cả vòng đầu .13 m và chỗ sắp bước tới
export function matCao(p, h, v = { x: 0, s: 0 }, ong = null) { let t = 9; for (const k of [0, .16, .32]) for (const [a, b] of k ? [[0, 0]] : [[0, 0], [.13, 0], [-.13, 0], [0, .13], [0, -.13]]) t = Math.min(t, tranAt(p.x + a + v.x * k, p.s + b + v.s * k, ong)); return Math.max(1.05, Math.min(h, t - KHE)); }
// Cửa sổ khách gần chỗ đang đứng nhất mà ghé đầu tới được, và chỗ đặt mắt. null: không có
const CS = wins(), VACH = 1.765; // mặt vách trong ngang tâm cửa sổ
export function cuaSo(p, yaw = null) {
  if (p.s < 5.9 || p.s > 34.3 || Math.abs(p.x) < .62) return null; const sd = Math.sign(p.x); if (yaw !== null && Math.sin(yaw * Math.PI / 180) * sd < -.35) return null; // đang quay lưng lại cửa sổ
  let lo = p.s - .42, hi = p.s + .42; for (const b of BACK) if (b.x0 * sd > 0 || b.x1 * sd > 0) { if (b.s0 > p.s) hi = Math.min(hi, b.s0 - .11); else if (b.s1 < p.s) lo = Math.max(lo, b.s1 + .17); } // không thò đầu qua lưng ghế trước, lưng ghế sau
  let best = null, bd = .20; for (const s of CS) { const e = Math.max(lo, Math.min(hi, s)), d = Math.abs(e - s); if (d < bd) { bd = d; best = { s, e }; } } if (!best) return null;
  return { cs: best.s, sd, x: sd * Math.min(VACH - .15, Math.abs(p.x) + .80), s: best.e, h: WINY - SAN + .02 };
}
// Nhà vệ sinh: hai vách ngang, vách lối đi chừa cửa .56 m, bệ xí và bồn rửa bên trong
export const WC = [['wcF', -1, .45, 3.80, 4.67], ['wcA1', -1, .40, 34.39, 35.20], ['wcA2', -1, .40, 35.20, 36.0], ['wcA3', 1, .40, 34.39, 35.20]];
const FIX = [B(-1.9, -.31, 3.70, 3.82), B(.31, 1.9, 3.70, 3.82), B(.45, 1.9, 3.76, 4.69), B(.40, 1.9, 35.20, 36.02), B(-1.42, 1.42, 37.08, 38.2)];
for (const s of [5.64, 10.73]) FIX.push(B(-1.9, -.36, s - .035, s + .035), B(.36, 1.9, s - .035, s + .035));
for (const [, sd, x, a, b] of WC) { const m = (a + b) / 2, k = (p, q, ...r) => FIX.push(sd < 0 ? B(-q, -p, ...r) : B(p, q, ...r)); k(x, 1.9, a, a + .035); k(x, 1.9, b - .035, b); k(x - .01, x + .035, a, m - .28); k(x - .01, x + .035, m + .28, b); k(1.18, 1.9, a, b); k(x + .10, 1.9, a, a + .31, .90); }
// Lưng ghế chắn đường; nệm ngồi thì nép qua được. Máy quay tự do xét cả nệm
const BACK = ROWS.flatMap(r => [-1, 1].map(sd => { const p = r.zone === 'biz' ? [.52, .74] : [.45, .63], q = r.zone === 'biz' ? 1.30 : 1.20; return { ...(sd < 0 ? { x0: -r.o, x1: -r.o + r.w } : { x0: r.o - r.w, x1: r.o }), s0: r.s + p[0], s1: r.s + p[1], h0: 0, h1: q, c: r.s }; }));
const NEM = BACK.map(b => ({ ...b, s0: b.c, s1: b.s0, h0: 0, h1: .66 }));
const TV = { tv1: [-.72, 5.61, -1], tv2: [-1.22, 5.61, -1], tv3: [.50, 13.42, 1], tv4: [.50, 24.24, 1], tv5: [-.70, 36.0, 1], tv6: [-1.20, 36.0, 1] };
// v(id): thứ mở đóng đang mở bao nhiêu, 0 tới 1
export function boxes(v = () => 0) {
  const L = [...FIX, ...BACK]; if (v('ck') < .75) L.push(B(-.32, .32, 3.755, 3.82)); for (const [id, sd, x, a, b] of WC) if (v(id) < .8) { const m = (a + b) / 2; L.push(sd < 0 ? B(-x - .035, -x + .01, m - .29, m + .29) : B(x - .01, x + .035, m - .29, m + .29)); }
  for (const id in TV) { const [x, s, k] = TV[id], d = .10 + .30 * v(id); L.push(B(x - .22, x + .22, Math.min(s, s + k * d), Math.max(s, s + k * d), 1.4)); }
  for (const [id, x, s, k] of [['bepFxe', .93, 4.67, 1], ['bepAxe', .87, 36.0, 1], ['bepSxe', -.16, 37.1, -1]]) { const d = .52 * v(id); if (d > .02) L.push(B(x - .16, x + .16, Math.min(s, s + k * d), Math.max(s, s + k * d), 1.05)); } for (const [id, s, x0, x1] of [['remC', 10.77, -.345, .345], ['remB', 5.60, -.345, .345], ['remS', 34.36, -.39, .39]]) if (v(id) > .5) L.push(B(x0, x1, s - .02, s + .02));
  return L;
}
// Đẩy hình tròn bán kính r ra khỏi các hộp. Trả về false khi không còn chỗ
export function push(p, r, L) {
  for (let k = 0; k < 6; k++) { let hit = false; for (const b of L) { const cx = Math.max(b.x0, Math.min(b.x1, p.x)), cs = Math.max(b.s0, Math.min(b.s1, p.s)); let dx = p.x - cx, ds = p.s - cs, d = Math.hypot(dx, ds); if (d >= r) continue; hit = true; if (d > 1e-6) { p.x += dx / d * (r - d + 1e-4); p.s += ds / d * (r - d + 1e-4); } else { const o = [[b.x0 - r - p.x, 0], [b.x1 + r - p.x, 0], [0, b.s0 - r - p.s], [0, b.s1 + r - p.s]].sort((a, c) => Math.abs(a[0] + a[1]) - Math.abs(c[0] + c[1]))[0]; p.x += o[0]; p.s += o[1]; } } let m = lim(p.s) - r * .75; if (L.ong && p.x < -1.2 && Math.abs(p.s - 5.07) < .41) { m = 9; if (p.x < -1.62) p.s = Math.max(4.89, Math.min(5.25, p.s)); } if (Math.abs(p.x) > m) { p.x = Math.sign(p.x) * m; } if (p.s < 3.12) { p.s = 3.12; hit = true; } if (p.s > 38) p.s = 38; if (!hit) return true; }
  return L.every(b => { const cx = Math.max(b.x0, Math.min(b.x1, p.x)), cs = Math.max(b.s0, Math.min(b.s1, p.s)); return Math.hypot(p.x - cx, p.s - cs) > r - .012; });
}
// Bước đi: chia nhỏ để không xuyên vật mỏng, kẹt thì trượt dọc theo vật
export function step(p, dx, ds, L, r = EYE_R) { const O = L.ong; const n = Math.max(1, Math.ceil(Math.hypot(dx, ds) / .02)); for (let i = 0; i < n; i++) { const q = { x: p.x + dx / n, s: p.s + ds / n }; if (O && q.x < -1.8 ? (O.giu(q, r), true) : push(q, r, L)) { if (Math.hypot(q.x - p.x, q.s - p.s) < .08) { p.x = q.x; p.s = q.s; } } } return p; }
// Máy quay tự do: cầu bán kính r trong lòng khoang, tránh mọi khối theo cả độ cao
const WTOP = h => h < 1.5 ? 1.70 : h < 1.62 ? 1.45 : .60; // dưới hộc hành lý thì ra tới vách, ngang hộc thì chỉ trong lối đi
export function fly(p, d, L, r = .12) { const all = [...L, ...NEM], n = Math.max(1, Math.ceil(Math.hypot(d.x, d.s, d.h) / .03)), O = L.ong, ok = q => { if (O && q.x < -1.7) { const e = { x: q.x, s: q.s }; O.giu(e, r + .04); const f = O.san(q.x, q.s), X = O.XY(q.x, q.s)[0]; return Math.hypot(e.x - q.x, e.s - q.s) < 1e-6 && q.h > f + r && q.h < f + (X > 0 ? 3.1 : 2.25) - r; } if (q.h < r + floorAt(q.s) || q.h > 2.10 - r || q.s < 3.0 || q.s > 38) return false; if (Math.abs(q.x) > Math.min(lim(q.s), q.s > 5.72 && q.s < 34.26 ? WTOP(q.h + r) : 1.75) - r) return false; return all.every(b => { const cx = Math.max(b.x0, Math.min(b.x1, q.x)), cs = Math.max(b.s0, Math.min(b.s1, q.s)), ch = Math.max(b.h0, Math.min(b.h1, q.h)); return Math.hypot(q.x - cx, q.s - cs, q.h - ch) >= r; }); };
  for (let i = 0; i < n; i++) for (const k of ['x', 's', 'h']) { const q = { ...p, [k]: p[k] + d[k] / n }; if (ok(q)) p[k] = q[k]; } return p; }
export const dayGhe = s => s > 5.71 && s < 34.36;
export const inside = p => p.s > BUONG - .02 && Math.abs(p.x) < HALF + .16;
