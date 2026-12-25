// Khí nén, hai máy điều hoà, nhiệt từng vùng, quạt khoang điện tử, tăng áp tự động.
import { toward, lag, clamp, psiAt, altAt } from '../../../systems/atmos.js';
const DP = 8.06, SAFE = 8.6;
export class Air {
  constructor() { this.duct = [0, 0]; this.x = 0; this.apuValve = false; this.apuFlow = 0; this.eng = [false, false]; this.pack = [0, 0]; this.packFlow = [0, 0]; this.trip = [false, false]; this.preT = [30, 30]; this.hot = 1; this.ductT = [24, 24, 24]; this.zone = [28, 28, 28]; this.ram = 0; this.inhT = 0; this.reT = [0, 0]; this.skin = 32; this.leak = [false, false];
    this.cabP = 14.69; this.cabAlt = 33; this.cabVs = 0; this.valve = 1; this.diff = 0; this.sys = 0; this.landT = 1e9; this.wasAir = false; this.fieldAlt = null; this.safety = false; this.masks = false; this.down = 0; this.recirc = []; }
  packLt(ac, i) { return ac.sw['pack' + (i + 1)] === 'ON' && this.pack[i] < .2; }
  step(ac, env, dt) {
    const { sw, elec, engines: E, fail } = ac, dc = elec.batBus, on = [0, 1].map(i => sw['engFire' + (i + 1)] === 'IN');
    this.apuValve = dc && sw.apuBleed === 'ON' && ac.apu.avail && !this.leak[0]; this.x = dc ? toward(this.x, sw.xBleed === 'OPEN' || sw.xBleed === 'AUTO' && this.apuValve ? 1 : 0, dt / 2) : this.x; const X = this.x > .5;
    // Có khí APU thì van động cơ tự đóng
    this.eng = [0, 1].map(i => dc && sw['engBleed' + (i + 1)] === 'ON' && E[i].running && on[i] && !this.trip[i] && !this.leak[i] && !(this.apuValve && (i === 0 || X)) && !fail.has('engBleed' + (i + 1)));
    const st = E.map(e => e.startValve > .5), IGN = env.onGround && sw.engMode !== 'NORM'; this.inhT = IGN ? this.inhT + dt : 0; const inh = st.some(Boolean) || IGN && this.inhT < 30; this.reT = this.reT.map(t => inh ? 0 : t + dt);
    const nose = sw.ditching !== 'ON', want = [0, 1].map(i => sw['pack' + (i + 1)] === 'ON' && dc && nose && on[i] && !inh && !fail.has('pack' + (i + 1)) && this.duct[i] > 8); this.pack = this.pack.map((p, i) => toward(p, want[i] ? 1 : 0, dt / 4));
    const apuOnly = this.apuValve && !this.eng[0] && !this.eng[1], one = want[0] !== want[1], k = apuOnly || one ? 1.2 : sw.econFlow === 'ON' ? .8 : 1; this.flowK = k;
    const ld = [0, 1].map(i => this.pack[i] * 7 * k + (st[i] ? 9 : 0) + (ac.ice.wingValve > .5 ? 6 : 0) + (sw['engAi' + (i + 1)] === 'ON' && E[i].running ? 1.5 : 0)), src = [0, 1].map(i => this.eng[i] ? { p: clamp(30 + (E[i].n2 - 60) * .45, 22, 45), c: 2.4 } : null), a = this.apuValve ? { p: 41, c: 1.15 } : null;
    const f = (s, L) => { s = s.filter(Boolean); return s.length ? Math.max(0, Math.max(...s.map(v => v.p)) - L / s.reduce((n, v) => n + v.c, 0)) : 0; }, tg = X ? Array(2).fill(f([src[0], src[1], a], ld[0] + ld[1])) : [f([src[0], a], ld[0]), f([src[1]], ld[1])];
    this.duct = this.duct.map((d, i) => lag(d, tg[i], 1.1, dt)); this.apuFlow = a ? clamp((X ? ld[0] + ld[1] : ld[0]) / 18, 0, 1.2) : 0; this.preT = this.preT.map((t, i) => lag(t, this.eng[i] ? 195 : this.duct[i] > 10 ? 150 : env.oatC, 25, dt)); this.packFlow = this.pack.map((p, i) => p * clamp((this.duct[i] - 8) / 10, 0, 1) * k); const flow = this.packFlow[0] + this.packFlow[1];
    // Nhiệt từng vùng
    const hot = sw.hotAir === 'ON' && dc && flow > .1; this.hotLock = this.ductT.some(t => t > 88) || this.hotLock && this.ductT.some(t => t > 70); this.hot = toward(this.hot, hot && !this.hotLock ? 1 : 0, dt / 2); this.set = [sw.tempCkpt, sw.tempFwd, sw.tempAft].map(v => 18 + v * 12); const mean = (this.set[0] + this.set[1] + this.set[2]) / 3; this.recirc = [0, 1].map(i => sw.cabFans === 'ON' && elec.ac[i]);
    const out = env.onGround ? env.oatC + 5 : 10; this.zone = this.zone.map((t, i) => lag(t, flow > .2 ? this.hot > .5 ? this.set[i] : mean : out, flow > .2 ? 330 / clamp(flow, .5, 2) * (this.recirc.some(Boolean) ? 1 : 1.4) : 1800, dt)); this.ductT = this.zone.map((t, i) => flow > .2 ? clamp(t + ((this.hot > .5 ? this.set[i] : mean) - t) * 3, 4, 70) : t);
    // Khoang điện tử: quạt thổi và quạt hút
    this.blow = elec.ac[0] && sw.blower === 'AUTO' && !fail.has('blower'); this.extr = (elec.ac[1] || sw.extract === 'OVRD' && elec.dcEss) && !fail.has('extract'); const hotEq = elec.ac.some(Boolean) ? 1 : 0; this.skin = lag(this.skin, (env.onGround ? env.oatC : 15) + hotEq * (this.extr && (this.blow || flow > .2) ? 10 : this.extr || this.blow ? 24 : 48), 260, dt); this.ram = toward(this.ram, sw.ramAir === 'ON' && nose && this.diff < 1 ? 1 : 0, dt / 6);
    this.pressurize(ac, env, dt, flow);
  }
  pressurize(ac, env, dt, flow) {
    const { sw, elec, fail } = ac, amb = psiAt(env.altFt), leak = Math.max(0, this.cabP - amb) * .004 + (ac.doorOpen ? 1 : 0) + ac.winOpen * .5 + this.ram * .3, inflow = flow * .05 + this.ram * (env.iasKt > 60 ? .02 : 0), diff = this.cabP - amb, dc = elec.batBus; if (this.fieldAlt === null || env.onGround) this.fieldAlt = env.altFt;
    if (this.wasAir && env.onGround) { this.landT = 0; this.sys = 1 - this.sys; } this.wasAir = !env.onGround; this.landT += dt; const okS = [!fail.has('cpc1'), !fail.has('cpc2')], auto = sw.pressMode === 'AUTO' && dc && okS.some(Boolean); if (!okS[this.sys]) this.sys = 1 - this.sys; this.autoFault = sw.pressMode === 'AUTO' && !okS.some(Boolean);
    const man = sw.ldgElev > -2.4; this.elevMan = man; this.elev = man ? sw.ldgElev * 1000 : ac.fm.destElev; const out = Math.sqrt(Math.max(diff, 0)), to = Math.max(sw.thr1, sw.thr2) > 32 && ac.engines.some(e => e.running); let d;
    this.down = !env.onGround && env.vsFpm < -400 ? this.down + dt : env.onGround || env.vsFpm > 300 ? 0 : this.down; const des = this.down > 25, E0 = this.elev ?? 8000;
    if (auto) {
      let up = .008, dn = .0066, tgt; if (env.onGround) { tgt = to ? amb + .1 : this.landT < 55 ? this.cabP - .004 : amb; up = dn = this.landT < 55 ? .0035 : .004; } // dưới đất chưa mở van xả hẳn cho tới 55 giây sau khi chạm
      else { const c = des ? E0 - 80 : Math.max(this.fieldAlt, 8000 * Math.pow(clamp(env.altFt / 39100, 0, 1), 1.1)); tgt = Math.max(psiAt(c), amb - .02); tgt = Math.min(tgt, amb + DP); const k = 5.28e-4 / 60 * Math.pow(this.cabP / 14.7, .81); dn = k * (des ? 2000 : 900); up = k * 730; }
      d = clamp((tgt - this.cabP) / 4, -dn, up); if (env.onGround && !to && this.landT > 55) d = clamp((amb - this.cabP) / 2, -.03, .03); if (sw.ditching === 'ON') d = inflow - leak; if (this.cabAlt > 15000 && inflow > .01) d = Math.max(d, .02); const mx = inflow - leak * 1, mn = inflow - leak - out; const want = d; d = clamp(d, Math.min(mn, mx), mx); if (env.onGround && diff < .02 && !to) d = clamp(amb - this.cabP, -.05, .05);
      const pos = sw.ditching === 'ON' ? 0 : env.onGround && !to && this.landT > 55 || env.onGround && this.landT > 1e8 && !to ? 1 : want > mx ? 0 : clamp((mx - d) / Math.max(out, .25), 0, 1); this.valve = lag(this.valve, pos, 1.5, dt);
    } else { if (sw.pressMode === 'MAN' && dc) this.valve = clamp(this.valve + (sw.manVs === 'UP' ? 1 : sw.manVs === 'DN' ? -1 : 0) * dt / 22, 0, 1); if (sw.ditching === 'ON') this.valve = 0; d = inflow - leak - this.valve * out; }
    this.safety = diff > SAFE; if (this.safety) d = Math.min(d, -.05); const old = this.cabAlt; this.cabP += d * dt; if (this.cabP < amb) this.cabP = lag(this.cabP, amb, 1, dt); this.cabAlt = altAt(this.cabP); this.cabVs = lag(this.cabVs, (this.cabAlt - old) / dt * 60, 3, dt); this.diff = this.cabP - amb;
    this.cabWarn = this.cabAlt > 9550 && !env.onGround; if ((this.cabAlt > 14000 && !env.onGround || sw.maskMan === 'IN') && dc && !this.masks) { this.masks = true; ac.fault('masks'); }
  }
}
