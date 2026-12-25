// Chống băng, chữa cháy, oxy, tín hiệu khoang, đèn ngoài, máy ghi, cuộc gọi.
import { toward, lag, clamp } from '../../../systems/atmos.js';
export class Ice {
  constructor() { this.wing = 0; this.wingValve = 0; this.wingT = 0; this.cowl = [0, 0]; this.pitot = [0, 0, 0]; this.probe = false; this.win = 0; this.smear = [0, 0]; this.wingUsed = false; }
  event(ac, id, pos, env) { if (/^rainRep[LR]$/.test(id) && pos === 'IN') { const i = id.endsWith('R') ? 1 : 0; if (env.humid && (ac.rainMm ?? 4) > 1.5) this.rep = [this.rep?.[0] ?? 0, this.rep?.[1] ?? 0].map((v, j) => j === i ? 60 : v); else { this.smear[i] = 1; ac.note('rainRepDry'); } } }
  step(ac, env, dt) {
    const { sw, elec, engines: E, air } = ac, ice = env.icing ? 1 : 0, on = sw.wingAi === 'ON' && Math.max(...air.duct) > 12 && elec.dcEss; this.det = clamp((this.det || 0) + (ice && !env.onGround ? dt : -dt), 0, 30); if (sw.wingAi !== 'ON') this.wingT = 0; else if (env.onGround) this.wingT += dt; const open = on && (!env.onGround || this.wingT < 30); if (!env.onGround) this.wingT = 0;
    this.wingValve = toward(this.wingValve, open ? 1 : 0, dt / 2); if (open && !env.onGround) this.wingUsed = true; this.wing = clamp(this.wing + (this.wingValve > .5 ? -dt / 40 : ice ? dt / 600 : env.oatC > 2 ? -dt / 120 : 0), 0, 1);
    this.cowl = this.cowl.map((c, i) => toward(c, (sw['engAi' + (i + 1)] === 'ON' || !elec.batBus) && E[i].running ? 1 : 0, dt / 2)); this.probe = elec.ac.some(Boolean) && (sw.probeHeat === 'ON' || E.some(e => e.running) || !env.onGround); this.pitot = this.pitot.map(p => clamp(p + (this.probe ? -dt / 20 : ice ? dt / 90 : env.oatC > 2 ? -dt / 60 : 0), 0, 1)); this.win = clamp(this.win + (!this.probe && env.humid && env.oatC < 12 ? dt / 200 : -dt / 30), 0, 1);
    if (this.rep) this.rep = this.rep.map(t => Math.max(0, t - dt)); this.smear = this.smear.map((s, i) => Math.max(0, s - (sw['wiper' + 'LR'[i]] !== 'OFF' && env.humid ? dt / 20 : dt / 400)));
    // Gạt nước trên kính khô thì xước kính
    ['L', 'R'].forEach((k, i) => { if (sw['wiper' + k] !== 'OFF' && !env.humid && (this.dry = (this.dry || 0) + dt) > 20) ac.note('wiperDry'); });
  }
}
export class Fire {
  constructor() { this.eng = [false, false]; this.apu = false; this.cargo = [false, false]; this.eb = [1, 1]; this.ab = 1; this.cb = [1, 1]; this.armT = [0, 0]; this.test = null; this.tested = new Set(); }
  event(ac, id, pos) {
    if (pos === 'OUT' && id === 'apuFire') this.ap = true; if (pos !== 'IN' || !ac.elec.hot.some(Boolean)) return; const m = /^agent([12])([ab])$/.exec(id);
    if (m && ac.sw['engFire' + m[1]] === 'OUT') { const b = m[2] === 'a' ? 0 : 1; if (this.eb[b]) { this.eb[b] = 0; if (this.eng[m[1] - 1] && !ac.engines[m[1] - 1].lit) this.eng[m[1] - 1] = ac.fail.has('fireStays' + m[1]) && b === 0; } } if (id === 'apuAgent' && ac.sw.apuFire === 'OUT' && this.ab) { this.ab = 0; this.apu = false; }
    if (id === 'cargoFwd' && this.cb[0]) { this.cb = [0, 0]; this.cargo[0] = false; } if (id === 'cargoAft' && this.cb[1]) { this.cb = [0, 0]; this.cargo[1] = false; } const t = /^(fireTest[12]|apuTest|cargoTest)$/.exec(id); if (t) this.tested.add(id);
  }
  step(ac, env, dt) {
    const s = ac.sw, dc = ac.elec.batBus; this.test = dc ? ['fireTest1', 'fireTest2', 'apuTest', 'cargoTest'].find(k => s[k] === 'IN') || null : null; if (this.apu && env.onGround && this.ab && s.apuFire === 'IN' && (this.apT = (this.apT || 0) + dt) > 3) { this.ab = 0; this.apu = false; ac.note('apuAutoExt'); }
    this.lt = [0, 1].map(i => dc && (this.eng[i] || this.test === 'fireTest' + (i + 1))); this.apuLt = dc && (this.apu || this.test === 'apuTest'); this.smoke = dc ? this.cargo.map(c => c || this.test === 'cargoTest') : [false, false]; this.armT = this.armT.map((t, i) => s['engFire' + (i + 1)] === 'OUT' ? t + dt : 0);
  }
}
// Phần còn lại: nhiều nút nhỏ, mỗi nút một hậu quả
export class Cabin {
  constructor() { this.oxyP = 1750; this.maskT = [0, 0]; this.belts = this.smoke = this.exit = false; this.ready = false; this.calls = []; this.evac = false; this.horn = true; this.cvrHold = 0; this.chr = { t: 0, st: 0 }; this.et = 0; this.strobe = this.beacon = false; this.nav = false; this.land = [0, 0]; this.xpdr = false; }
  event(ac, id, pos, env) {
    if (id === 'evacCmd') this.horn = pos === 'ON'; if (id === 'evacHorn' && pos === 'IN') this.horn = false; if (/^call(Fwd|Aft|All|Emer|Mech)$/.test(id) && (pos === 'IN' || pos === 'ON') && ac.elec.batBus) this.calls.push([ac.time, id]); if (id === 'clockChr' && pos === 'IN') { this.chr.st = (this.chr.st + 1) % 3; if (!this.chr.st) this.chr.t = 0; } if (id === 'clockRst' && pos === 'IN') this.chr = { t: 0, st: 0 };
    if (id === 'cvrErase' && pos === 'OUT') this.cvrHold = 0;
  }
  step(ac, env, dt) {
    const { sw, elec, surf } = ac, dn = surf.gear[0] > .5, el = elec.ac.some(Boolean), dc = elec.batBus; this.belts = dc && (sw.seatBelts === 'ON' || sw.seatBelts === 'AUTO' && (dn || surf.slat > 1)) || ac.air.cabAlt > 11300 && dc; this.smoke = dc && (sw.noSmoking === 'ON' || sw.noSmoking === 'AUTO' && dn); this.exit = sw.emerExitLt === 'ON' || sw.emerExitLt === 'ARM' && !elec.acShed && elec.hot.some(Boolean) || this.smoke && dc;
    ['L', 'R'].forEach((k, i) => { this.maskT[i] = sw['oxyMask' + k] === 'IN' && sw.crewOxy === 'ON' && dc ? this.maskT[i] + dt : 0; if (this.maskT[i] > 0) { this.oxyP -= dt * .5; this.oxyOk = true; } }); this.evac = sw.evacCmd === 'ON' && dc;
    // Đèn ngoài. Đèn chớp AUTO nháy khi rời đất, đèn đáp thả ra mất vài giây, đèn mũi tắt khi thu càng
    this.strobe = el && (sw.strobe === 'ON' || sw.strobe === 'AUTO' && !env.onGround); this.beacon = el && sw.beacon === 'ON'; this.nav = (el || dc) && sw.navLogo !== 'OFF'; this.logo = el && sw.navLogo !== 'OFF' && (env.onGround || surf.slat > 1); this.land = this.land.map((l, i) => el ? toward(l, sw['landLt' + 'LR'[i]] === 'RETRACT' ? 0 : 1, dt / 4) : l); this.landOn = this.land.map((l, i) => el && l > .6 && sw['landLt' + 'LR'[i]] === 'ON'); this.nose = el && dn ? sw.noseLt : 'OFF'; this.turn = el && dn && sw.rwyTurn === 'ON'; this.wing = el && sw.wingLt === 'ON';
    this.dome = dc ? { OFF: 0, DIM: .35, BRT: 1 }[sw.domeLt] : 0; this.lampTest = dc && sw.annLt === 'TEST'; this.ann = sw.annLt === 'DIM' ? .35 : 1; this.integ = el ? sw.ovhdInteg : 0; this.compass = dc && sw.stbyCompass === 'ON'; this.cvrTest = el && env.onGround && sw.parkBrk === 'ON' && sw.cvrTest === 'IN';
    // Máy ghi, đồng hồ, phát đáp
    this.rec = (sw.rcdrGnd === 'ON' || ac.engines.some(e => e.lit) || !env.onGround) && el; if (sw.cvrErase === 'IN' && env.onGround && sw.parkBrk === 'ON') { this.cvrHold += dt; if (this.cvrHold > 2 && !this.erased) { this.erased = true; ac.note('cvrErased'); } } if (this.chr.st === 1) this.chr.t += dt; if (sw.clockEt === 'RUN') this.et += dt; else if (sw.clockEt === 'RST') this.et = 0; this.xpdr = el && (sw.xpdrMode === 'ON' || sw.xpdrMode === 'AUTO' && !env.onGround); this.tcas = this.xpdrPw(ac, el) && sw.tcasMode !== 'STBY' && sw.xpdrAlt === 'ON';
    this.wx = el && sw.wxrSys !== 'OFF'; this.pws = el && sw.wxrPws === 'AUTO'; if (this.wx && env.onGround && ac.groundCrew) ac.note('wxrGround');
  }
  xpdrPw(ac, el) { return el && ac.sw.xpdrMode !== 'STBY'; }
}
