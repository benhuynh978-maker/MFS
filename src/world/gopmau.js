// Gộp mảnh trong cùng một khớp: các lưới con đứng cạnh nhau dưới một nút, vật liệu chỉ khác màu, nhám, kim loại thì nướng ba thứ đó vào đỉnh rồi gộp làm một.
// Khớp (nhóm cha) vẫn nguyên nên mọi chuyển động như cũ. Lưới tự nó chuyển động, đổi ẩn hiện hay đổi vật liệu lúc chạy thì đặt userData.rieng = 1.
import * as THREE from 'three'; import { mergeGeometries } from './kit.js'; import { P } from './props.js'; import { gop } from './luoi.js';
const goc = THREE.MeshStandardMaterial.prototype.onBeforeCompile, H = new THREE.Box3(); let son;
const tron = m => m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && m.onBeforeCompile === goc && !m.transparent && !m.vertexColors && !m.flatShading && m.side === THREE.FrontSide && m.shadowSide === null && m.envMapIntensity === 1 && m.depthWrite && !m.polygonOffset && !(m.alphaTest > 0) && m.emissive.r + m.emissive.g + m.emissive.b === 0 && !['map', 'bumpMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap', 'envMap', 'lightMap', 'displacementMap'].some(k => m[k]);
// Cùng công thức với MeshStandardMaterial, chỉ khác là nhám và kim loại lấy theo đỉnh
export const sonMat = () => { if (son) return son; son = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 }); son.customProgramCacheKey = () => 'son'; son.onBeforeCompile = function (s) { goc.call(this, s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aM; varying vec3 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aM;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM.z;'); }; return son; };
// Bên trái, bên phải, giữa thân: tách ra để còn cắt được phần ngoài tầm nhìn khi nhìn từ trong khoang
const ben = o => { H.setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(o.matrix); return H.max.x < 2.2 && H.min.x > -2.2 ? 'giua' : H.min.x > 0 ? 'phai' : H.max.x < 0 ? 'trai' : 'ngang'; };
// Lưới mà vật chủ còn giữ tay nắm (thuộc tính, mảng, bảng của nó) thì có thể bị động tới lúc chạy, để riêng
const nam = (chu, S = new Set(), sau = 0, qua = new Set()) => { if (!chu || typeof chu !== 'object' || sau > 4 || qua.has(chu)) return S; qua.add(chu); if (chu.isObject3D) { if (chu.isMesh) S.add(chu); return S; } if (sau && !Array.isArray(chu) && Object.getPrototypeOf(chu) !== Object.prototype) return S; for (const v of Object.values(chu)) nam(v, S, sau + 1, qua); return S; };
export function gopMau(root, chu) {
  const cha = new Set(), giu = nam(chu); let bot = 0; root.traverse(o => { if (o.isMesh) cha.add(o.parent); });
  for (const c of cha) {
    const N = new Map(); for (const o of c.children) { const m = o.material, g = o.geometry; if (!o.isMesh || o.isInstancedMesh || o.children.length || Array.isArray(m) || !o.visible || giu.has(o) || o.userData.rieng || g.userData.dong || g.userData.gop || Object.keys(g.morphAttributes).length || !o.frustumCulled || o.renderOrder || o.layers.mask !== 1 || m.transparent) continue; o.updateMatrix(); if (o.matrix.determinant() < 0) continue; const s = tron(m), k = [s ? 'son' : m.id, o.customDepthMaterial?.id || 0, o.castShadow, o.receiveShadow, c === root ? ben(o) : ''].join(); (N.get(k) || N.set(k, []).get(k)).push([o, s]); }
    for (const L of N.values()) {
      if (L.length < 2) continue; const ten = L[0][1] ? ['position', 'normal', 'color', 'aM'] : Object.keys(L[0][0].geometry.attributes), G = L.map(([o, s]) => { const m = o.material, q = s ? P(o.geometry, m.color, m.roughness, 0, m.metalness) : o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(o.matrix); q.groups = []; return q; });
      if (G.some(g => Object.keys(g.attributes).length !== ten.length || ten.some(k => g.attributes[k]?.itemSize !== G[0].attributes[k]?.itemSize))) continue; const [a, s] = L[0], n = new THREE.Mesh(gop(mergeGeometries(G, false))[0], s ? sonMat() : a.material); n.name = a.name; n.castShadow = a.castShadow; n.receiveShadow = a.receiveShadow; if (a.customDepthMaterial) n.customDepthMaterial = a.customDepthMaterial; for (const [o] of L) c.remove(o); c.add(n); bot += L.length - 1;
    }
  }
  return bot;
}
