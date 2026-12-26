// Cánh tà, càng, phanh, tấm cản, lái mũi, bánh trim. Thứ tự cửa càng theo EASA AD 2013-0132; thời gian chạy suy từ nguồn thứ cấp, xem mục Chuyển động trong sources.md.
import { toward, lag, clamp } from '../../../systems/atmos.js'; import { glide, hold } from './move.js';
// Nấc: [slat, flap] độ và tốc độ giới hạn (EASA.A.064, bản trọng lượng 011)
export const CONF = { 0: [0, 0], 1: [18, 0], '1+F': [18, 10], 2: [22, 14], 3: [22, 21], FULL: [27, 25] }, VFE = { 0: 350, 1: 235, '1+F': 225, 2: 215, 3: 195, FULL: 190 };
export const VLE = 280, VLO = { DN: 250, UP: 220 }, FAN_HOT = 300;
export class Surfaces {
  constructor() {
    this.slat = this.flap = 0; this.conf = '0'; this.gear = [1, 1, 1]; this.gearDoor = 0; this.spoiler = 0; this.gs = 0; this.gsOut = false; this.sbReset = false; this.brake = [0, 0]; this.pedal = [0, 0]; this.temp = [35, 32, 38, 34]; this.ab = { arm: null, on: false, t: 0, decel: false }; this.antiskid = false; this.nwsOk = false; this.wtb = false; this.airT = 0; this.gndT = 1e9; this.grav = false; this.abDecel = 0; this.auth = { pitch: 0, roll: 0, yaw: 0 }; this.lk = false; this.src = null; this.park = 0; this.burst = false;
  }
  get gearDown() { return this.gear.every(g => g > .995); } get gearUp() { return this.gear.every(g => g < .005); }
  // Tên nấc theo vị trí thật, để tính giới hạn tốc độ
  get real() { const f = this.flap, s = this.slat; return f > 21.5 ? 'FULL' : f > 14.5 ? '3' : f > 10.5 ? '2' : f > .5 ? '1+F' : s > .5 ? '1' : '0'; }
  get vfe() { return VFE[this.real]; }
  event(ac, id, pos, env) {
    const m = /^autoBrk(Lo|Med|Max)$/.exec(id); if (m && pos === 'IN') { const k = m[1].toUpperCase(), a = this.ab; if (a.arm === k) { a.arm = null; a.on = false; } else if (ac.hyd.ok('g') && ac.sw.antiSkid === 'ON' && ac.elec.dcEss && !(k === 'MAX' && !env.onGround)) { a.arm = k; a.on = false; a.ms = false; } }
  }
  step(ac, env, dt) {
    const { sw, hyd, elec, fail } = ac, G = hyd.ok('g'), B = hyd.ok('b'), Y = hyd.ok('y'), onG = env.onGround, ias = env.iasInd ?? env.iasKt, idle = sw.thr1 < 1 && sw.thr2 < 1; this.airT = onG ? 0 : this.airT + dt; if (!onG) this.gndT = 0; else this.gndT += dt;
    // Cánh tà: nấc 1 là 1+F trên mặt đất, chỉ cánh trước khi đang bay nhanh
    const L = sw.flapLever; if (L !== this.lv) { if (L === '1') this.conf = this.lv === '0' || this.lv === undefined ? onG || ias < 100 ? '1+F' : '1' : ias < 210 ? '1+F' : '1'; else if (L !== '0') this.conf = L; else this.conf = '0'; this.lv = L; } if (L === '1' && this.conf === '1+F' && ias > 210 && !onG) this.conf = '1';
    // Khoá alpha: chậm hoặc góc tấn cao thì cánh trước không thu từ 1 về 0
    if (L === '0' && this.slat > 17 && !onG && (ac.alpha > 8.5 || ias < 148)) this.lk = true; else if (ac.alpha < 7.6 && ias > 154 || onG) this.lk = false; const [s0, f0] = CONF[this.conf], sT = this.lk ? 18 : s0; this.tgt = [sT, f0]; const nS = (G ? 1 : 0) + (B ? 1 : 0), nF = (G ? 1 : 0) + (Y ? 1 : 0), pw = elec.dcEss && !this.wtb;
    if (pw && nS) glide(this, 'slat', sT, .8 * nS, 1.5, dt); else hold(this, 'slat', 4, dt, 0, 27); if (pw && nF) glide(this, 'flap', f0, .75 * nF, 1.3, dt); else hold(this, 'flap', 4, dt, 0, 25); this.moving = Math.abs(this.slat - sT) > .1 || Math.abs(this.flap - f0) > .1; if (this.moving && (nS || nF)) { hyd.use.g = 1; }
    if (fail.has('flapAsym') && this.moving) this.wtb = true; const V = this.vfe; this.vfeWarn = !onG && this.real !== '0' && ias > V + 4; if (!onG && this.real !== '0' && ias > V + 12) ac.fault('flapOver');
    // Càng: xanh lá, khoá liên động ngắt áp trên 260 kt. Cần tay quay ba vòng thì rơi bằng trọng lực
    if (sw.ldgGrvty >= 3) this.grav = true; else if (sw.ldgGrvty < 1 && G && sw.gearLever === 'DN') this.grav = false; const p = G && ias < 260 && !this.grav ? 1 : 0, sp = [1.06, .94, 1], gT = this.grav || sw.gearLever !== 'UP' ? 1 : 0, L_ = this.leg ||= {}, go = !onG && (this.grav || p), work = !onG && this.gear.some((g, i) => g !== gT && !(ac.gearPin && g > .99));
    // Cửa mở hẳn thì càng mới chạy, cả ba càng tới khoá thì cửa mới đóng. Rơi trọng lực thì cửa để mở luôn
    this.gear = this.gear.map((g, i) => { L_[i] = g; if (onG || ac.gearPin && g > .99) { (L_.vv ||= {})[i] = 0; return g; } if (go && this.gearDoor > .97) return glide(L_, i, gT, (this.grav ? .085 : .165) * sp[i], this.grav ? .06 : .17, dt); hold(L_, i, .5, dt); return L_[i]; });
    const mv = this.gear.some(g => g > .01 && g < .99), dT = work && (go || this.gearDoor > .5) || this.grav ? 1 : 0; if ((mv || dT !== this.gearDoor) && !this.grav) hyd.use.g = 1; if (G || this.grav) glide(this, 'gearDoor', dT, this.grav ? .9 : .62, 1.3, dt); else hold(this, 'gearDoor', 2, dt); if (!onG && (mv && ias > (sw.gearLever === 'UP' ? 232 : 262) || this.gearDown && ias > 292)) ac.fault('gearOver');
    // Tấm cản: phanh gió khi bay, bung hết khi chạm đất nếu đã ARM và hai cần ở 0, hoặc có cần ở REV
    const sec = ac.fcc.n('sec'), arm = sw.gndSplrs === 'ARM', rv = sw.thr1 < -1 || sw.thr2 < -1, near = sw.thr1 < 3 && sw.thr2 < 3, wheel = env.wheelKt > 72, just = this.gndT < 40; if (onG && sec && !this.gsOut && (arm && idle && (just && this.wasFly || wheel) || rv && near && (wheel || just))) this.gsOut = true;
    if (this.gsOut && (!near || !onG && this.airT > 2 || onG && env.wheelKt < 5 && !arm)) this.gsOut = false; if (!onG && env.raFt > 50) this.wasFly = true; else if (onG && env.wheelKt < 30) this.wasFly = false; const inh = !onG && (this.slat > 21 && this.flap > 20 || ac.alphaProt || ac.athr.floor || Math.max(sw.thr1, sw.thr2) > 36); if (inh && sw.speedbrake > .05) this.sbReset = true; if (sw.speedbrake < .03) this.sbReset = false; this.sbInh = inh || this.sbReset;
    const hs = (G ? .4 : 0) + (B ? .2 : 0) + (Y ? .4 : 0), av = sec ? sec / 3 * hs : 0; glide(this, 'gs', this.gsOut ? (just && this.gndT < .8 ? .35 : 1) * hs * Math.min(1, sec / 2) : 0, 2.2, 14, dt); glide(this, 'spoiler', this.sbInh || this.gsOut ? 0 : sw.speedbrake * .5 * av * (onG ? 1.6 : 1), .55, 2.2, dt); this.spoilRoll = av;
    // Phanh: xanh lá có chống trượt, dự phòng vàng, cuối cùng là bình tích áp
    const as = sw.antiSkid === 'ON' && elec.dcEss, src = G && as ? 'g' : Y ? 'y' : hyd.acc > 1000 ? 'acc' : null; this.src = src; this.antiskid = as && src !== 'acc' && !!src; const ped = Math.max(...this.pedal); if (src === 'acc') hyd.acc = Math.max(0, hyd.acc - Math.max(0, ped - (this.lp ?? 0)) * 230); this.lp = ped;
    const a = this.ab, rate = { LO: 1.7, MED: 3, MAX: 9 }, dly = { LO: 4, MED: 2, MAX: 0 }; if (a.arm && (src !== 'g' || !ac.fcc.n('sec'))) { if (!onG || env.gsKt > 30 || src !== 'g') { a.arm = null; a.on = false; } } if (a.arm && this.gsOut && onG && (a.arm !== 'MAX' || a.hi)) { a.t += dt; if (a.t > dly[a.arm]) a.on = true; } else { a.t = 0; if (!this.gsOut) a.on = false; }
    if (onG && env.wheelKt > 72) a.hi = true; else if (onG && env.wheelKt < 20) a.hi = false; if (a.arm && this.abWas && !this.gsOut && onG) { a.arm = null; a.on = false; } this.abWas = a.on; /* giữ tới dừng hẳn: chỉ nhả khi đạp phanh hoặc tấm cản thu */ if (a.arm === 'MAX' && !onG && this.airT > 10) a.arm = null; if (a.on && ped > .3) { a.arm = null; a.on = false; ac.note('abOff'); } this.abDecel = a.on ? rate[a.arm] : 0;
    this.park = sw.parkBrk === 'ON' && (hyd.acc > 1000 || Y) ? 1 : 0; const cap = src ? src === 'g' ? 1 : .85 : 0; this.brake = this.pedal.map(x => Math.max(x * cap, this.park)); this.brakeP = src === 'g' ? 0 : ped * (src === 'y' ? as ? hyd.y : 1000 : hyd.acc) || this.park * hyd.acc; a.decel = a.on && (ac.decel ?? 0) > rate[a.arm] * .8;
    // Nhiệt phanh theo công phanh thật
    const w = Math.max(0, (ac.decel || 0) - (ac.dragDecel || 0)) * ac.massKg * env.gsKt * .514, fan = sw.brkFan === 'ON' && this.gear[1] > .9 && elec.ac.some(Boolean); if (onG && (ped > .02 || a.on || this.park && env.gsKt > 1) && env.gsKt > 1) this.temp = this.temp.map((t, i) => t + w * dt / 4 / 1.35e5 * [1, .96, 1.05, .98][i]); this.temp = this.temp.map(t => t + (env.oatC - t) * dt / (fan ? 420 : this.gear[1] > .5 ? 1900 : 3200)); this.hot = Math.max(...this.temp) > FAN_HOT; this.fan = fan;
    if (onG && !this.antiskid && Math.max(...this.brake) > .7 && env.gsKt > 40 && !this.burst) { this.burst = true; ac.fault('tireBurst'); }
    // Lái mũi, bánh trim, bánh lái hướng
    this.nwsOk = onG && G && sw.antiSkid === 'ON' && !ac.nwPin && ac.engines.some(e => e.running) && elec.dcEss; this.auth = ac.fcc.auth; if (sw.rudReset === 'IN') sw.rudTrim = 0; if (this.gear.every(g => g > .99) && onG && ac.trimAuto0 === undefined) ac.trimAuto0 = true;
  }
}
