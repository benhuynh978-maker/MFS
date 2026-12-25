// Phần quản lý chuyến bay của FMGC: đường bay, dữ liệu INIT và PERF, mặt cắt hạ độ cao, tốc độ managed, dự báo dầu. Trang MCDU chỉ gọi vào đây.
// Toạ độ mét (x đông, y bắc), độ cao ft, tốc độ kt, khối lượng kg.
import { FIX, AIRPORTS, SID, STAR, APPR } from '../../../avionics/navdata.js'; import { dist, brg, wrap180, NM, FT, KT } from '../../../flight/geo.js'; import { clamp } from '../../../systems/atmos.js';
import { vTo, greenDot, sSpeed, fSpeed, vapp, vls, thsFor, fuelToGo } from '../flight/speeds.js';
const D = Math.PI / 180, con = a => a ? [a[0], Math.round(a[1] / FT / 10) * 10] : undefined, tan = Math.tan;
export const PH = ['PREFLIGHT', 'TAKEOFF', 'CLIMB', 'CRUISE', 'DESCENT', 'APPROACH', 'GO AROUND', 'DONE'];
const blank = () => ({ from: null, to: null, altn: null, depRwy: null, sid: null, star: null, trans: null, appr: null });
export class Fm {
  constructor() {
    this.route = blank(); this.tmp = null; this.sec = null; this.legs = []; this.idx = 1; this.fromPt = null; this.passed = []; this.flt = ''; this.ci = null; this.crz = null; this.crzTemp = null; this.tropo = 36090; this.posInit = false; this.ph = 'PREFLIGHT'; this.msgs = []; this.act = null;
    this.w = { zfw: null, zfwcg: null, block: null, taxi: 200, rsv: 5, altn: 1450, final: 1150, trip: null }; this.to = { v1: null, vr: null, v2: null, flaps: null, ths: null, flex: null, thrRed: 1500, acc: 1500, eoAcc: 1500, trans: 13000, shift: null };
    this.appr = { qnh: null, temp: null, wdir: null, wspd: null, trans: 13000, vapp: null, mda: null, dh: null, conf: 'FULL' }; this.ga = { thrRed: null, acc: null, eoAcc: null }; this.sel = { clb: null, crz: null, des: null }; this.lim = { clb: [250, 10000], des: [250, 10000] }; this.radio = { ils: null, vor1: null, vor2: null, auto: true }; this.hold = null; this.prof = null; this.tP = 0; this.rwyChk = false; this.gpsPrimary = false; this.descRate = 350; this.wind = []; this.decelMsg = false; this.hush = new Set();
  }
  // Tên pha mà mã chung hiểu
  get phase() { return { PREFLIGHT: 'PRE', TAKEOFF: 'TO', CLIMB: 'CLB', CRUISE: 'CRZ', DESCENT: 'DES', APPROACH: 'DES', 'GO AROUND': 'DES', DONE: 'DES' }[this.ph]; }
  get apprRef() { return { vref: this.appr.vapp ?? this.vappCalc, flaps: this.appr.conf }; }
  // ---- Tin nhắn ---- loại 2 do tình hình, xếp hàng, tối đa 5
  say(t, amber = true) { if (this.msgs.some(m => m.t === t) || this.hush.has(t)) return; this.msgs.push({ t, amber }); if (this.msgs.length > 5) this.msgs.shift(); } unsay(t) { this.hush.delete(t); this.msgs = this.msgs.filter(m => m.t !== t); } drop() { const m = this.msgs.shift(); if (m) this.hush.add(m.t); return !!m; } // xoá tay thì không báo lại tới khi tình hình đổi
  // ---- Đường bay ----
  build(r = this.route) {
    const ap = AIRPORTS[r.from], ds = AIRPORTS[r.to]; if (!ap || !ds) return []; const L = []; let gap = false;
    const add = (l, via) => { const p = L.at(-1); if (p?.id === l.id) { p.alt ??= con(l.alt); p.spd ??= l.spd ? Math.round(l.spd / 1.852) : undefined; if (l.faf) p.faf = true; gap = false; return; } const f = FIX[l.id]; if (!f) return; L.push({ ...l, x: f.x, y: f.y, alt: con(l.alt), spd: l.spd ? Math.round(l.spd / 1.852) : undefined, via, gap }); gap = false; };
    const rw = ap.runways[r.depRwy]; L.push(rw ? { id: r.from + r.depRwy, x: rw.end.x, y: rw.end.y, dep: true, crs: rw.trueBrg, elev: rw.elev / FT } : { id: r.from, x: Object.values(ap.runways)[0].x, y: Object.values(ap.runways)[0].y, dep: true }); gap = true;
    const sid = SID[r.sid]; if (sid && sid.rwy[r.depRwy]) { gap = false; sid.rwy[r.depRwy].forEach(l => add(l, r.sid)); sid.legs.forEach(l => add(l, r.sid)); gap = true; }
    for (const id of r.enr || []) { add({ id }, 'DIR'); gap = false; } if ((r.enr || []).length) gap = false;
    const st = STAR[r.star]; if (st) { const tr = st.trans[r.trans]; if (tr) { if (L.at(-1)?.id !== tr[0].id && L.length > 1) gap = true; tr.forEach(l => add(l, r.star)); } else gap = true; st.legs.forEach(l => add(l, r.star)); }
    const a = APPR[r.appr]; if (a) { if (!st) gap = true; a.legs.forEach(l => add(l, r.appr)); } else { const e = Object.values(ds.runways)[0]; gap = true; L.push({ id: r.to, x: e.x, y: e.y, thr: true, gap, elev: e.elev / FT }); } return L;
  }
  // Sửa thì vào bản tạm (vàng), INSERT mới thành thật. Chưa có đường bay thì ghi thẳng.
  edit(fn) { this.tmp ||= { route: structuredClone(this.route), legs: structuredClone(this.legs), idx: this.idx, fromPt: this.fromPt }; fn(this.tmp); return true; }
  setRoute(o) { return this.edit(t => { Object.assign(t.route, o); const old = t.legs; t.legs = this.build(t.route); const cur = old[t.idx]?.id, k = this.ph === 'PREFLIGHT' ? 1 : t.legs.findIndex(l => l.id === cur); t.idx = k > 0 ? k : 1; }); }
  direct(o) { Object.assign(this.route, o); this.legs = this.build(); this.idx = 1; this.tmp = null; this.act = this.legs.length > 1 ? this.route : null; }
  erase() { this.tmp = null; } insert() { const t = this.tmp; if (!t) return false; if (t.route.depRwy !== this.route.depRwy && this.to.v2) { this.say('CHECK TAKEOFF DATA'); } this.route = t.route; this.legs = t.legs; this.idx = clamp(t.idx, 1, Math.max(1, t.legs.length - 1)); this.fromPt = t.fromPt; this.tmp = null; this.act = this.route; this.prof = null; return true; }
  clearLeg(i, L = this) { return this.edit(t => { const l = t.legs[i]; if (!l) return; if (l.gap) l.gap = false; else if (i > 0 && i < t.legs.length - 1) { t.legs.splice(i, 1); if (t.legs[i]) t.legs[i].gap = i > t.idx || t.legs[i].gap; if (i < t.idx) t.idx--; } }); }
  insertAt(i, id) { const f = FIX[id]; if (!f) return false; return this.edit(t => { const k = t.legs.findIndex((l, j) => j >= i && l.id === id); if (k >= 0) { t.legs.splice(i, k - i); t.legs[i].gap = false; } else { t.legs.splice(i, 0, { id, x: f.x, y: f.y, via: 'DIR' }); if (t.legs[i + 1]) t.legs[i + 1].gap = true; } }); }
  dirTo(id, f) { return this.edit(t => { let k = t.legs.findIndex((l, j) => j >= t.idx && l.id === id); if (k < 0) { const p = FIX[id]; if (!p) return; t.legs.splice(t.idx, 0, { id, x: p.x, y: p.y, via: 'DIR' }); if (t.legs[t.idx + 1]) t.legs[t.idx + 1].gap = true; k = t.idx; } t.legs[k].gap = false; t.idx = k; t.fromPt = { x: f.x, y: f.y, df: true }; }); }
  setHold(i, h) { return this.edit(t => { if (t.legs[i]) t.legs[i].hold = { turn: 'R', time: 60, crs: null, ...h }; }); }
  // ---- Dẫn ngang ----
  lateral(f, dt = 0) {
    const L = this.legs, i = this.idx, t = L[i]; if (!t) return null; if (t.gap) return { gap: true }; const p = { x: f.x, y: f.y }; if (this.hold) return this.holding(f, dt);
    if (this.fromPt?.df && dist(p, t) > 600) this.fromPt = { ...p, df: Math.abs(wrap180(brg(p, t) - f.track)) > 3 }; // bay thẳng tới điểm sau khi lượn xong
    const a = this.fromPt || L[i - 1] || p, crs = dist(a, t) < 1 ? f.track : brg(a, t), c = crs * D, dx = f.x - t.x, dy = f.y - t.y, togo = -(dx * Math.sin(c) + dy * Math.cos(c)), xte = dx * Math.cos(c) - dy * Math.sin(c), n = L[i + 1]; let lead = 80;
    if (n && !n.gap && !t.flyover && !t.hold) { const turn = Math.min(130, Math.abs(wrap180(brg(t, n) - crs))), R = f.gs ** 2 / (9.81 * tan(24 * D)); lead = clamp(R * tan(turn * D / 2) + f.gs * 2.5, 80, 15000); }
    if (togo < lead && n && !t.thr) { this.next(t, p); return this.lateral(f, dt); } const k = clamp(-xte / Math.max(400, f.gs * 13) * 50, -45, 45), des = crs + k; return { crs, xte, togo, des, bank: clamp(wrap180(des - f.track) * 1.3, -25, 25), leg: t };
  }
  next(t, p) { this.passed.push(t.id); if (this.passed.length > 40) this.passed.shift(); if (t.hold && !t.hold.done) { this.hold = { ...t.hold, fix: t, st: 'out', t: 0, crs: t.hold.crs ?? brg(this.fromPt || this.legs[this.idx - 1] || p, t) }; return; } this.idx++; this.fromPt = t.flyover ? { ...p, df: true } : null; }
  // Vòng chờ: rẽ ra, bay một phút, rẽ vào, qua điểm. IMM EXIT thì ra khi về tới điểm
  holding(f, dt) { const h = this.hold, t = h.fix, s = h.turn === 'L' ? -1 : 1, c = h.crs * D, dx = f.x - t.x, dy = f.y - t.y, togo = -(dx * Math.sin(c) + dy * Math.cos(c)), xte = dx * Math.cos(c) - dy * Math.sin(c); if (h.st === 'out') { const des = h.crs + 180, e = wrap180(des - f.track); if (Math.abs(e) < 12) h.t += dt; if (h.t > h.time) { h.st = 'in'; h.t = 0; } let bk = clamp(e * 1.3, -25, 25); if (Math.abs(e) > 40) bk = 25 * s; return { crs: des, xte: 0, togo, des, bank: bk, leg: t, hold: true }; }
    const des = h.crs + clamp(-xte / Math.max(400, f.gs * 13) * 50, -45, 45), e = wrap180(des - f.track); let bk = clamp(e * 1.3, -25, 25); if (Math.abs(e) > 70) bk = 25 * s; if (togo < 60 && Math.abs(xte) < 3000) { if (h.exit) { t.hold.done = true; this.hold = null; this.idx++; this.fromPt = null; return this.lateral(f, dt); } h.st = 'out'; h.t = 0; } return { crs: h.crs, xte, togo, des, bank: bk, leg: t, hold: true }; }
  exitHold() { if (this.hold) this.hold.exit = true; }
  // Bay HDG hay LOC thì vẫn nhảy điểm khi qua ngang
  sequence(f) { const L = this.legs, t = L[this.idx], a = this.fromPt || L[this.idx - 1]; if (!t || !a || t.thr || !L[this.idx + 1]) return; const c = brg(a, t) * D, dx = f.x - t.x, dy = f.y - t.y; if (dx * Math.sin(c) + dy * Math.cos(c) > 0 && Math.abs(dx * Math.cos(c) - dy * Math.sin(c)) < 7 * NM / 1.7) this.next({ ...t, hold: null }, { x: f.x, y: f.y }); }
  distToGo(f) { const L = this.legs; if (!L[this.idx]) return 0; let d = dist(f, L[this.idx]); for (let i = this.idx; i < L.length - 1; i++) d += dist(L[i], L[i + 1]); return d; }
  destElev() { const a = AIRPORTS[this.route.to]; if (!a) return null; const r = a.runways[APPR[this.route.appr]?.rwy]; return (r ? r.elev : a.elev) / FT; }
  // ---- Dẫn đứng ---- mặt cắt hạ tính ngược từ đầu băng: 3 độ, qua các mốc, chừa đoạn giảm tốc ở FL100 và trước khi tiếp cận
  buildProfile() {
    const L = this.legs, n = L.length - 1; if (n < 2 || !L[n].thr) return this.prof = null; const out = []; let d = 0, h = null; const app = tan(2.2 * D) / FT, des = tan(2.75 * D) / FT;
    for (let i = n; i > 0; i--) { if (i < n) d += dist(L[i], L[i + 1]); const c = L[i].alt; if (h === null) { h = c ? c[1] : this.destElev() + 50; out.push([d, h]); continue; } if (L[i].via === this.route.sid) break; if (!c) continue; let v = h + app * (d - out.at(-1)[0]); if (c[0] === '@') v = c[1]; else if (c[0] === '+') v = Math.max(v, c[1]); else v = Math.min(v, c[1]); out.push([d, v]); h = v; }
    const [d0, h0] = out.at(-1), lo = this.lim.des[1]; let dd = d0, hh = h0; if (hh < lo) { dd += (lo - hh) / app; hh = lo; out.push([dd, hh]); dd += 5.5 * NM; out.push([dd, hh]); } const top = this.crz ?? 23000; if (top > hh) { dd += (top - hh) / des; out.push([dd, top]); } this.prof = { pts: out, tod: dd, decel: 17.5 * NM }; return this.prof;
  }
  pathAt(d) { const P = this.prof?.pts; if (!P) return null; for (let i = 1; i < P.length; i++) if (d <= P[i][0]) { const [a, x] = P[i - 1], [b, y] = P[i]; return { alt: x + (y - x) * clamp((d - a) / Math.max(1, b - a), 0, 1), slope: (y - x) * FT / Math.max(1, b - a) }; } return { alt: P.at(-1)[1], slope: 0 }; }
  // Mốc độ cao kế tiếp mà CLB phải giữ
  climbCap() { let m = null; for (let i = this.idx; i < this.legs.length; i++) { const l = this.legs[i]; if (l.gap || l.via !== this.route.sid) break; if (l.alt && l.alt[0] !== '+') m = Math.min(m ?? 1e9, l.alt[1]); } return m; }
  // ---- Tốc độ managed ----
  econ(p) { const c = this.ci ?? 30; return p === 'clb' ? { spd: Math.round(clamp(278 + c * .5, 270, 330)), mach: .76 } : p === 'des' ? { spd: Math.round(clamp(270 + c * .5, 260, 320)), mach: .76 } : { spd: Math.round(clamp(282 + c * .45, 270, 330)), mach: +clamp(.76 + c * .0004, .76, .8).toFixed(3) }; }
  // Trần nên bay theo cân nặng, ước lượng, chưa đối chiếu
  opt(m) { return Math.min(39100, Math.round((54500 - m * .27) / 100) * 100); } recMax(m) { return Math.min(39100, this.opt(m) + 2200); }
  managed(f, ac, env, fac) {
    const alt = f.h / FT, P = this.ph, leg = this.legs[this.idx], cst = leg?.spd && !leg.gap && ['CLIMB', 'TAKEOFF', 'DESCENT'].includes(P) ? leg.spd : 999, conf = ac.surf.real; if (P === 'APPROACH') return this.apprSpeed(ac, f, fac, conf); if (P === 'GO AROUND') return conf === '0' || alt > (this.ga.acc ?? this.destElev() + 1500) ? greenDot(f.mass) : conf === '1' ? fac.s : fac.f;
    if (this.eo && ['CLIMB', 'CRUISE'].includes(P)) return greenDot(f.mass); // còn một máy thì về green dot, tới khi bấm EO CLR
    const [ls, la] = P === 'DESCENT' ? this.lim.des : this.lim.clb, e = this.econ(P === 'DESCENT' ? 'des' : P === 'CRUISE' ? 'crz' : 'clb'), pre = P === 'CLIMB' ? this.sel.clb : P === 'DESCENT' ? this.sel.des : null; let v = pre ?? e.spd; if (P === 'DESCENT' ? alt < la + 350 : alt < la) v = Math.min(v, P === 'DESCENT' ? ls : ls); return Math.min(v, cst);
  }
  apprSpeed(ac, f, fac, conf) { const last = conf === this.appr.conf || conf === 'FULL'; if (last && ac.surf.gearDown) return this.gsMini(f, fac); return conf === '0' ? fac.gd : conf === '1' || conf === '1+F' ? fac.s : Math.max(fac.f, this.vappNow(fac)); }
  vappNow(fac) { return this.appr.vapp ?? this.vappCalc ?? fac.vls + 5; }
  // Ground speed mini: gió ngược thật mạnh hơn gió đã nhập thì bay nhanh hơn chừng đó
  gsMini(f, fac) { const v = this.vappNow(fac), hw = f.tas - f.gs / KT, tw = this.headwind(); return clamp(v + Math.max(0, hw - tw - 3) * .8, v, v + 20); }
  headwind() { const a = this.appr, r = AIRPORTS[this.route.to]?.runways[APPR[this.route.appr]?.rwy]; return a.wspd && r ? Math.max(0, a.wspd * Math.cos((a.wdir - r.trueBrg) * D)) : 0; }
  // ---- Trọng lượng và dầu ----
  tow() { const w = this.w; return w.zfw && w.block ? w.zfw + w.block - w.taxi : null; } gw(ac) { return this.w.zfw ? this.w.zfw + ac.fuel.total : null; }
  trip() { const d = this.legs.length > 2 ? this.total() / NM : 120, t = this.tow() ?? (this.w.zfw ?? 68000) + 6000; return Math.round((100 + fuelToGo(d, 0, true, this.crz ?? 23000, t)) / 10) * 10; }
  total() { let d = 0; for (let i = 0; i < this.legs.length - 1; i++) d += dist(this.legs[i], this.legs[i + 1]); return d; }
  lw() { const t = this.tow(); return t ? t - this.trip() : null; } minDest() { return this.w.altn + this.w.final; } rsvKg() { return Math.round(this.trip() * this.w.rsv / 100); } extra() { return this.w.block ? this.w.block - this.w.taxi - this.trip() - this.rsvKg() - this.minDest() : null; }
  efob(ac, f) { if (f.touch && f.gs < 80) return ac.fuel.total; if (this.ph === 'PREFLIGHT' || this.ph === 'TAKEOFF' && f.gs < 80) return ac.fuel.total - this.trip(); return ac.fuel.total - this.burn(this.distToGo(f) / NM, f.h / FT); }
  // Dầu đốt từ đây tới sân đến, theo pha đang bay
  burn(d, h, up = ['PREFLIGHT', 'TAKEOFF', 'CLIMB', 'GO AROUND'].includes(this.ph)) { return fuelToGo(d, h, up, this.crz ?? 23000, this.tow() ?? 73000); }
  calcTo(cg, wet) { const t = this.tow(); return t && this.to.flaps ? vTo(t, this.to.flaps === '1' ? '1+F' : this.to.flaps, wet) : null; }
  get vappCalc() { const l = this.lwNow ?? this.lw(); return l ? Math.round(vapp(l, this.appr.conf, this.headwind())) : null; }
  apprTable() { const l = this.lwNow ?? this.lw(); return l ? { f: Math.round(fSpeed(l)), s: Math.round(sSpeed(l)), o: Math.round(greenDot(l)), vls: Math.round(vls(l, this.appr.conf)), vapp: this.appr.vapp ?? this.vappCalc } : null; }
  thsFor(cg) { return thsFor(cg); }
  activateAppr() { if (['CLIMB', 'CRUISE', 'DESCENT', 'GO AROUND'].includes(this.ph)) { this.ph = 'APPROACH'; return true; } return false; }
  // ---- Mỗi khung ----
  step(x, afs, dt) {
    const { ac, f, env, radios } = x, alt = f.h / FT, ra = env.raFt, dep = (AIRPORTS[this.route.from]?.elev ?? 0) / FT; if (!ac.elec.acEss) return; this.tP -= dt; if (this.tP <= 0) { this.tP = 2; this.slow(ac, f, env, radios); }
    const P = this.ph; if (P === 'PREFLIGHT' && (afs.srs && f.gs / KT > 60 || !env.onGround)) { this.ph = 'TAKEOFF'; this.dep0 = alt; }
    if (P === 'TAKEOFF' && alt > Math.max(this.to.acc, 400) - 0 && ra > 400 && (afs.ver !== 'SRS' || alt > dep + this.to.acc)) this.ph = 'CLIMB'; if ((P === 'CLIMB' || P === 'TAKEOFF') && this.crz && Math.abs(alt - this.crz) < 200 && ra > 1500) this.ph = 'CRUISE';
    const dg = this.dg = this.distToGo(f); if (P === 'CRUISE' && ['DES', 'OP DES'].includes(afs.ver) && this.prof && dg < 200 * NM) this.ph = 'DESCENT'; if (P === 'CRUISE' && alt < (this.crz ?? 0) - 900 && f.vs < -2) this.ph = 'DESCENT'; if (P === 'CLIMB' && this.prof && dg < this.prof.tod && ['DES', 'OP DES'].includes(afs.ver)) this.ph = 'DESCENT';
    if (P === 'DESCENT' && this.prof && dg < this.prof.decel && ra < 9500 && ['NAV', 'LOC', 'LOC*'].includes(afs.lat)) this.ph = 'APPROACH'; if (P === 'GO AROUND' && ra > 1500 && alt > (this.ga.acc ?? this.destElev() + 1500) && !(afs.ver === 'SRS')) { /* giữ tới khi tổ bay ACTIVATE APPR */ }
    this.gndT = f.touch && env.onGround ? (this.gndT || 0) + dt : 0; if (P !== 'DONE' && f.touch && env.onGround && (this.gndT > 30 || !ac.engines.some(e => e.running))) this.ph = 'DONE'; /* 30 giây sau khi chạm bánh là hết chuyến (chưa đối chiếu) */ if (this.ph !== P) this.log?.(P, this.ph);
  }
  slow(ac, f, env, radios) {
    if (this.legs.length > 2) this.buildProfile(); const dg = this.distToGo(f), l = Math.max(OEWmin, (this.gw(ac) ?? f.mass) - (this.ph === 'APPROACH' || dg < 30 * NM ? dg / NM * 6 : dg / NM * 7.5)); this.lwNow = this.ph === 'PREFLIGHT' ? null : l;
    ac.fm.destElev = this.destElev(); ac.fm.flex = this.to.flex; ac.fm.v2 = this.to.v2; ac.fm.posInit = this.posInit; ac.fm.ldgConf = this.appr.conf; ac.fm.check = true; this.gpsPrimary = this.posInit && ac.adirs.some(a => a.nav);
    // Tự dò ILS: sân đi khi còn dưới đất, sân đến khi gần
    if (this.radio.auto && ac.elec.acEss) { const dep = this.ph === 'PREFLIGHT' || this.ph === 'TAKEOFF', r = dep ? AIRPORTS[this.route.from]?.runways[this.route.depRwy] : AIRPORTS[this.route.to]?.runways[APPR[this.route.appr]?.rwy], q = this.radio.ils ?? r?.ils?.freq; if (q && (dep || dg < 160 * NM)) for (const i of [0, 1]) if (Math.abs(radios.nav[i].act - q) > .003) { radios.nav[i].act = q; radios.crs[i] = r?.ils?.crs ?? radios.crs[i]; } this.ilsOn = q && (dep || dg < 160 * NM) ? q : null; }
    const one = ac.engines.filter(e => e.running).length === 1; if (!one) this.eoClr = false; this.eo = one && !env.onGround && !this.eoClr; if (this.crz && this.crz > this.recMax(this.gw(ac) ?? f.mass) + 50) this.say('CRZ ABOVE MAX FL'); else this.unsay('CRZ ABOVE MAX FL');
    const A = this.ph; if (!env.onGround || ac.engines.some(e => e.running)) { if (!this.w.zfw) this.say('INITIALIZE WEIGHT/CG'); else this.unsay('INITIALIZE WEIGHT/CG'); } if (['CRUISE', 'DESCENT'].includes(A) && dg < 180 * NM && !this.appr.qnh) this.say('ENTER DEST DATA'); else this.unsay('ENTER DEST DATA'); if (this.w.zfw && !env.onGround && this.efob(ac, f) < this.minDest()) this.say('DEST EFOB BELOW MIN'); else this.unsay('DEST EFOB BELOW MIN'); if (A === 'CRUISE' && this.prof && dg < this.prof.tod - 1 * NM) this.decelMsg = true; else this.decelMsg = false;
  }
}
const OEWmin = 50000;
