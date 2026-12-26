// Chuyển động có gia tốc và giảm tốc. o[k] chạy tới to, tốc độ lớn nhất vm, gia tốc ac; tốc độ hiện tại nhớ trong o.vv
import { toward } from '../../../systems/atmos.js';
export const glide = (o, k, to, vm, ac, dt) => {
  const V = o.vv ||= {}, d = to - o[k]; if (!d) { V[k] = 0; return to; }
  const v = V[k] = toward(V[k] || 0, Math.sign(d) * Math.min(vm, Math.sqrt(2 * ac * Math.abs(d))), ac * 1.6 * dt);
  if (v * d > 0 && Math.abs(v * dt) >= Math.abs(d)) { V[k] = 0; return o[k] = to; } return o[k] += v * dt;
};
// Đứng lại vì mất áp: hãm nhanh chứ không khựng
export const hold = (o, k, ac, dt, lo = 0, hi = 1) => { const V = o.vv ||= {}; if (!V[k]) return; V[k] = toward(V[k], 0, ac * dt); o[k] = Math.max(lo, Math.min(hi, o[k] + V[k] * dt)); };
export const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
