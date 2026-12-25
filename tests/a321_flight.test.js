// Bay trọn chuyến Tân Sơn Nhất tới Liên Khương từ tắt hẳn tới tắt hẳn, nhiều thời tiết và đường băng. CA=tên chạy một ca.
import test from 'node:test'; import assert from 'node:assert/strict'; import { crew } from '../tools/a321_crew.mjs';
const W = (windKt, windDir, rainMm = 0, o = {}) => ({ windKt, windDir, rainMm, ...o }), CASES = {
  quang: { rwy: '25L', wx: W(6, 250) }, mua: { rwy: '07R', wx: W(14, 60, 6, { turb: .3, gustKt: 20, vis: 3000, clouds: [{ base: 500, top: 3500, cover: .9 }] }) }, ngang: { rwy: '25L', wx: W(22, 356, 0, { turb: .25 }) },
  tudong: { rwy: '25R', auto: true, wx: W(8, 100, 3) }, toga: { rwy: '07L', toga: true, conf: '3', wx: W(15, 80) }, nang: { rwy: '25L', zfw: 72500, fuel: 9500, flap: '3', wx: W(10, 230, 0, { oat: 36, qnh: 1002 }) },
};
for (const [n, o] of Object.entries(CASES)) if (!process.env.CA || process.env.CA === n) test(`[lawNormal lawFlare] chuyến ${n}: ${o.rwy}, gió ${o.wx.windDir}/${o.wx.windKt}${o.wx.rainMm ? ', mưa' : ''}`, () => {
  const r = crew(o), t = r.touch, L = () => r.log.join('\n'); assert.deepEqual(r.faults, [], L()); assert.ok(!r.tail && r.tM < 10.5, 'đuôi ' + r.tM); assert.ok(t.vs > -480 && t.vs < -30, `chạm ${t.vs}\n` + L()); assert.ok(t.nz < 2, 'g ' + t.nz); assert.ok(r.along > 100 && r.along < 900, 'điểm chạm ' + r.along); assert.ok(Math.abs(r.cross) < 9, 'lệch tâm ' + r.cross); assert.ok(r.roll < 1900, 'lăn ' + r.roll); assert.ok(r.gsT < 2.6, 'tấm cản ' + r.gsT);
  assert.ok(r.xt < 1400, 'lệch tuyến ' + r.xt); assert.ok(r.dev < 900, 'lệch mặt cắt ' + r.dev); assert.ok(r.cab < 8000 && r.cab > 2500, 'cabin ' + r.cab); assert.ok(r.stab.gear && Math.abs(r.stab.ias - r.stab.tgt) < 10, 'chưa ổn định ở 1.000 ft: ' + JSON.stringify(r.stab)); assert.ok(r.used > 1200 && r.used < 2400, 'dầu ' + r.used);
  for (const w of ['1000', 'hundredAbove', 'minimum', '100', '50', '20']) assert.equal(r.heard.filter(x => x === w).length, 1, 'tiếng ' + w); assert.ok(!r.heard.some(x => ['pullup', 'sinkrate', 'terrain', 'gear', 'flaps', 'dontsink', 'bank', 'speed', 'pitch', 'dual'].includes(x)), 'cảnh báo lạ: ' + r.heard.filter(x => !/^\d+$/.test(x)));
});
