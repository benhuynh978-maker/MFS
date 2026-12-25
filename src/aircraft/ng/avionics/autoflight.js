// Bảng MCP, flight director, autopilot, auto-throttle. Chế độ chỉ gài được khi đủ điều kiện thật.
import { wrap180, wrap360, FT, KT, NM } from '../../../flight/geo.js'; import { clamp, toward, lag } from '../../../systems/atmos.js';
export class AutoFlight {
  constructor() { this.fd = [false, false]; this.atArm = false; this.at = null; this.ap = { a: false, b: false }; this.cws = null; this.roll = null; this.pitch = null; this.armR = null; this.armP = null; this.mcp = { crs: [250, 250], spd: 110, mach: null, hdg: 250, alt: 5000, vs: 0, bank: 25 }; this.th = 3; this.bankCmd = 0; this.warnAp = 0; this.warnAt = 0; this.fma = {}; this.out = { pitch: 0, roll: 0, yaw: 0 }; this.log = []; this.spdBlank = false; this.vnavSpd = false; this.master = 'a'; }
  get engaged() { return this.ap.a || this.ap.b; } get fdOn() { return this.fd[0] || this.fd[1]; }
  canAp(k, ac) { const h = ac.hyd.p[k] > 1500 && ac.sw[k === 'a' ? 'fltCtlA' : 'fltCtlB'] === 'ON', irs = ac.irs[k === 'a' ? 0 : 1].nav, pw = k === 'a' ? ac.elec.dcStby && ac.elec.dc[0] : ac.elec.dc[1]; return h && irs && pw; }
  press(b, x) {
    const { ac, f, env, fmc, radios } = x, air = !env.onGround, act = this.fdOn || this.engaged, m = this.mcp, no = why => { this.log.push(b + ': ' + why); return false; };
    if (!ac.elec.dc[0] && !ac.elec.dc[1]) return no('không có điện');
    switch (b) {
      case 'fdL': this.fd[0] = !this.fd[0]; break; case 'fdR': this.fd[1] = !this.fd[1]; break;
      case 'atArm': this.atArm = !this.atArm; if (!this.atArm) this.at = null; else this.at = 'ARM'; break;
      case 'toga': if (!this.atArm && !this.fdOn) return no('FD và A/T đều tắt'); if (env.onGround) { this.pitch = this.fdOn ? 'TO/GA' : null; this.roll = null; if (this.atArm) this.at = fmc.toReady() ? 'N1' : null; fmc.thrust = 'TO'; this.th = f.pitch; this.toSpd = fmc.to.v2 || 150; if (this.lnavArm) this.armR = 'LNAV'; if (this.vnavArm) this.armP = 'VNAV'; if (this.atArm && !this.at) return no('chưa có dữ liệu cất cánh trong máy tính bay'); } else { this.pitch = 'TO/GA'; this.roll = 'HDG SEL'; m.hdg = Math.round(f.hdg); this.at = this.atArm ? 'GA' : null; fmc.thrust = 'GA'; this.toSpd = Math.max((f.iasI ?? f.ias), 140); this.armP = this.armR = null; if (this.engaged) this.discAp(); this.ga = true; } break;
      case 'n1': if (!air) return no('chỉ gài trên không'); if (!this.atArm) return no('A/T chưa ARM'); this.at = 'N1'; break;
      case 'spdIntv': if (!this.pitch?.startsWith('VNAV')) return no('chỉ dùng khi đang VNAV'); this.vnavSpd = !this.vnavSpd; if (this.vnavSpd) { this.spdBlank = true; if (this.pitch !== 'VNAV ALT') this.goVnav(x); } else { this.spdOpen(f); if (this.pitch === 'VNAV PTH' && fmc.phase === 'DES') { this.pitch = 'VNAV SPD'; if (this.atArm) this.at = 'RETARD'; } } break;
      case 'speed': if (!this.atArm || !air) return no('A/T chưa ARM'); if (this.pitch?.startsWith('VNAV')) return no('đang VNAV, dùng SPD INTV'); this.at = 'MCP SPD'; this.spdOpen(f); break;
      case 'lvlchg': if (!act || !air) return no('cần FD hoặc A/P'); if (Math.abs(m.alt - f.h / FT) < 100) return no('đang ở độ cao đã chọn'); this.pitch = 'MCP SPD'; this.armP = null; this.spdOpen(f); this.vnavSpd = false; this.climb = m.alt > f.h / FT; this.at = this.atArm ? (this.climb ? 'N1' : 'RETARD') : null; break;
      case 'vnav': if (!act) return no('cần FD hoặc A/P'); if (!fmc.perfReady() || fmc.legs.length < 2) return no('thiếu PERF INIT hoặc đường bay'); if (env.onGround) { this.vnavArm = !this.vnavArm; this.armP = this.vnavArm ? 'VNAV' : null; break; } this.goVnav(x); break;
      case 'lnav': if (!act) return no('cần FD hoặc A/P'); if (fmc.legs.length < 2 || !ac.irs.some(i => i.nav)) return no('chưa có đường bay hoặc IRS chưa xong'); if (env.onGround) { this.lnavArm = !this.lnavArm; this.armR = this.lnavArm ? 'LNAV' : null; break; } { const g = fmc.lnav(f, 0); if (g && Math.abs(g.xte) > 3 * NM && Math.abs(wrap180(g.crs - f.track)) > 90) return no('NOT ON INTERCEPT HEADING'); this.roll = 'LNAV'; } break;
      case 'hdg': if (!act) return no('cần FD hoặc A/P'); this.roll = 'HDG SEL'; break;
      case 'vorloc': case 'app': { if (!act || !air) return no('cần FD hoặc A/P'); const r = radios.recv(0, f, ac.powered.radio); if (!r || (b === 'app' && r.type !== 'ILS')) return no('chưa bắt được đài đúng tần số'); this.armR = 'VOR/LOC'; if (b === 'app') { this.armP = 'G/S'; } break; }
      case 'althold': if (!act || !air) return no('cần FD hoặc A/P'); this.pitch = 'ALT HOLD'; this.holdAlt = f.h / FT; this.armP = null; this.spdMode(f); break;
      case 'vs': if (!act || !air) return no('cần FD hoặc A/P'); this.pitch = 'V/S'; m.vs = Math.round(f.vs / FT * 60 / 100) * 100; this.spdMode(f); break;
      case 'cmdA': case 'cmdB': { const k = b === 'cmdA' ? 'a' : 'b'; if (this.barDown) return no('thanh DISENGAGE đang hạ'); if (env.onGround || env.raFt < 400) return no('dưới 400 ft'); if (!this.canAp(k, ac)) return no('hệ thuỷ lực, IRS hoặc điện của kênh này chưa sẵn sàng'); this.ap = { a: k === 'a', b: k === 'b' }; this.warnAp = 0; this.master = k; this.cws = null; if (!this.pitch) { this.pitch = 'CWS P'; this.th = f.pitch; } if (!this.roll) { this.roll = 'CWS R'; } this.th = f.pitch; break; }
      case 'cwsA': case 'cwsB': { const k = b === 'cwsA' ? 'a' : 'b'; if (this.barDown || env.onGround || !this.canAp(k, ac)) return no('chưa đủ điều kiện'); this.ap = { a: k === 'a', b: k === 'b' }; this.warnAp = 0; this.pitch = 'CWS P'; this.roll = 'CWS R'; this.th = f.pitch; break; }
      case 'bar': this.barDown = !this.barDown; if (this.barDown && this.engaged) this.discAp(); break;
      case 'apDisc': if (this.engaged) this.discAp(); else this.warnAp = 0; break; case 'atDisc': if (this.at) { this.at = null; this.warnAt = 1; } else this.warnAt = 0; break; case 'apRst': this.warnAp = 0; break; case 'atRst': this.warnAt = 0; break; case 'co': this.useMach = !this.useMach; break;
      default: throw new Error('MCP không có nút ' + b);
    } return true;
  }
  spdOpen(f) { if (this.spdBlank) { this.mcp.spd = Math.round((f.iasI ?? f.ias)); this.spdBlank = false; } }
  spdMode(f) { this.vnavSpd = false; this.spdOpen(f); if (this.atArm) this.at = 'MCP SPD'; }
  // Bay LOC, HDG hoặc lái tay thì FMC vẫn phải nhảy điểm khi máy bay qua ngang điểm đang tới
  track(f, fmc) { const L = fmc.legs, t = L[fmc.idx], a = L[fmc.idx - 1]; if (!t || !a || t.thr || !L[fmc.idx + 1]) return; const c = Math.atan2(t.x - a.x, t.y - a.y), dx = f.x - t.x, dy = f.y - t.y; if (dx * Math.sin(c) + dy * Math.cos(c) > 0 && Math.abs(dx * Math.cos(c) - dy * Math.sin(c)) < 7400) { fmc.passed.push(t.id); fmc.idx++; fmc.fromPt = null; } }
  discAp() { this.ap = { a: false, b: false }; this.warnAp = 1; }
  goVnav({ fmc, f }) { if (this.armP === 'VNAV') this.armP = null; this.vnavSpd = true; this.spdBlank = true; this.pitch = fmc.phase === 'DES' ? 'VNAV PTH' : 'VNAV SPD'; if (this.atArm) this.at = fmc.phase === 'DES' ? 'FMC SPD' : 'N1'; }
  bump(f) { if (this.engaged && !this.pitch) this.pitch = 'CWS P'; }
  step(x, dt, man) {
    const { ac, f, env, fmc, radios } = x, m = this.mcp, alt = f.h / FT, vs = f.vs / FT * 60, air = !env.onGround;
    // Mất hệ thống thì autopilot tự ngắt
    for (const k of ['a', 'b']) if (this.ap[k] && (!this.canAp(k, ac) || (man && Math.max(Math.abs(man.pitch), Math.abs(man.roll)) > 0.45 && !this.pitch?.startsWith('CWS')))) this.discAp();
    if (this.at && !ac.elec.dc[0]) { this.at = null; this.warnAt = 1; } if (this.atArm && !ac.elec.dc[0]) this.atArm = false;
    fmc.update(ac, f, env); const r = radios.recv(0, f, ac.powered.radio), D = 1 / 57.2958;
    // ARM sang bắt
    if (air && env.raFt > 50 && this.armR === 'LNAV') { this.roll = 'LNAV'; this.armR = null; } if (air && env.raFt > 400 && this.armP === 'VNAV') this.goVnav(x);
    if (this.armR === 'VOR/LOC' && r?.valid && r.type === 'ILS' && Math.abs(r.locDeg) < 2.4 && Math.abs(wrap180(r.crs - f.track)) < 100) { const close = -Math.sin(wrap180(f.track - r.crs) * D) * Math.sign(r.locDeg) * f.gs, xt = Math.abs(Math.sin(r.locDeg * D)) * (r.dme * NM + r.rwy.length); if (Math.abs(r.locDots) < 0.6 || xt < Math.max(150, (f.gs * f.gs / (9.81 * 0.44)) * (1 - Math.cos(wrap180(f.track - r.crs) * D)) + Math.max(0, close) * 3)) { this.roll = 'VOR/LOC'; this.armR = null; } }
    if (this.armP === 'G/S' && this.roll === 'VOR/LOC' && r?.gs && Math.abs(r.gsDots) < 0.35) { this.pitch = 'G/S'; this.armP = null; this.spdMode(f); }
    const T = m.alt; if (['MCP SPD', 'V/S', 'TO/GA', 'VNAV SPD', 'VNAV PTH'].includes(this.pitch) && air && env.raFt > 400) { const cap = Math.max(120, Math.abs(vs) * 0.16), d = T - alt; if (Math.abs(d) < cap && Math.sign(d) === Math.sign(vs || d) || (Math.abs(d) < 60)) { const keep = this.pitch.startsWith('VNAV'); this.pitch = keep ? 'VNAV ALT' : 'ALT ACQ'; this.holdAlt = T; if (!keep) this.spdMode(f); else if (this.atArm) this.at = 'FMC SPD'; } }
    // VNAV leo: giữ trần của SID, qua mốc thì leo tiếp
    { const cap = fmc.climbCap; if (this.pitch === 'VNAV SPD' && cap != null && cap < T && air && cap - alt < Math.max(120, Math.abs(vs) * 0.16)) { this.pitch = 'VNAV PTH'; if (this.atArm) this.at = 'FMC SPD'; } else if (this.pitch === 'VNAV PTH' && fmc.phase === 'CLB' && (cap == null || cap - alt > 250)) this.goVnav(x); }
    if (this.pitch === 'ALT ACQ' && Math.abs(this.holdAlt - alt) < 40) this.pitch = 'ALT HOLD';
    if (this.pitch === 'VNAV ALT' && fmc.phase === 'CRZ' && Math.abs(alt - fmc.perf.crz) < 200) this.pitch = 'VNAV PTH'; if (this.pitch === 'VNAV ALT' && Math.abs(T - alt) > 250) { if (fmc.phase === 'DES') { if (fmc.path && fmc.path.raw < alt + 200) this.goVnav(x); } else if (T > alt) this.goVnav(x); }
    if (this.pitch === 'VNAV SPD' && fmc.phase === 'DES' && this.vnavSpd) { this.pitch = 'VNAV PTH'; if (this.atArm) this.at = 'FMC SPD'; }
    // Lệnh nghiêng
    let bank = null; const lim = m.bank;
    if (this.roll !== 'LNAV' && air) this.track(f, fmc);
    if (this.roll === 'HDG SEL') bank = clamp(wrap180(m.hdg + x.magVar - f.hdg) * 1.2, -lim, lim); else if (this.roll === 'LNAV') { const g = fmc.lnav(f, dt); this.lg = g; bank = g ? g.bank : 0; if (!g) this.roll = 'CWS R'; }
    else if (this.roll === 'VOR/LOC') { if (r?.valid && r.type === 'ILS') { const xt = Math.sin(r.locDeg * D) * (r.dme * NM + r.rwy.length), des = r.crs - clamp(xt / Math.max(350, f.gs * 13) * 57.3 * 0.9, -40, 40); bank = clamp(wrap180(des - f.track) * 1.5, -25, 25); } else bank = 0; }
    else if (this.pitch === 'TO/GA') bank = clamp(-f.roll * 0, -5, 5); if (this.roll === 'CWS R') { this.cwsBank ??= Math.abs(f.roll) < 6 ? 0 : f.roll; if (man && Math.abs(man.roll) > 0.08) this.cwsBank = f.roll + man.roll * 6; bank = this.cwsBank; } else this.cwsBank = null;
    // Lệnh chúc ngóc
    const V = Math.max(f.tas * KT, 40), tgtSpd = this.vnavSpd ? fmc.targetSpeed(f, env, ac) : m.spd; this.tgtSpd = tgtSpd; const ax = f.fwdAcc / KT, g2 = f.vs / V * 57.3; let th = null; const gam = vsT => { const e = clamp(vsT, -4500, 4500) * FT / 60 / V * 57.3 - g2; this.th = clamp(this.th + clamp(e * 0.55, -1.6, 1.6) * dt, f.pitch - 4, f.pitch + 4); th = clamp(this.th + e * 0.45, -9, 18); };
    const spd = (s, lo, hi) => { this.th = clamp(this.th + clamp(((f.iasI ?? f.ias) - s) * 0.045 + ax * 0.55, -1.4, 1.4) * dt, Math.max(lo, f.pitch - 4), Math.min(hi, f.pitch + 4)); th = this.th + clamp(((f.iasI ?? f.ias) - s) * 0.05 + ax * 0.3, -2, 2); };
    switch (this.pitch) {
      case 'TO/GA': if (env.onGround && !this.ga) { th = (f.iasI ?? f.ias) > 60 ? 15 : -10; this.th = 12; } else if (env.raFt < 60 && !this.ga) { th = 15; this.th = f.pitch; } else spd(this.toSpd + (this.ga ? 5 : 20), 5, 18); break;
      case 'MCP SPD': case 'VNAV SPD': spd(tgtSpd, this.climb === false && this.pitch === 'MCP SPD' ? -7 : 1, 17); if (this.pitch === 'MCP SPD' && this.climb === false && this.th > 4) this.th = 4; break;
      case 'V/S': gam(m.vs); break; case 'ALT HOLD': case 'ALT ACQ': case 'VNAV ALT': gam(clamp((this.holdAlt - alt) * 7, -Math.max(700, Math.abs(vs)), Math.max(700, Math.abs(vs)))); break;
      case 'VNAV PTH': { const p = fmc.path; if (fmc.phase !== 'DES' || !p) { const h = fmc.climbCap ?? fmc.perf.crz, k = Math.max(900, Math.abs(vs)); gam(clamp((h - alt) * 7, -k, k)); } else gam(-p.slope * f.gs * 60 * 1 + clamp((p.alt - alt) * 4, -1400, 1000)); break; }
      case 'G/S': if (r?.gs) { const e = r.gsDeg * D * Math.max(400, r.gd) / FT; gam(-Math.tan(3 * D) * f.gs / FT * 60 - clamp(e * 6, -700, 700)); } else gam(-700); break;
      case 'CWS P': if (man && Math.abs(man.pitch) > 0.08) this.th = f.pitch + man.pitch * 3; th = this.th; break;
    }
    if (env.onGround && f.touch && f.air0 === 0 && ['G/S', 'VNAV PTH'].includes(this.pitch)) { this.pitch = this.roll = null; } if (!env.onGround || !this.ga) this.ga = this.ga && env.raFt < 2500;
    this.fdP = this.fdOn && this.pitch ? th : null; this.fdR = this.fdOn && (this.roll || this.pitch === 'TO/GA') ? bank ?? 0 : null;
    // Vòng trong của autopilot
    const o = this.out; o.pitch = o.roll = 0; this.bankCmd = toward(this.bankCmd, bank ?? 0, dt * 4.5);
    if (this.engaged) { const q = clamp(200 / Math.max((f.iasI ?? f.ias), 100), 0.55, 1.6) ** 2; o.pitch = clamp(((th ?? f.pitch) - f.pitch) * 0.085 * q - f.w[1] * 1.7 * q, -0.8, 0.8); o.roll = clamp((this.bankCmd - f.roll) * 0.035 * q - f.w[0] * 0.75 * q, -0.7, 0.7); if (ac.sw.stabTrimAp === 'NORMAL' && ac.elec.bus[1]) { this.trimI = lag(this.trimI || 0, o.pitch, 1.5, dt); if (Math.abs(this.trimI) > 0.04) ac.set('stabTrim', ac.sw.stabTrim + Math.sign(this.trimI) * dt * (ac.surf.flap > 0.5 ? 0.27 : 0.11)); } }
    // Auto-throttle đẩy cần ga thật
    const e = ac.engines, n1 = Math.max(e[0].n1, e[1].n1); if (this.at === 'N1' && this.pitch === 'TO/GA' && env.onGround && env.iasKt > 84) this.at = 'THR HLD'; if (this.at === 'THR HLD' && air && env.raFt > 800) this.at = 'N1';
    const drive = v => { for (const k of ['throttle1', 'throttle2']) ac.set(k, clamp(ac.sw[k] + v * dt, 0, 1)); }, lever = L => { for (const k of [0, 1]) { const id = 'throttle' + (k + 1), want = Math.pow(clamp((L - e[k].idle) / (e[k].maxN1 - e[k].idle), 0, 1), 1.25); ac.set(id, toward(ac.sw[id], want, dt * 0.16)); } };
    if (this.at === 'N1' || this.at === 'GA') lever(fmc.n1Limit(ac, env)); else if (this.at === 'RETARD') { drive(-0.12); if (ac.sw.throttle1 < 0.01) this.at = 'ARM'; }
    else if (['MCP SPD', 'FMC SPD'].includes(this.at)) { if (air && env.raFt < 27 && ac.surf.flap > 14) this.at = 'RETARD'; else { const er = tgtSpd - (f.iasI ?? f.ias); if (this.pitch === 'VNAV PTH' && fmc.phase === 'DES' && er < -3) drive(-0.09); else drive(clamp(er * 0.012 - ax * 0.055, -0.11, 0.11)); if (n1 > fmc.n1Limit(ac, env) + 0.3) drive(-0.08); } }
    if (this.pitch === 'MCP SPD' && this.climb === false && this.at === 'ARM') drive(-0.02);
    this.fma = { at: this.at || '', roll: this.roll || '', pitch: this.pitch || '', armR: this.armR || '', armP: this.armP || '', stat: this.engaged ? (this.pitch?.startsWith('CWS') ? 'CWS' : this.roll === 'VOR/LOC' && (this.pitch === 'G/S' || this.armP === 'G/S') ? 'SINGLE CH' : 'CMD') : this.fdOn ? 'FD' : '' };
    return o;
  }
}
