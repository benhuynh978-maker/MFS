// Quanh Hạc 220 khi đậu: chỗ đứng của xe và người (m từ gốc mô hình tới trước, sang phải), dấu hiệu hỏng hóc lúc đi kiểm tra.
import * as THREE from 'three'; import { propMat, P, J } from '../../../world/props.js'; import { box, cyl, loft, V } from '../../../world/kit.js'; import { fusePt, NOSE, CARGO } from './form.js';
const C = CARGO.map(c => NOSE - c.s);
export const X = [['gpu', 17.6, 5.2, 195], ['belt', C[0], 6.6, -90], ['dolly', C[0], 12.0, 0], ['dolly', C[0] + 3.4, 12.0, 0], ['tractor', C[0] + 7.2, 12.0, 0], ['belt', C[1], 7.4, -90], ['dolly', C[1] - .2, 12.9, 0], ['fuel', -2.2, 14.2, 6], ['catering', -13.6, 6.8, -90], ['cone', 21.8, 0, 0], ['cone', -5.6, -19.2, 0], ['cone', -5.6, 19.2, 0], ['cone', -25.2, 0, 0]], MEN = [[15.0, 4.2, 230, 0], [C[0] + 1.8, 7.7, 215, 0], [C[1] - 1.8, 9.7, 40, 0], [18.6, -3.2, 180, 0]];
// Cửa khoang hàng sau hở mép: tấm cong ôm thân
const hatch = (s, h, w, o1, o2, col, pad = 0) => { const row = (t, k) => Array.from({ length: 9 }, (_, i) => { const q = s - w / 2 - pad + (w + pad * 2) * i / 8, a = (-1.52 + (h / 2 + pad) * (1 - 2 * t)) / 2.02; return fusePt(q, a).addScaledVector(V(Math.cos(a), Math.sin(a), 0), o1 + (o2 - o1) * t - k); }); return P(loft([...[0, 1, 2, 3, 4, 5, 6].map(j => row(j / 6, 0)), ...[0, 1, 2, 3, 4, 5, 6].map(j => row(1 - j / 6, .05))], { closed: false, crease: .5 }), col, .42); };
export function defects(g, d, plane) {
  const rib = (x, y, z, L = .5) => [P(box(.055, L, .006, x, y - L / 2, z), '#d3281a', .7, .25), P(box(.056, .1, .007, x, y - L * .62, z), '#f2ece0', .7)], put = l => g.add(new THREE.Mesh(J(l), propMat())), n = plane.G[0], z = n.piv.position.z;
  if (d.has('pitot')) { const p = fusePt(3.1, -.27); put([P(cyl(V(-p.x - .10, p.y, p.z - .28), V(-p.x - .12, p.y, p.z + .12), .035, .035, 12), '#c8261a', .7), rib(-p.x - .14, p.y - .02, p.z - .05, .62)]); }
  if (d.has('pin')) put([P(cyl(V(-.32, -1.62, z + .2), V(.16, -1.62, z + .2), .018, .018, 10), '#c9ccd0', .3, 0, .8), rib(-.33, -1.60, z + .2, .75)]);
  if (d.has('door')) { const c = CARGO[1]; put([hatch(c.s, c.h, c.w, .006, .006, '#0c0f10', .06), hatch(c.s, c.h, c.w, .015, .13, '#0d4438')]); }
}
