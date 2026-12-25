// Ghép lõi hệ thống, vật lý bay và điện tử hàng không. Không phụ thuộc đồ hoạ.
import { Aircraft, defaultEnv } from '../aircraft/ng/systems/aircraft.js'; import { FlightModel, GEAR } from '../aircraft/ng/flight/model.js'; import { Fmc } from '../aircraft/ng/avionics/fmc.js'; import { AutoFlight } from '../aircraft/ng/avionics/autoflight.js'; import { Radios } from '../avionics/radios.js';
import { Efis } from '../aircraft/ng/avionics/efis.js'; import { Cdu } from '../aircraft/ng/avionics/cdu.js'; import { AIRPORTS } from '../avionics/navdata.js'; import { toXY, toLL, dms, FT, KT } from './geo.js'; import { clamp } from '../systems/atmos.js';
export const HZ = 60;
const D = Math.PI / 180;
// Mặt sân bay: mặt phẳng theo độ dốc đường băng, trộn vào địa hình ở rìa
export function airfield(ap) { const r = Object.values(ap.runways)[ap.id === 'VVDL' ? 0 : 2], s = Math.sin(r.trueBrg * D), c = Math.cos(r.trueBrg * D), m = r.length / 2, R = Math.hypot(m + 1120, 2000); return { r, cx: r.x + s * m, cy: r.y + c * m, R2: R * R, h(x, y) { const u = (x - r.x) * s + (y - r.y) * c, t = clamp(u / r.length, -0.35, 1.35); return r.elev + (r.end.elev - r.elev) * t; }, w(x, y) { const u = (x - r.x) * s + (y - r.y) * c, v = (x - r.x) * c - (y - r.y) * s, du = Math.max(0, -u - 420, u - r.length - 420), dv = Math.max(0, Math.abs(v) - (ap.id === 'VVDL' ? 420 : 1300)); return clamp(1 - Math.hypot(du, dv) / 700, 0, 1); } }; }
const FIELDS = Object.values(AIRPORTS).map(airfield);
export function makeGround(terrain) { return (x, y) => { let base = null; for (const f of FIELDS) { if ((x - f.cx) ** 2 + (y - f.cy) ** 2 > f.R2) continue; const w = f.w(x, y); if (w >= 1) return f.h(x, y); if (w > 0) { base ??= terrain(x, y); return base + (f.h(x, y) - base) * w * w * (3 - 2 * w); } } return terrain(x, y); }; }
export const STANDS = { VVTS: { 18: ['104855.93', '1063941.00'], 19: ['104852.67', '1063940.77'], 20: ['104850.18', '1063941.03'], 21: ['104847.70', '1063940.80'], 17: ['104858.94', '1063941.27'], 30: ['104853.27', '1063933.66'], 31: ['104850.73', '1063933.44'], 12: ['104904.46', '1063952.50'] }, VVDL: { 2: ['114459.09', '1082204.29'], 3: ['114459.18', '1082206.14'], 4: ['114459.29', '1082207.62'], 5: ['114459.39', '1082209.37'], 6: ['114459.47', '1082210.85'], 7: ['114459.57', '1082212.85'] } };
export const standXY = (a, n) => { if (FIXED[a + n]) return FIXED[a + n]; const s = STANDS[a][n]; return toXY(dms(s[0]), dms(s[1])); };
// Vị trí máy bay khi bánh mũi đứng đúng vạch dừng: gốc mô hình ở sau bánh mũi 14,2 m
export const HDG = { VVTS: n => n >= 17 && n <= 22 ? 94.4 : n >= 29 && n <= 32 ? 275 : 160, VVDL: () => 176.7 };
// Bến trong cảnh dựng theo OSM (vạch sơn, ống lồng). Bến 17, 18 lệch AIP khoảng 35 m, nên máy bay đỗ theo cảnh.
const FIXED = {}; export const alignStands = apt => { for (const a in STANDS) for (const n in STANDS[a]) { const s = apt[a]?.stands.find(q => q.ref === n); if (s) FIXED[a + n] = { x: s.p[0] + apt[a].o[0], y: s.p[1] + apt[a].o[1] }; } return apt; };
export const gate = (a, n) => { const p = standXY(a, n), hdg = HDG[a](+n), h = hdg * D; return { x: p.x - Math.sin(h) * 14.2, y: p.y - Math.cos(h) * 14.2, hdg }; };
export class Sim {
  constructor(o = {}) {
    this.ac = new Aircraft(); this.env = defaultEnv(); this.f = new FlightModel(this.ac, makeGround(o.terrain || (() => 0))); this.fmc = new Fmc(); this.af = new AutoFlight(); this.radios = new Radios(); this.efis = new Efis(); this.cdu = new Cdu(this);
    this.man = { pitch: 0, roll: 0, yaw: 0, tiller: 0 }; this.time = 0; this.acc = 0; this.wx = { windDir: 250, windKt: 6, gustKt: 0, turb: 0.12, oat: 27, qnh: 1010, clouds: [], rainMm: 0, vis: 10000, ...o.wx }; this.applyWx();
  }
  applyWx() { const w = this.wx, f = this.f; f.isaDev = w.oat - 15; f.qnh = w.qnh; f.friction = w.rainMm > 4 ? 0.36 : w.rainMm > 0.2 ? 0.45 : 0.75; }
  get x() { return { ac: this.ac, f: this.f, env: this.env, fmc: this.fmc, radios: this.radios, magVar: this.f.x > 0 ? 0 : -1 }; }
  mcp(b) { return this.af.press(b, this.x); }
  weather() { const w = this.wx, f = this.f, k = clamp(f.h / 3000, 0, 1), t = this.time, g = w.gustKt ? Math.max(0, Math.sin(t * 0.21) * Math.sin(t * 0.067 + 1)) * (w.gustKt - w.windKt) : 0, spd = (w.windKt + g) * (1 - k) + (w.upperKt ?? w.windKt * 1.8 + 6) * k, dir = (w.windDir + ((w.upperDir ?? w.windDir) - w.windDir) * k) * D; f.wind = [-Math.cos(dir) * spd * KT, -Math.sin(dir) * spd * KT, 0]; const cloud = this.inCloud(); f.turb = clamp((w.turb || 0) * (1 - k * 0.6) * (0.3 + spd / 14) + cloud * 0.25, 0, 1.4); if (this.env.onGround && f.gs < 15) f.turb *= 0.15; this.env.icing = cloud > 0.4 && this.env.oatC < 8 && this.env.oatC > -30; this.env.humid = w.rainMm > 0 || cloud > 0.3; }
  inCloud() { const h = this.f.h; let c = 0; for (const l of this.wx.clouds) if (h > l.base && h < l.top) c = Math.max(c, l.cover); return c; }
  tick(dt = 1 / HZ) {
    this.weather(); const x = this.x, o = this.af.step(x, dt, this.man), m = this.man, ap = this.af.engaged, c = { pitch: clamp(o.pitch + (ap ? 0 : m.pitch), -1, 1), roll: clamp(o.roll + (ap ? 0 : m.roll), -1, 1), yaw: m.yaw, tiller: m.tiller };
    this.ctl = c; this.f.step(c, this.env, dt); this.ac.step(this.env, dt); this.efis.step(x, dt); this.time += dt; if (this.push) this.pushStep(dt);
  }
  advance(sec) { this.acc += Math.min(sec, 0.25); let n = 0; while (this.acc >= 1 / HZ) { this.tick(); this.acc -= 1 / HZ; n++; } return n; }
  // Đẩy lùi theo cung: steer dương thì đuôi quay sang phải
  startPush(dist, steer) { if (this.ac.sw.parkBrake === 'ON') return false; this.push = { left: dist, steer, s: 0, total: dist }; this.f.towing = { v: 0, steer: 0 }; return true; }
  pushStep(dt) { const p = this.push, t = this.f.towing; if (this.ac.sw.parkBrake === 'ON') { t.v = 0; if (p.left < 0.5) { this.push = null; this.f.towing = null; } return; } const v = this.f.gs; p.left -= v * dt; const tgt = p.left > 0.3 ? -Math.min(1.5, 0.25 + p.left * 0.12) : 0; t.v += clamp(tgt - t.v, -0.25 * dt, 0.4 * dt); const done = p.total - p.left; t.steer = typeof p.steer === 'function' ? p.steer(done, p.total) : p.steer; if (p.left <= 0.3 && v < 0.05) p.done = true; }
  lla() { return { ...toLL(this.f.x, this.f.y), alt: this.f.h / FT }; }
}
