import { LB } from '../../../systems/atmos.js';
const A = 'amber', B = 'blue', G = 'green', R = 'red', W = 'white';
// Mỗi đèn: [mã, màu, nhóm six-pack hoặc null, điều kiện, đèn mờ khi]
export const GROUPS = ['FLT CONT', 'IRS', 'FUEL', 'ELEC', 'APU', 'OVHT/DET', 'ANTI-ICE', 'HYD', 'DOORS', 'ENG', 'OVERHEAD', 'AIR COND'];
// Bảng đèn L được dùng lại từ khung này sang khung khác: hàm chạy 60 lần mỗi giây, tạo mới 150 đối tượng mỗi lần tốn gần nửa thời gian mô phỏng
export function computeLights(ac, env, L = {}) {
  const { sw, elec: e, apu, fuel: f, engines: E, air, hyd: h, surf: s, ice, fire, irs } = ac;
  const add = (id, col, grp, on, quiet) => { const l = L[id]; if (!l) { L[id] = { on: !!on && (on !== 'dim'), dim: on === 'dim', col, grp, quiet }; return; } l.on = !!on && on !== 'dim'; l.dim = on === 'dim'; l.quiet = quiet; };   // quiet: đèn sáng nhưng chưa gọi MASTER CAUTION, chỉ hiện khi nhấn six-pack
  const lowOil = E.map(x => x.oilP < 13), run = E.map(x => x.running), any = run.some(Boolean);
  add('BAT DISCHARGE', A, 'ELEC', e.battAmps > 30); add('TR UNIT', A, 'ELEC', env.onGround ? e.bus.some(Boolean) && e.tr.some(x => !x) : !e.tr[0] || (!e.tr[1] && !e.tr[2]));
  add('ELEC', A, 'ELEC', false); add('STANDBY PWR OFF', A, 'ELEC', !e.acStby || !e.dcStby || !e.batBus);
  [0, 1].forEach(i => { const k = i + 1;
    add('DRIVE ' + k, A, 'ELEC', e.driveOff[i] || E[i].n2 < 40); add('TRANSFER BUS OFF ' + k, A, 'ELEC', !e.bus[i]); add('SOURCE OFF ' + k, A, 'ELEC', !e.sel[i]); add('GEN OFF BUS ' + k, B, null, !e.feed.includes('gen' + k));
    const v = f.valve[i], sp = sw['startLever' + k] === 'IDLE' && sw['fireHandle' + k] === 'IN' ? v < 0.98 : v > 0.02;
    add('ENG VALVE CLOSED ' + k, B, null, sp ? true : v < 0.5 ? 'dim' : false); add('SPAR VALVE CLOSED ' + k, B, null, sp ? true : v < 0.5 ? 'dim' : false);
    add('FILTER BYPASS ' + k, A, 'FUEL', false);
    add('BLEED TRIP OFF ' + k, A, 'AIR COND', air.trip[i]); add('PACK ' + k, A, 'AIR COND', air.packTrip[i]); add('WING-BODY OVERHEAT ' + k, A, 'AIR COND', air.overheat?.[i]);
    add('EEC ALTN ' + k, A, 'ENG', sw['eec' + k] === 'ALTN'); add('REVERSER ' + k, A, null, E[i].rev > 0.02 && sw['reverse' + k] < 0.05); add('ENGINE CONTROL ' + k, A, 'ENG', false);
    add('START VALVE OPEN ' + k, A, null, E[i].startValve > 0.5); add('LOW OIL PRESSURE ' + k, A, null, lowOil[i]);
    add('COWL VALVE OPEN ' + k, B, null, Math.abs(ice.cowl[i] - (sw['engAI' + k] === 'ON' ? 1 : 0)) > 0.05 ? true : ice.cowl[i] > 0.5 ? 'dim' : false); add('COWL ANTI-ICE ' + k, A, 'ANTI-ICE', false);
    add('WING VALVE OPEN ' + k, B, null, Math.abs(ice.wingValve - (sw.wingAI === 'ON' ? 1 : 0)) > 0.05 ? true : ice.wingValve > 0.5 ? 'dim' : false);
    add('ENG OVERHEAT ' + k, A, 'OVHT/DET', fire.test);
  });
  add('GRD POWER AVAILABLE', B, null, env.gpu && env.onGround); add('APU GEN OFF BUS', B, null, apu.ready && !e.feed.includes('apu'));
  add('APU LOW OIL PRESSURE', A, 'APU', apu.lowOil); add('APU FAULT', A, 'APU', apu.fault); add('APU OVERSPEED', A, 'APU', false); add('APU MAINT', B, null, false);
  for (const [k, n] of [['fuelL1Aft', 'FUEL 1 AFT'], ['fuelL1Fwd', 'FUEL 1 FWD'], ['fuelR2Aft', 'FUEL 2 AFT'], ['fuelR2Fwd', 'FUEL 2 FWD']]) add(n + ' LOW PRESSURE', A, 'FUEL', !f.pump[k], !!f.pump[k.slice(0, 6) + (k.endsWith('Aft') ? 'Fwd' : 'Aft')]);
  add('CTR L LOW PRESSURE', A, 'FUEL', sw.fuelCtrL === 'ON' && !f.pump.fuelCtrL, 10); add('CTR R LOW PRESSURE', A, 'FUEL', sw.fuelCtrR === 'ON' && !f.pump.fuelCtrR, 10);   // sáng liên tục 10 giây mới gọi MASTER CAUTION
  add('CROSSFEED VALVE OPEN', B, null, f.xf > 0.02 && f.xf < 0.98 ? true : f.xf >= 0.98 ? 'dim' : false);
  add('DUAL BLEED', A, 'AIR COND', air.dualBleed); add('ZONE TEMP', A, 'AIR COND', false);
  add('AUTO FAIL', A, 'AIR COND', air.autoFail); add('OFF SCHED DESCENT', A, 'AIR COND', air.offSched); add('ALTN', G, null, air.altnActive); add('MANUAL', G, null, sw.pressMode === 'MAN');
  add('HYD ENG 1 LOW PRESSURE', A, 'HYD', h.lowPress?.eng1); add('HYD ENG 2 LOW PRESSURE', A, 'HYD', h.lowPress?.eng2); add('HYD ELEC 1 LOW PRESSURE', A, 'HYD', h.lowPress?.elec1); add('HYD ELEC 2 LOW PRESSURE', A, 'HYD', h.lowPress?.elec2);
  add('HYD ELEC 1 OVERHEAT', A, 'HYD', h.ovht.e1 >= 1); add('HYD ELEC 2 OVERHEAT', A, 'HYD', h.ovht.e2 >= 1);
  add('FLT CONTROL A LOW PRESSURE', A, 'FLT CONT', sw.fltCtlA !== 'STBY' && (h.p.a < 1300 || sw.fltCtlA === 'OFF')); add('FLT CONTROL B LOW PRESSURE', A, 'FLT CONT', sw.fltCtlB !== 'STBY' && (h.p.b < 1300 || sw.fltCtlB === 'OFF'));
  add('STBY HYD LOW PRESSURE', A, 'FLT CONT', h.stbyOn && h.p.s < 1300); add('STBY RUD ON', A, 'FLT CONT', h.stbyOn && sw.altFlapsArm !== 'ARM'); add('YAW DAMPER', A, 'FLT CONT', sw.yawDamper !== 'ON' || !s.yd);
  ['LS', 'LF', 'RF', 'RS'].forEach((k, i) => { add('WINDOW ON ' + k, G, null, ice.heatOn?.[i]); add('WINDOW OVERHEAT ' + k, A, 'ANTI-ICE', sw.wHeatTest === 'OVHT' && sw['wHeat' + k] === 'ON'); });
  ['CAPT PITOT', 'L ELEV PITOT', 'L ALPHA VANE', 'TEMP PROBE'].forEach(n => add(n, A, 'ANTI-ICE', !ice.probe?.[0])); ['F/O PITOT', 'R ELEV PITOT', 'R ALPHA VANE', 'AUX PITOT'].forEach(n => add(n, A, 'ANTI-ICE', !ice.probe?.[1]));
  irs.forEach((x, i) => { const n = i ? ' R' : ' L'; add('IRS ALIGN' + n, W, null, x.state === 'ALIGN'); add('IRS ON DC' + n, A, 'IRS', x.onDc); add('IRS FAULT' + n, A, 'IRS', x.fault); add('IRS DC FAIL' + n, A, 'IRS', false); });
  for (const d of ['FWD ENTRY', 'AFT ENTRY', 'FWD SERVICE', 'AFT SERVICE', 'FWD CARGO', 'AFT CARGO', 'EQUIP']) add(d, A, 'DOORS', ac.doors[d]);
  add('EQUIP COOLING SUPPLY OFF', A, 'OVERHEAD', ac.coolFail[0] && sw.eqSupply === 'NORM'); add('EQUIP COOLING EXHAUST OFF', A, 'OVERHEAD', ac.coolFail[1] && sw.eqExhaust === 'NORM');
  add('EMER LIGHTS NOT ARMED', A, 'OVERHEAD', sw.emerLights !== 'ARMED'); add('PASS OXY ON', A, 'OVERHEAD', air.masks); add('FLIGHT RECORDER OFF', A, 'OVERHEAD', !any && env.onGround && sw.fltRec === 'NORMAL');
  // Càng, cánh tà, phanh
  const nm = ['NOSE', 'LEFT', 'RIGHT'], idle = sw.throttle1 < 0.04 || sw.throttle2 < 0.04;
  s.gear.forEach((g, i) => { add('GEAR GREEN ' + nm[i], G, null, g > 0.995); const dis = sw.gearLever === 'DN' ? g < 0.995 : g > 0.005; add('GEAR RED ' + nm[i], R, null, dis || (g < 0.995 && idle && env.raFt < 800)); });
  add('LE FLAPS TRANSIT', A, null, s.leTransit); add('LE FLAPS EXT', G, null, !s.leTransit && s.le > 0.98); add('SPEED BRAKE ARMED', G, null, s.sbArmed && s.antiskid); add('SPEED BRAKE DO NOT ARM', A, null, s.sbArmed && !s.antiskid); add('SPEEDBRAKES EXTENDED', A, null, sw.speedbrake > 0.3 && !env.onGround && (env.raFt < 800 || s.flap > 10));
  add('AUTO BRAKE DISARM', A, null, s.ab.disarm); add('ANTISKID INOP', A, null, !s.antiskid); add('PARKING BRAKE', R, null, sw.parkBrake === 'ON');
  add('STAB OUT OF TRIM', A, null, false);
  // Đỏ
  const thr = Math.max(sw.throttle1, sw.throttle2) > 0.45, cfg = [];
  if (env.onGround && thr) { if (sw.stabTrim < 2.9 || sw.stabTrim > 8.5) cfg.push('STAB TRIM'); if (sw.speedbrake > 0.02 && !s.autoSb) cfg.push('SPEEDBRAKE'); if (sw.parkBrake === 'ON') cfg.push('PARKING BRAKE'); if (s.le < 0.98 || s.leTransit) cfg.push('LE FLAPS'); if (s.flap < 0.9 || s.flap > 25.5) cfg.push('FLAPS'); }
  ac.toConfig = e.batBus ? cfg : []; add('TAKEOFF CONFIG', R, null, cfg.length); add('CABIN ALTITUDE', R, null, air.cabWarn);
  add('FIRE WARN', R, null, fire.warn); add('WHEEL WELL', R, null, fire.test && ac.elec.bus[1]); add('FIRE 1', R, null, fire.eng[0] || fire.test); add('FIRE 2', R, null, fire.eng[1] || fire.test); add('FIRE APU', R, null, fire.apu || fire.test);
  add('FIRE FAULT', A, 'OVHT/DET', fire.testFault); add('APU DET INOP', A, 'OVHT/DET', fire.testFault);
  ['L', 'R', 'APU'].forEach((n, i) => { add('BOTTLE DISCHARGE ' + n, A, null, !fire.bottle[i]); add('EXT TEST ' + n, G, null, sw.extTest !== 'NEUTRAL' && fire.bottle[i]); });
  add('CARGO FIRE FWD', R, null, fire.cargo[0] || sw.cargoTest === 'IN'); add('CARGO FIRE AFT', R, null, fire.cargo[1] || sw.cargoTest === 'IN');
  add('CARGO DISCH', A, null, fire.cargoDis || sw.cargoTest === 'IN'); add('CARGO ARMED FWD', W, null, sw.cargoArmF === 'ARMED'); add('CARGO ARMED AFT', W, null, sw.cargoArmA === 'ARMED');
  return L;
}
export class Warnings {
  constructor() { this.L = {}; this.mc = false; this.grp = new Set(); this.seen = new Set(); this.hornCut = false; this.hold = {}; this.keys = []; }
  event(ac, id) { if (id === 'masterCaution') { this.mc = false; this.grp.clear(); } if (id === 'sixPack') { this.grp = new Set(Object.values(this.L).filter(l => l.on && l.grp).map(l => l.grp)); this.mc = this.grp.size > 0; } if (id === 'hornCut') this.hornCut = true; }
  step(ac, env, dt = 1 / 60) {
    const pwr = ac.elec.batBus, L = computeLights(ac, env, this.raw ||= {}), test = ac.sw.lightsTest === 'TEST';
    if (!this.keys.length) this.keys = Object.keys(L); const cur = new Set(), vis = new Set();
    for (const k of this.keys) { const l = L[k];
      if (typeof l.quiet === 'number') { this.hold[k] = l.on ? (this.hold[k] || 0) + dt : 0; l.quiet = this.hold[k] < l.quiet; }
      if (!(l.on && l.col === 'amber' && l.grp && pwr)) continue;
      vis.add(l.grp); if (l.quiet) continue; cur.add(k); if (!this.seen.has(k)) { this.mc = true; this.grp.add(l.grp); }
    }
    for (const g of [...this.grp]) if (!vis.has(g)) this.grp.delete(g); if (!this.grp.size) this.mc = false;
    this.seen = cur; for (const k of this.keys) { const l = L[k], o = this.L[k] ||= { ...l }; o.on = pwr && (l.on || test); o.dim = pwr && l.dim; o.quiet = l.quiet; }
    // Âm báo
    const s = ac.surf, sw = ac.sw, idle = sw.throttle1 < 0.04 && sw.throttle2 < 0.04, notDn = !s.gearDown && !env.onGround;
    const gh = notDn && (s.flap > 25 || (idle && env.raFt < 800)); const canCut = s.flap <= 10 && env.raFt > 200; if (!gh) this.hornCut = false;
    this.aural = { config: pwr && (ac.toConfig.length > 0 || ac.air.horn), gear: pwr && gh && !(this.hornCut && canCut), overspeed: pwr && ((env.iasInd ?? env.iasKt) > 342 || env.mach > 0.824 || (env.onGround && (sw.machTest1 === 'IN' || sw.machTest2 === 'IN'))), shaker: pwr && (ac.stallMargin < 0 || (env.onGround && (ac.elec.bus[0] || ac.elec.bus[1]) && (sw.stallTest1 === 'IN' || sw.stallTest2 === 'IN'))), bell: ac.fire.bell };
  }
}
