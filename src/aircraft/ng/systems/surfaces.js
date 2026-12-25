import { toward, lag, clamp } from '../../../systems/atmos.js';
export const FLAP_LIMIT = { 1: 250, 2: 250, 5: 250, 10: 210, 15: 200, 25: 190, 30: 175, 40: 162 };
export class Surfaces {
  constructor() { this.flap = 0; this.le = 0; this.leFull = 0; this.gear = [1, 1, 1]; this.gearDoorT = 0; this.spoiler = 0; this.brake = [0, 0]; this.brakeP = 0; this.ab = { armed: null, active: false, disarm: false, rtoReady: false }; this.sbArmed = false; this.wasAir = false; this.autoSb = false; this.brakeTemp = 40; this.pedal = [0, 0]; this.handAcc = 0; this.leStuck = false; }
  get gearDown() { return this.gear.every(g => g > 0.995); }
  get gearUp() { return this.gear.every(g => g < 0.005); }
  step(ac, env, dt) {
    const { sw, hyd, elec } = ac, onG = env.onGround;
    // Cánh tà. Load relief: flap 30 vượt 176 kt lùi về 25, 40 vượt 163 lùi về 30
    let cmd = +sw.flapLever; this.relief = false;
    if (!onG) { if (cmd === 40 && env.iasKt > 163) { cmd = 30; this.relief = true; } if (cmd === 30 && env.iasKt > 176) { cmd = 25; this.relief = true; } if (cmd === 25 && env.iasKt > 191) { cmd = 15; this.relief = true; } }
    const alt = sw.altFlapsArm === 'ARM', rate = 1.55;
    if (alt) {
      if (elec.bus[1] && sw.altFlapsPos !== 'OFF') { this.flap = toward(this.flap, sw.altFlapsPos === 'DOWN' ? 40 : 0, dt * 0.35); if (sw.altFlapsPos === 'DOWN') this.leStuck = true; }
      if (this.leStuck && hyd.p.s > 1500) { this.le = toward(this.le, 1, dt / 12); this.leFull = toward(this.leFull, 1, dt / 12); }
    } else if (hyd.p.b > 1500) this.flap = toward(this.flap, cmd, dt * rate * hyd.flow.b);
    const ptu = !onG && hyd.lowPress.eng2 && hyd.p.a > 1500 && this.flap > 0.2, leP = hyd.p.b > 1500 || ptu;
    this.leCmd = this.flap > 0.2 || cmd > 0 ? 1 : 0;
    if (leP && !alt) { const f = hyd.p.b > 1500 ? hyd.flow.b : 0.5; this.le = toward(this.le, this.leCmd, dt / 5 * f); this.leFull = toward(this.leFull, cmd > 25 || (ac.stallMargin < 3 && cmd > 0 && cmd < 10) ? 1 : 0, dt / 4 * f); }
    this.leTransit = Math.abs(this.le - (alt ? 1 : this.leCmd)) > 0.02 || (this.leFull > 0.02 && this.leFull < 0.98);
    const lim = FLAP_LIMIT[Object.keys(FLAP_LIMIT).map(Number).filter(f => f <= Math.ceil(this.flap - 0.3)).pop()];
    if (lim && env.iasKt > lim + 5 && !onG) ac.fault('flapOverspeed');
    // Càng
    const up = sw.gearLever === 'UP' && sw.manualGear !== 'PULLED', xfer = !onG && ac.engines[0].n2 < 50 && up && hyd.p.b > 1500;
    const p = hyd.p.a > 1500 ? hyd.flow.a : xfer ? 0.7 : 0, sp = [1, 0.92, 1.06];
    this.gear = this.gear.map((g, i) => {
      if (onG || ac.gearPin && g > .99) return g;
      if (sw.manualGear === 'PULLED') return toward(g, 1, dt / 14 * sp[i]);
      if (sw.gearLever === 'OFF' || !p) return g;
      return toward(g, up ? 0 : 1, dt / 9 * p * sp[i]);
    });
    const moving = this.gear.some(g => g > 0.02 && g < 0.98), locked = this.gearDown;
    if (!onG && env.iasKt > (moving && up ? 240 : moving ? 275 : locked ? 325 : 1e4)) ac.fault('gearOverspeed');
    // Spoiler và speedbrake
    this.sbArmed = sw.speedbrake > 0.03 && sw.speedbrake < 0.15;
    const idle = sw.throttle1 < 0.04 && sw.throttle2 < 0.04, spin = env.wheelKt > 60;
    if (this.wasAir && onG) this.touchT = 0; this.touchT = (this.touchT ?? 99) + dt; this.wasAir = !onG;
    const revSel = sw.reverse1 > 0.05 || sw.reverse2 > 0.05;
    if (onG && spin && idle && ((this.sbArmed && this.touchT < 30) || (revSel && sw.speedbrake < 0.15))) { ac.set('speedbrake', 1); this.autoSb = true; }
    if (this.autoSb && !idle) { ac.set('speedbrake', 0); this.autoSb = false; }
    if (sw.speedbrake < 0.5) this.autoSb = false;
    const spA = hyd.p.a > 1500 && sw.spoilerA === 'ON' && sw.fltCtlA === 'ON', spB = hyd.p.b > 1500 && sw.spoilerB === 'ON' && sw.fltCtlB === 'ON';
    this.spoilAvail = (spA ? 0.5 : 0) + (spB ? 0.5 : 0);
    const sbCmd = this.sbArmed ? 0 : sw.speedbrake * (onG ? 1 : 0.6);
    this.spoiler = toward(this.spoiler, sbCmd * this.spoilAvail, dt * 1.6); this.gndSpoiler = onG && hyd.p.a > 1500 && sw.speedbrake > 0.9 ? 1 : 0;
    // Phanh: hệ B chính, A dự phòng, sau cùng là accumulator
    this.antiskid = elec.dc[0]; const src = hyd.p.b > 1500 ? 'b' : hyd.p.a > 1500 ? 'a' : hyd.acc > 1100 ? 'acc' : null; this.brakeSrc = src;
    const ped = Math.max(...this.pedal), ab = this.ab, sel = sw.autobrake;
    if (src === 'acc') { hyd.acc = Math.max(1000, hyd.acc - (Math.max(0, ped - (this.lastPed ?? 0)) * 260)); } this.lastPed = ped;
    if (sel !== ab.sel) { ab.sel = sel; ab.disarm = false; ab.active = false; ab.fired = false; ab.armed = sel === 'OFF' ? null : (sel === 'RTO' ? (onG && env.gsKt < 60 && idle ? 'RTO' : null) : sel); if (sel !== 'OFF' && !ab.armed) ab.disarm = true; }
    const abOk = src === 'b' && this.antiskid; if (ab.armed && !abOk && !(onG && env.gsKt < 30)) { ab.armed = null; ab.active = false; ab.disarm = true; }
    if (ab.armed === 'RTO') { if (onG && env.wheelKt > 90) ab.rto90 = true; if (ab.rto90 && onG && idle && env.wheelKt > 5) ab.active = true; if (!onG) { ab.rto90 = false; ab.wasRto = true; } else if (ab.wasRto && this.touchT < 2) { ab.armed = null; ab.disarm = true; ab.wasRto = false; } }
    else if (ab.armed && onG && spin && idle && this.touchT < 30) ab.active = true;
    if (ab.active && (ped > 0.25 || (!idle && this.touchT > 3) || (ab.sb && sw.speedbrake < 0.05))) { ab.active = false; ab.armed = null; ab.disarm = true; }
    ab.sb = sw.speedbrake > 0.5;
    this.abDecel = ab.active ? { RTO: 9, 1: 1.2, 2: 1.6, 3: 2.2, MAX: 3.8 }[ab.armed] : 0;  // m/s2, ước lượng
    const cap = src ? 1 : 0, park = sw.parkBrake === 'ON' && src ? 1 : 0; this.park = park;
    this.brake = this.pedal.map(x => Math.max(x * cap, park));
    this.brakeP = src === 'b' ? hyd.p.b : src === 'a' ? hyd.p.a : hyd.acc;
    this.nwsOk = onG && (sw.nwSteer === 'NORM' ? hyd.p.a > 1500 : hyd.p.b > 1500);
    // Quyền điều khiển còn lại của cánh lái
    const A = hyd.p.a > 1500 && sw.fltCtlA === 'ON', B = hyd.p.b > 1500 && sw.fltCtlB === 'ON', S = hyd.p.s > 1500;
    this.auth = { pitch: A || B ? 1 : 0.4, roll: A || B ? 1 : 0.35, yaw: A || B ? 1 : S ? 0.8 : 0.05, rate: A || B ? 1 : 0.3 };
    if (sw.yawDamper === 'ON' && elec.batBus && (sw.fltCtlB === 'STBY' ? !S : sw.fltCtlB !== 'ON' || (this.ydOn && !B))) ac.set('yawDamper', 'OFF');
    this.yd = sw.yawDamper === 'ON' && B; this.ydOn = sw.yawDamper === 'ON' && (this.ydOn || B);
  }
}
