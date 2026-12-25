// Cả ca bay Hạc 220 qua đúng luồng trò chơi, tổ bay máy chỉ dùng nút và cần như người thật. Đúng quy trình thì sạch, sai thì có hậu quả.
import test from 'node:test'; import assert from 'node:assert/strict'; import { shift } from '../tools/shift.mjs';
const only = process.env.CA, T = (k, n, f) => test(n, { skip: only && only !== k }, f), bay = o => { const r = shift({ ac: 'a321', wx: 'clear', rwy: '25L', ...o }); return { ...r, q: r.g.log.report(), err: r.g.log.report().errs.filter(e => e.pts) }; };
const sach = (r, vs = 400) => { assert.ok(r.ok, r.out.at(-1)); assert.deepEqual(r.err.map(e => e.text), []); assert.deepEqual(r.q.faults, []); assert.ok(r.q.td.vs < vs && r.q.td.nz < 1.9, `chạm ${r.q.td.vs} ${r.q.td.nz}`); };
T('mua', 'mưa rào 07R: đủ pha từ cấp điện tới tắt máy, không lỗi', () => sach(bay({ wx: 'rain', rwy: '07R' })));
T('dem', 'gió ngang ban đêm: không lỗi, chạm gần tim', () => { const r = bay({ wx: 'xwind', rwy: undefined, hour: 20 }); sach(r); assert.ok(Math.abs(r.q.td.cross) < 9, r.q.td.cross); });
T('gio', 'gió giật cắt ngang, chuyến từng lệch 11 m vì trim lái hướng đuổi theo gió: chạm gần tim, trim về 0', () => { let rt = 0; const r = bay({ wx: 'xwind', rwy: undefined, seed: 31683, hour: 12.5, onTick: g => { if (g.sim.af.engaged && g.phase.id === 'APPROACH') rt = Math.max(rt, Math.abs(g.sw.rudTrim || 0)); } }); sach(r); assert.ok(Math.abs(r.q.td.cross) < 6, r.q.td.cross); assert.ok(rt < .3, 'trim ' + rt); });
T('tudong', 'mây thấp, hạ cánh tự động hai AP', () => sach(bay({ wx: 'lowcloud', auto: true })));
T('baylai', 'bay lại ở 350 ft: làm lại bước tiếp cận, bật lại APPR, hạ cánh lần hai, không trừ điểm', () => {
  const thay = []; const r = bay({ ga: 350, onTick: g => { if (g.phase.id !== thay.at(-1)) thay.push(g.phase.id); } }); sach(r); assert.ok(r.g.flag.ga); assert.equal(thay.filter(p => p === 'APPROACH').length, 2); assert.ok(r.g.latched.has('DESCENT.react')); assert.ok(r.q.errs.some(e => e.text.startsWith('Bay lại')));
});
T('pitot', 'quên bao pitot: chỉ bộ 1 sai, làm theo ECAM thì vẫn bay trọn, bị trừ điểm vì quên', () => { const r = bay({ defects: ['pitot'] }); assert.ok(r.ok); assert.deepEqual(r.err.map(e => /pitot/.test(e.text)), [true]); assert.equal(r.g.sw.adr1, 'OFF'); assert.equal(r.g.sw.swAir, 'CAPT 3'); });
T('chot', 'quên chốt càng: càng không thu được sau cất cánh', () => { const r = bay({ defects: ['pin'], max: 1000 }); assert.ok(!r.g.env.onGround && r.g.sw.gearLever === 'UP'); assert.ok(r.g.ac.surf.gear.some(g => g > .99)); assert.ok(r.err.some(e => /[Cc]hốt càng/.test(e.text))); });
// Khoảng cách từ p tới đoạn vạch gần nhất và góc lệch của hướng h (độ) so với đoạn đó, tính trên các đoạn cách p không quá 1 m
const toi = (A, p, h) => { let r = [1e9, 0]; for (const l of A.lines) for (let i = 1; i < l.pts.length; i++) { const [a, b] = [l.pts[i - 1], l.pts[i]], u = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...u); if (L < .5) continue; const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]) / L / L)), d = Math.hypot(p[0] - a[0] - u[0] * t, p[1] - a[1] - u[1] * t); if (d < r[0]) { let e = (Math.atan2(u[0], u[1]) * 57.29578 - h) % 180; if (e > 90) e -= 180; if (e < -90) e += 180; r = [d, e]; } } return r; };
T('vach', 'đẩy lùi đặt cả hai càng lên tim đường lăn, pha lăn tới điểm chờ không treo, vào bến theo vạch', () => {
  let day, taxi, truoc = '', lech = 0; const r = bay({ onTick: g => {
    const G = g.P.geom, at = k => g.local('VVTS', g.f.x, g.f.y, k); if (!day && g.flag.pushed && !g.sim.push && g.f.gs < .05) day = [at(G.nose), at(G.nose - G.base)].map(p => toi(g.nets.VVTS.A, p, g.f.hdg));
    if (truoc === 'TAXI' && g.phase.id !== 'TAXI') taxi = [g.toHold, !!g.passed]; truoc = g.phase.id;
    if (g.flag.tugOff && g.route?.stand && g.env.onGround) { const p = g.local('VVDL', g.f.x, g.f.y, G.nose), s = g.route.stand; if (Math.hypot(p[0] - s.p[0], p[1] - s.p[1]) < 40) lech = Math.max(lech, toi(g.nets.VVDL.A, p, g.f.hdg)[0]); }
  } }); sach(r); assert.ok(day, 'chưa thấy lúc đẩy xong'); for (const [d, e] of day) { assert.ok(d < .6, `lệch vạch ${d.toFixed(2)} m`); assert.ok(Math.abs(e) < 2, `lệch hướng ${e.toFixed(1)} độ`); }
  assert.ok(taxi && !taxi[1] && taxi[0] > 20, `chuyển pha khi còn cách điểm chờ ${taxi}`); assert.ok(lech > 0 && lech < 1.5, `mũi lệch vạch bến ${lech.toFixed(2)} m`);
});
