// Trạng thái màn hình: bảng EFIS, bảng giữa, đồng hồ, cảnh báo gần đất và các câu đọc độ cao.
import { clamp } from '../../../systems/atmos.js'; import { AIRPORTS } from '../../../avionics/navdata.js'; import { dist, FT } from '../../../flight/geo.js';
export const RANGES = [5, 10, 20, 40, 80, 160, 320], MODES = ['APP', 'VOR', 'MAP', 'PLN'];
export class Efis {
  constructor() { Object.assign(this, { mins: 200, minsType: 'BARO', minsSet: false, baro: 1013, unit: 'HPA', std: false, stbyBaro: 1013, mode: 'MAP', range: 20, ctr: false, fpv: false, mtrs: false, wxr: false, sta: false, wpt: false, arpt: true, data: false, pos: false, terr: false, tfc: true, mfd: 'ENG', n1Set: 'AUTO', spdRef: 'AUTO', ffUsed: [0, 0], ffMode: 'RATE', gpwsFlap: false, gpwsGear: false, gpwsTerr: false, bgInh: false, chr: null, chrRun: false, et: 0, etRun: false, isApp: false, door: 'AUTO' }); this.said = new Set(); this.say = []; this.gpws = null; this.maxRa = 0; this.lastRa = 9999; this.test = 0; }
  press(id) {
    switch (id) {
      case 'efisStd': this.std = !this.std; break; case 'efisCtr': this.ctr = !this.ctr; break; case 'efisFpv': this.fpv = !this.fpv; break; case 'efisMtrs': this.mtrs = !this.mtrs; break; case 'efisTfc': this.tfc = !this.tfc; break;
      case 'efisWxr': this.wxr = !this.wxr; if (this.wxr) this.terr = false; break; case 'efisTerr': this.terr = !this.terr; if (this.terr) this.wxr = false; break; case 'efisSta': this.sta = !this.sta; break; case 'efisWpt': this.wpt = !this.wpt; break; case 'efisArpt': this.arpt = !this.arpt; break; case 'efisData': this.data = !this.data; break; case 'efisPos': this.pos = !this.pos; break;
      case 'mfdEng': this.mfd = this.mfd === 'ENG' ? 'OFF' : 'ENG'; break; case 'mfdSys': this.mfd = this.mfd === 'SYS' ? 'OFF' : 'SYS'; break; case 'gpwsTest': this.test = 6; this.say.push('test'); break; case 'belowGs': this.bgInh = true; break; case 'minsRst': this.minsSet = !this.minsSet; break;
      case 'clockChr': if (this.chr === null) { this.chr = 0; this.chrRun = true; } else if (this.chrRun) this.chrRun = false; else this.chr = null; break; case 'clockEt': this.etRun = !this.etRun; if (this.etRun) this.et = 0; break; default: return false;
    } return true;
  }
  // Độ cao khí áp hiển thị (ft) theo núm khí áp
  alt(f, stby) { const q = stby ? this.stbyBaro : this.std ? 1013.25 : this.baro; return f.h / FT + (q - f.qnh) * 27.3; }
  step(x, dt) {
    const { ac, f, env, radios } = x, s = ac.surf; if (this.chrRun) this.chr += dt; if (this.etRun && ac.elec.batBus) this.et += dt; if (this.test > 0) this.test -= dt; ac.engines.forEach((e, i) => this.ffUsed[i] += (e.ff || 0) * dt / 3600); if (env.onGround) { this.said.clear(); this.bgInh = false; this.maxRa = 0; this.gpws = null; this.lastRa = 0; return; }
    const ra = env.raFt, vs = env.vsFpm, once = (k, o = k) => { if (!this.said.has(k)) { this.said.add(k); this.say.push(o); } }, down = this.lastRa > ra; if (ra > 1200) this.said.clear(); this.maxRa = Math.max(this.maxRa, ra); const pw = ac.elec.dc[0]; if (!pw) { this.gpws = null; this.lastRa = ra; return; }
    const alt = this.alt(f); if (vs < -100 && down) { for (const h of [2500, 1000, 500, 100, 50, 40, 30, 20, 10]) if (this.lastRa > h && ra <= h) once('' + h); const m = this.minsType === 'RADIO' ? ra : alt; if (this.minsSet !== false || true) { if (m < this.mins + 100 && m > this.mins && this.mins > 0 && ra < 2000) once('approaching'); if (m <= this.mins && m > this.mins - 80 && ra < 2000) once('minimums'); } }
    // Cảnh báo gần đất
    let g = null; const near = Math.min(...Object.values(AIRPORTS).map(a => { const r = Object.values(a.runways)[0]; return dist(f, { x: (r.x + r.end.x) / 2, y: (r.y + r.end.y) / 2 }); })); const r0 = radios.recv(0, f, ac.powered?.radio);
    if (ra > 30 && ra < 2450) { const lim = 1500 + ra * 1.35; if (-vs > lim) g = -vs > lim * 1.28 ? 'pullup' : 'sinkrate'; else if (!this.gpwsTerr && near > 11000 && ra < 700 && !s.gearDown) g = 'terrain'; else if (ra < 500 && !s.gearDown && !this.gpwsGear && f.ias < 195 && this.maxRa > 800 && vs < 0) g = 'gear'; else if (ra < 170 && s.flap < 29 && !this.gpwsFlap && vs < 0 && s.gearDown && this.maxRa > 800) g = 'flaps'; else if (this.maxRa < 1500 && this.maxRa > 60 && this.maxRa - ra > 60 + this.maxRa * 0.08 && vs < -300 && !s.gearDown) g = 'dontsink'; else if (r0?.gs && r0.gsDots > 1.3 && ra < 1000 && s.gearDown && !this.bgInh) g = 'glideslope'; }
    if (Math.abs(f.roll) > 36) g ??= 'bank'; this.gpws = g; this.gT = (this.gT || 0) - dt; if (g && this.gT <= 0) { this.say.push(g); this.gT = g === 'pullup' ? 1.6 : 2.6; } this.lastRa = ra;
  }
}
