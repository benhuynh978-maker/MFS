// Ba hệ thuỷ lực: xanh lá (bơm động cơ 1), xanh dương (bơm điện, tua bin gió), vàng (bơm động cơ 2, bơm điện). PTU chuyển công suất giữa xanh lá và vàng.
import { clamp, lag } from '../../../systems/atmos.js';
export const LOW = 1450;
export class Hydraulics {
  constructor() { this.g = this.b = this.y = 0; this.acc = 2800; this.ptu = false; this.ptuT = 0; this.ptuV = false; /* van đang mở */ this.ptuB = 0; /* số nhịp từ lúc PTU vào việc */ this.pd = 0; this.pt = 0; this.pr = 1; this.cT = 99; this.q = { g: 13.5, b: 6.4, y: 12.2 }; this.bRun = this.yRun = false; this.use = { g: 0, b: 0, y: 0 }; }
  ok(k) { return this[k] > LOW; }
  step(ac, env, dt) {
    const { sw, elec, engines: E, fail } = ac, eng = i => sw['engPump' + (i + 1)] === 'ON' && sw['engFire' + (i + 1)] === 'IN' && !fail.has('engPump' + (i + 1)) ? 3000 * clamp((E[i].n2 - 12) / 20, 0, 1) : 0; /* bơm quay chậm chưa đủ lưu lượng bù rò và người dùng, tới quanh 30 % N2 mới tự gánh nổi */
    const run = E.some(e => e.lit && e.n2 > 50); this.bRun = sw.bluePump === 'AUTO' && elec.ac[0] && (run || !env.onGround) && !fail.has('bluePump'); this.yRun = (sw.yellowPump === 'ON' || ac.cargoMove) && (elec.ac[1] || elec.extAvail(env)) && !fail.has('yellowPump');
    const lv = k => this.q[k] > 1 && !fail.has('hyd' + k.toUpperCase()); let g = lv('g') ? eng(0) : 0, y = lv('y') ? Math.max(eng(1), this.yRun ? 2950 : 0) : 0; const b = lv('b') ? Math.max(this.bRun ? 3000 : 0, elec.rat > .9 ? 2500 : 0) : 0;
    // PTU khoá lúc nổ máy thứ nhất và khi cửa hàng chạy, thêm 40 giây sau đó
    this.cT = ac.cargoMove ? 0 : this.cT + dt; const m1 = sw.engMaster1 === 'ON', m2 = sw.engMaster2 === 'ON'; this.ptuInh = env.onGround && m1 !== m2 && (sw.parkBrk === 'ON' || ac.nwPin) || this.cT < 40; const able = sw.ptu === 'AUTO' && elec.dcEss && !this.ptuInh && !fail.has('ptu') && lv('g') && lv('y');
    const d = Math.abs(this.g - this.y); this.ptu = able && Math.max(g, y) > 2000 && (d > 500 || this.ptu && Math.min(g, y) < 2500); this.pulse(Math.min(g, y), Math.max(g, y) < 2960, this.use[g < y ? 'g' : 'y'], d, dt); if (this.ptu) { this.ptuT += dt; if (g < y) g = Math.max(g, 2750); else y = Math.max(y, 2750); }
    // Dùng nhiều thì áp tụt: thu thả càng, cánh tà, phanh
    const tau = (t, p) => t > p ? 1.6 : 9; for (const [k, t] of [['g', g], ['b', b], ['y', y]]) { this[k] = Math.max(0, lag(this[k], t * (1 - .12 * this.use[k]), tau(t, this[k]), dt)); this.use[k] = 0; }
    this.acc = this.y > this.acc ? lag(this.acc, this.y, 3, dt) : Math.max(0, this.acc - .012 * dt); this.lo = { g: this.g < LOW, b: this.b < LOW, y: this.y < LOW };
  }  // Nhịp "sủa": van mở khi hai bên lệch 500 psi, mô tơ bơm vọt lên, bù gần xong thì van đóng, chỗ rò và người dùng kéo áp tụt lại, van mở tiếp.
  // Lúc đầu hệ yếu còn trống thì chạy một hơi liền; bơm chính lên dần thì nhịp thưa ra rồi dứt. Nhịp chuẩn 0,41 giây đo từ bản thu PTU thật lúc nổ máy.
  // own: áp bơm chính của hệ yếu tự làm được; elec: hệ mạnh chỉ có bơm điện, lưu lượng nhỏ nên bù chậm (nhịp của ca này chưa đối chiếu)
  pulse(own, elec, use, gap, dt) {
    if (!this.ptu) { this.ptuV = false; this.ptuB = this.pt = 0; this.pd = 500; return; }
    const leak = 1900 * clamp(1.25 - own / 2500, .22, 1) + 1500 * use, flow = elec ? 2850 : 3800; for (let t = Math.min(dt, 1); t > 1e-6; t -= .01) {
      const h = Math.min(.01, t); this.pt += h; if (!this.ptuV) { this.pd += leak * h * this.pr; if (this.pd >= 500) { this.ptuV = true; this.ptuB++; this.pt = 0; this.pr = .92 + .16 * ((this.ptuB * .618) % 1); } }
      else { this.pd = gap > 620 ? 500 : this.pd - Math.max(300, flow - leak) * h * this.pr; if (this.pd <= 120) { this.ptuV = false; this.pt = 0; } }
    }
  }
}
