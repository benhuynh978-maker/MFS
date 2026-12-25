// Máy tính bay: tuyến, hiệu năng, LNAV, VNAV. Trang CDU nằm ở cdu.js.
import { FIX, AIRPORTS, SID, STAR, APPR } from '../../../avionics/navdata.js';
import { dist, brg, wrap180, NM, FT, KT } from '../../../flight/geo.js';
import { vSpeeds, vRef, MTOW, MZFW } from '../flight/model.js';
import { clamp } from '../../../systems/atmos.js';
const con = a => a && [a[0], Math.round(a[1] / FT / 10) * 10], D = Math.PI / 180;
export class Fmc {
  constructor() { this.route = { origin: null, dest: null, flt: '', depRwy: null, sid: null, star: null, trans: null, appr: null }; this.act = null; this.mod = false; this.legs = []; this.idx = 0; this.perf = { zfw: null, reserves: null, ci: null, crz: null }; this.to = { flaps: null, v1: null, vr: null, v2: null, selTemp: null, trim: null }; this.apprRef = { flaps: null, vref: null }; this.thrust = 'TO'; this.climb = { spd: 280, mach: 0.74 }; this.des = { spd: 280, mach: 0.74 }; this.msg = null; this.phase = 'PRE'; this.speedLimit = 250; this.accelHt = 1000; this.drag = false; this.passed = []; }
  get posReady() { return this.pos === true; }
  setPos(ac, lat, lon, truth) { const ok = Math.hypot(lat - truth.lat, (lon - truth.lon) * 0.98) < 0.05; ac.posInit = ok; this.pos = ok; this.msg = ok ? null : 'VERIFY POSITION'; return ok; }
  setRoute(o) { Object.assign(this.route, o); this.mod = true; }
  // Ghép các chặng. Trả danh sách chặng hoặc lỗi.
  build() {
    const r = this.route, ap = AIRPORTS[r.origin], ds = AIRPORTS[r.dest]; if (!ap || !ds) return null; const L = [], push = (l, via) => { if (L.length && L.at(-1).id === l.id) { L.at(-1).alt ??= con(l.alt); return; } const f = FIX[l.id]; L.push({ ...l, x: f.x, y: f.y, alt: con(l.alt), spd: l.spd ? Math.round(l.spd / 1.852) : null, via }); };
    const rw = ap.runways[r.depRwy]; if (rw) L.push({ id: 'RW' + r.depRwy, x: rw.end.x, y: rw.end.y, dep: true, crs: rw.trueBrg, via: 'RWY' });
    const sid = SID[r.sid]; if (sid && sid.rwy[r.depRwy]) { sid.rwy[r.depRwy].forEach(l => push(l, r.sid)); sid.legs.forEach(l => push(l, r.sid)); } else if (sid) return null;
    for (const id of r.enr || []) if (FIX[id]) push({ id }, 'DIRECT');
    const st = STAR[r.star]; if (st) { (st.trans[r.trans] || []).forEach(l => push(l, r.star)); st.legs.forEach(l => push(l, r.star)); }
    const a = APPR[r.appr]; if (a) a.legs.forEach(l => push(l, r.appr)); return L;
  }
  exec() { if (!this.mod) return false; const L = this.build(); if (!L || L.some((l, i) => i && dist(l, L[i - 1]) > 250 * NM) || L.length < 2) { this.msg = 'ROUTE INCOMPLETE'; return false; } const cur = this.legs[this.idx]?.id; this.legs = L; const k = L.findIndex(l => l.id === cur); this.idx = k > 0 ? k : 1; this.mod = false; this.act = { ...this.route }; this.msg = null; this.fromPt = null; return true; }
  directTo(id, pos) { const k = this.legs.findIndex(l => l.id === id); if (k < 0) { this.msg = 'NOT IN LEGS'; return false; } this.idx = k; this.fromPt = { ...pos }; return true; }
  perfReady() { const p = this.perf; return p.zfw != null && p.reserves != null && p.crz != null && p.ci != null; }
  gw(ac) { return this.perf.zfw != null ? this.perf.zfw + ac.fuel.total : null; }
  refSpeeds(ac, wet) { const g = this.gw(ac); return g && this.to.flaps ? vSpeeds(g, this.to.flaps, wet) : null; }
  toReady() { return this.perfReady() && this.to.flaps && this.to.v1 && this.to.vr && this.to.v2; }
  trimFor(cg = 0.22) { return this.perf.zfw ? +(5.6 - (cg - 0.22) * 20 + (this.to.flaps >= 15 ? 0.4 : 0)).toFixed(1) : null; }
  vrefs(ac, burn = 0) { const g = this.gw(ac); return g ? { 15: vRef(g - burn, 15), 30: vRef(g - burn, 30), 40: vRef(g - burn, 40) } : null; }
  // Giới hạn N1 theo chế độ
  n1Limit(ac, env) { const m = ac.engines[0].maxN1 ?? 95; const t = this.to.selTemp ? clamp((this.to.selTemp - env.oatC) * 0.16, 0, 9) : 0; return { TO: m - t, 'GA': m, CLB: m - 3.5 - t * 0.5, CRZ: m - 5, CON: m - 2 }[this.thrust] ?? m; }
  // LNAV: cập nhật chặng, trả hướng bay yêu cầu, lệch ngang và góc nghiêng lệnh
  lnav(f, dt) {
    const L = this.legs, i = this.idx, t = L[i]; if (!t) return null; const p = { x: f.x, y: f.y }, a = i > 0 && !this.fromPt ? L[i - 1] : this.fromPt || p; const crs = brg(a, t), len = dist(a, t), c = crs * D, dx = f.x - a.x, dy = f.y - a.y, along = dx * Math.sin(c) + dy * Math.cos(c), xte = dx * Math.cos(c) - dy * Math.sin(c), togo = len - along;
    const nx = L[i + 1]; let ant = 60; if (nx && !t.flyover) { const turn = Math.abs(wrap180(brg(t, nx) - crs)); const R = f.gs ** 2 / (9.81 * Math.tan(23 * D)); ant = clamp(R * Math.tan(Math.min(turn, 130) * D / 2) + f.gs * 2, 60, 14000); }
    if (togo < ant && nx && !(t.thr)) { this.passed.push(t.id); this.idx++; this.fromPt = null; if (t.flyover) this.fromPt = { ...p }; return this.lnav(f, dt); }
    const icpt = clamp(-xte / Math.max(350, f.gs * 14) * 57.3 * 0.9, -45, 45), desTrk = crs + icpt; return { crs, xte, togo, desTrk, bank: clamp(wrap180(desTrk - f.track) * 1.35, -25, 25), leg: t };
  }
  distToGo(f) { const L = this.legs; if (!L[this.idx]) return 0; let d = dist(f, L[this.idx]); for (let i = this.idx; i < L.length - 1; i++) d += dist(L[i], L[i + 1]); return d; }
  // Đường hạ độ cao tính ngược từ đường băng: 3 độ, tôn trọng các mốc độ cao
  pathAlt(f) {
    const L = this.legs, last = L.length - 1; if (last < 1) return null; const pts = []; let d = 0; for (let i = last; i >= Math.max(1, this.idx - 1); i--) { if (i < last) d += dist(L[i], L[i + 1]); pts.push({ d, l: L[i] }); }
    const dg = this.distToGo(f), slope = Math.tan(2.85 * D) / FT, app = Math.tan(2.2 * D) / FT, prof = []; let alt = null, pd = 0;
    for (const p of pts) { const c = p.l.alt, r = AIRPORTS[this.act?.dest]?.runways; if (alt === null) { if (!c) continue; alt = c[1]; pd = p.d; prof.push([p.d, alt]); continue; } const at = alt + app * (p.d - pd); let v = at; if (c) { if (c[0] === '@') v = c[1]; if (c[0] === '+') v = Math.max(at, c[1]); if (c[0] === '-') v = Math.min(at, c[1]); } if (c) { if (p.l.dep || p.l.via?.startsWith('ANTRI')) break; prof.push([p.d, v]); alt = v; pd = p.d; } }
    if (!prof.length) return null;
    // Dưới 10 000 ft hạ thoải hơn, trước đó có đoạn bay bằng để giảm tốc về 240 kt
    { const [d, a] = prof.at(-1); if (a < 10500) { const d1 = d + (10500 - a) / app; prof.push([d1, 10500], [d1 + 5.5 * NM, 10500]); } }
    const crz = this.perf.crz ?? 41000, at = x => { for (let i = 1; i < prof.length; i++) if (x <= prof[i][0]) { const [d0, a0] = prof[i - 1], [d1, a1] = prof[i]; return a0 + (a1 - a0) * clamp((x - d0) / (d1 - d0), 0, 1); } const [dl, al] = prof.at(-1); return al + slope * (x - dl); };
    const [dl, al] = prof.at(-1), tod = dl + Math.max(0, crz - al) / slope; return { alt: Math.min(crz, at(dg)), raw: at(dg), tod: dg - tod, slope: (at(dg + 200) - at(dg - 200)) / 400, dg };
  }
  update(ac, f, env) {
    const ra = env.raFt, alt = f.h / FT; if (this.phase === 'PRE' && this.thrust === 'TO' && !env.onGround) this.phase = 'TO'; if (this.phase === 'TO' && ra > 1500) { this.phase = 'CLB'; this.thrust = 'CLB'; }
    if (this.phase === 'CLB' && this.perf.crz && alt > this.perf.crz - 150) { this.phase = 'CRZ'; this.thrust = 'CRZ'; } const p = this.legs.length ? this.pathAlt(f) : null; this.path = p; if (this.phase === 'CRZ' && p && p.tod < 0) { this.phase = 'DES'; this.thrust = 'CRZ'; }
    if (this.phase === 'DES' && this.thrust !== 'TO') this.thrust = env.onGround ? '' : +ac.sw.flapLever > 0 ? 'GA' : this.thrust === 'GA' ? 'GA' : 'CRZ'; this.near = p && p.dg < 25 * NM; this.drag = this.phase === 'DES' && (f.iasI ?? f.ias) > this.targetSpeed(f, env, ac) + 10; if (this.drag) this.msg ??= 'DRAG REQUIRED'; else if (this.msg === 'DRAG REQUIRED') this.msg = null;
  }
  // Trần độ cao của SID còn ở phía trước (mốc 'tối đa' hoặc 'đúng')
  get climbCap() { if (!['PRE', 'TO', 'CLB'].includes(this.phase)) return null; let m = null; for (let i = this.idx; i < this.legs.length; i++) { const l = this.legs[i]; if (l.via !== this.act?.sid) break; if (l.alt && l.alt[0] !== '+') m = Math.min(m ?? 1e9, l.alt[1]); } return m; }
  // Trần tốc độ theo flap, trừ 5 kt
  flapLimit(ac) { const x = ac?.surf.flap ?? 0; return (x < 0.5 ? 340 : x <= 5 ? 250 : x <= 10 ? 210 : x <= 15 ? 200 : x <= 25 ? 190 : x <= 30 ? 175 : 162) - 5; }
  targetSpeed(f, env, ac) { return Math.min(this.schedSpeed(f, env), this.flapLimit(ac)); }
  schedSpeed(f, env) { const alt = f.h / FT, leg = this.legs[this.idx]; if (['PRE', 'TO', 'CLB'].includes(this.phase) && this.to.v2 && alt < (AIRPORTS[this.act?.origin]?.elev ?? 0) / FT + this.accelHt) return this.to.v2 + 20; if (this.phase === 'DES') { if (this.path && this.path.dg < 16 * NM) return 210; if (this.path && this.path.dg < 30 * NM) return 230; return alt < 10500 ? 240 : this.des.spd; } const lim = leg?.spd && this.phase !== 'CRZ' ? leg.spd : 999, s = alt < 10000 ? 250 : this.climb.spd; return Math.min(s, lim); }
  // Dự báo nhiên liệu tại sân đến
  predict(ac, f) { const ff = ac.engines.reduce((a, e) => a + e.ff, 0); if (!this.legs.length || f.gs < 60) return null; const d = this.distToGo(f), t = d / f.gs; return { t, fuel: ac.fuel.total - ff * t / 3600 * 0.8, d: d / NM }; }
}
export const limits = { MTOW, MZFW };
