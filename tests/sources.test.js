// Những điều kiện đối chiếu được từ nguồn V và F trong sources.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { running } from './helpers.js';
const fly = r => { Object.assign(r.env, { onGround: false, iasKt: 250, gsKt: 280, wheelKt: 0, altFt: 12000, raFt: 9000, oatC: 5 }); r.set({ throttle1: 0.6, throttle2: 0.6 }); return r.run(2); };
const clear = r => { r.ac.press('masterCaution'); return r.run(0.2); };
test('một bơm bình cánh tắt: đèn sáng, chưa gọi MASTER CAUTION, six-pack mới hiện; hai bơm thì gọi', () => {
  const r = clear(fly(running())); r.set({ fuelL1Aft: 'OFF' }).run(3); assert.ok(r.L('FUEL 1 AFT LOW PRESSURE')); assert.ok(!r.ac.warn.mc);
  r.ac.press('sixPack'); assert.ok(r.ac.warn.grp.has('FUEL')); r.run(1); assert.ok(r.ac.warn.grp.has('FUEL'), 'nhóm phải còn sáng'); clear(r);
  r.set({ fuelL1Fwd: 'OFF' }).run(3); assert.ok(r.ac.warn.mc); assert.ok(r.ac.warn.grp.has('FUEL'));
});
test('bơm bình giữa mất áp: phải sáng 10 giây mới gọi MASTER CAUTION', () => {
  const r = clear(fly(running())); r.ac.fuel.q.c = 0; r.set({ fuelCtrL: 'ON' }).run(5); assert.ok(r.L('CTR L LOW PRESSURE')); assert.ok(!r.ac.warn.grp.has('FUEL')); r.run(7); assert.ok(r.ac.warn.grp.has('FUEL'));
});
test('nút thử quá tốc và rung cần bị khoá khi đang bay', () => {
  const r = running(); r.ac.sw.machTest1 = r.ac.sw.stallTest1 = 'IN'; r.ac.warn.step(r.ac, r.env, .05); assert.ok(r.ac.warn.aural.overspeed && r.ac.warn.aural.shaker);
  fly(r); r.ac.sw.machTest1 = r.ac.sw.stallTest1 = 'IN'; r.ac.warn.step(r.ac, r.env, .05); assert.ok(!r.ac.warn.aural.overspeed && !r.ac.warn.aural.shaker);
});
test('FLT CONTROL ở STBY RUD thì đèn LOW PRESSURE tắt', () => { const r = running(); r.set({ fltCtlA: 'OFF' }).run(2); assert.ok(r.L('FLT CONTROL A LOW PRESSURE')); r.set({ fltCtlA: 'STBY' }).run(3); assert.ok(!r.L('FLT CONTROL A LOW PRESSURE')); });
test('còn một pack trên không, đã thu flap: tự lên lưu lượng cao; dưới đất thì không', () => { const r = running(); r.set({ packR: 'OFF' }).run(2); assert.ok(!r.ac.air.packHigh[0]); fly(r); r.run(2); assert.ok(r.ac.air.packHigh[0]); });
test('pack HIGH làm quạt tuần hoàn dừng', () => { const r = fly(running()); assert.deepEqual(r.ac.air.recirc, [true, true]); r.set({ packL: 'HIGH' }).run(1); assert.deepEqual(r.ac.air.recirc, [false, true]); r.set({ packR: 'HIGH' }).run(1); assert.deepEqual(r.ac.air.recirc, [false, false]); Object.assign(r.env, { onGround: true }); r.run(1); assert.deepEqual(r.ac.air.recirc, [false, true]); });
test('TRIM AIR OFF: buồng lái giữ nhiệt riêng, hai khoang khách theo trung bình', () => { const r = running({ tempCont: 0.9, tempFwd: 0, tempAft: 1, trimAir: 'OFF' }); r.run(2400); const t = r.ac.air.cabT; assert.ok(Math.abs(t[1] - t[2]) < 0.5, t.join()); assert.ok(t[0] > t[1] + 2, t.join()); });
