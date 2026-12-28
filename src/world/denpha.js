// Đèn pha sân đỗ tính sẵn: cột đèn đứng yên nên cộng hết ánh sáng của chúng vào một tấm bản đồ, điểm ảnh chỉ đọc hai lần thay vì cộng 16 đèn.
// Mỗi ô giữ độ rọi theo năm hướng: trên, +x, -x, +z, -z. Mặt ngang đúng như cộng từng đèn, mặt nghiêng thì trộn theo pháp tuyến. Không có vệt bóng loáng.
import * as THREE from 'three';
const TAM = 419, I0 = 880, O = 7, H0 = 1.5; // tầm (m) và cường độ khớp đèn pha ở main.js; cỡ ô (m); độ cao lấy mẫu trên mặt sân
export function rai(L, day) { // L: [{x, y, h}] cục bộ của sân bay (đông, bắc, độ cao bóng đèn), day: độ cao mặt sân dưới từng cột
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const f of L) { x0 = Math.min(x0, f.x); x1 = Math.max(x1, f.x); y0 = Math.min(y0, f.y); y1 = Math.max(y1, f.y); } x0 -= TAM; y0 -= TAM; const w = Math.ceil((x1 + TAM - x0) / O), h = Math.ceil((y1 + TAM - y0) / O), A = new Float32Array(w * h * 8), R2 = TAM * TAM;
  L.forEach((f, q) => { const dy = f.h - day[q] - H0, dy2 = dy * dy; for (let j = Math.max(0, Math.floor((f.y - TAM - y0) / O)); j < h; j++) { const v = f.y - (y0 + (j + .5) * O); if (v < -TAM) break; for (let i = Math.max(0, Math.floor((f.x - TAM - x0) / O)); i < w; i++) { const u = f.x - (x0 + (i + .5) * O); if (u < -TAM) break; const d2 = u * u + v * v + dy2, r = d2 / R2; if (r >= 1) continue; const k = 1 / Math.sqrt(d2), t = 1 - r * r, e = I0 * Math.pow(dy * k, .8) / (d2 + 1.5) * t * t, o = (j * w + i) * 4, o2 = o + w * h * 4, a = e * k; A[o] += a * dy; if (u > 0) A[o + 1] += a * u; else A[o + 2] -= a * u; if (v < 0) A[o + 3] -= a * v; else A[o2] += a * v; } } }); // z = -bắc
  return { A, w, h, x0, y0 };
}
export class DenPha {
  constructor(L, gr) { const t0 = performance.now(), m = rai(L, L.map(f => gr(f.x, f.y))), B = new Uint16Array(m.A.length); for (let i = 0; i < B.length; i++) B[i] = THREE.DataUtils.toHalfFloat(m.A[i]); const t = this.t = new THREE.DataArrayTexture(B, m.w, m.h, 2); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; Object.assign(this, { x0: m.x0, y0: m.y0, w: m.w * O, h: m.h * O, cao: L.reduce((a, f) => a + f.h, 0) / L.length, ms: performance.now() - t0 }); }
}
