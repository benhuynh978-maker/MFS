// Một mảng vách cabin quanh cửa sổ khách, chỉ hiện ở góc nhìn cửa sổ. Trục cục bộ như máy bay.
import * as THREE from 'three'; import { V, loft, box, rbox, mesh, merge, canvasTex } from '../world/kit.js';
// o: { seat: chỗ mắt nhìn, winy: tâm cửa sổ, pitch: bước cửa sổ, wx(y): vách cong theo thân, floor: sàn }
const rr = (w, h, r, n = 7) => { const P = []; for (const [cx, cy, a] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let i = 0; i <= n; i++) { const t = (a + i / n * 90) * Math.PI / 180; P.push([cx * (w / 2 - r) + Math.cos(t) * r, cy * (h / 2 - r) + Math.sin(t) * r]); } return P; };
export function cabinWall({ seat: SEAT, winy: WINY, pitch: PITCH, wx, floor = -.42 }) {
  const G = new THREE.Group(); G.visible = false;
  const tex = canvasTex(512, 512, c => { c.fillStyle = '#d9d5ca'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? '120,112,98' : '255,253,246'},${Math.random() * .09})`; c.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); } }); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const wall = new THREE.MeshStandardMaterial({ map: tex, roughness: .78, side: THREE.DoubleSide }), trim = new THREE.MeshStandardMaterial({ color: '#e6e2d8', roughness: .5, side: THREE.DoubleSide }), dark = new THREE.MeshStandardMaterial({ color: '#8b877c', roughness: .85, side: THREE.DoubleSide }), seat = new THREE.MeshStandardMaterial({ color: '#0d4438', roughness: .92 }), pane = new THREE.MeshStandardMaterial({ color: '#dfe9ee', roughness: .08, transparent: true, opacity: .045, depthWrite: false, side: THREE.DoubleSide });
  const N = 17, wall_ = [], frame = [], shade = [], glass = [], seam = [];
  for (let k = -N >> 1; k <= N >> 1; k++) { const z0 = SEAT.z + k * PITCH, at = ([z, y], d = 0) => V(wx(WINY + y) - d, WINY + y, z0 + z);
    // vách: ô chữ nhật khoét lỗ, nối lỗ với viền ngoài theo cùng góc
    const In = rr(.300, .420, .115), Out = In.map(([a, b]) => { const s = Math.min(PITCH / 2 / Math.max(1e-4, Math.abs(a)), .62 / Math.max(1e-4, Math.abs(b))); return [a * s, b * s]; }), L = [0, .35, .7, 1].map(t => In.map((p, i) => at([p[0] + (Out[i][0] - p[0]) * t, p[1] + (Out[i][1] - p[1]) * t])));
    wall_.push(loft(L, { uv: p => [p.z * 1.3, p.y * 1.3], crease: .9 }));
    // góc còn hở của ô: hai tấm trên và dưới
    for (const [a, b] of [[.40, 1.35], [-1.35, -.40]]) { const ys = [0, .25, .5, .75, 1].map(t => a + (b - a) * t); wall_.push(loft(ys.map(y => [at([-PITCH / 2, y], .004), at([PITCH / 2, y], .004)]), { closed: false, uv: p => [p.z * 1.3, p.y * 1.3], crease: .9 })); }
    // khung bo tròn, thụt dần ra kính ngoài
    frame.push(loft([[.352, .472, .135, -.004], [.346, .466, .13, -.013], [.318, .438, .12, -.015], [.300, .420, .115, .0], [.268, .384, .104, .045], [.252, .366, .10, .062], [.246, .360, .098, .085]].map(([w, h, r, d]) => rr(w, h, r).map(p => at(p, d))), { crease: .8 }));
    glass.push(loft([[.252, .366, .10], [.001, .001, .0004]].map(([w, h, r]) => rr(w, h, r).map(p => at(p, .066))), { crease: .9 }));
    // tấm che kéo hé phía trên và tay nắm
    const sh = k === 0 ? .03 : k % 2 ? .06 : .13; shade.push(box(.004, sh, .262, wx(WINY) - .03, WINY + .20 - sh / 2, z0), rbox(.05, .012, .012, .004, 0, 0, 0).rotateY(Math.PI / 2).translate(wx(WINY) - .024, WINY + .20 - sh, z0));
    seam.push(...[-.8, -.4, .4, .8].map(q => box(.002, .4, .0022, wx(WINY + q) + .0008, WINY + q, z0 + PITCH / 2))); }
  G.add(mesh(merge(wall_), wall, false), mesh(merge(frame), trim, false), mesh(merge(shade), trim, false), mesh(merge(seam), dark, false), mesh(merge(glass), pane, false, false));
  // Tựa ghế trước và tay vịn, lọt vào khi nhìn chéo
  G.add(mesh(merge([rbox(.42, .62, .10, .045, SEAT.x + .335, floor + 1.14, SEAT.z - .74), rbox(.30, .20, .09, .04, SEAT.x + .335, floor + 1.54, SEAT.z - .73)]), seat, false), mesh(merge([box(.6, .02, 4, -1.4, floor, SEAT.z)]), dark, false));
  return G;
}
