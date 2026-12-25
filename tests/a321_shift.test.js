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
