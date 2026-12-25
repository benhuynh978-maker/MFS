// Tốc độ vận hành do FAC tính từ trọng lượng: VLS, S, F, green dot, các mốc alpha, VMAX, VFE kế tiếp; và V1, VR, V2 từ hai điểm neo có nguồn.
import { vs1g, clMax, aProt, aMax, aFloor, uOf, confU, S } from './model.js'; import { VFE } from '../systems/surfaces.js'; import { clamp } from '../../../systems/atmos.js'; import { KT } from '../../../flight/geo.js'; import { G } from '../../../core/body.js';
const NEXT = { 0: '1', 1: '2', '1+F': '2', 2: '3', 3: 'FULL' };
export const greenDot = (kg, altFt = 0) => 106.8 + 1.54 * kg / 1000 + Math.max(0, altFt - 20000) / 1000;
export const sSpeed = kg => 1.22 * vs1g(kg, 0), fSpeed = (kg, c = '2') => c === '3' ? 1.34 * vs1g(kg, '3') : c === '1+F' ? 1.22 * vs1g(kg, '1+F') : 1.42 * vs1g(kg, '2');
export const vls = (kg, conf, to = false) => (to ? 1.13 : conf === '0' ? 1.28 : 1.23) * vs1g(kg, conf);
export const vapp = (kg, conf = 'FULL', head = 0) => vls(kg, conf) + clamp(head / 3, 5, 15);
// Neo: 69,638 t cho 131/134/135; 86,527 t cho 155/155/156. Giữa và ngoài hai điểm thì nội suy thẳng, không thấp hơn 1,13 VS1g
export const vTo = (kg, conf = '2', wet = false) => { const t = kg / 1000 - 69.638, d = conf === '1+F' ? 5 : conf === '3' ? -3 : 0, v2 = Math.max(135 + 1.2434 * t + d, 1.13 * vs1g(kg, conf), 122), vr = Math.max(v2 - 1, 120), v1 = Math.min(vr, vr - 3 + Math.max(0, t) * .178) - (wet ? 8 : 0); return { v1: Math.round(v1), vr: Math.round(vr), v2: Math.round(v2) }; };
// Dầu còn phải đốt tới sân đến, kg. d: hải lý còn lại, h: độ cao ft, up: còn leo tới crz. Khớp với lượt bay của chính mô hình này, không phải số nhà sản xuất
export const fuelToGo = (d, h, up, crz = 23000, t = 73000) => (Math.min(d, 20) * 10.5 + clamp(d - 20, 0, 60) * 2.7 + Math.max(0, d - 80) * 7 + (up ? Math.max(0, crz - h) * .0205 + Math.max(0, 10000 - h) * .0175 : 0)) * t / 73000;
export const thsFor = cg => +clamp((33 - cg) * .22 - .6, -1.5, 3.8).toFixed(1); // vạch CG trên bánh trim, chưa đối chiếu
export function facSpeeds(ac, f, env, toPhase) {
  const s = ac.surf, kg = f.mass, u = uOf(s), nz = 1, k = Math.sqrt(nz), VS = Math.sqrt(2 * kg * G / (1.225 * S * clMax(u))) / KT, c0 = clMax(u) - 5.6 * aMax(u) / 57.2958, va = a => Math.sqrt(2 * kg * G / (1.225 * S * Math.max(.2, c0 + 5.6 * a / 57.2958))) / KT, conf = s.real;
  const m = env.mach > .4 ? 340.29 * .82 * Math.sqrt(Math.pow(1 - 6.8756e-6 * env.altFt, 5.2559)) / KT * 1.06 : 999, vmo = Math.min(350, m), vmax = Math.min(vmo, conf === '0' ? 999 : s.vfe, s.gear.some(g => g > .5) ? 280 : 999);
  return { vs: VS, vls: (toPhase ? 1.13 : u < .5 ? 1.28 : 1.23) * VS * k + (s.spoiler > .1 && !env.onGround ? 6 : 0), prot: va(aProt(u)), max: va(aMax(u)), floor: aFloor(u), aProt: aProt(u), aMax: aMax(u), gd: greenDot(kg, env.altFt), s: sSpeed(kg), f: fSpeed(kg, conf === '3' ? '3' : toPhase && conf === '1+F' ? '1+F' : '2'), vmax, vmo, vfeNext: env.altFt < 20000 && NEXT[conf] ? VFE[NEXT[conf]] : null, u };
}
