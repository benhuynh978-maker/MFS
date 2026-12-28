// Số đo Hạc 220, mét. Gốc trùng gốc mô hình bay: s tính từ mũi về sau, y lên, z ngược hướng bay.
// Dài 44,51, sải 34,10, thân rộng 3,95 cao 4,14, trục bánh 16,9, vết bánh 7,59: nguồn trong systems_a321.md. Vị trí cửa, cửa hàng, hàng cửa sổ: đo trên hình 2-2-0 và 2-7-0 của tài liệu sân bay.
import { body, wing, lerp } from '../../../exterior/airframe.js'; import { clamp } from '../../../systems/atmos.js';
const smooth = t => t * t * (3 - 2 * t);
export const NOSE = 20.62, FL = 44.51, R = 2.02;
// s, đỉnh, đáy, nửa rộng: dò từ hình 2-2-0 trong tài liệu sân bay của hãng (bản vẽ bên và bản vẽ bằng)
const PROF = [[0, -.13, -.20, .02], [.02, .02, -.35, .20], [.07, .14, -.47, .30], [.15, .27, -.60, .41], [.25, .37, -.69, .50], [.4, .47, -.80, .61], [.6, .59, -.91, .745], [.8, .70, -1.0, .853], [1.0, .80, -1.08, .95], [1.2, .88, -1.15, 1.035], [1.4, .975, -1.22, 1.127], [1.7, 1.26, -1.30, 1.255], [2.0, 1.55, -1.377, 1.36], [2.2, 1.69, -1.42, 1.425], [2.4, 1.80, -1.455, 1.49], [2.7, 1.937, -1.498, 1.577], [3.0, 2.046, -1.537, 1.65], [3.5, 2.19, -1.568, 1.775], [4.0, 2.287, -1.583, 1.85], [4.5, 2.376, -1.592, 1.915], [5.0, 2.443, -1.60, 1.95], [5.6, 2.501, -1.60, 1.97], [6.8, 2.54, -1.60, 1.975], [30.0, 2.54, -1.60, 1.975], [31, 2.54, -1.588, 1.975], [32, 2.54, -1.545, 1.975], [33, 2.54, -1.459, 1.972], [34, 2.54, -1.335, 1.955], [35, 2.538, -1.156, 1.91], [36, 2.535, -.937, 1.82], [37, 2.53, -.723, 1.685], [38, 2.51, -.506, 1.505], [39, 2.48, -.288, 1.28], [40, 2.42, -.02, 1.05], [41, 2.345, .253, .90], [42, 2.28, .529, .78], [43, 2.16, .805, .60], [43.5, 2.065, .942, .50], [44, 1.95, 1.105, .40], [44.3, 1.867, 1.237, .28], [44.51, 1.77, 1.38, .19]];
export const F = body(NOSE, PROF, (s, t, b) => s < 6.8 ? lerp(lerp(-.165, -.10, clamp(s / 3, 0, 1)), .47, smooth(clamp((s - 2.6) / 4.2, 0, 1))) : s > 30 ? lerp(.47, (t + b) / 2 + .1, clamp((s - 30) / 9, 0, 1)) : .47);export const { fusePt } = F;
// Cánh nâng thêm so với đường thẳng 5,1°: dò theo đường viền cánh nhìn từ trước ở hình 2-2-0 và độ cao đầu cánh ở hình 2-3-0
export const LIFT = y => .54 - .20 * Math.exp(-(y - 2) / 2.9);
export const W = wing({ up: LIFT, Y: [1.0, 1.975, 6.4, 16.95], L: [3.80, 3.29, .99, -4.28], C: [6.62, 6.10, 3.95, 1.50], T: [.155, .152, .118, .108], u0: -1.0, y0: 1.975, dih: 5.1, tw: [3.2, -1.2, 15.95] });
// Cửa: s mét từ mũi, rộng, cao. Mép dưới mọi cửa khách nằm đúng sàn khoang
export const DOORS = [{ s: 5.07, w: .81, h: 1.85 }, { s: 13.9, w: .76, h: 1.52, low: 1 }, { s: 24.85, w: .76, h: 1.52, low: 1 }, { s: 36.6, w: .81, h: 1.85 }], CARGO = [{ s: 8.14, w: 1.82, h: 1.24 }, { s: 29.6, w: 1.82, h: 1.24 }, { s: 33.07, w: .95, h: .77 }], PITCH = .533, SAN = .06, WINY = 1.03;
// Sàn khoang ở SAN, tâm cửa sổ ở WINY (cao độ mô hình). Tim thân hạ ở mũi, nâng ở đuôi, nên mọi thứ gắn với sàn phải đổi từ cao độ y sang cung q ngay tại s đó
export const qy = (s, y) => { const t = F.pT(s), b = F.pB(s), c = F.mid(s, t, b); return Math.asin(clamp((y - c) / (y > c ? t - c : c - b), -1, 1)) * R; };
export const wins = () => { const a = []; for (let s = 6.2; s < 34.9; s += PITCH) if (!DOORS.some(d => Math.abs(d.s - s) < .66)) a.push(s); return a; };
// Hình rút gọn để tính bóng tiếp đất, cách khai xem ở world/bongsan.js
export const BONG = { ten: 'a321', than: [.47, -18.6, 14, 2], duoi: [1.1, 14, 20.5, 1.1], dongco: [5.75, -1.72, -5.1, -.6, 1.05], goc: [1.9, -.36, -3.25, 2.85], mut: [16.9, .69, 4.25, 5.79], sau: [6.4, 2.96], dung: [2.3, 8.3, 11.5, 20.1, .35] };
