// APU: cửa gió, nổ máy, sẵn sàng, chạy nguội 60 giây sau khi cho khí nén, cửa đóng khi dưới 7 %.
import { clamp, lag, toward } from '../../../systems/atmos.js';
export class Apu {
  constructor() { this.n = 0; this.egt = 28; this.flap = 0; this.starter = false; this.lit = false; this.avail = false; this.t95 = 0; this.req = false; this.coolT = 0; this.bleedT = 1e9; this.load = 0; this.fault = false; this.startT = 0; this.tested = false; }
  get ready() { return this.avail; }
  event(ac, id, pos) { if (id === 'apuStart' && pos === 'IN' && ac.sw.apuMaster === 'ON' && !this.lit && !this.fault && ac.elec.batBus) { this.req = true; if (!this.tested) ac.note('apuNoTest'); } if (id === 'apuTest' && pos === 'IN') this.tested = true; }
  step(ac, env, dt) {
    const { sw, elec, fuel } = ac, on = sw.apuMaster === 'ON', dc = elec.dcBat, fire = sw.apuFire === 'OUT' || ac.fire?.apu && env.onGround; this.bleedT = ac.air?.apuValve ? 0 : this.bleedT + dt;
    if (!on && this.was) { this.fault = false; this.coolT = this.avail && this.bleedT < 60 ? 60 - this.bleedT : 0; } this.was = on; if (!on) this.req = false; if (on) this.coolT = 0; /* bật lại lúc đang chạy nguội thì thôi chạy nguội */ if (this.coolT > 0) this.coolT -= dt; const hold = on || this.coolT > 0;
    // Mất DC BAT thì bộ điều khiển chết, APU dừng ngay
    if (this.lit && (!dc || fire || fuel.q.l < 5)) { this.lit = false; this.starter = false; this.coolT = 0; if (on) this.fault = true; } if (this.lit && !hold) this.lit = false;
    const open = hold && dc || this.n > 7; if (dc) this.flap = toward(this.flap, open ? 1 : 0, dt / (open ? 9 : 14)); else if (this.flap > .05 && this.n < 7) ac.fault('apuFlapOpen');
    if (this.req && this.flap > .98 && !this.lit) { if (elec.bat.some(b => b.on && b.v > 19) || elec.ac.some(Boolean)) { this.starter = true; this.startT += dt; } } else if (!this.req) this.starter = false;
    if (this.starter && this.n > 9 && !ac.fail.has('apuStart')) this.lit = true; if (this.starter && (this.n > 55 || this.startT > 60)) { this.starter = false; this.req = false; if (!this.lit) this.fault = true; this.startT = 0; } if (this.lit && this.n > 55) this.req = false;
    this.n = this.lit ? Math.min(100, this.n + (this.n < 55 ? 2.6 : 2.9) * dt) : this.starter ? Math.min(18, this.n + 1.8 * dt) : toward(this.n, 0, dt * (this.n > 40 ? 3.2 : 1.5)); this.t95 = this.n > 95 ? this.t95 + dt : 0; this.avail = this.lit && hold && this.coolT <= 0 && (this.n > 99.5 || this.t95 > 2); if (!on) this.avail = false;
    this.load = (ac.air?.apuFlow || 0) * .8 + (elec.feed?.includes('apu') ? .3 : 0); this.egt = lag(this.egt, this.lit ? this.n < 90 ? 640 : 340 + this.load * 170 : env.oatC, this.lit ? 6 : 150, dt); this.pct = clamp(this.load * 100, 0, 100);
  }
}
