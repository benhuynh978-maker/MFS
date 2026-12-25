import { toward, lag, clamp } from '../../../systems/atmos.js';
export class Engine {
  constructor(i) { this.i = i; this.n1 = 0; this.n2 = 0; this.egt = 28; this.ff = 0; this.oilP = 0; this.oilT = 28; this.oilQ = 17; this.lit = false; this.startValve = 0; this.wetT = 0; this.peakEgt = 0; this.startT = 0; this.runT = 0; this.offT = 0; this.rev = 0; this.vib = 0; this.hot = false; this.log = []; this.n1Cmd = 0; this.damaged = false; this.sucT = 0; this.ice = 0; }
  get running() { return this.lit && this.n2 > 50; }
  step(ac, env, dt) {
    const k = this.i + 1, { sw, elec, fuel, air, hyd } = ac, st = sw['start' + k];
    // Van đề: điện battery bus giữ công tắc, khí nén mở van
    const held = st === 'GRD' && elec.batBus;
    if (st === 'GRD' && (!elec.batBus || this.n2 >= 56)) { ac.set('start' + k, 'OFF'); if (this.n2 >= 56) ac.note('starterCutout' + k); }
    this.startValve = toward(this.startValve, held && this.n2 < 56 && air.duct[this.i] > 8 ? 1 : 0, dt / 0.8);
    const duct = air.duct[this.i];
    const motor = this.startValve > 0.5 ? clamp((duct - 8) * 1.25, 0, 27.5) : 0;
    if (this.startValve > 0.5) { this.startT += dt; if (this.startT > 120 && !this.lit) ac.fault('starterLimit' + k); } else if (this.n2 < 5) this.startT = 0;
    // Đánh lửa: trái từ transfer bus, phải từ AC standby
    const sel = sw.ignSel, L = elec.bus[this.i], R = elec.acStby, cont = st === 'GRD' || st === 'CONT';
    const ign = sw['startLever' + k] === 'IDLE' && ((cont && ((sel !== 'R' && L) || (sel !== 'L' && R))) || (st === 'FLT' && (L || R)) || (this.lit && this.n2 < 57 && !env.onGround && (L || R)));
    this.ign = ign;
    const src = fuel.src[this.i];
    this.sucT = fuel.suction[this.i] && env.altFt > 30000 && this.lit ? this.sucT + dt : 0;
    const flow = fuel.valve[this.i] > 0.8 && !!src && this.sucT < 25;
    if (!flow && this.lit) { this.lit = false; ac.note('flameout' + k); }
    if (flow && !this.lit) {
      this.ff = lag(this.ff, this.n2 > 8 ? 180 : 0, 0.6, dt);
      if (ign && this.n2 > 9 && (this.wetT += dt) > 2.5) { this.lit = true; this.litN2 = this.n2; if (this.n2 < 22 && env.onGround) ac.fault('earlyFuel' + k); this.wetT = 0; }
      else if (!ign && this.n2 > 9 && (this.noIgnT = (this.noIgnT || 0) + dt) > 15) ac.fault('wetStart' + k);
    } else this.wetT = this.noIgnT = 0;
    // Lệnh N1
    const appIdle = !env.onGround && (ac.surf.flap >= 15 || sw.engAI1 === 'ON' || sw.engAI2 === 'ON');
    const idle = env.onGround ? 20.5 : appIdle ? 32 : 26 + env.altFt / 4000;
    const max = clamp(94 + env.altFt / 5200 - Math.max(0, env.oatC - 30) * 0.18, 90, 102) + (sw['eec' + k] === 'ALTN' ? 2 : 0);
    this.idle = idle; this.maxN1 = max;
    const rv = sw['reverse' + k], hydOk = (this.i ? hyd.p.b : hyd.p.a) > 1200 || hyd.p.s > 1200;
    const revOk = (env.onGround || env.raFt < 10) && sw['throttle' + k] < 0.02;
    if (hydOk) this.rev = toward(this.rev, rv > 0.05 && revOk ? 1 : 0, dt / ((this.i ? hyd.p.b : hyd.p.a) > 1200 ? 1.6 : 4));
    const lever = this.rev > 0.6 && rv > 0.05 ? rv * 0.72 : rv > 0.05 ? 0 : sw['throttle' + k];
    this.n1Cmd = idle + (max - idle) * Math.pow(lever, 0.8);
    const wmN2 = env.onGround ? 0 : clamp(env.iasKt / 18, 0, 22), wmN1 = env.onGround ? 0 : env.iasKt / 9;
    if (this.lit) {
      if (this.n2 < 58) { // đang tăng tốc sau khi mồi
        const assist = motor > 15 ? 1 : 0.25, rate = this.n2 < 40 ? 0.9 * assist + 0.35 : 2.2 * (0.45 + assist * 0.55);
        this.n2 = Math.min(59, this.n2 + rate * dt * (this.n2 < 18 ? 0.3 : 1));
        this.n1 = lag(this.n1, clamp((this.n2 - 20) * 0.53, 1, 21), 1.5, dt);
        const hot = clamp((24 - this.litN2) * 45, 0, 500);
        this.egt = lag(this.egt, 540 + hot * (this.n2 < 45 ? 1 : 0.3) - (this.n2 > 48 ? 90 : 0), 5, dt);
        this.ff = lag(this.ff, 240, 1.5, dt);
      } else {
        const ice = this.ice * 6, tgt = this.n1Cmd - ice, frac = clamp((this.n1 - 18) / 82, 0, 1);
        this.n1 = toward(this.n1, tgt, dt * (tgt > this.n1 ? 2.2 + 20 * frac : 5 + 14 * frac));
        this.n2 = lag(this.n2, 59 + (this.n1 - 20) * 0.5, 0.8, dt);
        const th = clamp((this.n1 - 20) / 78, 0, 1.1), rho = Math.pow(1 - 6.8756e-6 * env.altFt, 4.2559);
        this.egt = lag(this.egt, 430 + 420 * Math.pow(th, 1.4) + (env.oatC - 15) * 1.6 + (this.damaged ? 40 : 0), 3, dt);
        this.ff = lag(this.ff, 300 * (0.5 + 0.5 * rho) + Math.max(0, this.thrust > 0 ? this.thrust : this.rev > 0.6 ? -this.thrust / 0.42 : 0) * 0.4536 * (0.355 + 0.42 * env.mach), 0.8, dt); this.runT += dt;
      }
    } else {
      this.n2 = motor > this.n2 ? lag(this.n2, motor, 9, dt) : toward(this.n2, Math.max(motor, wmN2), dt * (this.n2 > 30 ? 4 : 1.1));
      this.n1 = motor > 12 ? lag(this.n1, clamp((this.n2 - 14) * 0.35, 0, 5), 3, dt) : toward(this.n1, wmN1, dt * (this.n1 > 15 ? 6 : 0.9));
      if (!flow) this.ff = lag(this.ff, 0, 0.4, dt);
      this.egt = lag(this.egt, env.oatC, this.n2 > 15 ? 25 : 320, dt); this.runT = 0;
    }
    if (this.startValve > 0.5 || this.n2 < 58) this.peakEgt = Math.max(this.peakEgt * (this.n2 < 1 ? 0 : 1), this.egt);
    if (this.lit && this.n2 < 58 && this.egt > 725) { this.hot = this.damaged = true; ac.fault('hotStart' + k); }
    this.offT = this.n2 < 1 ? this.offT + dt : 0;
    this.oilP = lag(this.oilP, this.n2 > 3 ? clamp(this.n2 * 0.75, 0, 60) : 0, 1.5, dt);
    this.oilT = lag(this.oilT, this.lit ? 70 + this.n1 * 0.35 : env.oatC, this.lit ? 160 : 1200, dt);
    const cold = env.icing && sw['engAI' + k] !== 'ON' && this.lit; this.ice = clamp(this.ice + (cold ? dt / 240 : -dt / 25), 0, 1);
    this.vib = Math.min(1, this.n1 / 15) * 0.3 + this.n1 / 200 + this.ice * 3 + (this.damaged ? 1.2 : 0);
    // Lực đẩy lbf
    const rho = Math.pow(1 - 6.8756e-6 * env.altFt, 4.2559), x = clamp((this.n1 - 15) / 82, 0, 1.15);
    const gross = 26300 * (0.03 + 0.97 * Math.pow(x, 1.9)) * Math.pow(rho, 0.75)   // idle khoảng 900 lbf
      * (1 - 0.72 * env.mach + 0.45 * env.mach ** 2);
    this.thrust = !this.lit ? -env.iasKt * 1.5 : this.rev > 0.6 ? -gross * 0.42 : gross;
  }
}
