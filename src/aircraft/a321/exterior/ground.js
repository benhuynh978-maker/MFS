// Quanh Hạc 220 khi đậu: chỗ đứng của xe và người (m từ gốc mô hình tới trước, sang phải), dấu hiệu hỏng hóc lúc đi kiểm tra.
import * as THREE from 'three'; import { gop } from '../../../world/luoi.js'; import { propMat, P, J } from '../../../world/props.js'; import { box, cyl, loft, V } from '../../../world/kit.js'; import { fusePt, NOSE, CARGO, DOORS, SAN, R as RT, qy } from './form.js'; import { ease } from '../systems/move.js';
import { CB } from '../cabin/mat.js';
const C = CARGO.map(c => NOSE - c.s);
// Bánh mũi máy này nằm xa gốc mô hình hơn chỗ đứng chuẩn của bãi 1,35 m nên cả máy bay đậu lùi lại từng ấy; xe và người lùi theo
const LUI = 15.55 - 14.2, lui = ([k, f, ...q]) => [k, f - LUI, ...q];
// Ống lồng áp đúng cửa 1L (mét trước gốc bãi), lúc rút thì đứng ngang mũi, cách tim 11 m để cánh và động cơ không quệt vào
// door, san: cửa cách gốc mô hình bao xa về trước, sàn cửa cao bao nhiêu trên mặt bãi (gốc cao 3,33 m, cộng cao độ sàn khoang); có hai số này thì ống tự tìm cửa theo chỗ máy bay đậu thật
export const bridge = { f: NOSE - DOORS[0].s - LUI, side: 2.15, park: 9, door: NOSE - DOORS[0].s, san: 3.33 + SAN };
export const X = [['gpu', 17.6, 5.2, 195], ['beltH', C[0] - .35, 5.85, -90], ['dolly', C[0], 11.2, 0], ['dolly', C[0] + 3.4, 11.2, 0], ['tractor', C[0] + 7.2, 11.2, 0], ['beltH', C[1] - .35, 5.85, -90], ['dolly', C[1] - .6, 11.2, 0], ['fuel', -2.2, 14.2, 6], ['cateringH', NOSE - DOORS[3].s, 6.12, -90], ['cone', 21.8, 0, 0], ['cone', -5.6, -19.2, 0], ['cone', -5.6, 19.2, 0], ['cone', -25.2, 0, 0]].map(lui), MEN = [[15.0, 4.2, 230, 0], [C[0] + 1.8, 7.7, 215, 0], [C[1] - 1.8, 9.7, 40, 0], [18.6, -3.2, 180, 0]].map(([f, ...q]) => [f - LUI, ...q]);
// Đang phục vụ: hai cửa khoang hàng mở lên, cửa khách sau bên phải mở về trước, hiện theo trạng thái cửa của hệ thống; vòi dầu cắm dưới cánh, cáp điện cắm dưới mũi thì gỡ khi báo đóng cửa.
// Khoang sau bị kẹt đệm (lỗi 'door') thì defects() vẽ cánh cửa hở, ở đây không vẽ nữa. Chỗ cắm dầu và điện ước theo ảnh, chưa đối chiếu
export function service(g, plane, df) {
  const L = [], ca = (fn, k, T, ...p) => { const o = new THREE.Group(); o.add(...p.map(q => { const m = new THREE.Mesh(gop(J(q))[0], propMat()); m.castShadow = m.receiveShadow = true; return m; })); Object.assign(o.userData, { k, T, pose: v => fn(o.children, v) }); g.add(o); }, add = (l, k) => { const m = new THREE.Mesh(gop(J(l))[0], propMat()); m.castShadow = m.receiveShadow = true; m.userData.k = k; g.add(m); };
  CARGO.slice(0, 2).forEach((c, i) => { if (i && df?.has('door')) return; const H = fusePt(c.s, (-1.52 + c.h / 2) / 2.02), q = hatch(c.s, c.h, c.w, .02, .02, i ? '#0d4438' : '#e4e2da'); q.translate(-H.x, -H.y, 0); ca(([lo, cu], v) => { lo.visible = v > .01; cu.position.set(H.x, H.y, 0); cu.rotation.z = 1.75 * ease(v); }, i ? 'AFT CARGO' : 'FWD CARGO', 9, [hatch(c.s, c.h, c.w, .007, .007, '#0b0d0e')], [q]); });
  const cua = (d, o, k, col, sd = 1) => { const row = (t, e) => Array.from({ length: 5 }, (_, i) => { const x = d.s - d.w / 2 + d.w * i / 4, a = qy(x, SAN + d.h * t) / RT, p = fusePt(x, a).add(V(Math.cos(a), Math.sin(a), 0).multiplyScalar(o - e)); p.x *= sd; return p; }), T = Array.from({ length: 9 }, (_, i) => i / 8); return P(loft([...T.map(t => row(t, 0)), ...T.map(t => row(1 - t, k))], { closed: false, crease: .5, flip: sd < 0 }), col, .45); };
  // Cửa khách: đẩy ra khỏi khung rồi trượt về trước, đóng thì ngược lại
  for (let i = 0; i < 8; i++) { const q = DOORS[i >> 1], s = i & 1 ? 1 : -1, k = `${(i >> 1) + 1}${s < 0 ? 'L' : 'R'}`, lo = cua(q, .007, .003, '#191614', s), cu = cua(q, .009, .1, i > 5 ? '#0d4438' : '#e4e2da', s); /* có khoang thật bên trong thì bỏ tấm tối giả */ ca(([a, b], v) => {  const o = ease(v / .35); b.position.set(s * .2 * o, .02 * o, -(q.w + .12) * ease((v - .2) / .8)); }, k, 5, [lo], [cu]); const o = g.children.at(-1); o.userData.moi = v => { o.children[0].visible = v > .01 && !CB.uIn.value; }; }
  const day = (p, r, col) => P(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(v => V(...v))), 40, r, 7).toNonIndexed(), col, .6), b = fusePt(2.6, -Math.PI / 2);
  L.push(day([[4.53, -2.98, -15.1], [4.1, -3.08, -15.2], [3.4, -3.13, -15.5], [2.6, -3.15, -16.0], [1.2, -3.17, -17.1], [.25, -2.5, -17.9], [b.x, b.y + .03, b.z]], .035, '#17191b'));
  plane.group.updateMatrixWorld(true); const R = new THREE.Raycaster(V(10, -3.2, .9).applyMatrix4(plane.group.matrixWorld), V(0, 1, 0).transformDirection(plane.group.matrixWorld), 0, 6), w = R.intersectObject(plane.group, true)[0]; if (w) { const y = -3.2 + w.distance; L.push(day([[10, y + .02, .9], [10.03, y - .5, .95], [10.5, -2.6, 1.3], [11.6, -3.1, 1.9], [13.1, -2.5, 2.2]], .045, '#1c1e20'), P(cyl(V(10, y - .16, .9), V(10, y + .02, .9), .075, .075, 12), '#b9bcbf', .3, 0, .8)); }
  add(L, 'day');
}
// Cửa khoang hàng sau hở mép: tấm cong ôm thân
const hatch = (s, h, w, o1, o2, col, pad = 0) => { const row = (t, k) => Array.from({ length: 9 }, (_, i) => { const q = s - w / 2 - pad + (w + pad * 2) * i / 8, a = (-1.52 + (h / 2 + pad) * (1 - 2 * t)) / 2.02; return fusePt(q, a).addScaledVector(V(Math.cos(a), Math.sin(a), 0), o1 + (o2 - o1) * t - k); }); return P(loft([...[0, 1, 2, 3, 4, 5, 6].map(j => row(j / 6, 0)), ...[0, 1, 2, 3, 4, 5, 6].map(j => row(1 - j / 6, .05))], { closed: false, crease: .5 }), col, .42); };
export function defects(g, d, plane) {
  const rib = (x, y, z, L = .5) => [P(box(.055, L, .006, x, y - L / 2, z), '#d3281a', .7, .25), P(box(.056, .1, .007, x, y - L * .62, z), '#f2ece0', .7)], put = l => g.add(new THREE.Mesh(gop(J(l))[0], propMat())), n = plane.G[0], z = n.piv.position.z;
  if (d.has('pitot')) { const p = fusePt(3.1, -.27); put([P(cyl(V(-p.x - .10, p.y, p.z - .28), V(-p.x - .12, p.y, p.z + .12), .035, .035, 12), '#c8261a', .7), rib(-p.x - .14, p.y - .02, p.z - .05, .62)]); }
  if (d.has('pin')) put([P(cyl(V(-.32, -1.62, z + .2), V(.16, -1.62, z + .2), .018, .018, 10), '#c9ccd0', .3, 0, .8), rib(-.33, -1.60, z + .2, .75)]);
  if (d.has('door')) { const c = CARGO[1]; put([hatch(c.s, c.h, c.w, .006, .006, '#0c0f10', .06), hatch(c.s, c.h, c.w, .015, .13, '#0d4438')]); }
}
