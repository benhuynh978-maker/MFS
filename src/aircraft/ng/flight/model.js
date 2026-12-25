// Khí động của phản lực thân hẹp đời cũ. Thân cứng, càng, gió ở src/core/body.js.
// Hệ số khí động là ước lượng cho phản lực thân hẹp, chỉnh theo tốc độ thất tốc, tốc độ V và góc chúi đã biết.
import { KT } from '../../../flight/geo.js'; import { clamp, toward } from '../../../systems/atmos.js'; import { Body, G, R2D, tab } from '../../../core/body.js'; export { quat } from '../../../core/body.js';
const S = 124.6, B = 34.3, C = 3.96;
export const OEW = 41800, MTOW = 79015, MLW = 66360, MZFW = 62731;
const F = [0, 1, 2, 5, 10, 15, 25, 30, 40];
const flapCL = tab(F, [0, .12, .2, .36, .46, .56, .72, .82, .95]), flapCD = tab(F, [0, .006, .009, .014, .02, .027, .042, .056, .083]), flapCm = tab(F, [0, -.005, -.01, -.02, -.03, -.045, -.07, -.09, -.11]);
const slatMax = tab(F, [1.25, 1.55, 1.62, 1.76, 1.86, 1.97, 2.2, 2.36, 2.5]), bareMax = tab(F, [1.25, 1.3, 1.34, 1.4, 1.48, 1.55, 1.68, 1.76, 1.85]);
export const clMax = (flap, le = 1, ice = 0) => (bareMax(flap) + (slatMax(flap) - bareMax(flap)) * le) * (1 - 0.25 * ice);
// Tốc độ thất tốc 1g (kt CAS) và các tốc độ vận hành
export const vStall = (kg, flap) => Math.sqrt(2 * kg * G / (1.225 * S * clMax(flap))) / KT;
export const vRef = (kg, flap) => Math.round(1.23 * vStall(kg, flap));
export const vSpeeds = (kg, flap, wet = false) => { const vs = vStall(kg, flap), v2 = Math.round(1.13 * vs), vr = Math.round(v2 - 5 - (79000 - kg) / 9000); return { v1: Math.max(110, vr - (wet ? 9 : 2)), vr, v2 }; };
export const GEAR = [{ x: 14.2, y: 0, z: 3.05, k: 3.2e5, c: 5.5e4 }, { x: -1.35, y: -2.86, z: 3.15, k: 1.25e6, c: 1.9e5 }, { x: -1.35, y: 2.86, z: 3.15, k: 1.25e6, c: 1.9e5 }];
export const K = { h0: 3.02, gear: GEAR, tiller: 78, pedal: 7, tail: 11.5, zfw: 56000, inertia: (m, fuel) => [1.0e6 + 9 * fuel * 6, 3.4e6 * (m / 62000), 4.4e6 * (m / 62000)] };
export class FlightModel extends Body {
  get K() { return K; }
  aero({ ctl, al, be, qb, V, Vs, m, air, dt }) {
    const ac = this.ac, s = ac.surf, sw = ac.sw, au = s.auth || { pitch: 1, roll: 1, yaw: 1, rate: 1 };
    // Cánh lái đi theo cần có giới hạn tốc độ và quyền điều khiển
    const lim = clamp(1.15 - this.ias / 420, 0.3, 1), sf = this.surf; sf.e = toward(sf.e, clamp(ctl.pitch, -1, 1) * au.pitch, dt * 3 * au.rate); sf.a = toward(sf.a, clamp(ctl.roll + sw.ailTrim * 0.15, -1, 1) * au.roll, dt * 3.2 * au.rate);
    const yd = s.yd ? clamp(-this.w[2] * 1.3 + Math.sin(this.roll / R2D) * G / Vs * 1.3, -0.12, 0.12) : 0; sf.r = toward(sf.r, clamp((ctl.yaw + sw.rudTrim * 0.4) * lim + (s.wowAny ? 0 : yd), -1, 1) * au.yaw, dt * 3);
    // Lực nâng
    const flap = s.flap, ge = clamp(1 - this.ra / 17, 0, 1) ** 2, cla = 5.5 / Math.sqrt(1 - Math.min(this.mach, 0.8) ** 2 * 0.6), cmx = clMax(flap, s.le, ac.ice.wing);
    let cl = 0.2 + flapCL(flap) + cla * al * (1 + 0.06 * ge), aSt = (cmx - 0.2 - flapCL(flap)) / cla; const over = al - aSt * 0.92;
    if (over > 0) { const n = aSt * 0.92, c0 = 0.2 + flapCL(flap) + cla * n; cl = c0 + (cmx - c0) * (1 - Math.exp(-over * 14)) - Math.max(0, over - 0.05) * 3.2; } cl = Math.max(cl, -1.1);
    this.stallMargin = (aSt - al) * R2D; const iceSys = sw.engAI1 === 'ON' || sw.engAI2 === 'ON' || ac.ice.wingUsed; ac.stallMargin = V > 25 && !s.wowAny ? (aSt - al) * R2D - (iceSys ? 3 : 1.7) : 20;
    const qh = this.w[1] * C / (2 * Vs), gnd = s.gndSpoiler ? 1 : 0; const lift = cl * (1 - 0.32 * s.spoiler * (s.wowAny ? 1 : 0.55) - 0.38 * gnd) + 4.5 * qh + 0.35 * sf.e * 0.3 * -1;
    const mdr = Math.max(0, this.mach - 0.77), gear = s.gear.reduce((a, b) => a + b, 0) / 3;
    const cd = 0.0205 + 0.0415 * cl * cl * (1 - 0.35 * ge) + flapCD(flap) + 0.017 * gear + 0.045 * s.spoiler + 0.03 * gnd + 12 * mdr * mdr + 0.03 * ac.ice.wing + Math.max(0, over) * 1.2 + 0.4 * be * be;
    const ph = this.w[0] * B / (2 * Vs), rh = this.w[2] * B / (2 * Vs), roll = sf.a * (0.045 + 0.028 * (s.spoilAvail ?? 1));
    const cy = -0.85 * be + 0.17 * sf.r * -1 * 0.4, qS = qb * S, ca = Math.cos(al), sa = Math.sin(al);
    const Fa = [qS * (lift * sa - cd * ca), qS * cy, qS * (-lift * ca - cd * sa)];
    const stab = 0.07 * (sw.stabTrim - 3.25), cmA = -1.45 - (0.25 - this.cg) * 5.5;
    const cm = cmA * al + stab + flapCm(flap) + 0.85 * sf.e - 24 * qh + (gear - 1) * 0.004 - Math.max(0, over) * 1.4 + 0.03 * s.spoiler;
    const Ma = [qS * B * (-0.11 * be - 0.46 * ph + 0.14 * rh + roll + 0.012 * sf.r + (over > 0 ? this.rnd() * 0.05 : 0)), qS * C * cm, qS * B * (0.14 * be - 0.05 * ph - 0.21 * rh + 0.1 * sf.r - 0.004 * sf.a)];
    // Động cơ
    const T = ac.engines.map(e => (e.thrust || 0) * 4.44822); Fa[0] += T[0] + T[1]; Ma[1] += (T[0] + T[1]) * 1.35; Ma[2] += (T[0] - T[1]) * 4.83;
    return { Fa, Ma, T, drag: qS * cd };
  }
}
