// Động cơ và bộ điều khiển FADEC. Cần ga là đầu vào, không chỗ nào trong đây ghi ngược lại vị trí cần.
import { toward, lag, clamp } from '../../../systems/atmos.js'; import { glide } from './move.js'; import { tab } from '../../../core/body.js';
export const TLA = { REV: -20, REVI: -5, IDLE: 0, CL: 25, MCT: 35, TOGA: 45 }, SLS = 142340; // lực cất cánh tĩnh mực biển, N (EASA E.003)
const EGT = tab([.19, .4, .6, .8, .9, 1, 1.05], [478, 470, 560, 690, 770, 872, 930]), N2 = tab([0, 19.4, 35, 50, 80, 97, 104], [58, 60.2, 76, 84.5, 94.5, 100.4, 104.5]);
// Tắt máy: lõi và quạt hãm dần theo lực cản không khí rồi ma sát, không dừng khựng; có gió thổi vào thì quay theo gió
const coast = (n, to, tau, c, dt) => n <= to ? lag(n, to, 6, dt) : Math.max(to, n - ((n - to) / tau + (n - to) ** 2 / 700 + c) * dt);
const th = (oat, m) => (oat + 273.15) / 288.15 * (1 + .2 * m * m), rho = alt => Math.pow(1 - 6.8756e-6 * clamp(alt, -2000, 40000), 5.2559);
// N1 giới hạn từng nấc (%). Lực giữ phẳng tới 30 °C, nóng hơn thì giảm. Các số N1 là ước lượng, chưa đối chiếu
const corr = (t, a) => (t <= 30 ? 97 : 97 - (t - 30) * .32) + Math.min(6, a / 7000);
export function ratings(env, flex) {
  const t = env.oatC, m = env.mach || 0, a = Math.max(0, env.altFt), s = Math.sqrt(th(t, m)), isa = t - (15 - a * .00198), k = corr(15 + isa, a) + (t < -40 ? 0 : 0), to = Math.min(104, k * s);
  const mct = Math.min(to, (k - 3.2) * s), cl = Math.min(to, (k - 6.2 + Math.min(4, a / 9000)) * s), flx = flex != null ? clamp(corr(flex, a) * Math.sqrt(th(t, m)), cl, to) : null; return { TOGA: to, MCT: mct, CL: cl, FLX: flx, MREV: 70 };
}
// Lực giảm chậm hơn áp suất khi lên cao, vì động cơ này bị hãm lực ở thấp (ước lượng)
const lapse = a => Math.pow(rho(a), .8), lift = x => .03 + .97 * Math.pow(Math.max(0, x), 2.9);
export const thrustOf = (n1, env) => { const m = env.mach || 0, x = n1 / Math.sqrt(th(env.oatC, m)) / 97; return SLS * lapse(env.altFt) * lift(x) * (1 - .88 * m + .52 * m * m); };
export const n1For = (F, env) => { const m = env.mach || 0, r = F / (SLS * lapse(env.altFt) * (1 - .88 * m + .52 * m * m)); return Math.pow(clamp((r - .03) / .97, 0, 1.4), 1 / 2.9) * 97 * Math.sqrt(th(env.oatC, m)); };
export class Engine {
  constructor(i) { this.i = i; this.n1 = this.n2 = 0; this.egt = 28; this.ff = 0; this.oilP = 0; this.oilT = 28; this.oilQ = 18.5 + i * .4; this.vib = [0, 0]; this.lit = false; this.startValve = 0; this.ign = ''; this.hp = false; this.seq = null; this.startFault = null; this.rev = 0; this.n1Cmd = 0; this.lim = 'TOGA'; this.flx = false; this.thrust = 0; this.ice = 0; this.peak = 0; this.toT = 0; this.pwrT = 0; this.fadec = false; this.wasM = false; }
  get running() { return this.lit && this.n2 > 50; }
  // Đã nổ xong và ở vòng quay không tải (quanh 60 %), van đề đã đóng: lúc này mới được làm việc kế tiếp
  get stable() { return this.lit && !this.seq && this.n2 > 57; }
  step(ac, env, dt) {
    const k = this.i + 1, { sw, elec, fuel, air, fail } = ac, m = sw['engMaster' + k] === 'ON', mode = sw.engMode, fire = sw['engFire' + k] === 'OUT', duct = air.duct[this.i];
    // Điện FADEC: máy phát riêng trên 15 % N2, dưới đó lấy mạng 5 phút sau khi có điện hoặc khi đang nổ máy
    this.pwrT = elec.batBus ? this.pwrT + dt : 0; this.fadec = !fire && (this.n2 > 15 || elec.batBus && (this.pwrT < 300 || mode !== 'NORM' || m || sw['fadecGnd' + k] === 'ON'));
    // Nổ máy tự động: bật MASTER khi MODE ở IGN
    const man = sw['manStart' + k] === 'ON' && mode !== 'NORM'; if (m && !this.wasM && this.fadec) { this.startFault = null; if (this.running) this.seq = null; else if (man) this.seq = { st: 'man', t: 0, n: 0 }; else if (mode === 'IGN') this.seq = { st: 'crank', t: 0, n: 1 }; } if (!m && this.wasM) { this.seq = null; this.startFault = null; if (this.lit && !env.onGround) ac.note('shutdown' + k); } this.wasM = m;
    const q = this.seq; let open = false, ign = '', fuelOn = m && this.lit;
    if (q && this.fadec) {
      q.t += dt; const bad = (why) => { this.lit = false; q.t = 0; if (q.st === 'man') { this.seq = null; this.startFault = why; } else if (q.n >= 2) { q.st = 'dead'; this.startFault = why; ac.note('startFail' + k); } else { q.st = 'dry'; q.n++; this.startWhy = why; } };
      if (q.st === 'crank' || q.st === 'man') {
        open = q.st === 'man' ? man : true; const auto = q.st === 'crank'; if (this.n2 > 16 || this.lit || !auto) ign = q.n > 1 || !auto ? 'AB' : this.i ? 'B' : 'A'; fuelOn = auto ? this.n2 > (env.onGround ? 22 : 17) || this.lit : true; // trên không gió đủ quay máy từ khoảng 240 kt, ngưỡng chưa đối chiếu
       
        if (!this.lit && fuelOn && ign && this.n2 > 9) { q.f = (q.f || 0) + dt; if (q.f > 2.5 && fuel.src[this.i] && !fail.has('ign' + k)) { this.lit = true; this.litN2 = this.n2; q.f = 0; q.l = 0; } else if (q.f > 15) bad('NO LIGHT UP'); }
        if (this.lit) q.l = (q.l || 0) + dt; if (this.lit && this.egt > 725 && env.onGround) { if (auto) bad('EGT OVERLIMIT'); else { ac.fault('hotStart' + k); } } else if (auto && !this.lit && q.t > 55 || this.lit && q.l > 75 && this.n2 < 50) bad(duct < 22 ? 'START AIR LOW' : 'HUNG START');
        if (this.n2 >= 50) { this.seq = null; ac.note('started' + k); if (sw['manStart' + k] === 'ON') sw['manStart' + k] = 'OFF'; }
      } else if (q.st === 'dry') { open = true; fuelOn = false; if (q.t > 30) { q.st = 'crank'; q.t = q.f = q.l = 0; } }
    } else if (man && (mode === 'CRANK' || !m) && this.n2 < 50) open = true;
    this.ign = ign || (this.lit && (mode === 'IGN' || sw['engAi' + k] === 'ON') ? 'AB' : ''); this.startValve = toward(this.startValve, open && this.n2 < 50 && duct > 8 && elec.batBus && !fail.has('startValve' + k) ? 1 : 0, dt / .8);
    this.hp = m && !fire && (fuelOn || this.lit); if (this.lit && (!this.hp || !fuel.src[this.i])) { this.lit = false; ac.note('flameout' + k); }
    // Lệnh N1 từ góc cần, giới hạn theo nấc
    const R = this.R = ratings(env, ac.fm.flex), t = sw['thr' + k], at = ac.athr, app = !env.onGround && (ac.surf.slat > 20 || ac.surf.gear[0] > .5), idle = this.idle = env.onGround ? 19.4 + (sw['engAi' + k] === 'ON' ? 3 : 0) : Math.max(app ? 30 : 23 + env.altFt / 3200, sw['engAi' + k] === 'ON' ? 34 : 0);
    if (env.onGround && t > 33 && t < 37 && R.FLX && ac.fm.flex > env.oatC && env.iasKt < 80) this.flx = true; if (t >= 41 || t <= 27 && !env.onGround || t < 5) this.flx = false; const top = this.flx ? R.FLX : R.MCT;
    this.lim = t < -1 ? 'MREV' : t > 37 ? 'TOGA' : t > 27 || this.flx ? this.flx ? 'FLX' : 'MCT' : env.onGround && this.toT < 30 && env.iasKt < 40 ? ac.fm.flex > env.oatC ? 'FLX' : 'TOGA' : 'CL';
    const revOk = env.onGround && t < -1 && ac.hyd.ok(this.i ? 'y' : 'g') && this.lit && !fail.has('rev' + k); glide(this, 'rev', revOk ? 1 : 0, .62, 2.4, dt); const lever = t <= 0 ? idle : t < 24 ? idle + (R.CL - idle) * Math.pow(t / 24, .85) : t <= 26 ? R.CL : t < 35 ? R.CL + (top - R.CL) * (t - 26) / 9 : t < 37 ? top : top + (R.TOGA - top) * clamp((t - 37) / 6, 0, 1); this.tlaN1 = lever;
    this.n1Cmd = t < -1 ? this.rev > .85 ? idle + (R.MREV - idle) * clamp((-t - 5) / 15, 0, 1) : idle : at.floor ? R.TOGA : at.lock?.[this.i] != null ? at.lock[this.i] : at.on ? clamp(at.n1 ?? lever, idle, Math.max(idle, lever)) : lever;
    this.dynamics(ac, env, dt, duct, k);
  }
  dynamics(ac, env, dt, duct, k) {
    const { sw } = ac, x = Math.sqrt(th(env.oatC, env.mach || 0)), motor = this.startValve > .5 ? clamp((duct - 8) * .98, 0, 31) : 0, wm2 = env.onGround ? 0 : clamp(env.iasKt / 14, 0, 26), wm1 = env.onGround ? 0 : env.iasKt / 9;
    if (this.lit) {
      if (this.n2 < 59.5) { const as = Math.max(clamp((motor - 8) / 20, 0, 1), clamp((wm2 - 12) / 12, 0, 1)); this.n2 = Math.min(60.5, this.n2 + (this.n2 < 50 ? .25 + 1.35 * as : 1.5) * dt); this.n1 = lag(this.n1, clamp((this.n2 - 19) * .47, 1, 19.4), 1.4, dt); const slow = this.n2 < 50 ? (1 - as) * 330 : 0; this.egt = lag(this.egt, (this.n2 < 45 ? 610 : 500) + slow + Math.max(0, 22 - (this.litN2 ?? 22)) * 30, 6, dt); this.ff = lag(this.ff, 240, 1.4, dt); }
      else {
        const tg = this.n1Cmd - this.ice * 6, f = clamp((this.n1 - 18) / 80, 0, 1); { const d = tg - this.n1; this.n1v = lag(this.n1v || 0, Math.sign(d) * (d > 0 ? 2.4 + 21 * f : 5 + 14 * f) * clamp(Math.abs(d) / 2.5, .08, 1), .15, dt); this.n1 = Math.abs(d) < .01 ? tg : d * this.n1v > 0 && Math.abs(this.n1v * dt) > Math.abs(d) ? tg : this.n1 + this.n1v * dt; } this.n2 = lag(this.n2, N2(this.n1 / x) * (.6 + .4 * x), .8, dt); this.egt = lag(this.egt, EGT(this.n1 / x / 97) + (env.oatC - 15) * 2 + (this.lim === 'TOGA' ? 0 : 0), 3, dt);
        const F = Math.max(0, thrustOf(this.n1, env)); this.ff = lag(this.ff, 175 * (.45 + .55 * rho(env.altFt)) + F * (.0345 + .034 * (env.mach || 0)), .8, dt);
      }
    } else { this.n2 = motor > this.n2 ? lag(this.n2, motor, 9, dt) : coast(this.n2, Math.max(motor, wm2), 16, .28, dt); this.n1 = motor > 12 ? lag(this.n1, clamp((this.n2 - 14) * .3, 0, 5), 3, dt) : coast(this.n1, wm1, 16, .12, dt); this.n1v = 0; this.ff = lag(this.ff, 0, .4, dt); this.egt = lag(this.egt, env.oatC, this.n2 > 15 ? 25 : 320, dt); }
    this.peak = this.n2 < 1 ? 0 : Math.max(this.peak, this.egt); this.toT = this.lit && this.n1 > 80 ? this.toT + dt : Math.max(0, this.toT - dt); this.oilP = lag(this.oilP, this.n2 > 3 ? clamp(this.n2 * .72 + (60 - this.oilT) * .12, 0, 90) : 0, 1.5, dt); this.oilT = lag(this.oilT, this.lit ? 62 + this.n1 * .42 : env.oatC, this.lit ? 170 : 1300, dt);
    const cold = env.icing && sw['engAi' + k] !== 'ON' && this.lit; this.ice = clamp(this.ice + (cold ? dt / 240 : -dt / 25), 0, 1); this.vib = [this.n1 / 125 + this.ice * 6, this.n2 / 140 + this.ice];
    const g = thrustOf(this.n1, env); this.thrust = !this.lit ? -env.iasKt * 7 : this.rev > .6 ? -g * .42 : this.rev > .1 ? 0 : g; if (this.lit && this.egt > 955 && this.toT > 1) ac.fault('egtOver' + k);
  }
}
