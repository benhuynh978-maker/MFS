// Đi bộ trong máy bay: cơ trưởng rời ghế, vai tiếp viên, máy quay tự do. O rời ghế hoặc về ghế, U dùng vật đang nhìn, F6 tiếp viên, F7 máy quay.
const D = Math.PI / 180, cl = (v, a, b) => Math.max(a, Math.min(b, v)), EYE = { lai: 1.64, tv: 1.56 }, ghe = { x: 0, s: 3.32 };
const VAI = { lai: 'Bạn đã rời ghế lái. W A S D để đi, chuột để nhìn, U để dùng, O để về ghế.', tv: 'Vai tiếp viên. W A S D để đi, U để dùng, F1 về buồng lái.', tudo: 'Máy quay trong khoang. W A S D để bay, Q E xuống lên, F1 về buồng lái.' };
const CAO = { cua: .75, thoat: .75, ck: .75, wc: .75, rem: .8 }; // cửa và rèm cao: ngắm vào đâu trên cánh cũng được
export class Walk {
  constructor(app) { this.app = app; this.on = false; this.vai = 'lai'; this.p = { ...ghe, h: 1.2 }; this.eye = 1.28; this.bob = 0; this.hold = 0; }
  // Rời được ghế lái khi máy bay đang đậu, hoặc autopilot đang giữ và không có cảnh báo đỏ
  get cho() { const { sim } = this.app, f = sim.f; if (sim.env.onGround) return f.gs < .3 && !sim.push ? '' : 'Máy bay đang chạy, chưa rời ghế được.'; if (!sim.af.engaged) return 'Bật autopilot rồi mới rời ghế.'; return this.do ? 'Đang có cảnh báo đỏ, chưa rời ghế được.' : ''; }
  get do() { return !!this.app.sim.ac.warn.list?.some(x => x.lvl > 2); }
  vao(vai) {
    const { app } = this, { view } = app, k = app.khoang(); if (!k) return app.ui.note('Máy bay này chưa có khoang khách.'); if (vai === 'lai' && this.cho) return app.ui.note(this.cho); const was = this.on && this.vai; this.vai = vai; this.on = true; this.k = k;
    if (vai === 'lai') { Object.assign(this.p, ghe); Object.assign(view.wk, { yaw: 180, pitch: -4 }); } else if (!was || was === 'lai' && this.p.s < 3.9) { Object.assign(this.p, { x: .1, s: 5.1, h: 1.55 }); Object.assign(view.wk, { yaw: 180, pitch: -4 }); } else if (vai === 'tudo') this.p.h = this.eye;
    view.wk.fov = 66; this.eye = vai === 'tudo' ? this.p.h : EYE[vai]; view.set('walk'); app.ui.note(VAI[vai]); this.dat();
  }
  ra(ngay) { const { app } = this; if (!this.on) return; if (!ngay && this.vai === 'lai' && Math.hypot(this.p.x - ghe.x, this.p.s - ghe.s) > .9) return app.ui.note('Ghế lái ở phía trước. Giữ O để về ghế ngay.'); this.on = false; document.exitPointerLock?.(); app.ui.tat?.('dung'); if (ngay && this.vai === 'lai') app.ui.toi?.(); app.view.set('ck'); app.view.preset(1); }
  // Đổi sang góc nhìn khác (F1 tới F4, V) thì coi như đã rời vai
  roi() { if (this.on) { this.on = false; document.exitPointerLock?.(); this.app.ui.tat?.('dung'); } }
  dat() { const w = this.app.view.wk, S = this.k.space; w.x = this.p.x; w.z = this.p.s + S.Z0; w.y = S.san + (this.vai === 'tudo' ? this.p.h : (this.p.x < -1.75 && this.k.ong ? this.k.ong.san(this.p.x, this.p.s) : S.floorAt(this.p.s)) + this.eye) + Math.sin(this.bob * 2) * .011 * this.nh; }
  nh = 0;
  look() { const w = this.app.view.wk, a = w.yaw * D, p = w.pitch * D; return { x: Math.sin(a) * Math.cos(p), h: Math.sin(p), s: -Math.cos(a) * Math.cos(p) }; }
  // Vật đang nhìn: gần tâm màn hình nhất trong tầm tay
  ngam() { const E = { x: this.p.x, h: this.vai === 'tudo' ? this.p.h : this.eye, s: this.p.s }, d = this.look(); let best = null, bs = 1; for (const q of this.k.items) { const x = q.p[0] - E.x, s = q.p[2] - E.s, hh = CAO[q.kind] || 0, h = cl(d.h / Math.max(.05, Math.hypot(d.x, d.s)) * Math.hypot(x, s), q.p[1] - hh - E.h, q.p[1] + hh - E.h), t = x * d.x + h * d.h + s * d.s, L = Math.hypot(x, h, s); if (t < .05 || Math.hypot(x, s) > 2.0) continue; const e = Math.sqrt(Math.max(0, L * L - t * t)) / q.r + L * .10; if (e < bs) { bs = e; best = q; } } return best; }
  dung() { const q = this.vat; if (!q) return; const r = this.k.use(q, this.app); if (typeof r === 'string') this.app.ui.note(r); }
  update(dt) {
    const { app } = this, { view, input, ui } = app; if (this.on && view.mode !== 'walk') { if (!app.photoOn) this.roi(); return; } const o = input.k.has('KeyO'); this.hold = o ? this.hold + dt : 0; if (!this.on) return; if (this.hold > .7) { this.hold = -9; return this.ra(true); }
    const K = input.k, w = view.wk, a = w.yaw * D, ax = (p, q) => (p.some(c => K.has(c)) ? 1 : 0) - (q.some(c => K.has(c)) ? 1 : 0), fw = ax(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']), rt = ax(['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']), n = Math.hypot(fw, rt) || 1, run = K.has('ShiftLeft') || K.has('ShiftRight'), S = this.k.space, L = S.boxes(id => this.k.open(id)); L.ong = this.k.ong?.nhom && this.k.open('1L') > .9 ? this.k.ong : null; if (!L.ong && this.p.x < -1.75 && this.k.ong?.nhom) L.ong = this.k.ong;
    // hướng nhìn yaw 0 là về mũi (s giảm), yaw 90 là sang phải
    const vx = (Math.sin(a) * fw + Math.cos(a) * rt) / n, vs = (-Math.cos(a) * fw + Math.sin(a) * rt) / n, sp = this.vai === 'tudo' ? (run ? 3.2 : 1.3) : run ? 2.1 : 1.25; this.v ??= { x: 0, s: 0 }; const e = 1 - Math.exp(-dt * 11), go = fw || rt ? 1 : 0; this.v.x += (vx * sp * go - this.v.x) * e; this.v.s += (vs * sp * go - this.v.s) * e;
    if (this.vai === 'tudo') { const up = ax(['KeyE'], ['KeyQ']) * sp * .7, pf = Math.sin(w.pitch * D); S.fly(this.p, { x: this.v.x * dt, s: this.v.s * dt, h: (up + pf * fw * sp) * dt }, L); }
    else { const x0 = this.p.x, s0 = this.p.s; if (app.khach) S.crowd?.(this, app.khach, dt); S.step(this.p, this.v.x * dt, this.v.s * dt, L); const m = Math.hypot(this.p.x - x0, this.p.s - s0); this.nh += ((m > .002 ? 1 : 0) - this.nh) * Math.min(1, dt * 8); const b0 = Math.floor(this.bob / Math.PI); this.bob += m * 4.4; if (Math.floor(this.bob / Math.PI) !== b0 && m > .002) app.audio?.buoc?.(run); }
    this.dat(); this.vat = this.ngam(); const t = this.vat && this.k.label(this.vat, app); if (t) ui.dung?.(t); else ui.tat?.('dung');
    if (this.vai === 'lai' && !app.sim.env.onGround && (!app.sim.af.engaged || this.do)) { if (!this.nhac) { this.nhac = true; ui.note(this.do ? 'Có cảnh báo đỏ. Giữ O để về ghế lái.' : 'Autopilot đã nhả. Giữ O để về ghế lái ngay.', true); app.unwarp(); } } else this.nhac = false;
  }
}
