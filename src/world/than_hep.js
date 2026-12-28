// Vỏ và lớp sơn nền của máy bay thân hẹp đỗ ngoài sân (đội bay các hãng hư cấu). Gốc toạ độ: cách mũi NOSE mét, x phải, y lên, z về đuôi.
import { COL, horns } from './brand.js'; import { sides, text, rr } from '../exterior/paint.js'; import { body, wing, mirror, lerp } from '../exterior/airframe.js'; import { clamp } from '../systems/atmos.js'; export { COL, horns, text, rr, mirror };
export const NOSE = 18.2, FL = 39.5, R = 1.95, frame = sides(FL, R);
// s, đỉnh, đáy, nửa rộng
const PROF = [[0, -.62, -.70, .02], [.08, -.42, -.89, .235], [.3, -.20, -1.04, .43], [.7, .06, -1.20, .68], [1.2, .34, -1.36, .92], [1.75, .72, -1.48, 1.13], [2.3, 1.18, -1.57, 1.30], [2.9, 1.62, -1.63, 1.46], [3.6, 1.93, -1.68, 1.61], [4.6, 2.12, -1.72, 1.75], [6, 2.23, -1.75, 1.85], [7.6, 2.25, -1.76, 1.88], [25.5, 2.25, -1.76, 1.88], [28, 2.25, -1.52, 1.83], [31, 2.22, -.86, 1.60], [34, 2.12, .02, 1.17], [36.6, 1.98, .72, .74], [38.6, 1.78, 1.12, .38], [39.5, 1.62, 1.28, .17]];
const F = body(NOSE, PROF, (s, t, b) => s < 7.6 ? lerp((t + b) / 2, .25, clamp(s / 7.6, 0, 1)) : s > 25.5 ? (t + b) / 2 + (0.25 - (2.25 - 1.76) / 2) * clamp(1 - (s - 25.5) / 6, 0, 1) : .25); export const { fusePt } = F;
// Mặt bằng cánh theo sải y: mép trước, dây cung, cao, dày, xoắn
const W = wing({ Y: [1.2, 1.88, 5.8, 16.7], L: [6.35, 5.35, 3.12, -2.55], C: [8.6, 7.75, 5.25, 1.62], T: [.155, .15, .125, .105], u0: -1.02, y0: 1.88, dih: 6, tw: [1.6, -1.8, 15.5] }); export const { wp, ring } = W;
export const DOORS = [{ s: 4.65, w: 0.86, h: 1.83, l: 1 }, { s: 4.65, w: 0.76, h: 1.65, l: -1 }, { s: 31.2, w: 0.76, h: 1.75, l: 1 }, { s: 31.2, w: 0.76, h: 1.65, l: -1 }], CARGO = [{ s: 9.1, w: 1.22, h: 0.88 }, { s: 25.6, w: 1.22, h: 0.84 }];
export const COCKPIT_WIN = [[[1.70, 1.10], [2.50, 1.86], [2.34, 2.96], [1.56, 2.96]], [[1.82, 0.92], [2.62, 0.72], [2.96, 1.36], [2.63, 1.74]], [[2.75, 0.70], [3.36, 0.72], [3.44, 1.20], [3.09, 1.30]]];
export function base(c, w, h, reg = 'VN–S361') {
  c.fillStyle = COL.cream; c.fillRect(0, 0, w, h);
  for (const side of [1, -1]) frame(c, side, () => {
    // Mảng xanh từ bụng vuốt lên đuôi, viền vàng
    const sweep = o => { c.beginPath(); c.moveTo(0, -3.1); c.lineTo(3, -3.1); c.bezierCurveTo(9, -1.85 + o, 17, -1.62 + o, 22.5, -1.1 + o); c.bezierCurveTo(27, -0.6 + o, 29.8, 1.2 + o, 32.2, 3.1); c.lineTo(FL, 3.1); c.lineTo(FL, -3.1); c.closePath(); };
    c.fillStyle = COL.gold; sweep(0.13); c.fill(); c.fillStyle = COL.green; sweep(0); c.fill(); c.fillStyle = COL.deep; c.fillRect(3.4, -3.1, FL - 3.4, 1.0);
    text(c, side, side > 0 ? 9.7 : 6.3, 0.98, 1.02, 'SAO LA', '800', COL.green, 6); text(c, side, side > 0 ? 6.3 : 10.9, 0.98, 0.56, 'AIRWAYS', '500', COL.gold, 14); text(c, side, 27.4, -0.62, 0.36, reg, '600', COL.cream, 4);
    text(c, side, 7.0, -0.72, 0.17, 'Cất cánh từ đại ngàn', '500', COL.green, 1);
  });
}
