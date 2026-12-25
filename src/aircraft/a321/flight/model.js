// Khí động A321: hệ số lực nâng chỉnh theo ba điểm neo tốc độ trong systems_a321.md mục 1, phần còn lại là ước lượng.
import { KT } from '../../../flight/geo.js'; import { clamp, toward } from '../../../systems/atmos.js'; import { Body, G, R2D, tab } from '../../../core/body.js';
export const S = 122.6, B = 34.1, MAC = 4.1935, OEW = 48500, MTOW = 93500, MLW = 77800, MZFW = 73800;
// u: mức cánh tà liên tục. 0 sạch, 1 chỉ cánh trước, 2 là 1+F, 3 là CONF 2, 4 là CONF 3, 5 là FULL
const X = [0, 1, 2, 3, 4, 5], T = y => tab(X, y), fu = tab([0, 10, 14, 21, 25], [0, 1, 2, 3, 4]);
export const confU = { 0: 0, 1: 1, '1+F': 2, 2: 3, 3: 4, FULL: 5 }, uOf = s => clamp(s.slat / 18, 0, 1) * (1 + fu(s.flap));
export const clMax = T([1.45, 1.95, 2.2, 2.42, 2.62, 2.843]), aMax = T([11, 15, 16.5, 17.5, 17, 16]), aProt = T([8, 12.5, 14.5, 14.5, 13.5, 12.5]), aFloor = T([9.5, 14.5, 15, 15, 14, 13]);
const CLA = 5.6, cd0 = T([.0205, .029, .038, .05, .068, .093]), cmF = T([.02, .015, -.02, -.045, -.08, -.115]);
export const vs1g = (kg, conf) => Math.sqrt(2 * kg * G / (1.225 * S * clMax(typeof conf === 'number' ? conf : confU[conf]))) / KT;
const GEAR = [{ x: 15.55, y: 0, z: 3.42, k: 3.6e5, c: 6.6e4 }, { x: -1.35, y: -3.795, z: 3.56, k: 1.5e6, c: 1.9e5 }, { x: -1.35, y: 3.795, z: 3.56, k: 1.5e6, c: 1.9e5 }];
export const SIT = 3.33;
export class A321 extends Body {
  constructor(...a) { super(...a); this.cg = .27; } // cùng số với tờ kế hoạch và MCDU (CG trong procs/perf.js)
  // Ba ống đo, ba ADR. Máy tính lái và tự động ga lấy số ở giữa của các ADR còn dùng; màn hình lấy đúng ADR của bên đó
  probe(p) {
    const { ac } = this, v = this.iasN = [0, 1, 2].map(i => this.tube(p, i === 0 && ac.pitotBlock, ac.ice.pitot[i])), ok = v.filter((_, i) => ac.adirs[i].adr), q = (ok.length ? ok : v).slice().sort((a, b) => a - b); ac.adrGap = q[q.length - 1] - q[0];
    ac.adrBad = ok.length === 2 && ac.adrGap > 25; return q.length === 2 ? (q[0] + q[1]) / 2 : q[q.length >> 1];
  }
  get K() { return this._k ||= { h0: SIT, gear: GEAR, tiller: 75, pedal: 6, zfw: 68000, inertia: (m, fuel) => [1.15e6 + 60 * fuel, 5.0e6 * (m / 75000), 6.1e6 * (m / 75000)], tail: 11.4 }; }
  aero({ ctl, al, be, qb, Vs, m, dt }) {
    const ac = this.ac, s = ac.surf, sw = ac.sw, au = s.auth, sf = this.surf, u = this.u = uOf(s), iceW = ac.ice.wing;
    // Góc chạm đuôi theo độ nén càng: nén hết 9,7 độ, duỗi hết 11,4 độ
    this.K.tail = 9.7 + 1.7 * clamp(1 - (this.comp[1] + this.comp[2]) / 2 / .24, 0, 1);
    sf.e = toward(sf.e, clamp(ctl.pitch, -1, 1) * au.pitch, dt * 2.6); sf.a = toward(sf.a, clamp(ctl.roll, -1, 1) * au.roll, dt * 3); sf.r = toward(sf.r, clamp(ctl.rudder ?? ctl.yaw, -1, 1) * au.yaw, dt * 2.6);
    const ge = clamp(1 - this.ra / 17, 0, 1) ** 2, comp = 1 / Math.sqrt(1 - Math.min(this.mach, .8) ** 2 * .55), cla = CLA * comp, am = aMax(u) / R2D * (1 - .2 * iceW), top = clMax(u) * (1 - .22 * iceW), c0 = clMax(u) - CLA * aMax(u) / R2D;
    let cl = c0 + cla * al * (1 + .05 * ge), over = Math.max(0, al - am); if (over > 0) cl = Math.min(cl, c0 + cla * am) + .06 * (1 - Math.exp(-over * 40)) - Math.max(0, over - .05) * 3; cl = clamp(cl, -1, top * 1.12 + .05); this.over = over; this.aMargin = (am - al) * R2D;
    const qh = this.w[1] * MAC / (2 * Vs), ph = this.w[0] * B / (2 * Vs), rh = this.w[2] * B / (2 * Vs), gr = (s.gear[0] + s.gear[1] + s.gear[2]) / 3, lift = cl * (1 - .5 * s.spoiler - .55 * s.gs) + 4.6 * qh, md = Math.max(0, this.mach - .775);
    const cd = cd0(u) + .0405 * cl * cl * (1 - .33 * ge) + .018 * gr + .07 * s.spoiler + .055 * s.gs + 11 * md * md + .016 * iceW + over * 1.3 + .4 * be * be;
    const q = qb * S, ca = Math.cos(al), sa = Math.sin(al), Fa = [q * (lift * sa - cd * ca), q * (-.88 * be + .07 * sf.r * -1), q * (-lift * ca - cd * sa)];
    const cm = cmF(u) - 1.5 * al - (this.cg - .25) * -5 * al + .065 * (this.ths = au.ths || s.wowAny || this.ths === undefined ? sw.pitchTrim : this.ths) + .85 * sf.e - 26 * qh - over * 1.5 + .04 * s.spoiler + .05 * s.gs;
    const Ma = [q * B * (-.10 * be - .47 * ph + .13 * rh + sf.a * (.045 + .03 * (s.spoilRoll ?? 1)) + .01 * sf.r + (over > 0 ? this.rnd() * .05 : 0)), q * MAC * cm, q * B * (.15 * be - .04 * ph - .22 * rh + .1 * sf.r - .003 * sf.a)];
    const E = ac.engines.map(e => e.thrust); Fa[0] += E[0] + E[1]; Ma[1] += (E[0] + E[1]) * 1.3; Ma[2] += (E[0] - E[1]) * 5.755; ac.alpha = this.alpha; ac.massKg = m; ac.decel = -(this.fwdAcc || 0); ac.dragDecel = this.otherDecel || 0;
    return { Fa, Ma, T: E, drag: q * cd };
  }
}
