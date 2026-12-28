// Ép khoang vào lòng vỏ: vỏ là khối lồi nên mọi đỉnh ở trong thì mọi tam giác ở trong. Đồ khoang dựng thoải mái theo hình hộp, bước này gọt phần chạm vỏ.
import * as THREE from 'three'; import { F, NOSE, DOORS, SAN } from '../exterior/form.js'; import { ngoaiVo } from '../exterior/than.js';
// Từ cách vỏ LE trở ra thì dồn dần vào khe LE..HO, giữ nguyên thứ tự trong ngoài để các lớp không đè lên nhau
const LE = .030, HO = .004, oCua = (s, y) => DOORS.some(d => Math.abs(d.s - s) < d.w / 2 + .003 && y > SAN - .04 && y < SAN + d.h + .01); // khung và ngưỡng cửa phải ra sát mặt vỏ, không thì hở chỉ sáng
export function epVo(goc) {
  goc.updateMatrixWorld(true); const I = goc.matrixWorld.clone().invert(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), p = new THREE.Vector3(), xong = new Set(); let n = 0;
  goc.traverse(o => {
    const g = o.geometry; if (!o.isMesh || o.isInstancedMesh || xong.has(g)) return; xong.add(g); M.multiplyMatrices(I, o.matrixWorld); N.copy(M).invert(); const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(M); const d = ngoaiVo(p.x, p.y, p.z); if (d <= -LE) continue; const s = NOSE + p.z, t = F.pT(s), b = F.pB(s), m = F.mid(s, t, b), r = Math.hypot(p.x, p.y - m), ho = oCua(s, p.y) ? -.003 : HO, e = -LE + (LE - ho) * (1 - Math.exp(-(d + LE) / (LE - ho))), k = (r + e - d) / r, y0 = p.y - m; let q = k; for (let j = 0; j < 3; j++) q += (e - ngoaiVo(p.x * q, m + y0 * q, p.z)) / r; /* khoảng cách tới vỏ là gần đúng khi còn xa, chỉnh lại cho chạm đúng */ p.x *= q; p.y = m + y0 * q; p.applyMatrix4(N); P.setXYZ(i, p.x, p.y, p.z); n++; }
  }); return n;
}
