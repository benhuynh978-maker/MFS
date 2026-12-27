// Khối đổ bóng tĩnh. Buồng lái và vỏ máy bay có cả trăm lưới nhỏ, mỗi lưới là một lệnh vẽ cho mỗi lớp bóng. Ở đây các lưới đứng yên được gộp thành một khối
// chỉ có vị trí, chỉ vẽ trong lượt bóng, không bao giờ vẽ ra màn hình. Bóng ra y hệt vì vẫn đúng từng tam giác, đúng mặt đổ bóng.
// Không cần khai báo cái gì động: mỗi khung so vị trí, góc xoay, cỡ, ẩn hiện của từng nút với lúc gộp. Nút nào đổi thì các lưới dưới nó rời khối ngay trong khung đó và tự đổ bóng như thường.
import * as THREE from 'three'; import { gop } from './luoi.js';
const TAT = new Set(), DOI = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide }, M = new THREE.Matrix4(), I = new THREE.Matrix4(), V = new THREE.Vector3();
const chup = (o, a = new Float32Array(16)) => { if (o.matrixAutoUpdate) { const { position: p, quaternion: q, scale: s } = o; a[0] = p.x; a[1] = p.y; a[2] = p.z; a[3] = q.x; a[4] = q.y; a[5] = q.z; a[6] = q.w; a[7] = s.x; a[8] = s.y; a[9] = s.z; } else a.set(o.matrix.elements); return a; }, B = new Float32Array(16);
const hop = o => { const m = o.material, g = o.geometry; return o.isMesh && o.castShadow && o.frustumCulled !== false && !o.isInstancedMesh && !o.isSkinnedMesh && !o.customDepthMaterial && !Array.isArray(m) && m.visible && !m.alphaMap && !(m.alphaTest > 0) && !m.displacementMap && g.attributes.position?.isBufferAttribute && !g.isInstancedBufferGeometry && !g.userData.dong && !Object.keys(g.morphAttributes).length && g.drawRange.count === Infinity; };
export class BongTinh {
  constructor(root, bo) { // bo: nhánh con bỏ qua (có khối riêng)
    this.root = root; this.S = []; this.K = []; const nut = new Map(), mat = new Map(); const an = root.visible; root.visible = true; root.updateMatrixWorld(true); root.visible = an; I.copy(root.matrixWorld).invert();
    const di = (o, cha) => { if (o === bo) return; if (o !== root) { if (!o.visible) return; cha = [...cha, o]; } if (hop(o)) { const s = { o, cha, xong: false }, k = o.material.shadowSide ?? DOI[o.material.side]; this.S.push(s); (mat.get(k) || mat.set(k, []).get(k)).push(s); for (const n of cha) (nut.get(n) || nut.set(n, []).get(n)).push(s); } for (const c of o.children) di(c, cha); }; di(root, []);
    for (const [side, L] of mat) {
      const P = [], X = []; let nv = 0, ni = 0; for (const s of L) { const g0 = s.o.geometry, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(g0.attributes.position.array.slice(), 3)); if (g0.index) g.setIndex(new THREE.BufferAttribute(g0.index.array.slice(), 1)); gop(g); M.multiplyMatrices(I, s.o.matrixWorld); const p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) V.fromBufferAttribute(p, i).applyMatrix4(M).toArray(a, i * 3); const x = Uint32Array.from(g.index ? g.index.array : { length: p.count }, (v, i) => (g.index ? v : i) + nv); if (M.determinant() < 0) for (let i = 0; i + 2 < x.length; i += 3) { const t = x[i + 1]; x[i + 1] = x[i + 2]; x[i + 2] = t; } s.dau = ni; s.so = x.length; P.push(a); X.push(x); nv += p.count; ni += x.length; s.o.castShadow = false; }
      const p = new Float32Array(nv * 3), x = new Uint32Array(ni); let a = 0, b = 0; for (const q of P) { p.set(q, a); a += q.length; } for (const q of X) { x.set(q, b); b += q.length; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(x, 1)); g.userData.gop = g.userData.dong = 1; g.computeBoundingSphere();
      const k = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, shadowSide: side })); k.name = 'bongtinh'; k.castShadow = true; k.raycast = () => {}; k.intersectsFrustum = function (f) { return !!f.bong && f.intersectsObject(this); }; root.add(k); this.K.push(k); for (const s of L) s.k = k;
    }
    this.N = [...nut].map(([o, S]) => ({ o, S, a: chup(o) })); TAT.add(this); root.userData.bongTinh = this;
  }
  tach(s) { if (s.xong) return; s.xong = true; const x = s.k.geometry.index; x.array.fill(0, s.dau, s.dau + s.so); x.addUpdateRange(s.dau, s.so); x.needsUpdate = true; s.o.castShadow = true; }
  xet() {
    let bo = false; for (const n of this.N) { let d = n.o.visible === false; if (!d) { chup(n.o, B); for (let i = 0, m = n.o.matrixAutoUpdate ? 10 : 16; i < m; i++) if (Math.abs(B[i] - n.a[i]) > 1e-6) { d = true; break; } } if (d) { n.S.forEach(s => this.tach(s)); n.xong = bo = true; } }
    for (const s of this.S) if (!s.xong && s.o.castShadow) { this.tach(s); bo = true; } if (bo) { this.N = this.N.filter(n => !n.xong && n.S.some(s => !s.xong)); this.S = this.S.filter(s => !s.xong); }
  }
}
// Gọi mỗi khung trước khi vẽ bóng
export const xetBong = () => { for (const b of TAT) { if (!b.root.parent) TAT.delete(b); else if (b.root.visible) b.xet(); } };
