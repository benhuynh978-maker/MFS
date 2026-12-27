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
// Thêm sau vòng chấm 3: lốp chính từng hở mặt đất 11 cm, đầu cần gạt vượt mép kính 8 cm, vỏ ray chọc lên lưng cánh
test('Đậu và chạm đất: đáy lốp nằm sát mặt đất ở cả ba càng, bay thì chân duỗi thêm', () => {
  const s = sim(), low = () => { for (let i = 0; i < 5; i++) pl.update(s.ac, s.f, .02); pl.group.updateMatrixWorld(true); return pl.G.map(g => new THREE.Box3().setFromObject(g.W[0].o, true).min.y); }, gz = s.f.K.gear.map(g => g.z); s.f.ra = 0; s.f.pitch = 0;
  for (const c of [[.18, .20, .20], [.21, .16, .16], [.12, .30, .28]]) { s.f.comp = c; low().forEach((y, i) => { const h = y + gz[i] - c[i]; assert.ok(h < .005 && h > -.05, `càng ${i} nén ${c[i]}: hở ${h.toFixed(3)} m`); }); }
  s.f.comp = [0, 0, 0]; const a = low(); s.f.ra = 5; low().forEach((y, i) => assert.ok(y < a[i] - .06, `càng ${i} không duỗi khi rời đất`)); s.f.ra = 0;
});
test('Gạt mưa quét trong lòng ô kính: đầu cần không vượt mép, không lấn trụ giữa', async () => {
  const { WINDOWS } = await import('../src/aircraft/a321/cockpit/shell.js'), [A, B, C, E] = WINDOWS[0], e = A.clone().sub(B).normalize(), u = E.clone().sub(A); u.addScaledVector(e, -u.dot(e)).normalize(); const pv = B.clone().lerp(A, WIPE.u).addScaledVector(u, WIPE.v), P2 = [A, B, C, E].map(p => { const q = p.clone().sub(pv); return [q.dot(e), q.dot(u)]; });
  const hop2 = (x, y) => Math.min(...P2.map((a, i) => { const b = P2[(i + 1) % 4], dx = b[0] - a[0], dy = b[1] - a[1]; return ((x - a[0]) * dy - (y - a[1]) * dx) / Math.hypot(dx, dy); }));
  for (let k = 2; k <= 10; k++) { const a = WIPE.mid - WIPE.amp * Math.cos(k / 10 * Math.PI), r = WIPE.r[1]; assert.ok(hop2(r * Math.cos(a), r * Math.sin(a)) > .02, `góc ${(a * 57.3).toFixed(0)}: ${hop2(r * Math.cos(a), r * Math.sin(a)).toFixed(3)}`); }
});
test('Thả hết cánh tà: vỏ ray không nhô lên quá lưng cánh', () => {
  st({ surf: { flap: 0, slat: 0 } }); const a = [4.87, 8.30, 11.91].map(y => hop('fair' + y, 0).max.y); st({ surf: { flap: 25, slat: 27 } }); [4.87, 8.30, 11.91].forEach((y, i) => assert.ok(hop('fair' + y, 0).max.y < a[i] + .02, `ray ${y} nhô ${(hop('fair' + y, 0).max.y - a[i]).toFixed(3)} m`));
  const R = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), fl = [...pl.mv.flapI, ...pl.mv.flapO].map(q => q.p); for (const y of [4.87, 8.30, 11.91]) for (let z = 0; z < 7; z += .05) { R.set(new THREE.Vector3(y, 6, z), down); const f = R.intersectObject(pl.mv['fair' + y][0].o, false)[0], w = f && R.intersectObjects(fl, true)[0]; if (w) assert.ok(f.point.y < w.point.y + .005, `ray ${y} chọc qua cánh tà ${(f.point.y - w.point.y).toFixed(3)} m`); }
});
test('Bệ giữa: cần phanh gió và cần cánh tà ở khoảng 28 % và 72 % bề ngang, ngay sau bánh trim', async () => {
  const { PANELS } = await import('../src/aircraft/a321/cockpit/layout.js'), S = PANELS.pedA.items.filter(i => i.k === 'slot' && i.h > 100).map(i => i.x / PANELS.pedA.w).sort(); assert.equal(S.length, 2); assert.ok(S[0] > .22 && S[0] < .36 && S[1] > .62 && S[1] < .78, S.join());
});
test('Ống lồng của Hạc 220 chờ cả hai quạt gần dừng mới áp vào', () => {
  const m = fs.readFileSync('src/app/ops.js', 'utf8').match(/if \((g\.flag\.bothOff && !this\.fin && .+?)\) \{ \/\*/); assert.ok(m); const vao = (n1, br) => !!new Function('g', 'sim', 'return ' + m[1]).call({ fin: false, app: { A: { ground: { bridge: br } } } }, { flag: { bothOff: true } }, { ac: { engines: n1.map(v => ({ n1: v })) } });
  assert.equal(vao([14, 12], {}), false); assert.equal(vao([3, 6], {}), false); assert.equal(vao([3, 4], {}), true); assert.equal(vao([14, 12], undefined), true, 'máy kia giữ như cũ');
});
test('Cánh cao so với đất đúng hình 2-2-0 của hãng, tấm chắn đầu cánh cao chừng 0,97 m', async () => {
  const { W } = await import('../src/aircraft/a321/exterior/form.js'), { FH } = await import('../src/aircraft/a321/exterior/plane.js'); for (const [y, top] of [[2.6, 3.29], [7.5, 3.69], [10, 3.88], [13, 4.12], [16, 4.36]]) { let m = -9; for (let x = 0; x <= 1; x += .02) m = Math.max(m, W.wp(y, x, true).y); assert.ok(Math.abs(m + 3.53 - top) < .2, `cách tim ${y} m: ${(m + 3.53).toFixed(2)}, hãng ${top}`); }
  assert.ok(Math.abs(FH[0] + FH[1] - .97) < .05);
});
test('Bệ giữa thu hẹp ở phần sau, bánh trim không che nút hai tấm nghe', async () => {
  const { PANELS: { ped, pedA } } = await import('../src/aircraft/a321/cockpit/layout.js'); assert.equal(ped.w, 496); assert.equal(pedA.w, 410); for (const P of [ped, pedA]) for (const i of P.items) if (i.w && i.k !== 'tx') assert.ok(i.x - (i.k === 'bx' ? 0 : i.w / 2) >= 0 && i.x + (i.k === 'bx' ? i.w : i.w / 2) <= P.w && i.y + (i.k === 'bx' ? i.h : i.h / 2) <= P.h, (i.id || i.k) + ' tràn mép');
  for (const i of ped.items) if (/^(acp|rmp)/.test(i.id || '')) { const x = Math.abs(i.x - 248) - (i.w || 10) / 2; assert.ok(x > 91.5, `${i.id} cách tim ${x.toFixed(1)} mm, mép ngoài bánh trim 91,5 mm`); }
});
test('Ống lồng bám cửa thật khi đỗ lệch trái, phải, trước, sau, xoay mũi; ngoài tầm thì từ chối', async () => {
  const { Airport } = await import('../src/world/airport.js'), { cua, tam, tren, TAM } = await import('../src/world/dock.js'), { bridge } = await import('../src/aircraft/a321/exterior/ground.js'), { Ops } = await import('../src/app/ops.js'), A = JSON.parse(fs.readFileSync('data/world/apt.json', 'utf8'));
  for (const [id, ref] of [['VVTS', '18'], ['VVDL', '3']]) {
    const a = Object.create(Airport.prototype); Object.assign(a, { A: A[id], gr: () => 0, o: { x: 500, y: -300 }, g: new THREE.Group(), add() {}, id }); a.bridges(); const b = a.B.find(q => q.s.ref === ref), i = a.B.indexOf(b), f = {}, ops = Object.assign(Object.create(Ops.prototype), { app: { A: { ground: { bridge } }, sim: { f } } });
    const dat = (truoc, phai, xoay) => { const s = b.s, [nx, ny] = tren({ x: s.p[0], y: s.p[1], hdg: s.hdg }, truoc, phai), hdg = s.hdg + xoay, g = tren({ x: nx, y: ny, hdg }, -P.geom.nose, 0); Object.assign(f, { x: g[0] + 500, y: g[1] - 300, hdg }); ops.near(a, b); };
    for (const L of [[0, 0, 0], [0, -1.5, 0], [0, 1.5, 0], [2, 0, 0], [-2, 0, 0], [0, 0, 4], [0, 0, -4], [1.5, -1, 3], [-1.5, 1, -3]]) {
      dat(...L); assert.ok(b.cua, `${ref} lệch ${L}: ${JSON.stringify(b.tam)}`); b.k = 1; a.moveBridges(); const m = new THREE.Matrix4(); a.Bm.cab.getMatrixAt(i, m); const e = new THREE.Vector3(0, -1.2, -2.2).applyMatrix4(m), w = tren({ x: f.x - 500, y: f.y + 300, hdg: f.hdg }, bridge.door, -bridge.side), r = new THREE.Vector3(0, 0, -1).transformDirection(m), t = (f.hdg + 90) * Math.PI / 180;
      assert.ok(Math.hypot(e.x - w[0], -e.z - w[1]) < .02, `${ref} lệch ${L}: mép áp cách cửa ${Math.hypot(e.x - w[0], -e.z - w[1]).toFixed(2)} m`); assert.ok(r.x * Math.sin(t) - r.z * Math.cos(t) > .9999, 'miệng ống không vuông góc thân'); assert.ok(Math.abs(e.y - bridge.san) < .02, 'sàn ống lệch sàn cửa');
      let q = 1e9; for (let n = 0; n <= 50; n++) { const k = b.k = n / 50; a.moveBridges(); a.Bm.cab.getMatrixAt(i, m); const v = new THREE.Vector3(0, 0, -2.2).applyMatrix4(m), h = f.hdg * Math.PI / 180, side = (v.x - f.x + 500) * Math.cos(h) - (-v.z - f.y - 300) * Math.sin(h); assert.ok(side < -2.1, `${ref} ${L} k ${k}: chạm thân`); q = Math.min(q, -side); } assert.ok(q < 2.2);
    }
    for (const L of [[0, 14, 0], [0, -14, 0], [14, 0, 0], [-12, 0, 0], [0, 0, 60], [0, 0, -100]]) { dat(...L); assert.ok(!b.cua && !b.tam.ok, `${ref} lệch ${L} phải từ chối: ${JSON.stringify(b.tam)}`); }
  }
  const lung = tam([0, 0], cua({ x: 0, y: 900, hdg: 0 }, bridge)); assert.ok(!lung.ok && lung.L > TAM.max);
});
test('Ống lồng: máy khác không khai cửa thì giữ nguyên cách cũ, câu báo không cập được có sẵn tiếng', async () => {
  const { Ops } = await import('../src/app/ops.js'), b = { s: {}, dock: [1, 2], park: [3, 4], R: [0, 0] }; Object.assign(Object.create(Ops.prototype), { app: { A: { ground: {} }, sim: { f: { x: 0, y: 0, hdg: 0 } } } }).near({}, b); assert.deepEqual([b.dock, b.park, b.cua, b.san], [[1, 2], [3, 4], undefined, undefined]);
  const { VI } = await import('../src/app/lines.js'); assert.ok(VI.g_jet && fs.existsSync('assets/voice/g_jet.ogg'));
});
