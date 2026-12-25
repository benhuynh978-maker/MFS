import { FIX, AIRPORTS } from './navdata.js'; import { brg, wrap180, wrap360, NM, FT } from '../flight/geo.js'; import { clamp } from '../systems/atmos.js';
const D = Math.PI / 180;
export class Radios {
  constructor() { this.vhf = [{ act: 121.5, sby: 121.8 }, { act: 121.5, sby: 128.0 }]; this.nav = [{ act: 116.8, sby: 110.9 }, { act: 116.8, sby: 110.9 }]; this.crs = [250, 250]; this.xpdr = { code: 2000, mode: 'STBY', ident: 0 }; this.mic = 'VHF1'; }
  swap(kind, i) { const r = this[kind][i];[r.act, r.sby] = [r.sby, r.act]; }
  tune(kind, i, mhz) { this[kind][i].sby = Math.round(mhz * 1000) / 1000; }
  // Tín hiệu ILS hoặc VOR của máy thu i. Cần điện và nằm trong vùng phủ.
  recv(i, f, powered) {
    if (!powered) return null; const fr = this.nav[i].act, near = x => Math.abs(x - fr) < 0.003;
    for (const ap of Object.values(AIRPORTS)) for (const rw of Object.values(ap.runways)) if (rw.ils && near(rw.ils.freq)) {
      const b = rw.trueBrg * D, len = rw.length + 300, lx = rw.x + Math.sin(b) * len, ly = rw.y + Math.cos(b) * len, dx = f.x - lx, dy = f.y - ly, along = -(dx * Math.sin(b) + dy * Math.cos(b)), cross = dx * Math.cos(b) - dy * Math.sin(b), rng = Math.hypot(dx, dy);
      if (rng > 25 * NM + len || f.h < 0) return null; const loc = Math.atan2(cross, Math.max(1, along)) / D; if (along < 0 || Math.abs(loc) > 35) return { type: 'ILS', id: rw.ils.id, valid: false, dme: rng / NM };
      const width = Math.atan(105 / len) / D, th = rw.displaced ?? rw, el = rw.dispElev ?? rw.elev, gx = th.x + Math.sin(b) * 300, gy = th.y + Math.cos(b) * 300, gd = -((f.x - gx) * Math.sin(b) + (f.y - gy) * Math.cos(b)), gz = el + (rw.end.elev - rw.elev) * 300 / rw.length, ang = Math.atan2(f.h - gz - 1, Math.max(gd, 1)) / D;
      const gsOk = gd > 0 && gd < 10.5 * NM * 1.15 && ang > 1.35 && ang < 5.3 && loc > -8 && loc < 8;
      return { type: 'ILS', id: rw.ils.id, valid: true, locDeg: loc, locDots: clamp(-loc / width * 2, -2.5, 2.5), gs: gsOk, gsDeg: ang - 3, gsDots: gsOk ? clamp(-(ang - 3) / 0.35, -2.5, 2.5) : null, dme: Math.hypot(f.x - gx, f.y - gy) / NM, crs: rw.trueBrg, magCrs: rw.ils.crs, rwy: rw, gd };
    }
    for (const v of Object.values(FIX)) if (v?.vor && near(v.vor)) { const d = Math.hypot(v.x - f.x, v.y - f.y); if (d > 1.23 * NM * (Math.sqrt(Math.max(0, f.h / FT)) + 60)) return null; const rad = wrap360(brg(v, f)), cr = this.crs[i], dv = wrap180(rad - cr), to = Math.abs(dv) > 90; return { type: 'VOR', id: v.id, valid: true, radial: rad, to, dots: clamp((to ? wrap180(180 - dv) : dv) / -5, -2.5, 2.5), dme: Math.hypot(d, f.h) / NM, brg: brg(f, v) }; }
    return null;
  }
  tuned(freq, powered = true) { return powered && Math.abs(this.vhf[this.mic === 'VHF2' ? 1 : 0].act - freq) < 0.003; }
}
