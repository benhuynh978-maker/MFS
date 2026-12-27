// Nhìn qua cửa sổ: ngồi trong buồng lái thì cảnh ngoài chỉ thấy được qua các ô kính, nên vật ngoài trời nào không chạm vào hình chiếu của ô kính nào thì khỏi vẽ.
// Chỉ vật được đánh dấu bằng ngoaiTroi() mới bị xét; vật quên đánh dấu thì vẫn vẽ như thường, không bao giờ mất hình.
import * as THREE from 'three';
const LE = .10, MEP = .02; // nới ô kính 10 cm và 2% màn hình, bù khung kính cong và độ cong Trái Đất
export const cua = { on: false, n: 0, P: Array.from({ length: 24 }, () => new THREE.Vector3()) };
const S = new THREE.Sphere(), M = new THREE.Matrix4(), T = new THREE.Vector3();
const nhin = function (f) {
  if (!f.intersectsObject(this)) return false; if (!cua.on || f.bong) return true; const g = this.geometry; if (this.boundingSphere) S.copy(this.boundingSphere); else { if (!g.boundingSphere) g.computeBoundingSphere(); S.copy(g.boundingSphere); } S.applyMatrix4(this.matrixWorld);
  for (let i = 0; i < cua.n; i++) { let k = 0; for (; k < 4; k++) if (cua.P[i * 4 + k].dot(S.center) < -S.radius) break; if (k === 4) return true; } return false;
};
export const ngoaiTroi = o => { o.traverse(m => { if (m.isMesh) m.intersectsFrustum = nhin; }); return o; };
// win: các ô kính (mỗi ô bốn góc, toạ độ buồng lái). mw: ma trận buồng lái ra thế giới. C: máy quay, luôn ở gốc toạ độ
export function datCua(win, mw, C) {
  const ty = Math.tan(C.fov * Math.PI / 360) / C.zoom, tx = ty * C.aspect; M.multiplyMatrices(C.matrixWorldInverse, mw); cua.n = 0;
  for (const w of win) {
    T.set(0, 0, 0); for (const p of w) T.addScaledVector(p, 1 / w.length); let Q = w.map(p => { const v = p.clone().sub(T), l = v.length(); return v.multiplyScalar(1 + LE / l).add(T).applyMatrix4(M); });
    { const R = [], z = -.02; Q.forEach((a, i) => { const b = Q[(i + 1) % Q.length]; if (a.z < z) R.push(a); if (a.z < z !== b.z < z) R.push(a.clone().lerp(b, (z - a.z) / (b.z - a.z))); }); Q = R; } if (!Q.length) continue; // cắt phần nằm sau mắt
    let l = 9, r = -9, b = 9, t = -9; for (const p of Q) { const x = p.x / -p.z / tx, y = p.y / -p.z / ty; l = Math.min(l, x); r = Math.max(r, x); b = Math.min(b, y); t = Math.max(t, y); } l = Math.max(-1.02, l - MEP); r = Math.min(1.02, r + MEP); b = Math.max(-1.02, b - MEP); t = Math.min(1.02, t + MEP); if (l >= r || b >= t) continue;
    const o = cua.n++ * 4; cua.P[o].set(1, 0, l * tx); cua.P[o + 1].set(-1, 0, -r * tx); cua.P[o + 2].set(0, 1, b * ty); cua.P[o + 3].set(0, -1, -t * ty); for (let k = 0; k < 4; k++) cua.P[o + k].normalize().transformDirection(C.matrixWorld);
  } cua.on = true;
}
