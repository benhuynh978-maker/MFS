// Dựng Hạc 220 đang bay hoặc đang ở đầu băng, máy đã nổ, để thử luật lái, tự lái và FMGC.
import { Sim } from '../src/aircraft/a321/sim.js'; import { CONF } from '../src/aircraft/a321/systems/surfaces.js'; import { AIRPORTS } from '../src/avionics/navdata.js'; import { FT } from '../src/flight/geo.js'; import { hot, S } from './a321_util.js'; export { S };
export const D09 = AIRPORTS.VVDL.runways['09'], R25 = AIRPORTS.VVTS.runways['25L'], ROUTE = { from: 'VVTS', to: 'VVDL', depRwy: '25L', sid: 'ANTRI2D', star: 'DILIN2E', trans: 'ANTRI', appr: 'ILSX09' };
export function base(o = {}) {
  const s = new Sim({ terrain: o.terrain, wx: { windKt: 0, windDir: 0, upperKt: 0, turb: 0, oat: 15, qnh: 1013.25, ...o.wx } }), [a] = hot(); s.ac = a; s.f.ac = a; s.f.zfw = (o.kg ?? 75000) - a.fuel.total;
  if (o.route !== false) { s.fm.posInit = true; s.fm.ci = 30; s.fm.crz = 23000; s.fm.direct(ROUTE); Object.assign(s.fm.w, { zfw: s.f.zfw, zfwcg: 27, block: Math.round(a.fuel.total) }); s.fm.to.flaps = '2'; Object.assign(s.fm.to, s.fm.calcTo(27), { flex: 50 }); } s.efis.baroKnob(0, 'push'); s.efis.baroKnob(1, 'push'); const r = o.rwy ?? R25; if (o.place !== false) s.f.place(r.x + Math.sin(r.trueBrg / 57.2958) * 60, r.y + Math.cos(r.trueBrg / 57.2958) * 60, r.trueBrg); return s;
}
// Đang bay: ias, alt ft, hdg, conf, gear 0/1, kg, thr
export function air(o = {}) {
  const s = base(o), { ac, f, env, fm } = s, c = o.conf ?? '0', u = ac.surf, [sl, fl] = CONF[c]; f.fly(o.x ?? 60000, o.y ?? 60000, (o.alt ?? 8000) * FT, o.hdg ?? 90, o.ias ?? 250, o.pitch ?? 3); Object.assign(env, { onGround: false, gpu: false, raFt: o.alt ?? 8000, altFt: o.alt ?? 8000, iasKt: o.ias ?? 250, oatC: 5 }); Object.assign(u, { gear: [1, 1, 1], wowAny: false }); ac.step(env, 1 / 60); S(ac, { flapLever: c === '1+F' ? '1' : c, parkBrk: 'OFF', gearLever: o.gear ? 'DN' : 'UP', xpdrMode: 'AUTO', thr1: o.thr ?? 12, thr2: o.thr ?? 12 }); Object.assign(u, { slat: sl, flap: fl, conf: c, lv: c === '1+F' ? '1' : c, gear: o.gear ? [1, 1, 1] : [0, 0, 0], airT: 60, gndT: 0 });
  fm.ph = o.ph ?? 'CLIMB'; fm.idx = o.idx ?? 3; s.laws.air = 1; s.afs.airT = 60; s.afs.fcu.sel = false; s.efis.isis.att0 = 200; f.air0 = 60; ac.sw.pitchTrim = 1; if (o.settle !== 0) run(s, o.settle ?? 6); return s;
}
export function run(s, t, cb) { for (let i = 0; i < Math.round(t * 60); i++) { cb?.(i / 60); s.tick(); } return s; }
export function until(s, p, max = 60, cb) { let t = 0; while (!p()) { cb?.(t); s.tick(); if ((t += 1 / 60) > max) throw new Error(`Quá ${max} giây: ${p} ias ${s.f.ias.toFixed(0)} alt ${(s.f.h / FT).toFixed(0)} ${s.afs.ver}/${s.afs.lat}`); } return t; }
export const alt = s => s.f.h / FT, act = (s, id, how = 'push', d) => s.afs.act(id, how, s.x, d), turn = (s, id, n) => { for (let i = 0; i < Math.abs(n); i++) act(s, id, 'turn', Math.sign(n)); }, fma = (s, i) => s.afs.fma[i].flatMap(c => c[4] ? c[4].map(q => q[0]) : [c[0]]);
// Đang bay ổn định theo tự lái, tự động ga
export function auto(o = {}) { const s = air({ thr: 25, ...o }); if (!act(s, 'athr')) throw new Error(s.afs.why); s.afs.fcu.alt = o.fcuAlt ?? 9000; if (!act(s, 'ap1')) throw new Error(s.afs.why); run(s, 1); return s; }
// Bay tay xuống dốc 3 độ, giữ tốc độ bằng cần ga, tới độ cao vô tuyến cho trước
export function down(s, ra, v = 145) { let I = s.ac.sw.thr1; until(s, () => s.env.raFt < ra, 120, () => { const e = v - s.f.ias; I = Math.max(2, Math.min(24, I + e * .004)); const t = Math.max(0, Math.min(25, I + e * .9)); S(s.ac, { thr1: t, thr2: t }); s.man.pitch = Math.max(-.4, Math.min(.4, (-3 - s.laws.gamma(s.f)) * .12)); s.man.roll = -s.f.roll * .03; }); s.man.pitch = s.man.roll = 0; return s; }
