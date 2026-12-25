// Hồ sơ máy bay Hạc 220: mọi thứ mã chung cần biết về nó. Chỉ có logic, chạy được trong Node. Phần hình ở view.js.
import { Aircraft, defaultEnv } from './systems/aircraft.js'; import { A321 } from './flight/model.js'; import { Laws } from './flight/laws.js'; import { Fm } from './avionics/fm.js'; import { Afs } from './avionics/afs.js'; import { Efis } from './avionics/efis.js';
export const P = {
  id: 'a321', name: 'Hạc 220', geom: { nose: 15.55, base: 16.9, tail: 9.7, clear: -24, sit: 3.33, main: [1.35, 3.8] },
  make(s, ground) {
    s.ac = new Aircraft(); s.env = defaultEnv(); s.f = new A321(s.ac, ground); s.fmc = s.fm = new Fm(); s.af = s.afs = new Afs(); s.efis = new Efis(); s.laws = new Laws();
    // Khung dùng chung mỗi nhịp, thêm phần riêng của máy bay này
    Object.defineProperty(s, 'x', { get() { return { ac: s.ac, f: s.f, env: s.env, fmc: s.fm, fm: s.fm, afs: s.afs, laws: s.laws, efis: s.efis, radios: s.radios, magVar: s.f.x > 0 ? 0 : -1, baro: s.efis.alt(s.f), stickP: s.laws.stick.p, fac: s.afs.fac }; } });
  },
  controls(s, x, dt) { const ap = s.afs.step(x, dt, s.man); return s.laws.step(x, s.man, ap, dt); },
  start(ac, kg, fast) { ac.fuel.load(kg); if (fast) ac.adirs.forEach(a => a.alignTime = 60); }, q: { park: ac => ac.sw.parkBrk === 'ON' },
};
