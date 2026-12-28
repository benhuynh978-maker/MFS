// Bộ hiệu ứng mức Rất cao: mức khác không bị chèn gì, bóng tiếp đất đúng hình học, vật liệu trả lại nguyên vẹn khi tắt.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import * as THREE from 'three';
import './dung_hinh.js'; import { datSan, khoa, datBong, bongU } from '../src/world/bongsan.js'; const { Soi, nhipSoi } = await import('../src/world/soi.js'), { fusePt, BONG: VO } = await import('../src/aircraft/a321/exterior/form.js');
const cai = fs.readFileSync(new URL('../src/app/settings.js', import.meta.url), 'utf8'), Q = new Function('return ' + cai.match(/QUAL = (\{.*\});/)[1])();
test('chỉ mức Rất cao bật bộ hiệu ứng, và mọi mức đều ghi rõ cờ này để đổi mức không bị dính lại', () => { for (const [k, q] of Object.entries(Q)) assert.equal(q[1].dep, k === 'ratcao' ? 1 : 0, k); });
const goc = '#include <common>\nvoid main(){\n#include <aomap_fragment>\n}', M = () => ({ L: {}, addEventListener(k, f) { this.L[k] = f; }, set needsUpdate(v) { this.n = (this.n || 0) + 1; } });
test('mức khác: mặt sân giữ nguyên mã; đổi mức thì biên dịch lại, tên chương trình khác nhau', () => {
  const m = M(), s = () => ({ uniforms: {}, fragmentShader: goc }), g = new THREE.Group(); g.userData.bong = VO; khoa(m, 'terrain'); datBong(0, g, 0); const a = s(); datSan(a); assert.equal(a.fragmentShader, goc); assert.deepEqual(a.uniforms, {}); assert.equal(m.customProgramCacheKey(), 'terrain');
  datBong(1, g, 0); assert.equal(m.n, 1); assert.equal(m.customProgramCacheKey(), 'terrain+a321'); const b = s(); datSan(b); assert.ok(b.fragmentShader.startsWith('#define DAT_SAN\n')); assert.ok(b.uniforms.uMb); datBong(1, g, 0); assert.equal(m.n, 1, 'không đổi mức thì không biên dịch lại');
  m.L.dispose(); datBong(0, g, 0); assert.equal(m.n, 1, 'vật liệu đã huỷ thì thôi giữ');
});
test('bóng tiếp đất: lên cao thì tắt, đổi điểm trong cảnh về trục máy bay đúng', () => {
  const g = new THREE.Group(); g.userData.bong = VO; g.position.set(5, 3, -7); g.rotation.y = .6; g.updateMatrixWorld(true); datBong(1, g, 0); assert.equal(bongU.uMbOn.value, 1); const p = new THREE.Vector3(1, -3, 4), w = g.localToWorld(p.clone()).applyMatrix4(bongU.uMb.value); assert.ok(w.distanceTo(p) < 1e-5); datBong(1, g, 60); assert.equal(bongU.uMbOn.value, 0); datBong(0, g, 0); assert.equal(bongU.uMbOn.value, 0);
});
// Công thức che trời của thân viết lại bằng JS, so với cách bắn tia theo cosin
const ong = (p, [y, z0, z1, r]) => { const dy = y - p[1], D = Math.max(Math.hypot(p[0], dy), r), a = (z1 - p[2]) / D, b = (z0 - p[2]) / D, f = t => t / (1 + t * t) + Math.atan(t); return Math.max(dy, 0) / D * Math.min(r / D, 1) * (f(a) - f(b)) / Math.PI; };
test('bóng tiếp đất: phần trời bị thân che khớp với bắn tia', () => {
  const [y, z0, z1, r] = VO.than; let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (const p of [[0, -3.37, 0], [3, -3.37, 0], [6, -3.37, -10], [1, -3.37, 13], [12, -3.37, 0]]) { let hit = 0; const N = 40000; for (let i = 0; i < N; i++) { const u = rnd(), a = rnd() * 6.2832, q = Math.sqrt(u), d = [q * Math.cos(a), Math.sqrt(1 - u), q * Math.sin(a)], A = d[0] ** 2 + d[1] ** 2, ox = p[0], oy = p[1] - y, B = ox * d[0] + oy * d[1], C = ox * ox + oy * oy - r * r, k = B * B - A * C; if (k < 0) continue; const t = (-B - Math.sqrt(k)) / A, z = p[2] + d[2] * t; if (t > 0 && z > z0 && z < z1) hit++; } assert.ok(Math.abs(hit / N - ong(p, VO.than)) < .06 /* ống coi như mảnh nên lệch một chút ở hai đầu */, `${p}: ${hit / N} ${ong(p, VO.than)}`); }
});
test('hình rút gọn khớp số đo thân thật', () => {
  const P = [8, 20, 30].map(s => [fusePt(s, Math.PI / 2), fusePt(s, -Math.PI / 2)]); for (const [t, b] of P) { assert.ok(Math.abs((t.y + b.y) / 2 - VO.than[0]) < .1); assert.ok(Math.abs((t.y - b.y) / 2 - VO.than[3]) < .15); }
});
test('nhịp chụp: đứng yên thưa, lăn và bay thấp dày, lên cao lại thưa', () => { assert.ok(nhipSoi(0, 0) > nhipSoi(10, 0)); assert.ok(nhipSoi(100, 100) < nhipSoi(200, 2000)); assert.ok(nhipSoi(200, 2000) < nhipSoi(230, 9000)); });
test('soi cảnh: chừa buồng lái, khoang; tắt thì vật liệu trở lại y như cũ', () => {
  const m = o => new THREE.MeshStandardMaterial(o), son = m({ roughness: .3, envMapIntensity: .5 }), kl = m({ roughness: .3, metalness: 1 }), trong = m({ roughness: .3 }), g = new THREE.Group(), ck = new THREE.Group(), b = new THREE.BoxGeometry(); g.add(new THREE.Mesh(b, son), new THREE.Mesh(b, kl), ck); ck.add(new THREE.Mesh(b, trong));
  const S = Object.create(Soi.prototype); Object.assign(S, { L: [], bat: false, out: { texture: new THREE.Texture() } }); S.gan(g, [ck], true); assert.equal(son.envMap, S.out.texture); assert.equal(son.envMapIntensity, 1); assert.ok(son.roughness < .2); assert.equal(kl.roughness, .3); assert.equal(trong.envMap, null); S.gan(g, [ck], true); assert.ok(son.roughness > .1, 'gọi lại không bóng thêm'); S.tat(); assert.deepEqual([son.envMap, son.envMapIntensity, son.roughness, kl.envMap], [null, .5, .3, null]);
});
test('chụp cảnh phản chiếu: cỡ quầng đèn tính theo ảnh nhỏ, chụp xong trả lại cỡ của màn hình', () => {
  const thay = [], uPx = { value: 8e-4 }, s = Object.create(Soi.prototype), C = new THREE.PerspectiveCamera(), an = { visible: true }; Object.assign(s, { g: { denPx: uPx, scene: {}, r: { autoClear: true, setRenderTarget() {}, setClearColor() {}, clear() {}, render: () => thay.push([uPx.value, an.visible]) } }, cc: { children: [C] }, u: { uH: {}, uM: { value: new THREE.Matrix3() } }, q: {}, s: {} });
  s.mat(0, new THREE.Vector3(), 4, [an]); assert.ok(thay.length === 3 && Math.abs(thay[0][0] - Math.PI / 512) < 1e-9 && thay[0][1] === false, 'quầng đèn trong ảnh phản chiếu sai cỡ hoặc đèn của chính máy bay lọt vào'); assert.equal(uPx.value, 8e-4); assert.equal(an.visible, true);
});
