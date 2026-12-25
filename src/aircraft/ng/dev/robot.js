// Người chơi máy: chỉ dùng nút và cần lái như người thật. Dùng để kiểm thử cả ca bay, trong Node lẫn trong trình duyệt.
import { AIRPORTS } from '../../../avionics/navdata.js'; import { FT, KT, wrap180 } from '../../../flight/geo.js'; import { clamp } from '../../../systems/atmos.js'; import { tuneSteps } from '../procs/procs.js'; import { FREQ } from '../../../game/atc.js'; import { follow } from '../../../game/taxi.js';
export class Robot {
  constructor(g, o = {}) { this.g = g; this.o = o; this.t = 0; this.w = 0; this.tr = 0; this.last = {}; this.log = []; this.say = o.say || (() => {}); }
  every(k, s) { const t = this.g.sim.time; if ((this.last[k] ?? -1e9) + s > t) return false; this.last[k] = t; return true; }
  brake(v) { this.g.ac.surf.pedal = [v, v]; } thr(v) { const s = this.g.sw; for (const k of ['throttle1', 'throttle2']) this.g.ac.set(k, clamp(s[k] + clamp(v - s[k], -.01, .01), 0, 1)); }
  step(dt) {
    const { g } = this, { sim, deck, ac, sw, f, env, af, fmc, atc, efis } = g, man = sim.man; if (g.over) return; this.w -= dt; const P = g.phase.id, st = g.step_; this.fly(dt);
    if (this.w > 0) return; this.w = .5;
    // Vô tuyến
    if (atc.st === 'reply' && atc.opts) { if (!this.rw) this.rw = 4; else if (--this.rw === 1) { this.rw = 0; const k = this.o.wrong?.has(atc.cur.id) && !this['w' + atc.cur.id] ? (this['w' + atc.cur.id] = 1, atc.opts.findIndex(o => !o.ok)) : atc.opts.findIndex(o => o.ok); atc.reply(k); } return; } this.rw = 0;
    const c = atc.cur; if (atc.st === 'idle' && c) { const w = c.when(g), need = c.who === 'p' ? w === true || w && typeof w !== 'string' : !!w || true, ph = { CLR: ['PREFLIGHT'], PUSH: ['BEFORE_START'], TAXI: ['TAXI'] }[c.id]; const active = Math.abs(sim.radios.vhf[0].act - FREQ[c.f][0]) < .003; if (need && (!ph || ph.includes(P) && (c.id !== 'PUSH' || st?.id === 'push'))) { if (!active) { if ((c.who === 'p' || !atc.done.size || true) && ac.elec.batBus) tuneSteps(deck, 0, FREQ[c.f][0]); return; } if (c.who === 'p') { const q = atc.calls().find(z => z.id === c.id); if (q && !q.no && this.every('call', 8)) atc.call(c.id); } } }
    // Các bước có thao tác sẵn
    if (st && this.every('do' + st.key, 3)) this.do_(st, P);
    // Checklist
    if (!st && g.phase.check && g.checks[g.phase.check] === undefined || g.phase.check && !st) { const L = g.checkItems(g.phase.check), bad = L.filter(i => !i.ok); if (!bad.length) { g.checkDone(g.phase.check); this.say('Checklist ' + g.phase.check + ' xong'); } else if (this.every('ck' + g.phase.check, 60)) this.say('CHECKLIST KẸT ' + g.phase.check + ': ' + bad.map(b => `${b.ch} [${b.now}] cần ${b.rs}`).join('; ')); }
  }
  do_(s, P) {
    const { g } = this, { sim, deck, ac, sw, f, af, fmc, efis } = g, D = (id, d) => deck.act(id, d), key = s.key, E = ac.engines;
    switch (key) {
      case 'PUSH.stop': ac.surf.pedal = [0, 0]; if (g.flag.pushed) { ac.surf.pedal = [.5, .5]; deck.set('parkBrake', 'ON'); } return;
      case 'PUSH.s2': case 'PUSH.s1': if (key === 'PUSH.s1' && E[1].n2 < 58) return; if (g.flag.pushed) s.run(deck, g); return;
      case 'PUSH.l2': if (E[1].n2 > 25 && E[1].n1 > .5) s.run(deck, g); return; case 'PUSH.l1': if (E[0].n2 > 25 && E[0].n1 > .5) s.run(deck, g); return;
      case 'PREFLIGHT.nav': tuneSteps(deck, 0, 110.9, 'nav'); tuneSteps(deck, 1, 110.9, 'nav'); return;
      case 'CRUISE.vref': for (const k of ['cdu:INITREF', 'cdu:R2', 'cdu:R4']) D(k); if (!fmc.apprRef?.vref) this.say('VREF chưa vào: ' + (sim.cdu.err || '')); return;
      case 'CRUISE.ils': for (const n of [0, 1]) if (Math.abs(sim.radios.nav[n].act - 110.9) > .01) tuneSteps(deck, n, 110.9, 'nav'); for (const [i, k] of [[0, 'mcpCrsL'], [1, 'mcpCrsR']]) for (let n = 0; n < 360 && af.mcp.crs[i] !== 87; n++) D(k, Math.sign(wrap180(87 - af.mcp.crs[i]))); return;
      case 'DESCENT.q': if (efis.std) D('efisStd'); for (let n = 0; n < 60 && Math.abs(efis.baro - g.plan.wx.arr.qnh) > .5; n++) D('efisBaro', Math.sign(g.plan.wx.arr.qnh - efis.baro)); return;
      case 'DESCENT.l10': if (f.h / FT < 10000) s.run(deck, g); return;
      case 'SHUTDOWN.cut': if (sim.time - (this.tdT || 0) > 150) s.run(deck, g); return;
      case 'AFTER_LDG.park': if (g.flag.onStand) { ac.surf.pedal = [.6, .6]; deck.set('parkBrake', 'ON'); } return;
      case 'APPROACH.sb': if (sw.gearLever === 'DN') s.run(deck, g); return;
      case 'TAKEOFF.gear': if (g.env.raFt > 60) s.run(deck, g); return;
      case 'SECURE.apu': if (sw.apuGenL !== undefined) deck.set('apu', 'OFF'); return;
      case 'CLIMB.cmd': case 'CLIMB.goff': case 'CLIMB.stoff': if (g.env.raFt > 900 && (key !== 'CLIMB.goff' || ac.surf.gearUp)) s.run(deck, g); return;
    }
    if (s.c[0]?.startsWith?.('cdu:')) { const lc = JSON.stringify(sim.cdu.page ?? ''); for (const k of s.c) { D(k); if (sim.cdu.err) { this.say(`CDU ${key} phím ${k}: ${sim.cdu.err}`); break; } } return; }
    s.run?.(deck, g);
  }
  fly(dt) {
    const { g } = this, { sim, deck, ac, sw, f, env, af, fmc } = g, m = sim.man, E = ac.engines, P = g.phase.id, kt = f.gs / KT, D = (id, d) => deck.act(id, d); const pit = th => clamp((th - f.pitch) * .09 - f.w[1] * 1.7, -1, 1), rol = bk => clamp((bk - f.roll) * .03 - f.w[0] * .7, -1, 1);
    // Thử cánh lái
    if (P === 'BEFORE_TAXI' && g.flag.ctl !== 63 && g.step_?.id === 'ctl') { const k = Math.floor(sim.time) % 6; m.pitch = k === 0 ? 1 : k === 1 ? -1 : 0; m.roll = k === 2 ? 1 : k === 3 ? -1 : 0; m.yaw = k === 4 ? 1 : k === 5 ? -1 : 0; return; }
    // Lăn
    const taxiOut = P === 'TAXI' || P === 'TAKEOFF' && !g.done('TKOF'), taxiIn = P === 'AFTER_LDG' || P === 'LANDING' && f.touch && kt < 32;
    if (env.onGround && (taxiOut && g.done('TAXI') || taxiIn) && g.route) { m.pitch = m.roll = 0; if (sw.parkBrake === 'ON' && !(g.flag.onStand)) deck.set('parkBrake', 'OFF');
      const p = g.local(g.apt), R = g.route, F = follow(R.pts, p, g.ri || 0, 5), i = F.i, a = Math.atan2(F.aim[0] - p[0], F.aim[1] - p[1]) * 57.2958; let turn = 0; for (let k = 4; k < 20; k += 4) { const A = R.pts[Math.min(R.pts.length - 1, i + k)], B = R.pts[Math.min(R.pts.length - 1, i + k + 3)], C = R.pts[Math.min(R.pts.length - 1, i + k - 3)]; if (A !== B && A !== C) turn = Math.max(turn, Math.abs(wrap180((Math.atan2(B[0] - A[0], B[1] - A[1]) - Math.atan2(A[0] - C[0], A[1] - C[1])) * 57.2958))); }
      const e = F.left > 14 ? wrap180(a - f.hdg) : 0; m.tiller = clamp(e / 38, -1, 1); m.yaw = 0; let v = turn > 24 ? 7 : turn > 10 ? 11 : 19; if (taxiOut && !g.done('LINEUP')) v = Math.min(v, g.toHold < 25 ? 0 : 3 + g.toHold * .12, g.route.cross && !g.done('CROSS') ? g.toCross < 30 ? 0 : 3 + g.toCross * .1 : 99); if (taxiOut && g.done('LINEUP')) { if (F.left < 12 || g.onRunway() && Math.abs(wrap180(f.hdg - AIRPORTS.VVTS.runways[g.plan.dep].trueBrg)) < 2.5 && F.left < 60) v = 0; } if (taxiIn) { if (g.flag.onStand) v = 0; else if (g.flag.vacated && !g.done('TAXIIN')) v = 0; else if (F.left < 40 && g.along !== undefined) v = Math.min(v, g.along > -1.2 ? 0 : 1 - g.along * .13); else v = Math.min(v, 2 + F.left * .12); }
      const er = v - kt; if (v === 0) { this.thr(0); this.brake(kt > .05 ? .35 : .3); } else { this.thr(clamp(.06 + er * .03, 0, .22)); this.brake(er < -2.5 ? clamp(-er * .04, 0, .4) : 0); } this.acc = 0; return; }
    if (P === 'TAKEOFF' && !g.done('TKOF')) { this.thr(0); this.brake(.3); return; }
    const pre = g.steps().filter(s => ['ldg', 'tara', 'arm'].includes(s.id)).every(s => s.ok);
    if (P === 'TAKEOFF' && g.done('TKOF') && (pre || !env.onGround)) { const R = AIRPORTS.VVTS.runways[g.plan.dep], b = R.trueBrg / 57.2958, dx = f.x - R.x, dy = f.y - R.y, xt = dx * Math.cos(b) - dy * Math.sin(b); m.tiller = 0; this.brake(0);
      if (af.at !== 'N1' && af.at !== 'THR HLD' && env.onGround && kt < 60) { this.thr(.36); if (E.every(e => e.n1 > 38)) this.stab = (this.stab || 0) + dt; if (this.stab > 2 && this.every('toga', 5)) D('toga'); }
      if (env.onGround) m.yaw = clamp(wrap180(R.trueBrg - xt * .5 - f.hdg) * .2 - f.w[2] * 2, -1, 1); else m.yaw = 0; m.roll = env.onGround ? 0 : rol(af.fdR ?? 0); if (f.ias >= fmc.to.vr) { this.th = Math.min(env.raFt > 400 ? (af.fdP ?? 14) : 14, (this.th ?? f.pitch) + 2.6 * dt); m.pitch = pit(env.raFt > 400 ? af.fdP ?? 12 : this.th); } else { m.pitch = 0; this.th = f.pitch; } if (env.raFt > 850 && !af.engaged && this.every('cmd', 3)) { D('cmdA'); } if (af.engaged) m.pitch = m.roll = 0; }
    if (P === 'CLIMB') { if (!af.engaged) { m.pitch = pit(af.fdP ?? 10); m.roll = rol(af.fdR ?? 0); if (env.raFt > 850 && this.every('cmd', 3)) D('cmdA'); } else m.pitch = m.roll = 0; for (const [v, p] of [[185, '1'], [205, '0']]) if (f.ias > v && +sw.flapLever > +p) { deck.set('flapLever', p); break; } }
    if (['CLIMB', 'CRUISE'].includes(P) && f.h / FT > 13124 && !g.efis.std && fmc.phase !== 'DES' && this.every('std', 5)) D('efisStd');
    const dg = fmc.distToGo(f) / 1852;
    if (['CRUISE', 'DESCENT', 'APPROACH'].includes(P) && !env.onGround) {
      if (fmc.phase === 'DES') { if (sw.gearLever !== 'DN') { if (fmc.drag && sw.speedbrake < .5) ac.set('speedbrake', .6); if (!fmc.drag && sw.speedbrake > .1) ac.set('speedbrake', 0); } if (f.ias < 235 && dg < 20 && +sw.flapLever < 5) deck.set('flapLever', f.ias < 215 ? '5' : '1'); }
      const L = fmc.legs[fmc.idx]?.id; if (g.done('ILS') && ['DL900', 'FAF09', 'RW09'].includes(L) && af.armR !== 'VOR/LOC' && af.roll !== 'VOR/LOC' && this.every('app', 8)) D('mcpApp');
      if (af.roll === 'VOR/LOC' && !this.i180) { this.i180 = 1; if (af.vnavSpd) D('mcpSpdIntv'); this.spd(180); } if (af.pitch === 'G/S') { this.spd(this.sel || 170); if (af.mcp.alt < 6100 && !this.ga) { for (let n = 0; n < 60 && af.mcp.alt < 6100; n++) D('mcpAltSel', 1); this.ga = 1; } if (f.ias < 230 && sw.gearLever !== 'DN') deck.set('gearLever', 'DN'); if (f.ias < 192 && sw.gearLever === 'DN' && +sw.flapLever < 15) deck.set('flapLever', '15'); if (f.ias < 172 && +sw.flapLever === 15) { deck.set('flapLever', '30'); this.sel = fmc.apprRef.vref + 5; } } }
    if (['APPROACH', 'LANDING'].includes(P) || g.done('ILS') && env.raFt < 460 && dg < 5) if (!f.touch && env.raFt < 460) { const L = AIRPORTS.VVDL.runways['09'], lb = L.trueBrg / 57.2958, xt = (f.x - L.x) * Math.cos(lb) - (f.y - L.y) * Math.sin(lb); if (af.engaged && this.every('disc', .7)) D('apDisc'); else if (af.warnAp && this.every('disc', .7)) D('apDisc'); if (env.raFt > 48) { m.pitch = pit(af.fdP ?? 2.5); m.roll = rol(clamp(wrap180(L.trueBrg - clamp(xt * .12, -8, 8) - f.track) * 1.6, -15, 15)); this.th = f.pitch; } else { const want = -Math.max(130, env.raFt * 13 + 90), e = want - env.vsFpm; this.th = clamp(this.th + clamp(e * .010, -1.2, 3) * dt, 0, 7.5); m.pitch = pit(this.th + clamp(e * .0032, -1.2, 2.2)); m.roll = rol(clamp(wrap180(L.trueBrg - xt * .15 - f.track) * 1.2, -5, 5)); m.yaw = clamp(wrap180(L.trueBrg - f.hdg) * .08, -.5, .5); if (env.raFt < 22) this.thr(0); } }
    if (f.touch && !g.flag.vacated) { this.tdT ??= sim.time; const L = AIRPORTS.VVDL.runways['09'], lb = L.trueBrg / 57.2958, c = (f.x - L.x) * Math.cos(lb) - (f.y - L.y) * Math.sin(lb); for (const k of ['throttle1', 'throttle2']) ac.set(k, 0); if (af.at && this.every('atd', 1)) D('atDisc'); m.roll = rol(0); this.th = Math.max(-1, (this.th || 0) - 1.2 * dt); m.pitch = env.iasKt > 70 ? pit(this.th) : 0; m.yaw = clamp(wrap180(L.trueBrg - c * .4 - f.hdg) * .15 - f.w[2] * 2, -1, 1); const rv = kt > 70 ? .8 : 0; if (sw.reverse1 !== rv) { ac.set('reverse1', rv); ac.set('reverse2', rv); } this.brake(kt < 60 && kt > 18 ? .2 : 0); if (kt < 32 && sw.speedbrake > .9 && !g.route) this.brake(.1); }
  }
  spd(v) { const { af } = this.g; for (let n = 0; n < 200 && af.mcp.spd !== v; n++) if (!this.g.deck.act('mcpSpdSel', Math.sign(v - af.mcp.spd))) break; }
}
