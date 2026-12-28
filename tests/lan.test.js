// Đường lăn ra từng đầu băng và lệnh cắt ngang của đài
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { TaxiNet } from '../src/game/taxi.js'; import { alignStands } from '../src/flight/sim.js'; import { Atc, SCRIPT } from '../src/game/atc.js';
test('đường lăn ra 25R và 07L cắt ngang băng 07R/25L nên phải có lệnh cắt ngang; 25L và 07R thì không', () => {
  const A = alignStands(JSON.parse(readFileSync(new URL('../data/world/apt.json', import.meta.url)))).VVTS, n = new TaxiNet(A), s = A.stands.find(q => q.ref === '18'), h = 94.4 * Math.PI / 180, b = [s.p[0] - Math.sin(h) * 62, s.p[1] - Math.cos(h) * 62], C = id => n.toRunway(b, id, 4.4 * Math.PI / 180);
  assert.equal(C('25L').cross, null); assert.equal(C('07R').cross, null); for (const id of ['25R', '07L']) { const x = C(id).cross; assert.equal(x.rw.a, '07R'); assert.ok(x.i0 < x.i1); }
  const mk = cross => { const a = new Atc({ route: { cross } }); a.i = SCRIPT.findIndex(q => q.id === 'CROSS'); return a.cur.id; }; assert.equal(mk(null), 'TWRH'); assert.equal(mk({}), 'CROSS');
});
