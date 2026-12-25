import { toward, lag, clamp, LB } from '../../../systems/atmos.js';
export class Hydraulics {
  constructor() { this.p = { a: 0, b: 0, s: 0 }; this.pump = {}; this.flow = { a: 0, b: 0 }; this.acc = 3000; this.ovht = { e1: 0, e2: 0 }; this.stbyOn = false; this.qty = { a: 95, b: 95, s: 100 }; this.leak = { a: false, b: false }; }
  step(ac, env, dt) {
    const { sw, elec, engines: E, fuel } = ac, P = this.pump, wet = k => this.qty[k] > 2;
    const edp = (i, k) => sw['hydEng' + (i + 1)] === 'ON' && sw['fireHandle' + (i + 1)] === 'IN' && wet(k) ? clamp((E[i].n2 - 8) / 35, 0, 1) * 3000 : 0;
    // Bơm điện đấu chéo: ELEC 2 (hệ A) dùng bus 2, ELEC 1 (hệ B) dùng bus 1
    P.eng1 = edp(0, 'a'); P.eng2 = edp(1, 'b');
    P.elec2 = sw.hydElec2 === 'ON' && elec.bus[1] && this.ovht.e2 < 1 && wet('a') ? 2900 : 0;
    P.elec1 = sw.hydElec1 === 'ON' && elec.bus[0] && this.ovht.e1 < 1 && wet('b') ? 2900 : 0;
    for (const [e, on, tank] of [['e2', P.elec2, 'l'], ['e1', P.elec1, 'r']]) this.ovht[e] = clamp(this.ovht[e] + (on && fuel.q[tank] < 1675 * LB ? dt / 600 : -dt / 900), 0, 1.02);
    for (const k of ['a', 'b']) if (this.leak[k]) this.qty[k] = Math.max(0, this.qty[k] - dt * 0.8);
    const lost = (this.p.a < 1300 && sw.fltCtlA === 'ON') || (this.p.b < 1300 && sw.fltCtlB === 'ON');
    const cond = lost && ac.surf.flap > 0.2 && (!env.onGround || env.gsKt > 60);
    this.stbyOn = !!elec.bus[1] && (sw.fltCtlA === 'STBY' || sw.fltCtlB === 'STBY' || sw.altFlapsArm === 'ARM' || cond);
    const tA = Math.max(P.eng1, P.elec2), tB = Math.max(P.eng2, P.elec1);
    this.p.a = lag(this.p.a, tA, tA > this.p.a ? 1.2 : 5, dt); this.p.b = lag(this.p.b, tB, tB > this.p.b ? 1.2 : 5, dt); this.p.s = lag(this.p.s, this.stbyOn ? 2900 : 0, 1.2, dt);
    this.flow.a = P.eng1 > 2000 ? 1 : P.elec2 ? 0.35 : 0; this.flow.b = P.eng2 > 2000 ? 1 : P.elec1 ? 0.35 : 0;
    if (this.p.b > this.acc) this.acc = lag(this.acc, this.p.b, 3, dt);
    this.lowPress = { eng1: P.eng1 < 1300, eng2: P.eng2 < 1300, elec1: P.elec1 < 1300, elec2: P.elec2 < 1300 };
  }
}
