// Chuyển động cơ khí của Hạc 220: dựng cả vỏ máy bay thật trong Node rồi đo góc, thứ tự, gia tốc. Các ca này đều hỏng ở mã trước ngày 26-12-2026.
import test from 'node:test'; import assert from 'node:assert'; import { registerHooks } from 'node:module'; import fs from 'node:fs';
registerHooks({ resolve(s, c, next) { return next(s.startsWith('three/addons/') ? 'three/examples/jsm/utils/' + s.slice(13) : s, c); } });
const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'width' ? 8 : k === 'data' ? new Uint8ClampedArray(4 * 4096 * 16) : any(), apply: () => any(), set: () => true }), cv = () => ({ width: 8, height: 8, style: {}, getContext: () => any(), addEventListener() {} });
globalThis.document ??= { createElement: cv, createElementNS: cv, fonts: { load: async () => {} } }; globalThis.OffscreenCanvas ??= class { constructor() { return cv(); } };
const { WIPE } = await import('../src/aircraft/a321/cockpit/shell.js'); const { P } = await import('../src/aircraft/a321/profile.js'), { Sim } = await import('../src/flight/sim.js'), THREE = await import('three'), { Plane } = await import('../src/aircraft/a321/exterior/plane.js');
const pl = new Plane(), sim = () => new Sim({ P }), hop = (n, i) => { pl.group.updateMatrixWorld(true); return new THREE.Box3().setFromObject(pl.mv[n][i].p, true); };
const st = (o = {}) => { const s = sim(), ac = s.ac; Object.assign(ac.surf, o.surf); Object.assign(s.f.surf, o.f); s.f.ra = o.ra ?? 0; for (let i = 0; i < 200; i++) pl.update(ac, s.f, .02); return s; };

test('Hai cánh chuyển động soi gương: cánh tà xuống, tấm cản lên ở cả bên trái', () => {
  st(); const a = {}; for (const n of ['flapI', 'flapO', 'slat2', 'sp1', 'sp3']) a[n] = [0, 1].map(i => hop(n, i)); st({ surf: { flap: 25, slat: 27, gs: 1 } });
  for (const n in a) { const [r, l] = [0, 1].map(i => hop(n, i)); assert.ok(Math.abs(r.min.y - l.min.y) < .03 && Math.abs(r.max.y - l.max.y) < .03, `${n} hai bên lệch nhau`); if (n[1] === 'p') assert.ok(l.max.y > a[n][1].max.y + .15, n + ' bên trái không bung lên'); else assert.ok(l.min.y < a[n][1].min.y - .1, n + ' bên trái không hạ xuống'); }
});
test('Nghiêng phải: cánh liệng phải lên, trái xuống, chỉ tấm cản bên phải mở', () => {
  st({ surf: { flap: 0, slat: 0, gs: 0 } }); const a = [0, 1].map(i => hop('ail', i).max.y), s0 = [0, 1].map(i => hop('sp3', i).max.y); const s = sim(); s.f.surf.a = .8; s.ac.hyd.g = 3000; for (let i = 0; i < 200; i++) { s.ac.hyd.g = 3000; pl.update(s.ac, s.f, .02); }
  const R = pl.mv.ail[0], q = i => new THREE.Vector3(pl.mv.ail[i].p.quaternion.x, 0, 0).x * pl.mv.ail[i].ax.x; void a; assert.ok(q(0) < -.05 && q(1) > .05, `phải ${q(0)}, trái ${q(1)}`); assert.ok(hop('sp3', 0).max.y > s0[0] + .1); assert.ok(Math.abs(hop('sp3', 1).max.y - s0[1]) < .01); void R;
});
test('Càng mũi gập ra trước, càng chính gập vào bụng, quạt quay thuận kim đồng hồ nhìn từ sau', () => {
  st({ surf: { gear: [1, 1, 1], gearDoor: 1 }, ra: 50 }); const w = i => { pl.group.updateMatrixWorld(true); return pl.G[i].W[0].o.getWorldPosition(new THREE.Vector3()); }, a = [0, 1, 2].map(w); st({ surf: { gear: [.4, .4, .4], gearDoor: 1 }, ra: 50 }); const b = [0, 1, 2].map(w);
  assert.ok(b[0].z < a[0].z - .6, 'càng mũi phải đi về trước (z giảm)'); for (const i of [1, 2]) assert.ok(Math.abs(b[i].x) < Math.abs(a[i].x) - .6);
  const s = sim(); s.ac.engines[0].n1 = 5; const n0 = pl.n[1]; pl.update(s.ac, s.f, .02); assert.ok(pl.n[1] < n0);
});
test('Cánh uốn: bay thẳng thì đầu cánh cao hơn lúc đậu, kéo tải thì cao nữa', () => {
  const s = sim(), go = (nz, wow, t = 4) => { s.f.nz = nz; s.f.wow = wow; for (let i = 0; i < t * 60; i++) pl.update(s.ac, s.f, 1 / 60); return pl.bend.U.uBend.value; }, m = s.f.mass * 9.81; s.f.gs = 0;
  const dau = go(1, [m * .1, m * .45, m * .45]), bay = go(1, [0, 0, 0]), keo = go(1.6, [0, 0, 0]); assert.ok(Math.abs(dau) < .06, `đậu ${dau}`); assert.ok(bay > .5 && bay < 1.2, `bay ${bay}`); assert.ok(keo > bay + .2, `kéo ${keo}`);
  s.f.nz = 1; pl.update(s.ac, s.f, 1 / 60); assert.ok(pl.flex.x > bay + .1, 'có quán tính, không nhảy về ngay');
});
// Phần hệ thống
const env = { onGround: false, iasKt: 180, iasInd: 180, raFt: 2000, gsKt: 180, wheelKt: 0, oatC: 20, altFt: 2000, vsFpm: 500, mach: .3 };
const bay = () => { const s = sim(), ac = s.ac; ac.hyd.step = function () { this.g = this.b = this.y = 3000; this.use = {}; }; ac.elec.dcEss = true; ac.hyd.g = ac.hyd.b = ac.hyd.y = 3000; return ac; };
test('Thu càng: cửa mở hẳn càng mới chạy, càng khoá hết cửa mới đóng; tăng tốc và giảm tốc êm', () => {
  const ac = bay(), S = ac.surf, dt = 1 / 60; S.gear = [1, 1, 1]; S.gearDoor = 0; ac.sw.gearLever = 'UP'; let t = 0, v0 = 0, g0 = 1, mo = 0, dong = 0, xong = 0, nhay = 0; for (; t < 30 && !(S.gearUp && !S.gearDoor); t += dt) { S.step(ac, env, dt); const v = (S.gear[1] - g0) / dt; nhay = Math.max(nhay, Math.abs(v - v0)); v0 = v; g0 = S.gear[1]; if (S.gear.some(g => g < 1) && !mo) { mo = t; assert.ok(S.gearDoor > .97, 'càng chạy khi cửa chưa mở'); } if (!S.gearUp && mo) assert.ok(S.gearDoor > .97, 'cửa đóng khi càng chưa khoá'); if (S.gearUp && !xong) xong = t; } void dong;
  assert.ok(mo > 1 && mo < 4, `cửa mở ${mo}`); assert.ok(t > 9 && t < 16, `cả chu trình ${t}`); assert.ok(nhay < .02, `giật ${nhay}`);
  ac.sw.gearLever = 'DN'; for (t = 0; t < 30 && !(S.gearDown && !S.gearDoor); t += dt) S.step(ac, env, dt); assert.ok(t > 9 && t < 16, `thả ${t}`); assert.deepEqual(S.gear, [1, 1, 1]);
});
test('Mất áp giữa chừng thì càng dừng, thả trọng lực thì xuống hết và cửa để mở', () => {
  const ac = bay(), S = ac.surf; S.gear = [1, 1, 1]; S.gearDoor = 0; ac.sw.gearLever = 'UP'; for (let i = 0; i < 300; i++) S.step(ac, env, 1 / 60); const g = S.gear[0]; assert.ok(g > .1 && g < .9); ac.hyd.g = 0; for (let i = 0; i < 600; i++) S.step(ac, env, 1 / 60); assert.ok(Math.abs(S.gear[0] - g) < .08, 'mất áp mà càng vẫn chạy');
  ac.sw.ldgGrvty = 3; for (let i = 0; i < 60 * 30; i++) S.step(ac, env, 1 / 60); assert.ok(S.gearDown); assert.equal(S.gearDoor, 1);
});
test('Cánh tà có gia tốc, giảm tốc; một hệ thuỷ lực thì chậm một nửa', () => {
  const run = b => { const ac = bay(), S = ac.surf; if (b) ac.hyd.g = 0; S.slat = 18; S.flap = 0; S.lv = '1'; S.conf = '1'; ac.sw.flapLever = '2'; let t = 0, p = 0, v0 = 0, nh = 0; for (; t < 60 && S.flap !== 14; t += 1 / 60) { S.step(ac, env, 1 / 60); const v = (S.flap - p) * 60; nh = Math.max(nh, Math.abs(v - v0)); v0 = v; p = S.flap; } return [t, nh]; }, [a, n] = run(false), [c] = run(true); assert.ok(a > 7 && a < 14, `hai hệ ${a}`); assert.ok(c / a > 1.6 && c / a < 2.1, `một hệ ${c}`); assert.ok(n < .12, `giật ${n}`);
});
test('Tắt máy: quạt còn trôi lâu, chậm dần chứ không dừng khựng', () => {
  const s = sim(), e = s.ac.engines[0]; e.n1 = 19.4; e.n2 = 60; let t = 0, v = 0; const E = { ...env, onGround: true, iasKt: 0, altFt: 0, mach: 0 }; for (; t < 120 && e.n1 > 0; t += .05) { const p = e.n1; e.dynamics(s.ac, E, .05, 0, 1); v = (p - e.n1) / .05; } assert.ok(t > 28 && t < 90, `dừng sau ${t}`); assert.ok(v < .4, `dừng khựng ${v}`);
});
test('Ống lồng của Hạc 220 áp đúng cửa 1L và chỉ rút khi cửa đã đóng', () => {
  const f = fs.readFileSync('src/app/ops.js', 'utf8'), g = fs.readFileSync('src/aircraft/a321/exterior/ground.js', 'utf8'); assert.match(f, /u\.k === '1L' && !u\.v/); assert.match(g, /export const bridge = \{ f: NOSE - DOORS\[0\]\.s - LUI/);
});
test('Gạt mưa nhìn từ ngoài bám mặt kính cong suốt vòng quét, không chìm và không lơ lửng', () => {
  for (const [i, w] of pl.wip.entries()) for (let k = 0; k <= 20; k++) { w.rotation.z = WIPE.mid - WIPE.amp * Math.cos(k / 20 * Math.PI); w.g.updateMatrix(); for (const r of [.26, .4, .5, .62]) { const p = new THREE.Vector3(r, 0, 0).applyMatrix4(w.g.matrix), h = (p.z - w.H(p.x, p.y)) * (i ? 1 : -1) * (w.H(0, 0) > 0 === !!i ? 1 : -1); assert.ok(h > 0 && h < .03, `bên ${i} bước ${k} bán kính ${r}: hở ${h.toFixed(3)} m`); } }
});
test('Đèn đáp gập phẳng khi RETRACT, chiếu ra trước khi thả', () => {
  const s = sim(), face = () => { pl.update(s.ac, s.f, .02); return new THREE.Vector3(0, 0, -1).applyQuaternion(pl.ldg[0].quaternion); }; s.ac.cab.land = [0, 0]; assert.ok(face().y < -.99); s.ac.cab.land = [1, 1]; assert.ok(face().z < -.99);
});
