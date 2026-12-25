// Nổ máy qua đúng luồng trò chơi: thứ tự công tắc, hướng dẫn chỉ đi tiếp khi máy đang chạy, máy tắt thì nhắc nổ lại.
import test from 'node:test'; import assert from 'node:assert/strict'; import { shift } from '../tools/shift.mjs';
const only = process.env.CA, T = (k, n, f) => test(n, { skip: only && only !== k }, f);
const K = ['apuBleed', 'engMode', 'engMaster1', 'engMaster2', 'apuMaster'];
// Bay tới lúc xin lăn rồi dừng. pha(g, khóa bước) chạy mỗi nhịp, trả về nhật ký từng lần công tắc đổi và từng bước đã qua
const chay = pha => {
  const ghi = [], buoc = []; let cu = null; const r = shift({ ac: 'a321', wx: 'clear', rwy: '25L', max: 1500, onTick: g => {
    const E = g.ac.engines, k = g.step_ ? g.step_.key : g.phase.id + '.ck', moi = K.map(i => g.sw[i]); if (cu) moi.forEach((v, i) => v !== cu[i] && ghi.push({ id: K[i], v, on: E.map(e => e.stable), buoc: k })); cu = moi; if (buoc.at(-1) !== k) buoc.push(k); pha?.(g, k, buoc); if (g.phase.id === 'TAXI') g.over = true;
  } }); return { g: r.g, ghi, buoc, noi: r.g.log.report().errs.map(e => e.text) };
};
const doi = R => R.ghi.filter(x => x.buoc.startsWith('PUSH') || x.buoc.startsWith('BEFORE_TAXI')).map(x => `${x.id} ${x.v}`);
T('thutu', 'thứ tự: khí APU, IGN, MASTER 2, ổn định, MASTER 1, ổn định, NORM, tắt khí, tắt APU; đang nổ thì không chỉ vào công tắc', () => {
  const cho = [new Set(), new Set()]; const R = chay((g, k) => { for (const n of [1, 2]) if (k === 'PUSH.m' + n && g.sw['engMaster' + n] === 'ON') { cho[n - 1].add(g.step_.c.join()); assert.match(g.step_.t, /đang nổ/); } });
  assert.deepEqual(doi(R), ['apuBleed ON', 'engMode IGN', 'engMaster2 ON', 'engMaster1 ON', 'engMode NORM', 'apuBleed OFF', 'apuMaster OFF']); const o = id => R.ghi.find(x => x.id + ' ' + x.v === id).on;
  assert.deepEqual(o('engMaster1 ON'), [false, true]); assert.deepEqual(o('engMode NORM'), [true, true]); assert.deepEqual(cho.map(c => [...c]), [[''], ['']]); assert.ok(R.g.ac.engines.every(e => e.stable)); assert.ok(!R.noi.some(t => /tắt sau khi/.test(t)));
});
T('gat', 'gạt nhầm MASTER 1 về OFF sau khi nổ: quay lại nổ máy, làm lại đủ bước rồi mới tới lăn', () => {
  let xong = false; const R = chay((g, k) => { if (!xong && k === 'BEFORE_TAXI.trim') { xong = true; g.deck.set('engMaster1', 'OFF'); } if (g.phase.id === 'TAXI') assert.ok(g.ac.engines.every(e => e.running)); });
  const i = R.buoc.indexOf('BEFORE_TAXI.trim'), sau = R.buoc.slice(i + 1); assert.deepEqual(sau.filter(k => k.startsWith('PUSH')), ['PUSH.apur', 'PUSH.bleed', 'PUSH.ign', 'PUSH.m1']); for (const k of ['mode', 'ab', 'apu']) assert.ok(sau.includes('BEFORE_TAXI.' + k), k);
  assert.ok(R.g.phase.id === 'TAXI' && R.g.ac.engines.every(e => e.stable)); assert.ok(R.noi.some(t => t.startsWith('Động cơ 1 tắt')));
});
T('tat', 'máy tắt mà MASTER vẫn ON: nhắc OFF rồi bật lại', () => {
  let xong = false; const t = new Set(), R = chay((g, k) => { if (!xong && k === 'BEFORE_TAXI.ctl') { xong = true; g.ac.engines[1].lit = false; } if (xong && k === 'PUSH.m2') t.add(g.step_.t + '|' + Object.values(g.step_.want)); });
  assert.ok([...t].some(x => /về OFF rồi bật lại\|OFF$/.test(x)), [...t].join('; ')); assert.ok(R.g.phase.id === 'TAXI' && R.g.ac.engines.every(e => e.stable));
});
T('nguoi', 'bật lại APU MASTER trong lúc chạy nguội: APU sẵn sàng lại, không phải chờ hết 60 giây', () => {
  let t = 0, ok = 0; const R = chay((g, k) => { if (!t && k === 'BEFORE_TAXI.spl') { t = g.sim.time; assert.ok(!g.ac.apu.avail && g.ac.apu.coolT > 0); g.deck.set('apuMaster', 'ON'); } else if (t && !ok && g.sim.time - t > 2) { ok = 1; assert.ok(g.ac.apu.avail); g.over = true; } }); assert.equal(ok, 1);
});
T('norm', 'vặn ENG MODE về NORM giữa chừng thì bước IGN hiện lại; bước đã bỏ qua thì không bị đòi lại', () => {
  let a = 0; const R = chay((g, k) => { if (!a && k === 'PUSH.m2') { a = 1; g.deck.set('engMode', 'NORM'); } else if (a === 1 && k === 'PUSH.ign') a = 2; }); assert.equal(a, 2); assert.equal(R.g.phase.id, 'TAXI');
  let b = 0; chay((g, k) => { if (!b && k === 'PUSH.m1' && g.sw.engMaster1 === 'OFF') { b = 1; g.skip(); } if (b === 1 && k === 'BEFORE_TAXI.mode') { b = 2; assert.ok(g.latched.has('PUSH.m1')); g.over = true; } }); assert.equal(b, 2);
});
