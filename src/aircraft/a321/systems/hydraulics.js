// Ba hệ thuỷ lực: xanh lá (bơm động cơ 1), xanh dương (bơm điện, tua bin gió), vàng (bơm động cơ 2, bơm điện). PTU chuyển công suất giữa xanh lá và vàng.
import { clamp, lag } from '../../../systems/atmos.js';
export const LOW = 1450;
export class Hydraulics {
  constructor() { this.g = this.b = this.y = 0; this.acc = 2800; this.ptu = false; this.ptuT = 0; this.q = { g: 13.5, b: 6.4, y: 12.2 }; this.bRun = this.yRun = false; this.use = { g: 0, b: 0, y: 0 }; }
  ok(k) { return this[k] > LOW; }
  step(ac, env, dt) {
    const { sw, elec, engines: E, fail } = ac, eng = i => sw['engPump' + (i + 1)] === 'ON' && sw['engFire' + (i + 1)] === 'IN' && !fail.has('engPump' + (i + 1)) ? 3000 * clamp((E[i].n2 - 6) / 16, 0, 1) : 0;
    const run = E.some(e => e.lit && e.n2 > 50); this.bRun = sw.bluePump === 'AUTO' && elec.ac[0] && (run || !env.onGround) && !fail.has('bluePump'); this.yRun = (sw.yellowPump === 'ON' || ac.cargoMove) && (elec.ac[1] || elec.extAvail(env)) && !fail.has('yellowPump');
    const lv = k => this.q[k] > 1 && !fail.has('hyd' + k.toUpperCase()); let g = lv('g') ? eng(0) : 0, y = lv('y') ? Math.max(eng(1), this.yRun ? 2950 : 0) : 0; const b = lv('b') ? Math.max(this.bRun ? 3000 : 0, elec.rat > .9 ? 2500 : 0) : 0;
    // PTU khoá lúc nổ máy thứ nhất và khi đang mở cửa hàng
    const m1 = sw.engMaster1 === 'ON', m2 = sw.engMaster2 === 'ON'; this.ptuInh = env.onGround && m1 !== m2 && (sw.parkBrk === 'ON' || ac.nwPin) || ac.cargoMove; const able = sw.ptu === 'AUTO' && elec.dcEss && !this.ptuInh && !fail.has('ptu') && lv('g') && lv('y');
    const d = Math.abs(this.g - this.y); this.ptu = able && Math.max(g, y) > 2000 && (d > 500 || this.ptu && Math.min(g, y) < 2300); if (this.ptu) { this.ptuT += dt; if (g < y) g = Math.max(g, 2750); else y = Math.max(y, 2750); }
    // Dùng nhiều thì áp tụt: thu thả càng, cánh tà, phanh
    const tau = (t, p) => t > p ? 1.6 : 9; for (const [k, t] of [['g', g], ['b', b], ['y', y]]) { this[k] = Math.max(0, lag(this[k], t * (1 - .12 * this.use[k]), tau(t, this[k]), dt)); this.use[k] = 0; }
    this.acc = this.y > this.acc ? lag(this.acc, this.y, 3, dt) : Math.max(0, this.acc - .012 * dt); this.lo = { g: this.g < LOW, b: this.b < LOW, y: this.y < LOW };
  }
}
