// Cả ca bay qua đúng luồng trò chơi: đúng quy trình thì sạch, sai thì có hậu quả thật.
import test from 'node:test'; import assert from 'node:assert/strict'; import { shift } from '../tools/shift.mjs';
const [, , ] = process.argv, only = process.env.CA; const T = (k, n, f) => test(n, { skip: only && only !== k }, f);
T('clear', 'ca bay trời quang 25L: đủ 16 pha, không lỗi, hạ cánh êm', () => { const r = shift({ wx: 'clear', rwy: '25L' }), q = r.g.log.report(); assert.equal(r.g.phase.id, 'SECURE'); assert.ok(r.g.over); assert.ok(q.score >= 97, 'điểm ' + q.score); assert.ok(q.td.vs < 420); assert.deepEqual(q.faults, []); });
T('rain', 'ca bay mưa rào 07R: vẫn trọn vẹn', () => { const r = shift({ wx: 'rain', rwy: '07R' }), q = r.g.log.report(); assert.equal(r.g.phase.id, 'SECURE'); assert.ok(q.score >= 88, 'điểm ' + q.score); });
T('pin', 'quên chốt càng: càng không thu được sau cất cánh', () => { const r = shift({ wx: 'clear', rwy: '25L', defects: ['pin'], max: 1500 }); assert.ok(!r.g.env.onGround); assert.ok(r.g.ac.surf.gear.some(g => g > .99)); assert.ok(r.g.log.report().errs.some(e => /[Cc]hốt càng/.test(e.text))); });
import { FlightLog } from '../src/game/log.js';
T('std', 'nhật ký: STD quá sớm khi leo và quên về QNH khi hạ là hai lỗi khác nhau', () => {
  const g = shift({ wx: 'clear', rwy: '25L', max: 1500 }).g, h = g.f.h, L = new FlightLog(g), fly = (ft, std) => { g.f.h = ft * .3048; g.sim.efis.std = std; for (let i = 0; i < 25; i++) L.step(1); }, has = s => L.E.some(e => e.text.includes(s));
  fly(9000, false); assert.ok(!has('STD')); fly(10200, true); assert.ok(has('Đặt STD khi chưa qua')); assert.ok(!has('còn ở STD')); fly(14000, true); fly(10200, false); assert.ok(!has('còn ở STD')); fly(10200, true); assert.ok(has('còn ở STD')); g.f.h = h;
});
