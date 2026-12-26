// Tổ bay máy cho Hạc 220: chỉ dùng nút, núm FCU, sidestick, cần ga và bàn đạp như người thật. Dùng để kiểm thử cả ca bay, trong Node lẫn trong trình duyệt.
import { AIRPORTS } from '../../../avionics/navdata.js'; import { FT, KT, wrap180 } from '../../../flight/geo.js'; import { clamp } from '../../../systems/atmos.js'; import { tune } from '../procs/procs.js'; import { FREQ } from '../../../game/atc.js'; import { follow } from '../../../game/taxi.js';
const DEG = 57.2958;
export class Robot {
  constructor(g, o = {}) { this.g = g; this.o = o; this.w = 0; this.last = {}; this.say = o.say || (() => {}); this.tla = 0; }
  every(k, s) { const t = this.g.sim.time; if ((this.last[k] ?? -1e9) + s > t) return false; this.last[k] = t; return true; }
  brake(v) { this.g.ac.surf.pedal = [v, v]; }
  // Tay ga: đi từ từ tới góc cần, 25 độ mỗi giây
  thr(v, dt = 1 / 60, rate = 25) { const s = this.g.sw; for (const k of ['thr1', 'thr2']) this.g.ac.set(k, s[k] + clamp(v - s[k], -rate * dt, rate * dt)); }
  step(dt) {
    const { g } = this, { sim, deck, ac } = g; if (g.over) return; this.w -= dt; const P = g.phase.id, st = g.step_; this.fly(dt); if (this.w > 0) return; this.w = .5; const { atc } = g;
    if (atc.st === 'reply' && atc.opts) { if (!this.rw) this.rw = 4; else if (--this.rw === 1) { this.rw = 0; const k = this.o.wrong?.has(atc.cur.id) && !this['w' + atc.cur.id] ? (this['w' + atc.cur.id] = 1, atc.opts.findIndex(o => !o.ok)) : atc.opts.findIndex(o => o.ok); atc.reply(k); } return; } this.rw = 0;
    const c = atc.cur; if (atc.st === 'idle' && c) { const w = c.when(g), need = c.who === 'p' ? w === true || w && typeof w !== 'string' : !!w, ph = { CLR: ['PREFLIGHT'], PUSH: ['BEFORE_START'], TAXI: ['TAXI'] }[c.id]; if (need && (!ph || ph.includes(P) && (c.id !== 'PUSH' || st?.id === 'push'))) { if (Math.abs(sim.radios.vhf[0].act - FREQ[c.f][0]) > .003) { if (ac.elec.batBus) tune(deck, FREQ[c.f][0]); return; } if (c.who === 'p') { const q = atc.calls().find(z => z.id === c.id); if (q && !q.no && this.every('call', 8)) atc.call(c.id); } } }
    if (this.ecam(ac, deck)) return;
    if (st && this.every('do' + st.key, 3)) this.do_(st);
    if (g.phase.check && !st && g.checks[g.phase.check] === undefined) { const bad = g.checkItems(g.phase.check).filter(i => !i.ok); if (!bad.length) { g.checkDone(g.phase.check); this.say('Checklist ' + g.phase.check + ' xong'); } else if (this.every('ck' + g.phase.check, 60)) this.say('CHECKLIST KẸT ' + g.phase.check + ': ' + bad.map(b => `${b.ch} [${b.now}] cần ${b.rs}`).join('; ')); }
  }
  // Làm theo ECAM khi tốc độ hai bên lệch: tắt ADR sai, chuyển màn sang bộ 3, đọc xong thì CLR
  ecam(ac, deck) { const x = ac.warn.list[0]; if (ac.warn.ph !== 6 || !x || !/^(iasDisc|adr1)$/.test(x.id)) return false; if (ac.sw.adr1 !== 'OFF') deck.set('adr1', 'OFF'); else if (ac.sw.swAir !== 'CAPT 3') deck.set('swAir', 'CAPT 3'); else deck.act('clrL'); return true; }
  do_(s) {
    const { g } = this, { sim, deck, ac, sw } = g, key = s.key;
    switch (key) {
      case 'PUSH.stop': ac.surf.pedal = [0, 0]; if (g.flag.pushed) { ac.surf.pedal = [.5, .5]; deck.set('parkBrk', 'ON'); } return;
      case 'PUSH.ign': case 'PUSH.m2': case 'PUSH.m1': if (g.flag.pushed) s.run(deck, g); return;
      case 'TAXI.cfg': if (g.ac.fm.cabReady && this.every('cfg', 20)) s.run(deck, g); return;
      case 'TAKEOFF.gear': if (g.env.raFt > 60) s.run(deck, g); return;
      case 'CLIMB.spl': if (ac.surf.gearUp) s.run(deck, g); return;
      case 'CRUISE.td': if (this.every('td', 12)) s.run(deck, g); return;
      case 'DESCENT.ils': if (['DL902', 'DL900', 'FAF09', 'RW09'].includes(g.fmc.legs[g.fmc.idx]?.id)) s.run(deck, g); return;
      case 'DESCENT.react': if (sw.flapLever === '0' && g.f.h / FT > 5900) break; return;
      case 'APPROACH.spl': if (sw.gearLever === 'DN') s.run(deck, g); return;
      case 'SHUTDOWN.park': if (g.flag.onStand) { ac.surf.pedal = [.6, .6]; deck.set('parkBrk', 'ON'); } return;
      case 'SHUTDOWN.cut': if (sim.time - (this.tdT || 0) > 180) s.run(deck, g); return;
    }
    if (s.c[0]?.startsWith?.('cdu:')) { for (let n = 0; n < 30 && (sim.cdu.sp || sim.cdu.err); n++) deck.act('cdu:CLR'); for (const k of s.c) { deck.act(k); if (sim.cdu.err) { this.say(`MCDU ${key} phím ${k}: ${sim.cdu.err}`); break; } } return; }
    s.run?.(deck, g);
  }
  taxi(dt, out, back) {
    const { g } = this, { ac, f, deck, sw, sim } = g, m = sim.man, kt = f.gs / KT, E = ac.engines; m.pitch = m.roll = 0; if (sw.parkBrk === 'ON' && !g.flag.onStand) deck.set('parkBrk', 'OFF');
    const p = g.local(g.apt), R = g.route, F = follow(R.pts, p, g.ri || 0, 6), i = F.i, a = Math.atan2(F.aim[0] - p[0], F.aim[1] - p[1]) * DEG; let turn = 0; for (let k = 4; k < 22; k += 4) { const A = R.pts[Math.min(R.pts.length - 1, i + k)], B = R.pts[Math.min(R.pts.length - 1, i + k + 3)], C = R.pts[Math.min(R.pts.length - 1, i + k - 3)]; if (A !== B && A !== C) turn = Math.max(turn, Math.abs(wrap180((Math.atan2(B[0] - A[0], B[1] - A[1]) - Math.atan2(A[0] - C[0], A[1] - C[1])) * DEG))); }
    m.tiller = (m.tiller || 0) + (clamp((F.left > 14 ? wrap180(a - f.hdg) : 0) / 42, -1, 1) - (m.tiller || 0)) * Math.min(1, dt * 4); m.yaw = 0; let v = turn > 24 ? 7 : turn > 10 ? 10 : 18; if (out && !g.done('LINEUP')) v = Math.min(v, g.toHold < 25 ? 0 : 3 + g.toHold * .12, R.cross && !g.done('CROSS') ? g.toCross < 30 ? 0 : 3 + g.toCross * .1 : 99);
    if (out && g.done('LINEUP')) { if (F.left < 12 || g.onRunway() && Math.abs(wrap180(f.hdg - AIRPORTS.VVTS.runways[g.plan.dep].trueBrg)) < 2.5 && F.left < 60) v = 0; } if (back) { if (g.flag.onStand || g.flag.vacated && !g.done('TAXIIN')) v = 0; else if (F.left < 40 && g.along !== undefined) v = Math.min(v, g.along > -1.2 ? 0 : 1 - g.along * .13); else v = Math.min(v, 2 + F.left * .12); }
    const er = v - kt; if (v === 0) { this.thr(0, dt); this.brake(.32); } else { this.thr(clamp(1 + er * .7, 0, 8), dt, 8); this.brake(er < -2 ? clamp(-er * .05, 0, .4) : 0); } void E;
  }
  fly(dt) {
    const { g } = this, { sim, deck, ac, sw, f, env, af, fmc } = g, m = sim.man, E = ac.engines, P = g.phase.id, kt = f.gs / KT, S = af.fac, D = (id, d, how) => deck.act(id, d, how), set = (k, v) => { if (sw[k] !== v) ac.set(k, v); }, pit = th => clamp((th - f.pitch) * .17 - f.w[1] * .9, -1, 1), rol = bk => clamp((bk - f.roll) * .045 - f.w[0] * .4, -1, 1);
    if (P === 'BEFORE_TAXI' && g.flag.ctl !== 63 && g.step_?.id === 'ctl') { const k = Math.floor(sim.time) % 6; m.pitch = k === 0 ? 1 : k === 1 ? -1 : 0; m.roll = k === 2 ? 1 : k === 3 ? -1 : 0; m.yaw = k === 4 ? 1 : k === 5 ? -1 : 0; return; }
    const out = P === 'TAXI' || P === 'TAKEOFF' && !g.done('TKOF'), back = P === 'AFTER_LDG' || P === 'SHUTDOWN' && !g.flag.onStand || P === 'LANDING' && f.touch && kt < 30; if (env.onGround && (out && g.done('TAXI') || back) && g.route) return this.taxi(dt, out, back);
    if (P === 'TAKEOFF' && !g.done('TKOF')) { this.thr(0, dt); this.brake(.32); return; }
    // Cất cánh
    if (P === 'TAKEOFF' && g.done('TKOF') && (!env.onGround || g.steps().find(s => s.id === 'lts').ok)) {
      const R = AIRPORTS.VVTS.runways[g.plan.dep], b = R.trueBrg / DEG, xt = (f.x - R.x) * Math.cos(b) - (f.y - R.y) * Math.sin(b); m.tiller = 0; this.brake(0);
      if (env.onGround) { m.yaw = clamp(wrap180(R.trueBrg - xt * .5 - f.hdg) * .2 - f.w[2] * 2, -1, 1); if (E.every(e => e.n1 > 48)) this.stab = (this.stab || 0) + dt; this.thr(this.stab > 1 ? this.o.toga ? 45 : 35 : 12, dt); } else m.yaw = 0; m.roll = rol(env.raFt > 80 ? af.fdR ?? 0 : 0);
      if (f.ias >= (fmc.to.vr || 140) && (this.stab > 1)) { this.th = Math.min(12.5, (this.th ?? f.pitch) + 3 * dt); m.pitch = env.onGround ? clamp(.62 + (this.th - f.pitch) * .12, 0, 1) : pit(env.raFt > 80 ? af.fdP ?? 14 : this.th); } else { m.pitch = 0; this.th = f.pitch; }
    }
    if (!env.onGround && ['TAKEOFF', 'CLIMB'].includes(P)) {
      if (P === 'CLIMB') { m.yaw = 0; if (!af.engaged) { m.pitch = pit(af.fdP ?? 10); m.roll = rol(af.fdR ?? 0); } } if (af.engaged) m.pitch = m.roll = 0; if (f.h / FT > (fmc.to.thrRed || 1500)) this.thr(25, dt); if (!af.engaged && env.raFt > 900 && this.every('ap', 3)) D('fcuAp1');
      if (S && f.h / FT > (fmc.to.acc || 1500)) { if ('23'.includes(sw.flapLever) && f.ias > S.f + 2) set('flapLever', '1'); if (sw.flapLever === '1' && f.ias > S.s + 2 && ac.surf.real !== '2') set('flapLever', '0'); }
    }
    if (f.h / FT > 13050 && fmc.phase !== 'DES' && !env.onGround && this.every('std', 5)) for (const [i, k] of [[0, 'baroL'], [1, 'baroR'], [2, 'isisBaro']]) { const s = [...g.efis.side, g.efis.isis][i]; if (!s.std) D(k, 1, 'pull'); }
    // Chống băng: bật khi vào mây lạnh, tắt khi ra được một phút
    if (!env.onGround && ac.surf.gearUp) { if (env.icing) this.ice = sim.time; const on = this.ice && sim.time - this.ice < 60 ? 'ON' : 'OFF'; set('engAi1', on); set('engAi2', on); if (ac.ice.wing > .2 || on === 'OFF') set('wingAi', ac.ice.wing > .2 ? 'ON' : 'OFF'); }
    // Bay lại một lần, từ độ cao vô tuyến o.ga ft: TOGA, bớt một nấc flaps, lên dương thì thu càng, rồi xin vòng lại
    if (this.o.ga && fmc.ph === 'APPROACH' && env.raFt < this.o.ga && !f.touch) { this.o.ga = 0; this.gaT = sim.time; this.say('Bay lại'); }
    if (this.gaT && !env.onGround) {
      const t = sim.time - this.gaT, el = AIRPORTS.VVDL.elev / FT, up = f.h / FT > el + 1500; m.yaw = 0; m.pitch = af.engaged ? 0 : pit(af.fdP ?? 12); m.roll = af.engaged ? 0 : rol(af.fdR ?? 0); set('speedbrake', 0); this.thr(up ? 25 : 45, dt, 60);
      if (sw.flapLever === 'FULL') set('flapLever', '3'); if (env.vsFpm > 400 && env.raFt > 100) set('gearLever', 'UP'); if (t > 25 && !this.gaC && this.every('gaC', 8)) this.gaC = g.atc.call('GA');
      if (up && S) { if (sw.flapLever === '3' && f.ias > S.f + 2) set('flapLever', '2'); if (sw.flapLever === '2' && f.ias > S.f + 6 && ac.surf.real === '2') set('flapLever', '1'); if (sw.flapLever === '1' && f.ias > S.s + 2) set('flapLever', '0'); }
      if (g.flag.ga && up && af.lat !== 'NAV' && this.every('gaN', 5)) D('fcuHdg', 1, 'push'); if (g.flag.ga && sw.flapLever === '0' && af.lat === 'NAV' && af.ver === 'ALT') { this.gaT = 0; this.gaC = 0; }
      return;
    }
    // Hạ độ cao và tiếp cận
    const dg = fmc.distToGo(f) / 1852, U = sw.flapLever;
    if (!env.onGround && ['DESCENT', 'APPROACH', 'GO AROUND'].includes(fmc.ph) && !f.touch) {
      const ap = fmc.ph === 'APPROACH', fast = ap && f.ias > af.target + (sw.speedbrake ? 4 : 10); set('speedbrake', (af.drag || fast) && !['3', 'FULL'].includes(U) && env.raFt > 1500 ? .5 : 0);
      if (ap && S) {
        if (U === '0' && f.ias < Math.min(230, S.gd + 8)) set('flapLever', '1'); if (U === '1' && f.ias < Math.min(212, S.s + 4) && ac.surf.real !== '0' && dg < 11) set('flapLever', '2'); if (fast && dg < 10 && f.ias > af.target + 14 && f.ias < 240) set('gearLever', 'DN');
        if (dg < 7.5 && sw.gearLever !== 'DN' && f.ias < 230) set('gearLever', 'DN'); if (sw.gearLever === 'DN' && U === '1' && f.ias < 208) set('flapLever', '2'); if (U === '2' && ac.surf.gear[1] > .5 && f.ias < 190 && ac.surf.real === '2') set('flapLever', '3'); if (U === '3' && f.ias < 184 && ac.surf.real === '3') set('flapLever', 'FULL');
        if (['G/S', 'LAND'].includes(af.ver) && af.fcu.alt < 6100 && this.every('ga', 5)) { deck.set('fcuAltStep', '100'); for (let n = 0; n < 30 && af.fcu.alt < 6100; n++) D('fcuAlt', 1); }
      }
    }
    const L = AIRPORTS.VVDL.runways['09'], lb = L.trueBrg / DEG, c = (f.x - L.x) * Math.cos(lb) - (f.y - L.y) * Math.sin(lb);
    if (!env.onGround && !f.touch && fmc.ph === 'APPROACH' && env.raFt < 260 && dg < 3) {
      if (!this.o.auto) { if ((af.engaged || ac.apWarn) && this.every('disc', .7)) D('apDiscL');
        if (!af.engaged) { if (env.raFt > 58) { m.pitch = pit(af.fdP ?? 2.5); m.roll = rol(clamp(wrap180(L.trueBrg - clamp(c * .12, -8, 8) - f.track) * 1.6, -12, 12)); this.fl = f.pitch; } else { const want = -Math.max(140, env.raFt * 14 + 80), e = want - af.raV; this.fl = clamp((this.fl ?? f.pitch) + clamp(e * .009, -.6, 2.6) * dt, 0, 7); m.pitch = pit(this.fl + clamp(e * .003, -.6, 1.4)); m.roll = rol(clamp(wrap180(L.trueBrg - c * .15 - f.track) * 1.2, -5, 5)); m.yaw = clamp(wrap180(L.trueBrg - f.hdg) * .09, -.6, .6); } } }
      if (env.raFt < (this.o.auto ? 12 : 22)) this.thr(0, dt, 60);
    }
    // Chạm bánh rồi: đảo chiều, giữ tim, giảm tốc
    if (f.touch && !g.flag.vacated && env.onGround) {
      this.tdT ??= sim.time; m.roll = rol(0); this.fl = Math.max(-1, (this.fl ?? f.pitch) - 1.5 * dt); m.pitch = env.iasKt > 60 ? clamp((this.fl - f.pitch) * .1 - f.w[1] * .8, -.5, .5) : 0; m.yaw = clamp(wrap180(L.trueBrg - c * .4 - f.hdg) * .15 - f.w[2] * 2, -1, 1);
      if (kt > 70) { if (sw.thr1 < .5) { set('rev1', 'UP'); set('rev2', 'UP'); } this.thr(sw.rev1 === 'UP' ? -20 : 0, dt, 60); } else if (kt > 40) this.thr(sw.rev1 === 'UP' ? -4 : 0, dt); else if (sw.rev1 === 'UP') { this.thr(0, dt); if (sw.thr1 > -.5) { set('rev1', 'DOWN'); set('rev2', 'DOWN'); } } this.brake(kt < 60 && kt > 18 ? .32 : 0); if (af.engaged && this.every('disc', 1)) D('apDiscL');
    }
  }
}
