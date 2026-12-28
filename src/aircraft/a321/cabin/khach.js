// Ghép khách vào ca bay: chạy mô phỏng lên xuống theo giờ của ca, mở đóng nắp hộc, tiếng, lời báo, và đưa sang phần vẽ người.
import { Crowd, DT } from './crowd.js'; import { People } from './people.js'; import { NET } from './plan.js';
const JUMP = [['tv1', -.72, 5.61, -1], ['tv6', -1.20, 36, 1], ['tv5', -.70, 36, 1]]; // ghế gập của ba tiếp viên
const KC = 60; // tối đa bao nhiêu nhịp mô phỏng mỗi khung hình
export class Khach {
  constructor(app) { this.app = app; this.pha = ''; this.c = null; this.k = 1; this.acc = 0; this.mo = new Map(); this.tv = []; this.nguoi = null; this.g = null; this.den = 0; this.tai = null; this.cho = 0; }
  // Nạp hình người một lần, chạy nền
  nap() { if (this.nap_) return; this.nap_ = true; this.nguoi = new People(); this.nguoi.load().then(n => { this.app.plane.group.add(n.group); n.group.visible = false; this.app.gfx.nap(n.group); }).catch(e => { console.warn('Không nạp được hình người', e); this.hong = true; }); }
  get dem() { return this.c?.count(); }
  // Bắt đầu lượt lên hoặc xuống. pax: số khách
  len(net, pax = 172, seed = (Math.random() * 1e6) | 0) { this.net = net; this.c = new Crowd({ seed, net, pax, mode: 'board', on: (k, d) => this.ev(k, d) }); this.pha = 'len'; this.k = 1; this.moc(); this.tiepVien(); }
  xuong(net) { this.net = net; const c = this.c || Crowd.seated({ seed: 7, net, pax: 172 }); this.c = new Crowd({ seed: (c.o.seed | 0) + 1, net, mode: 'deboard', from: c, on: (k, d) => this.ev(k, d) }); this.pha = 'xuong'; this.k = 1; this.moc(); this.tiepVien(); }
  // Khách đã ngồi đủ (ca bắt đầu giữa chừng, hoặc bấm bỏ qua)
  ngoi(net = NET('VVTS'), pax = 172) { if (this.pha === 'len' && this.c) this.c.skip(); else this.c = Crowd.seated({ seed: 7, net, pax }); this.pha = 'ngoi'; this.moc(); this.tiepVien(); }
  // Phím phẩy: đổi nhịp tua của khách. Phím chấm: bỏ qua lượt đang chạy
  tua() { if (!this.dang) return; this.k = { 1: 2, 2: 4, 4: 8 }[this.k] || 1; }
  boQua() { if (!this.dang) return; this.app.ui.toi?.(); this.c.skip(); this.moc(); this.xongLuot(); }
  get dang() { return !!this.c && !this.c.done && (this.pha === 'len' || this.pha === 'xuong'); }
  xongLuot() { if (this.pha === 'len') { this.pha = 'ngoi'; this.k = 1; this.xong?.('len'); this.tiepVien(); this.bang(); } else if (this.pha === 'xuong') { this.pha = 'trong'; this.k = 1; this.xong?.('xuong'); this.tiepVien(); this.bang(); this.app.ui.note('Khách đã xuống hết. Khoang trống.'); } }
  moc() { for (const p of this.c.P) { p.x0 = p.x; p.s0 = p.s; p.h0 = p.h; } }
  // Tổ tiếp viên: cửa trước, giữa bếp sau, và nhân viên soát vé
  tiepVien() {
    const mk = (vai, x, s, h, look, o) => ({ vai, x, s, h, st: 'dung', act: 'stand', look, tall: 1.64, ngoi: 0, g0: [x, s, h], ...o }), n = this.net, L = this.tv.length ? this.tv.slice(0, 3) : [mk('tvnu', .95, 5.07, -Math.PI / 2, 11), mk('tvnu', -.98, 36.52, Math.PI * .75, 23), mk('tvnam', .98, 36.50, -Math.PI * .75, 37)];
    if (n && (this.pha === 'len' || this.pha === 'xuong')) { const a = n.W(2.1, 1.80), b = n.W(2.1, 0), c = n.W(1.08, 3.3), d = n.W(3, 3.3); L.push(mk('tvnu', a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1]), 51, { cong: 1 }), mk('tvnam', c[0], c[1], Math.atan2(d[0] - c[0], d[1] - c[1]), 67, { cong: 1 })); } this.tv = L;
  }
  // Tổ tiếp viên ngồi ghế gập từ lúc đẩy lùi tới khi qua 10.000 ft, và từ lúc xuống dưới 10.000 ft tới khi vào bến
  get ngoiTv() { const { g } = this, F = g?.flag; if (!F?.closed) return false; const { env } = g.sim; return !!(F.pushed || g.sim.push) && !F.onStand && !(!env.onGround && env.altFt > 1e4); }
  diTv(dt) {
    const cab = this.app.cabin, on = this.ngoiTv; if (this.c?.crew) return; this.tv.slice(0, 3).forEach((t, i) => {
      const [id, x, s, k] = JUMP[i], q = cab?.byId?.[id], den = [x, s + k * .235], [tx, ts] = on ? den : t.g0, d = Math.hypot(tx - t.x, ts - t.s); t.x0 = t.s0 = undefined; t.act = 'stand'; if (!on && t.ngoi) { t.ngoi = 0; t.tre = 1.3; } if (t.tre > 0 && (t.tre -= dt) > 0) return; if (!on && q?.to && t.tre !== undefined) { q.to = 0; t.tre = undefined; }
      if (d > .012) { const b = Math.min(d, .95 * dt * Math.min(1, .25 + d * 2)); t.x += (tx - t.x) / d * b; t.s += (ts - t.s) / d * b; t.h = d > .25 ? Math.atan2(tx - t.x, ts - t.s) : on ? (k > 0 ? 0 : Math.PI) : t.g0[2]; if (on && q && d < .6) q.to = 1; } else { t.x = tx; t.s = ts; t.h = on ? (k > 0 ? 0 : Math.PI) : t.g0[2]; if (on && !t.ngoi) { if (q) q.to = 1; t.ngoi = 1; } }
    });
  }
  ev(k, d) {
    const { app } = this, A = app.audio, w = this.k > 2 || app.warpK > 2, xa = p => this.tai ? Math.hypot(p.x - this.tai.x, p.s - this.tai.s) : 99, t = this.c.t; if (k === 'call') { this.nhom = d; const X = this.phongX(); if (X > -6) A?.goi?.('p_g' + d, X > 0 ? 1 : .35); return this.bang(); }
    if (k === 'scan') return this.tai && A?.khoang?.('quet', 1, { p: this.vt(d) }); if (w || !this.tai) return;
    if (k === 'greet') { const c = this.tv[0]; if (c && !this.c.crew) { c.chao = 1.3; if (t - (this.tC ?? -9) > 5.5) { this.tC = t; A?.noi?.('h_chao' + (1 + (Math.random() * 4 | 0)), xa(c)); } } } else if (k === 'tag') A?.noi?.('h_gui', xa(d)); else if (k === 'swap') { if (t - (this.tS ?? -9) > 4) { this.tS = t; A?.noi?.('h_nhuong', xa(d), .82 + .3 * Math.random()); } }
  }
  // Tai nghe đang ở đâu trong phòng chờ: X mét từ mặt tiền vào, âm là còn ngoài ống
  phongX() { const o = this.app.cabin?.ong; if (!this.tai || !o || this.tai.x > -2) return -99; return o.XY(this.tai.x, this.tai.s)[0]; }
  // Bảng ở cửa theo tình hình thật
  bang() { const o = this.app.cabin?.ong, g = this.app.g; if (!o?.nhom || !g) return; const h = g.plan.hour + .6, gio = `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.floor(h % 1 * 12) * 5).padStart(2, '0')}`, den = o.B?.s?.ref === '3', phut = Math.floor(h * 12) * 5 % 1440; const N = ['Hạng thương gia', 'Hàng 26 đến 36', 'Hàng 14 đến 25', 'Hàng 10 đến 12'][this.nhom]; o.viet(den ? { phut, chuyen: 'SL 361', den: 'Từ TP.HCM', gio, cho: this.pha === 'xuong' ? 'Khách đang xuống' : this.pha === 'trong' ? 'Đã xuống hết' : 'Đã đến', phu: 'Sao La Airways', tt: 'Đã đến' } : { phut, chuyen: 'SL 361', den: 'Đà Lạt', gio, cho: this.pha === 'len' ? N ? 'Mời lên: ' + N : 'Chờ lên máy bay' : g.flag.closing ? 'Đã đóng cửa' : 'Lượt cuối', phu: this.pha === 'len' ? 'Chuẩn bị sẵn thẻ lên máy bay' : 'Cảm ơn quý khách', tt: this.pha === 'len' ? N ? 'Đang lên' : 'Chờ lên' : 'Đóng cửa' }); }
  vt(p) { return [p.x, 1.2, p.s]; }
  // Theo ca bay, gọi mỗi khung khi đang chơi. Khách lên từ đầu ca; xuống khi đã vào bến, ống áp, cửa mở, biển dây tắt
  ca(dt) {
    const { app } = this, g = app.g, cab = app.cabin, o = cab?.ong, F = g?.flag; if (!g || !F) return; const ac = app.sim.ac; if (cab?.xong) { if (!cab.ve) cab.tick(dt, app); cab.ve = false; } // đang ngồi buồng lái, khoang không được vẽ: cửa vẫn phải chạy, không thì khách kẹt
    if (this.g !== g) { this.g = g; this.c = null; this.pha = ''; this.k = 1; this.acc = 0; this.tv = []; this.den = this.cho = 0; this.nhom = undefined; this.baoLen = false; this.mo.clear(); }
    if (!this.pha) { const dien = ac.elec.bus[0] || ac.elec.bus[1]; /* khoang tối thì chưa đón khách */ if (dien) this.cho += dt; if (F.boarded || this.cho > 60) this.ngoi(undefined, Math.min(172, g.plan.pax)); else { if (!app.robot) g.boardTime = Infinity; if (dien && o?.nhom && o.B.k > .999) { this.len(o.N, Math.min(172, g.plan.pax), (g.plan.hour * 977 | 0) + g.plan.pax); this.bang(); } } }
    if (this.pha === 'len') { if (app.robot) { g.boardTime = undefined; if (F.boarded) { this.c.skip(); this.moc(); this.xongLuot(); } } if (!this.baoLen && this.c.t > 260 && this.k * app.warpK < 3) { this.baoLen = true; app.audio?.announce?.('p_len'); } }
    if (this.pha === 'ngoi' && !F.boarded) g.boardTime = 0;
    ac.slide = !!F.closed && !(F.onStand && F.bothOff && ac.engines.every(e => e.n1 < 5));
    const xong = F.landed && F.onStand && F.bothOff, ap = xong && !!o?.nhom && o.B.k > .999; if (xong && !ap) this.den += dt;
    g.conKhach = !app.robot && (this.pha === 'xuong' || this.pha === 'ngoi' && !!F.landed && !app.ops.hut && (ap || this.den < 240));
    if (this.pha === 'ngoi' && ap) { this.tM = (this.tM || 0) + dt; if (!ac.doors['1L'] && this.tM > 6) { ac.doors['1L'] = true; if (this.tai) app.audio?.khoang?.('cua', true, cab.byId['1L']); this.tM = -1e9; } if (cab.open('1L') > .95) { if (!ac.cab.belts) { this.xuong(o.N); this.bang(); app.audio?.announce?.('p_xuong'); } else if ((this.nd = (this.nd || 0) - dt) < 0) { this.nd = 45; app.ui.note('Cửa trước đã mở. Khách ngồi chờ tới khi SEAT BELTS về OFF.'); } } } else this.tM = 0;
    if (F.closing && !this.dongB) { this.dongB = true; this.bang(); } else if (!F.closing) this.dongB = false;
    if (this.c) { this.buoc(dt); if (!this.nap_ && typeof document !== 'undefined' && (this.nt = (this.nt || 0) + 1) > 200) this.nap(); } // nạp hình người sớm, lúc bước ra khoang là có khách ngay
  }
  // Bước mô phỏng. dt: giây của ca bay
  buoc(dt) {
    const { app, c } = this; this.diTv(dt * this.k); this.hocSan(dt * this.k); if (!this.dang) return; const cab = app.cabin, o = cab?.ong; c.door = !!o?.nhom && cab.open('1L') > .9 && o.B.k > .999; if (this.pha === 'xuong') c.door &&= !app.sim.ac.cab.belts; const w = app.walk; if (w?.on && w.vai !== 'tudo') c.setPlayer(w.p.x, w.p.s); else c.setPlayer(null);
    this.acc += dt * this.k; let n = 0; while (this.acc >= DT && n++ < KC) { this.acc -= DT; for (const p of c.P) { if (p.st === 'seat' && p.x0 === p.x && p.s0 === p.s) continue; p.x0 = p.x; p.s0 = p.s; p.h0 = p.h; } c.step(); if (c.done) break; } if (n >= KC) this.acc = 0; this.crewTheo(); if (c.done) { this.moc(); this.xongLuot(); }
  }
  // Trước khi đón khách, tổ bay mở sẵn hết hộc. Hộc nào đầy thì đóng; khách ngồi đủ thì đóng nốt từ đầu tới cuối khoang
  hocSan(dt) {
    const I = this.app.cabin?.byId, c = this.c; if (!I || !c?.bins) return; if (this.app.robot) { if (this.hm?.size) { for (const id of this.hm) I[id].to = 0; this.hm.clear(); } return; } if (this.pha === 'len' && this.hmC !== c) { this.hmC = c; this.hm = new Set(); this.hs = 0; for (const b of c.bins) if (I[b.id]) { this.hm.add(b.id); I[b.id].to = 1; } } if (!this.hm?.size) return;
    const len = this.pha === 'len'; if (len && (this.ht = (this.ht || 0) - dt) > 0) return; this.ht = .7; if (!len) this.hs += dt; for (const b of c.bins) if (this.hm.has(b.id) && (len ? b.use.every(i => i !== null && c.P[i]?.bag?.at === 'bin' && c.P[i].act !== 'stow') : this.hs * 3 > b.s0 - 5)) { this.hm.delete(b.id); const q = I[b.id]; if (q.to) { q.to = 0; if (this.tai && Math.abs(this.tai.s - b.s0) < 9) this.app.audio?.khoang?.('hoc', false, q); } }
  }
  // Tiếp viên cửa trước là người đi cất vali gửi
  crewTheo() { const t = this.tv[0], q = this.c.crew; if (!t || !q) return; t.x0 = t.x; t.s0 = t.s; t.x = q.x; t.s = q.s; t.h = q.h; t.act = q.act === 'stow' ? 'stand' : q.act; }
  // Người chơi không bước vào sát khách. p: chỗ mới, a: chỗ cũ
  giu(p, a) { const c = this.c; if (!c) return; for (const q of [...c.P, ...this.tv]) { if (q.st === 'gone' || q.st === 'hall' || q.st === 'seat' || q.st === 'wait') continue; const d = Math.hypot(p.x - q.x, p.s - q.s), d0 = Math.hypot(a.x - q.x, a.s - q.s); if (d < .56 && d < d0) { p.x = a.x; p.s = a.s; return; } } }
  // Có ai ngồi hay đứng ngay chỗ (x, s) không
  vuong(x, s, r = .34) { const c = this.c; return !!c && c.P.some(q => q.st !== 'gone' && q.st !== 'hall' && q.st !== 'wait' && Math.hypot(q.x - x, q.s + (q.st === 'seat' ? .15 : 0) - s) < r); }
  // Khách ngồi đúng ghế có mắt nhìn ở (x, s): người chơi ngồi ghế đó (góc nhìn cửa sổ) thì khách này không được vẽ
  oGhe(x, s) { let g = null, m = .45; for (const q of this.c?.P || []) if (q.st === 'seat') { const d = Math.hypot(q.x - x, q.s - s); if (d < m) { m = d; g = q; } } return g; }
  // Vẽ: gọi mỗi khung khi đang ở trong khoang hoặc ống
  hien(dt, cam, fw, im) {
    const { app } = this, N = this.nguoi, cab = app.cabin; if (!this.c) return; this.nap(); if (!N?.xong || !N.group.parent) return; N.group.visible = true; const o = cab.ong, t = performance.now() / 1000; this.tai = { x: cam.x, s: cam.z + 20.62 };
    N.update(dt * (this.k > 1 ? this.k : 1), { crowd: this.c, them: this.tv, nhuong: app.view.mode === 'win' ? this.oGhe(app.A.SEAT.x, app.A.SEAT.z + 20.62) : null, cam, fw, al: Math.min(1, this.acc / DT), san: (x, s) => x < -1.8 && o ? o.san(x, s) : 0, mo: id => cab.open(id), giu: id => !!this.hm?.has(id), nap: (id, on) => { if (on) { const q = cab.byId[id]; if (q && q.to < .5) { q.to = 1; app.audio?.khoang?.('hoc', true, q); } this.mo.set(id, t); } } });
    for (const [id, a] of this.mo) if (t - a > .12) { const q = cab.byId[id]; if (q.to > .5 && !this.hm?.has(id)) { q.to = 0; app.audio?.khoang?.('hoc', false, q); } this.mo.delete(id); }
    if (!im) this.am(dt, N);
  }
  // Tiếng theo chỗ đang đứng: rì rầm theo số người quanh đây, bánh va li, bước chân từng người, lời chào lúc khách xuống
  am(dt, N) {
    const A = this.app.audio, { x: tx, s: ts } = this.tai, yen = this.pha === 'ngoi' ? .5 : 1; if (!A?.dong) return; let v = 0, b = 0, n = 0; for (const [p, o] of N.V) { const d = Math.hypot(o.x - tx, o.s - ts); if (d < 14) v += 1 / (1 + (d / 3) ** 2); const sp = Math.hypot(o.vx, o.vs); if (p.bag?.at === 'hand' && sp > .25 && p.act !== 'stow') b += 1 / (1 + (d / 1.6) ** 2); const c = o.cham || 0; if (c !== o.cham0) { o.cham0 = c; if (d < 7 && sp > .2 && n++ < 3 && this.k < 4) A.chan(d, o.x < -2); } }
    A.dong(Math.min(1, Math.sqrt(v) * .30) * yen, this.k > 2 ? b * .5 : b);
    if (this.pha === 'xuong') { const c = this.tv[0], t = this.c.t; if (c && t - (this.tB ?? -9) > 6 && this.c.P.some(p => p.st !== 'gone' && p.st !== 'seat' && Math.hypot(p.x - .1, p.s - 5.1) < .6)) { this.tB = t; c.chao = 1.3; if (this.k < 3) A.noi('h_tam' + (Math.random() < .6 ? 1 : 2), Math.hypot(c.x - tx, c.s - ts)); } }
  }
  an() { if (this.nguoi?.group) this.nguoi.group.visible = false; if (this.tai && this.app.audio?.dG) this.app.audio.dong(0, 0); this.tai = null; }
}
