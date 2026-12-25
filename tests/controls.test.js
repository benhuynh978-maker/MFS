// Khoá liên động cần ga và cần đẩy ngược
import test from 'node:test'; import assert from 'node:assert/strict'; import { running } from './helpers.js';
test('cần đẩy ngược bị khoá khi ga chưa về idle; đang đẩy ngược thì ga không tiến được', () => {
  const r = running(), s = r.ac.sw; r.set({ throttle1: 0.5, throttle2: 0.5 }); r.set({ reverse1: 0.6, reverse2: 0.6 }); assert.equal(s.reverse1, 0); assert.equal(s.reverse2, 0);
  r.set({ throttle1: 0, throttle2: 0 }); r.set({ reverse1: 0.6, reverse2: 0.6 }); assert.equal(s.reverse1, 0.6);
  r.set({ throttle1: 0.7 }); assert.ok(s.throttle1 <= 0.04, 'ga vẫn phải nằm ở idle'); r.set({ reverse1: 0 }); r.set({ throttle1: 0.7 }); assert.equal(s.throttle1, 0.7);
});
import { FlightModel } from '../src/aircraft/ng/flight/model.js'; import { keyPitch } from '../src/flight/assist.js';
test('lái bằng phím: giữ kéo 1,2 giây thì mũi lên 2 tới 5 độ, nhả ra vọt lố dưới 1 độ rồi giữ yên', () => {
  const r = running(), T = 1 / 60, f = new FlightModel(r.ac), m = { pitch: 0 }, st = { p: 3 }, c = { pitch: 0, roll: 0, yaw: 0, tiller: 0 }; f.zfw = 57000; r.env.onGround = false; r.set({ gearLever: 'UP', throttle1: .55, throttle2: .55, parkBrake: 'OFF' }); f.fly(0, 0, 1500, 90, 250, 3);
  const go = (t, P, cb) => { for (let i = 0; i < t / T; i++) { keyPitch(st, m, f, P, T); if (Math.abs(m.pitch) > .06) r.ac.set('stabTrim', r.ac.sw.stabTrim + m.pitch * T * .22); c.pitch = m.pitch; c.roll = Math.max(-1, Math.min(1, -f.roll * .03 - f.w[0] * .6)); f.step(c, r.env, T); r.ac.step(r.env, T); cb?.(); } };
  go(30, 0); const a = f.pitch; go(1.2, 1); const b = f.pitch; assert.ok(b - a > 1.8 && b - a < 5, 'mũi lên ' + (b - a)); let hi = b; go(5, 0, () => hi = Math.max(hi, f.pitch)); assert.ok(hi - b < 1.2, 'vọt lố ' + (hi - b)); assert.ok(Math.abs(f.pitch - hi) < 1, `giữ ${f.pitch} ${hi}`);
});
import { readFileSync } from 'node:fs'; import { TaxiNet } from '../src/game/taxi.js'; import { alignStands } from '../src/flight/sim.js'; import { Atc, SCRIPT } from '../src/game/atc.js';
test('đường lăn ra 25R và 07L cắt ngang băng 07R/25L nên phải có lệnh cắt ngang; 25L và 07R thì không', () => {
  const A = alignStands(JSON.parse(readFileSync(new URL('../data/world/apt.json', import.meta.url)))).VVTS, n = new TaxiNet(A), s = A.stands.find(q => q.ref === '18'), h = 94.4 * Math.PI / 180, b = [s.p[0] - Math.sin(h) * 62, s.p[1] - Math.cos(h) * 62], C = id => n.toRunway(b, id, 4.4 * Math.PI / 180);
  assert.equal(C('25L').cross, null); assert.equal(C('07R').cross, null); for (const id of ['25R', '07L']) { const x = C(id).cross; assert.equal(x.rw.a, '07R'); assert.ok(x.i0 < x.i1); }
  const mk = cross => { const a = new Atc({ route: { cross } }); a.i = SCRIPT.findIndex(q => q.id === 'CROSS'); return a.cur.id; }; assert.equal(mk(null), 'TWRH'); assert.equal(mk({}), 'CROSS');
});
