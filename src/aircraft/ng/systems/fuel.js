import { toward, LB } from '../../../systems/atmos.js';
export const CAP = { l: 8630 * LB, r: 8630 * LB, c: 28803 * LB };
export class Fuel {
  constructor() { this.q = { l: 2500, r: 2500, c: 0 }; this.pump = {}; this.src = ['l', 'r']; this.press = [0, 0]; this.temp = 28; this.apuFeed = true; this.valve = [0, 0]; this.xf = 0; this.used = [0, 0]; this.alert = { low: [false, false], imbal: false, config: false }; }
  step(ac, env, dt) {
    const { sw, elec, engines } = ac, b = elec.bus, q = this.q;
    const P = this.pump = {
      fuelL1Fwd: sw.fuelL1Fwd === 'ON' && b[0] && q.l > 5, fuelL1Aft: sw.fuelL1Aft === 'ON' && b[1] && q.l > 5,
      fuelR2Fwd: sw.fuelR2Fwd === 'ON' && b[1] && q.r > 5, fuelR2Aft: sw.fuelR2Aft === 'ON' && b[0] && q.r > 5,
      fuelCtrL: sw.fuelCtrL === 'ON' && b[1] && q.c > 5, fuelCtrR: sw.fuelCtrR === 'ON' && b[0] && q.c > 5,
    };
    if (elec.batBus) this.xf = toward(this.xf, sw.crossfeed === 'OPEN' ? 1 : 0, dt / 2);
    const own = [P.fuelCtrL ? ['c', 23] : P.fuelL1Fwd || P.fuelL1Aft ? ['l', 10] : [null, 0], P.fuelCtrR ? ['c', 23] : P.fuelR2Fwd || P.fuelR2Aft ? ['r', 10] : [null, 0]];
    for (let i = 0; i < 2; i++) {
      let s = own[i]; if (this.xf > 0.9 && own[1 - i][1] > s[1]) s = own[1 - i];
      this.press[i] = s[1];
      // Không có bơm: hút từ bình cánh cùng bên, kém tin cậy trên FL300
      const wing = i ? 'r' : 'l'; this.src[i] = s[0] ?? (q[wing] > 5 ? wing : null); this.suction = this.suction || []; this.suction[i] = !s[0];
      const open = sw['startLever' + (i + 1)] === 'IDLE' && sw['fireHandle' + (i + 1)] === 'IN';
      if (elec.batBus || elec.battV > 18) this.valve[i] = toward(this.valve[i], open ? 1 : 0, dt / 1.2);
      const burn = engines[i].ff * dt / 3600; if (this.src[i] && burn > 0) { q[this.src[i]] = Math.max(0, q[this.src[i]] - burn); this.used[i] += burn; }
    }
    this.apuFeed = this.press[0] > 0 || q.l > 5;
    if (ac.apu.n > 0.5) { const s = this.src[0]; if (s) q[s] = Math.max(0, q[s] - 110 * dt / 3600); }
    this.temp += (Math.max(env.oatC + env.mach ** 2 * 40, -60) - this.temp) * dt / 5400;
    const a = this.alert, lb = x => x / LB, anyEng = engines.some(e => e.running);
    ['l', 'r'].forEach((k, i) => { const v = lb(q[k]); a.low[i] = v < 2000 || (a.low[i] && v < 2500); });
    const d = Math.abs(lb(q.l - q.r)); a.imbal = !env.onGround && (d > 1000 || (a.imbal && d > 200));
    const cp = P.fuelCtrL || P.fuelCtrR; a.config = anyEng && !cp && (lb(q.c) > 1600 || (a.config && lb(q.c) > 800));
  }
  get total() { return this.q.l + this.q.r + this.q.c; }
}
