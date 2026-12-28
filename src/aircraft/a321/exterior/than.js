// Khối thân máy bay dạng số, trục máy bay (x phải, y lên, z về đuôi). Khoảng cách dương là ở ngoài. Dùng cho máy quay, ép khoang, kiểm thử.
import { F, NOSE, W } from './form.js';
const { at, wp, WL, WC } = W, H = Math.hypot, cl = (v, a, b) => Math.max(a, Math.min(b, v));
export const ngoaiVo = (x, y, z) => { const s0 = NOSE + z, s = cl(s0, .3, 44.2), t = F.pT(s), b = F.pB(s), m = F.mid(s, t, b), v = y - m, k = H(x / F.pW(s), v / (v > 0 ? t - m : m - b)), r = H(x, v), d = k < 1e-6 ? -1.5 : (k - 1) * r / k; return s === s0 ? d : H(Math.max(d, 0), s0 - s); };
// Hộp mỏng: d từng trục, âm là ở trong
const hop = (a, b, c) => { const m = Math.max(a, b, c); return m < 0 ? m : H(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)); };
const canh = Array.from({ length: 41 }, (_, i) => { const y = 1.9 + i * 15.1 / 40; return [-at(WL, y), at(WC, y), wp(y, .4, true).y]; });
export function than(x, y, z) {
  const u = Math.abs(x); let d = ngoaiVo(x, y, z); d = Math.min(d, H(u - 5.75, y + 1.62, Math.max(0, -5.2 - z, z + .2)) - 1.3);
  d = Math.min(d, hop(u - 2.05, Math.abs(z) - 6.4, Math.abs(y + 1.4) - .95)); /* bầu bụng */
  { const i = Math.round(cl((u - 1.9) / 15.1 * 40, 0, 40)), [l, c, h] = canh[i]; d = Math.min(d, hop(u - 17.2, Math.max(l - z, z - l - c), Math.abs(y - h) - (i > 38 ? .7 : .35))); }
  { const k = cl((y - 2.25) / 6.16, 0, 1), l = 15.93 + 5.34 * k, c = 5.8 - 4.08 * k; d = Math.min(d, hop(u - .3, Math.max(l - z, z - l - c), Math.max(1.5 - y, y - 8.5))); }
  { const k = cl((u - .3) / 5.925, 0, 1), l = 17.75 + 4.13 * k, c = 3.77 - 2.57 * k; d = Math.min(d, hop(u - 6.3, Math.max(l - z, z - l - c), Math.abs(y - 1.42 - u * .105) - .3)); }
  return d;
}
