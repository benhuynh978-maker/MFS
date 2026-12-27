// Buồng lái nhìn từ ngoài qua kính: lấy chính lưới của buồng lái thật, gom đỉnh theo ô vuông nhỏ thành một lưới màu đỉnh duy nhất, một lệnh vẽ.
// Buồng lái thật hơn 200 nghìn tam giác và mấy chục lệnh vẽ chỉ hiện khi người chơi ở trong hoặc đứng sát cửa.
import * as THREE from 'three';
const C_ = new THREE.Color(), P_ = new THREE.Vector3(), M_ = new THREE.Matrix4(), I_ = new THREE.Matrix4();
// Ảnh dán thu còn 128 cột để lấy màu trung bình tại chỗ
const mau = (() => { const B = new WeakMap(); return t => { const im = t?.image; if (!im || !im.width || im.data) return null; if (B.has(t)) return B.get(t); const w = Math.min(128, im.width), h = Math.max(1, Math.min(128, Math.round(w * im.height / im.width))); let q = null; try { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); if (im.width <= 128) x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, w, h); q = { d: x.getImageData(0, 0, w, h).data, w, h, lat: t.flipY }; } catch { q = null; } B.set(t, q); return q; }; })();
const kep = (v, n) => Math.max(0, Math.min(n - 1, Math.floor(v * n)));
export function buongNho(root, o = .026) {
  root.updateMatrixWorld(true); I_.copy(root.matrixWorld).invert(); const K = new Map(), S = [], T = [], co = new Set(), an = q => { for (; q && q !== root; q = q.parent) if (!q.visible) return true; return false; };
  const o_ = (x, y, z, r, g, b) => { const k = (Math.round(x / o) + 512) + (Math.round(y / o) + 512) * 1024 + (Math.round(z / o) + 512) * 1048576; let i = K.get(k); if (i === undefined) { i = S.length / 7; K.set(k, i); S.push(0, 0, 0, 0, 0, 0, 0); } i *= 7; S[i] += x; S[i + 1] += y; S[i + 2] += z; S[i + 3] += r; S[i + 4] += g; S[i + 5] += b; S[i + 6]++; return i / 7; };
  root.traverse(q => {
    const m = q.material, g = q.geometry; if (!q.isMesh || !m || Array.isArray(m) || m.isShaderMaterial || m.transparent || q.userData.lot || !g.attributes.position || an(q)) return;
    const p = g.attributes.position, uv = g.attributes.uv, vc = m.vertexColors && g.attributes.color, a = m.map && uv ? mau(m.map) : null, n = q.isInstancedMesh ? q.count : 1, id = new Int32Array(p.count); let nen = m.color || C_.set(0x888888);
    for (let k = 0; k < n; k++) {
      M_.copy(q.matrixWorld).premultiply(I_); if (q.isInstancedMesh) M_.multiply(new THREE.Matrix4().fromArray(q.instanceMatrix.array, k * 16));
      for (let i = 0; i < p.count; i++) { P_.fromBufferAttribute(p, i).applyMatrix4(M_); C_.copy(nen); if (a) { const x = kep(uv.getX(i), a.w), y = kep(a.lat ? 1 - uv.getY(i) : uv.getY(i), a.h), j = (y * a.w + x) * 4; const r = C_.r, s = C_.g, t = C_.b; C_.setRGB(a.d[j] / 255, a.d[j + 1] / 255, a.d[j + 2] / 255, THREE.SRGBColorSpace); C_.r *= r; C_.g *= s; C_.b *= t; } if (vc) { C_.r *= vc.getX(i); C_.g *= vc.getY(i); C_.b *= vc.getZ(i); } id[i] = o_(P_.x, P_.y, P_.z, C_.r, C_.g, C_.b); }
      const I = g.index?.array, c = I ? I.length : p.count; for (let t = 0; t + 2 < c; t += 3) { const x = id[I ? I[t] : t], y = id[I ? I[t + 1] : t + 1], z = id[I ? I[t + 2] : t + 2]; if (x === y || y === z || x === z) continue; const s = [x, y, z].sort((u, v) => u - v), k_ = s[0] * 4294967296 + s[1] * 65536 + s[2]; if (co.has(k_)) continue; co.add(k_); T.push(x, y, z); }
    }
  });
  const n = S.length / 7, p = new Float32Array(n * 3), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const w = S[i * 7 + 6]; for (let k = 0; k < 3; k++) { p[i * 3 + k] = S[i * 7 + k] / w; c[i * 3 + k] = S[i * 7 + 3 + k] / w; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(T) : new Uint32Array(T), 1)); return g;
}
