// Trọng tài của ca bay: pha, bước, checklist, mặt đất, hậu quả. Không phụ thuộc đồ hoạ, chạy được trong kiểm thử.
import { PHASES, CHECK } from '../aircraft/ng/procs/procs.js'; import { Atc } from './atc.js'; import { FlightLog } from './log.js'; import { TaxiNet, pushPlan, follow } from './taxi.js'; import { gate } from '../flight/sim.js'; import { wxAt, blockFuel } from './brief.js'; import { FIX, APPR, AIRPORTS } from '../avionics/navdata.js'; import { KT, FT } from '../flight/geo.js';
export const FAULT_VI = { hotStart: 'Đề máy quá nhiệt', tireBurst: 'Nổ lốp' };
export class Game {
  constructor({ sim, deck, apt, plan, mode = 'line', emit = () => {}, rnd, fastIrs = true }) {
    Object.assign(this, { sim, deck, plan, mode, emit, rnd }); this.ac = sim.ac; this.sw = sim.ac.sw; this.f = sim.f; this.env = sim.env; this.fmc = sim.fmc; this.af = sim.af; this.radios = sim.radios; this.efis = sim.efis; this.nets = { VVTS: new TaxiNet(apt.VVTS), VVDL: new TaxiNet(apt.VVDL) }; this.flag = { ctl: 0 }; this.checks = {}; this.ph = 0; this.latched = new Set(); this.missed = []; this.toHold = 1e9; this.clrAlt = null; this.wt = 0; this.cabin = 0; this.walk = { seen: new Set(), found: new Set() };
    this.log = new FlightLog(this); this.atc = new Atc(this); const p = gate('VVTS', plan.stand); sim.f.place(p.x, p.y, p.hdg); sim.f.zfw = plan.zfw; const b = blockFuel(plan); const w = Math.min(b, 7800); this.ac.fuel.q = { l: w / 2, r: w / 2, c: Math.max(0, b - w) }; if (fastIrs) this.ac.irs.forEach(i => i.alignTime = 60); sim.env.gpu = true; sim.wx = { ...sim.wx, ...wxAt(plan, p.x, p.y) }; sim.applyWx(); sim.utc = (plan.hour + 17) % 24; sim.radios.vhf[0] = { act: 121.5, sby: 128.0 }; this.defects = new Set(plan.defects); this.apply();
    deck.on = (id, ok, d) => this.onDeck(id, ok, d);
  }
  apply() { this.ac.pitotBlock = this.defects.has('pitot'); this.ac.gearPin = this.defects.has('pin'); this.ac.doorFault = this.defects.has('door'); }
  get phase() { return PHASES[this.ph]; }
  done(id) { return this.atc.done.has(id); }
  steps(p = this.phase) { return p.steps.filter(s => !s[6] || s[6](this)).map(s => ({ id: s[0], key: p.id + '.' + s[0], t: s[1], w: s[2], c: typeof s[3] === 'function' ? s[3](this) : s[3], ok: this.latched.has(p.id + '.' + s[0]), run: s[5], want: { ...s[4]?.want, ...s[5]?.want } })); }
  get step_() { return this.steps().find(s => !s.ok) || null; }
  local(id, x = this.f.x, y = this.f.y, fwd = 14.2) { const o = this.nets[id].o, a = this.f.hdg * Math.PI / 180; return [x - o[0] + Math.sin(a) * fwd, y - o[1] + Math.cos(a) * fwd]; }
  get apt() { return this.f.x > 0 ? 'VVDL' : 'VVTS'; }
  onRunway(id) { if (!this.env.onGround) return false; const p = this.local(this.apt), q = this.local(this.apt, this.f.x, this.f.y, 0); return this.nets[this.apt].rw.some(r => (!id || r.a === id || r.b === id) && [p, q].some(k => { const [s, t] = r.st(k); return s > -40 && s < r.len + 40 && Math.abs(t) < 26; })); }
  refs() { return this.route?.refs.length ? this.route.refs.join(', ') : 'the taxiway'; } lastTwy() { return this.route?.refs.at(-1) || ''; }
  onDeck(id, ok, d) { this.emit('deck', { id, ok, d }); if (id === 'fireTest') this.flag.fireTest = true; if (id === 'sixPack' && this.ac.engines.every(e => e.running)) this.flag.recall = true; if (id === 'grdCall' && this.ph <= 3) this.ground(); if (id === 'attend' && this.ac.elec.batBus) this.emit('cabin', 'attend'); }
  // Gọi mặt đất: đóng cửa, rút ống lồng
  ground() { if (this.flag.closing) return this.emit('gnd', 'Mặt đất nghe đây.'); if (!this.flag.boarded) return this.emit('gnd', 'Khách còn đang lên. Xong sẽ báo.'); this.flag.closing = true; this.dt_ = 0; this.emit('gnd', 'Đang đóng cửa, rút ống lồng và dọn xe. Khoảng nửa phút.'); this.emit('close'); }
  check(id) { return CHECK[id || this.phase.check]; }
  checkItems(id) { const c = CHECK[id]; return c.items.map(([ch, rs, ok, now]) => ({ ch, rs: typeof rs === 'function' ? rs(this) : rs, ok: !!ok(this), now: now(this) })); }
  checkDone(id) { this.checks[id] = this.sim.time; this.emit('check', id); }
  goAround() { const L = APPR.ILSX09.legs, mk = (l, alt) => ({ ...l, x: FIX[l.id].x, y: FIX[l.id].y, alt: alt || l.alt }); const K = this.fmc.legs; const alt = m => ['@', Math.round(m / FT)]; const base = Object.fromEntries((this.keep || K).map(l => [l.id, l])); this.fmc.legs = [mk({ id: 'DL501' }, alt(1860)), ...['DL902', 'DL900', 'FAF09', 'RW09'].map(i => ({ ...(base[i] || mk(L.find(q => q.id === i))) }))]; this.fmc.idx = 0; this.fmc.from = { x: this.f.x, y: this.f.y }; this.fmc.phase = 'DES'; this.clrAlt = null; this.flag.appr = false; this.flag.ga = true; this.log.add('ga', 'Bay lại (quyết định đúng khi chưa ổn định, không trừ điểm)', 0); }
  step(dt) {
    const { ac, f, env, sw, flag, sim } = this, E = ac.engines; this.wt -= dt; if (this.wt <= 0) { this.wt = .5; Object.assign(sim.wx, wxAt(this.plan, f.x, f.y)); sim.applyWx(); if (!this.keep && this.fmc.act) this.keep = this.fmc.legs.map(l => ({ ...l })); }
    this.cabin += dt; if (!flag.boarded && this.cabin > (this.boardTime ?? 150)) { flag.boarded = true; this.emit('cabinMsg', 'Khách đã lên đủ, cabin sẵn sàng đóng cửa.'); }
    if (flag.closing && !flag.closed) { this.dt_ += dt; if (this.dt_ > 6) for (const k of ['FWD SERVICE', 'AFT SERVICE', 'EQUIP']) ac.doors[k] = false; if (this.dt_ > 12) { ac.doors['FWD ENTRY'] = ac.doors['AFT ENTRY'] = false; ac.doors['FWD CARGO'] = false; } if (this.dt_ > 16) { if (!this.defects.has('door') || flag.doorFix) ac.doors['AFT CARGO'] = false; else if (!flag.doorTold) { flag.doorTold = true; this.dt_ = 0; flag.doorFix = true; this.emit('gnd', 'Đèn AFT CARGO còn sáng, khoang sau kẹt đệm cửa. Đang sửa, chờ thêm chút.'); this.log.add('door', 'Không phát hiện cửa khoang sau bị kẹt lúc đi kiểm tra', 3); } } if (!Object.values(ac.doors).some(Boolean) && this.dt_ > 28) { flag.closed = true; this.emit('gnd', 'Cửa đã đóng, ống lồng đã rút. Sẵn sàng đẩy lùi.'); } }
    if (E[0].running && E[0].n2 > 50) flag.eng1 = true; if (E[1].running && E[1].n2 > 50) flag.eng2 = true;
    // Đẩy lùi
    if (this.done('PUSH') && !flag.pushed && !sim.push) { this.pt = (this.pt || 0) + dt; if (this.pt > 8 && env.gpu) { env.gpu = false; this.emit('gnd', 'Đã rút điện mặt đất.'); } if (this.pt > 12 && sw.parkBrake === 'OFF' && flag.closed) { const p = pushPlan(sim, 64, 6.1); if (sim.startPush(p.dist, p.steer)) this.emit('gnd', 'Phanh đã nhả. Bắt đầu đẩy, được phép nổ máy.'); } else if (this.pt > 14 && !flag.brkAsk) { flag.brkAsk = true; this.emit('gnd', 'Xe kéo đã nối. Buồng lái nhả phanh tay.'); } }
    if (sim.push?.done && !flag.pushed) { flag.pushed = true; this.emit('gnd', 'Đẩy xong. Kéo phanh tay.'); this.route = this.nets.VVTS.toRunway(this.local('VVTS'), this.plan.dep, f.hdg * Math.PI / 180); }
    if (flag.pushed && !sim.push && !flag.tugOff) { flag.tugOff = true; this.emit('gnd', 'Xe kéo và chốt lái đã tháo, người đứng bên trái. Đi an toàn.'); this.emit('tugoff'); }
    // Thử cánh lái
    if (env.onGround && E[1].running && f.gs < 1) { const c = sim.ctl || {}, m = flag.ctl; if (c.pitch > .85) flag.ctl |= 1; if (c.pitch < -.85) flag.ctl |= 2; if (c.roll > .85) flag.ctl |= 4; if (c.roll < -.85) flag.ctl |= 8; if (c.yaw > .8) flag.ctl |= 16; if (c.yaw < -.8) flag.ctl |= 32; if (m !== 63 && flag.ctl === 63) this.emit('note', 'Cánh lái đủ sáu hướng.'); }
    // Lăn
    if (this.route && env.onGround) { const n = this.apt, p = this.local(n), F = this.fol = follow(this.route.pts, p, this.ri || 0); this.ri = F.i; if (this.route.hold) { const h = this.route.hold; this.toHold = this.passed ? 0 : Math.hypot(p[0] - h[0], p[1] - h[1]); if (this.toHold < 70 && f.gs < .6) flag.atHold = true; if (this.toHold < 8) this.passed = true; if (this.done('LINEUP')) flag.atHold = true; } { const x = this.route.cross; this.toCross = !x ? 1e9 : this.ri > x.i1 ? 1e9 : this.ri >= x.i0 ? 0 : (x.i0 - this.ri) * 4; } if (this.route.stand) { const s = this.route.stand, d = Math.hypot(p[0] - s.p[0], p[1] - s.p[1]); this.toStop = F.left; this.dStand = d; if (!flag.onStand) this.berth(s, p, dt); } }
    if (this.done('LINEUP') && !flag.linedUp && this.onRunway()) { const r = AIRPORTS.VVTS.runways[this.plan.dep]; if (Math.abs(((f.hdg - r.trueBrg + 540) % 360) - 180) < 12 && f.gs < 4) { this.lt = (this.lt || 0) + dt; if (this.lt > 4) flag.linedUp = true; } }
    if (f.touch && !this.env.onGround) flag.bounce = true; if (f.touch && !flag.landed) { flag.landed = true; this.route = null; this.ri = 0; this.fol = null; }
    if (flag.landed && !flag.vacated && f.gs / KT < 60) { const p = this.local('VVDL'); if (!this.route || (this.rt = (this.rt || 0) - dt) < 0 && f.gs / KT > 20) { this.rt = 2; const r = this.nets.VVDL.rw[0], [s, t] = r.st(p); if (Math.abs(t) < 24) { const q = this.nets.VVDL.fromRunway('09', s + f.gs * 5, this.plan.arrStand) || this.nets.VVDL.fromRunway('27', s, this.plan.arrStand); if (q) { this.route = q; this.ri = 0; } } } const r = this.nets.VVDL.rw[0]; if (Math.abs(r.st(this.local('VVDL', f.x, f.y, -18))[1]) > 60) flag.vacated = true; }
    if (E.every(e => !e.running)) flag.bothOff = flag.landed; if (this.done('ILS') && env.raFt < 5000) flag.appr = true;
    if (f.touch && this.ac.gearPin) this.ac.gearPin = false; if (this.defects.has('pitot') && f.ias > 90 && env.onGround && !flag.pitotTold) { flag.pitotTold = true; this.emit('note', 'Tốc độ trên PFD không nhúc nhích. Bao pitot còn chụp trên ống?'); this.log.add('pitot', 'Bao pitot còn trên ống khi chạy đà', 15); } if (this.defects.has('pin') && !env.onGround && sw.gearLever === 'UP' && !flag.pinTold) { flag.pinTold = true; this.emit('note', 'Càng không thu: chốt an toàn còn cắm. Phải quay lại hoặc bay với càng thả.'); this.log.add('pin', 'Chốt càng còn cắm khi cất cánh', 12); }
    this.atc.step(dt); this.log.step(dt); this.progress(); if (f.crashed && !this.over) { this.over = true; this.log.add('crash', 'Tai nạn: ' + f.crashed, 100); this.emit('crash', f.crashed); }
  }
  // Vào bến: đúng vạch trong 4 m là xong. Quá vạch thì xe kéo đẩy lại, còn thiếu thì người ra hiệu gọi lên, lệch tim thì vẫn nhận nhưng ghi lỗi.
  berth(s, p, dt) {
    const { sim, f, flag } = this, h = s.hdg * Math.PI / 180, x = p[0] - s.p[0], y = p[1] - s.p[1], along = x * Math.sin(h) + y * Math.cos(h), side = x * Math.cos(h) - y * Math.sin(h), A = Math.abs(along), C = Math.abs(side); this.along = along;
    if (sim.push) { if (sim.push.done) { flag.onStand = true; this.emit('gnd', 'Đã đúng vạch. Kéo phanh tay.'); } return; }
    if (f.gs > .1) { this.bt = 0; return; } this.bt = (this.bt || 0) + dt;
    if (A < 4 && C < 3) { flag.onStand = true; return; } if (C > 14 || along < -30 || along > 45 || this.bt < 4) return;
    if (A < 4) { flag.onStand = true; this.log.add('stand', `Vào bến lệch tim ${C.toFixed(0)} m`, 3); return; }
    if (along < 0) { if (this.bt > (this.bn || 4)) { this.bn = this.bt + 20; this.emit('gnd', 'Chưa tới vạch. Lăn thêm, thật chậm.'); } return; }
    if (this.sw.parkBrake === 'ON') { if (!flag.tow) { flag.tow = true; this.emit('gnd', 'Quá vạch rồi. Nhả phanh tay, xe kéo sẽ đẩy lùi.'); } return; }
    if (sim.startPush(along, 0)) { this.log.add('stand', `Dừng quá vạch ${A.toFixed(0)} m, phải nhờ xe kéo`, 4); this.emit('gnd', 'Quá vạch rồi. Xe kéo đang đẩy lùi về vạch.'); }
  }
  progress() {
    const P = this.phase; for (const s of P.steps) { const k = P.id + '.' + s[0]; if (!this.latched.has(k) && s[4](this)) { this.latched.add(k); this.emit('step', k); } }
    const all = P.steps.every(s => this.latched.has(P.id + '.' + s[0])), ck = !P.check || this.checks[P.check] !== undefined; if (all && ck && this.ph < PHASES.length - 1) return this.next(); if (all && ck && !this.over) { this.over = true; this.emit('end'); }
    // Sự kiện thật vượt lên trước: ghi bỏ sót rồi sang pha
    const f = this.f, env = this.env, jump = { POWER: this.latched.has('POWER.gpu') && this.fmc.pos && this.mode === 'line' && this.fmc.route.dest, PREFLIGHT: this.done('PUSH'), FMC: this.done('PUSH'), BEFORE_START: this.flag.pushed, PUSH: this.done('TAXI') && f.gs > 2, BEFORE_TAXI: this.done('TAXI') && f.gs > 2.5 && this.toHold < 900, TAXI: this.done('LINEUP') && this.onRunway(), TAKEOFF: !env.onGround && env.raFt > 1500, CLIMB: f.h / FT > 22700, CRUISE: this.fmc.phase === 'DES' && f.h / FT < 19000, DESCENT: this.done('ILS') && env.raFt < 3200 && !env.onGround, APPROACH: env.raFt < 450 && this.done('ILS'), LANDING: this.flag.vacated && this.done('TAXIIN'), AFTER_LDG: this.flag.onStand && this.flag.bothOff }[P.id];
    if (jump) { for (const s of P.steps) if (!s[6] || s[6](this)) if (!this.latched.has(P.id + '.' + s[0])) { this.missed.push(P.id + '.' + s[0]); this.log.add('miss.' + P.id + '.' + s[0], 'Bỏ sót: ' + s[1], 2); } if (!ck) this.log.add('ck.' + P.check, `Không đọc checklist ${CHECK[P.check].name}`, 4); this.next(); }
  }
  // Người chơi xin bỏ qua bước đang chỉ. Huấn luyện thì không trừ điểm, ca bay thì tính như bỏ sót
  skip() { const s = this.step_; if (!s) return null; this.latched.add(s.key); this.missed.push(s.key); this.log.add('skip.' + s.key, 'Bỏ qua: ' + s.t, this.mode === 'train' ? 0 : 2); this.emit('step', s.key); return s; }
  next() { this.ph++; this.emit('phase', this.phase); }
}
