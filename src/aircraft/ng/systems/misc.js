import { toward, lag, clamp } from '../../../systems/atmos.js';
export class Irs {
  constructor(side) { this.side = side; this.state = 'OFF'; this.t = 0; this.posOk = false; this.fault = false; this.offT = 0; this.alignTime = 600; }
  get nav() { return this.state === 'NAV'; }
  step(ac, env, dt) {
    const m = ac.sw['irs' + this.side], pwr = ac.elec.acStby || ac.elec.batBus; this.onDc = pwr && !ac.elec.acStby && m !== 'OFF';
    if (!pwr) { this.state = 'OFF'; this.t = 0; return; }
    if (m === 'OFF') { this.offT += dt; if (this.offT > 3) { this.state = 'OFF'; this.t = 0; this.fault = false; this.posOk = false; } return; }
    this.offT = 0;
    if (m === 'ATT') { this.state = 'ATT'; return; }
    if (this.state === 'OFF' || this.state === 'ATT') { this.state = 'ALIGN'; this.t = 0; }
    if (m === 'ALIGN' && this.state === 'NAV' && env.onGround) { this.state = 'ALIGN'; this.t = this.alignTime * 0.9; }
    if (this.state === 'ALIGN') {
      if (env.gsKt > 1 || !env.onGround) { this.t = 0; this.fault = true; ac.fault('irsMoved'); } else { this.t += dt; if (this.t > 5) this.fault = false; }
      if (this.t >= this.alignTime && m === 'NAV') { if (this.posOk || ac.posInit) { this.state = 'NAV'; this.fault = false; } else this.needPos = true; }
    }
    if (this.state === 'NAV') this.needPos = false;
  }
}
export class Ice {
  constructor() { this.wing = 0; this.wingValve = 0; this.cowl = [0, 0]; this.pitot = [0, 0]; this.aoa = [0, 0]; this.win = [0, 0, 0, 0]; this.heatT = [28, 28, 28, 28]; this.wingUsed = false; }
  step(ac, env, dt) {
    const { sw, elec, engines: E, air } = ac, ice = env.icing ? 1 : 0;
    if (sw.wingAI === 'ON' && this.wasG && !env.onGround) ac.set('wingAI', 'OFF'); this.wasG = env.onGround;
    const to = env.onGround && Math.max(sw.throttle1, sw.throttle2) > 0.6;
    this.wingValve = elec.bus[0] || elec.bus[1] ? toward(this.wingValve, sw.wingAI === 'ON' && !to ? 1 : 0, dt / 3) : this.wingValve;
    const hot = this.wingValve > 0.5 && Math.max(...air.duct) > 12; if (hot && !env.onGround) this.wingUsed = true;
    this.wing = clamp(this.wing + (hot ? -dt / 40 : ice ? dt / 600 : env.oatC > 2 ? -dt / 120 : 0), 0, 1);
    this.cowl = this.cowl.map((c, i) => toward(c, sw['engAI' + (i + 1)] === 'ON' && E[i].running && elec.batBus ? 1 : 0, dt / 2));
    const anyRun = E.some(e => e.running);
    this.probe = ['A', 'B'].map((k, i) => elec.bus[i] && (sw['probe' + k] === 'ON' || anyRun));
    this.pitot = this.pitot.map((p, i) => clamp(p + (this.probe[i] ? -dt / 20 : ice ? dt / 90 : env.oatC > 2 ? -dt / 60 : 0), 0, 1));
    this.aoa = this.aoa.map((p, i) => clamp(p + (this.probe[i] ? -dt / 20 : ice ? dt / 140 : env.oatC > 2 ? -dt / 60 : 0), 0, 1));
    ['LS', 'LF', 'RF', 'RS'].forEach((k, i) => {
      const on = sw['wHeat' + k] === 'ON' && elec.bus[i < 2 ? 0 : 1]; this.heatT[i] = lag(this.heatT[i], on ? 43 : env.oatC, on ? 40 : 200, dt); this.heatOn = this.heatOn || []; this.heatOn[i] = on && this.heatT[i] < 42;
      this.win[i] = clamp(this.win[i] + (this.heatT[i] < 3 && (ice || env.humid) ? dt / 200 : -dt / 30), 0, 1);
    });
  }
}
export class Fire {
  constructor() { this.eng = [false, false]; this.apu = false; this.bottle = [1, 1, 1]; this.bell = false; this.cut = false; this.cargo = [false, false]; }
  event(ac, id, pos) {
    if (id === 'bellCut' && pos === 'IN') this.cut = true;
    const m = id.match(/^fireHandle(1|2|Apu)$/);
    if (m && pos.startsWith('DISCH') && ac.elec.battV > 18) {
      const b = m[1] === 'Apu' ? 2 : pos === 'DISCH_L' ? 0 : 1;
      if (this.bottle[b]) { this.bottle[b] = 0; if (m[1] === 'Apu') this.apu = false; else { const i = +m[1] - 1; if (!ac.engines[i].lit) this.eng[i] = false; } }
    }
  }
  step(ac) {
    const s = ac.sw, arm = [s.cargoArmF === 'ARMED', s.cargoArmA === 'ARMED']; if (s.cargoDisch === 'IN' && ac.elec.battV > 18 && arm.some(Boolean) && !this.cargoDis) { this.cargoDis = true; this.cargo = this.cargo.map((c, i) => c && !arm[i]); }
    const t = ac.sw.fireTest === 'OVHT' && ac.elec.batBus, any = this.eng.some(Boolean) || this.apu || this.cargo.some(Boolean) || ac.sw.cargoTest === 'IN';
    this.test = t; this.testFault = ac.sw.fireTest === 'FAULT' && ac.elec.batBus; this.warn = (any || t) && ac.elec.batBus; if (!any && !t) this.cut = false; this.bell = this.warn && !this.cut;
  }
}
