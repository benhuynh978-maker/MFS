// Nhiên liệu kiểu A321: mỗi cánh một bình, bình giữa không có bơm điện, dầu được kéo sang cánh bằng bơm phản lực chạy nhờ áp bơm cánh.
import { clamp, toward } from '../../../systems/atmos.js';
export const WING = 6221, CTR = 6437;
const REOPEN = 250, LATE = 300; // chưa đối chiếu: mức vơi để mở lại van và thời gian trễ sau khi bình giữa cạn
export class Fuel {
  constructor() { this.q = { l: 2500, r: 2500, c: 0 }; this.valve = [0, 0]; this.want = [false, false]; this.dryT = [0, 0]; this.x = 0; this.run = { l1: false, l2: false, r1: false, r2: false }; this.src = [null, null]; this.gravT = [0, 0]; this.used = [0, 0]; this.lo = [false, false]; this.loT = [0, 0]; this.lp = [0, 0]; this.spill = 0; this.temp = 26; }
  get total() { return this.q.l + this.q.r + this.q.c; }
  // Nạp: đầy hai cánh trước, dư mới vào bình giữa
  load(kg) { const w = Math.min(kg / 2, WING); this.q = { l: w, r: w, c: clamp(kg - 2 * w, 0, CTR) }; }
  step(ac, env, dt) {
    const { sw, elec, engines: E, fail } = ac, q = this.q, g1 = elec.gen?.[0], P = { l1: elec.ac[0] || g1, l2: elec.ac[1], r1: elec.ac[0] || g1, r2: elec.ac[1] };
    for (const k in this.run) this.run[k] = sw[`${k[0]}Pump${k[1]}`] === 'ON' && P[k] && q[k[0]] > 15 && !fail.has(`${k[0]}Pump${k[1]}`);
    const side = [this.run.l1 || this.run.l2, this.run.r1 || this.run.r2]; this.press = side; if (elec.dcEss) this.x = toward(this.x, sw.xfeed === 'ON' ? 1 : 0, dt / 2); const X = this.x > .5;
    // Van chuyển từ bình giữa
    ['l', 'r'].forEach((k, i) => {
      const on = sw[i ? 'ctrXfrR' : 'ctrXfrL'] === 'ON', man = sw.fuelMode === 'MAN', room = WING - q[k]; this.dryT[i] = q.c < 5 ? this.dryT[i] + dt : 0;
      if (room > REOPEN && q.c > 5) this.want[i] = true; if (room < 5 || this.dryT[i] > LATE) this.want[i] = false; if (elec.dcEss || elec.dcBat) this.valve[i] = toward(this.valve[i], on && !fail.has(i ? 'ctrXfrR' : 'ctrXfrL') && (man || this.want[i]) ? 1 : 0, dt / 2);
      this.flow ||= [0, 0]; this.flow[i] = this.valve[i] > .5 && side[i] && q.c > 0 ? Math.min(1.15, q.c / dt) : 0; q.c -= this.flow[i] * dt; q[k] += this.flow[i] * dt; if (q[k] > WING) { const over = q[k] - WING; q[k] = WING; this.spill += over; if (this.spill > 20) ac.fault('fuelSpill'); }
    });
    // Đường cấp: bơm bên mình, bơm bên kia qua nối chéo, hoặc động cơ tự hút
    E.forEach((e, i) => {
      const k = 'lr'[i], o = 'rl'[i]; this.lp[i] = elec.dcEss || elec.dcBat ? toward(this.lp[i], sw['engMaster' + (i + 1)] === 'ON' && sw['engFire' + (i + 1)] === 'IN' ? 1 : 0, dt / 1.2) : this.lp[i];
      const s = side[i] ? k : X && side[1 - i] ? o : q[k] > 5 ? 'grav' : X && q[o] > 5 ? 'gravX' : null; this.gravT[i] = s?.startsWith('grav') && e.lit ? this.gravT[i] + dt * clamp((env.altFt - 15000) / 23000, 0, 1.3) : Math.max(0, this.gravT[i] - dt); this.src[i] = s && this.gravT[i] < 1380 && this.lp[i] > .5 ? s : null;
      const f = e.ff * dt / 3600; if (f > 0 && s) { const t = s === 'grav' ? k : s === 'gravX' ? o : s; q[t] = Math.max(0, q[t] - f); this.used[i] += f; }
    });
    if (ac.apu.n > 20) q.l = Math.max(0, q.l - (.022 + ac.apu.load * .014) * dt); ['l', 'r'].forEach((k, i) => { this.loT[i] = q[k] < 750 ? this.loT[i] + dt : 0; this.lo[i] = this.loT[i] > 30; });
    this.temp += ((env.onGround ? env.oatC : env.oatC + 22) - this.temp) * dt / 3000; this.modeFault = sw.fuelMode === 'AUTO' && q.c > 250 && Math.min(q.l, q.r) < 5000 && !this.flow.some(Boolean) && E.some(e => e.lit) && side.some(Boolean) && (this.mfT = (this.mfT || 0) + dt) > 60; if (this.flow.some(Boolean)) this.mfT = 0;
  }
}
