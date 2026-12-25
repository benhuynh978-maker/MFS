// Số đo Hạc 220, mét. Gốc trùng gốc mô hình bay: s tính từ mũi về sau, y lên, z ngược hướng bay.
// Dài 44,51, sải 34,10, thân rộng 3,95 cao 4,14, trục bánh 16,9, vết bánh 7,59: nguồn trong systems_a321.md. Vị trí cửa giữa, cửa hàng: chưa đối chiếu.
import { body, wing, lerp } from '../../../exterior/airframe.js'; import { clamp } from '../../../systems/atmos.js';
export const NOSE = 20.62, FL = 44.51, R = 2.02;
// s, đỉnh, đáy, nửa rộng. Đoạn 1,3 tới 3,1 m ôm sát sáu ô kính buồng lái
const PROF = [[0, -.38, -.46, .02], [.07, -.11, -.72, .30], [.25, .14, -.94, .55], [.6, .45, -1.13, .84], [1.0, .75, -1.26, 1.04], [1.38, 1.05, -1.34, 1.14], [1.7, 1.37, -1.39, 1.22], [2.0, 1.66, -1.43, 1.33], [2.4, 1.91, -1.47, 1.46], [2.9, 2.12, -1.51, 1.58], [3.5, 2.30, -1.55, 1.71], [4.4, 2.45, -1.585, 1.85], [5.6, 2.53, -1.60, 1.95], [6.8, 2.54, -1.60, 1.975], [30.5, 2.54, -1.60, 1.975], [33, 2.54, -1.42, 1.93], [36, 2.54, -.80, 1.67], [39, 2.50, .10, 1.21], [41.5, 2.38, .84, .76], [43.4, 2.20, 1.34, .42], [44.51, 2.05, 1.58, .22]];
export const F = body(NOSE, PROF, (s, t, b) => s < 6.8 ? lerp((t + b) / 2, .47, clamp(s / 5, 0, 1)) : s > 30.5 ? lerp(.47, (t + b) / 2 + .1, clamp((s - 30.5) / 9, 0, 1)) : .47); export const { fusePt } = F;
export const W = wing({ Y: [1.0, 1.975, 6.4, 16.95], L: [3.80, 3.29, .99, -4.50], C: [6.62, 6.10, 3.95, 1.50], T: [.155, .152, .118, .108], u0: -1.0, y0: 1.975, dih: 5.1, tw: [3.2, -1.2, 15.95] });
// Cửa: s mét từ mũi, rộng, cao, cao độ tâm so với chỗ rộng nhất của thân
export const DOORS = [{ s: 5.02, w: .81, h: 1.85 }, { s: 14.6, w: .76, h: 1.52 }, { s: 26.1, w: .76, h: 1.52 }, { s: 34.7, w: .81, h: 1.85 }], CARGO = [{ s: 9.6, w: 1.82, h: 1.24 }, { s: 28.6, w: 1.82, h: 1.24 }, { s: 32.0, w: .95, h: .77 }], PITCH = .533, WINQ = .56;
export const wins = () => { const a = []; for (let s = 6.6; s < 33.7; s += PITCH) if (!DOORS.some(d => Math.abs(d.s - s) < .62)) a.push(s); return a; };
