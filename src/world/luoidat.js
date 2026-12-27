// Lưới đất thích ứng (RTIN, Evans 1998): chỗ phẳng dùng tam giác to, chỗ gồ ghề giữ nguyên lưới gốc. Không có khe trong một ô;
// giữa hai ô vẫn có diềm che như trước. Sai số tính cả độ cao lẫn độ cong Trái Đất (cộng trong shader).
const T = {};
// Bảng toạ độ cạnh huyền của mọi tam giác trong cây nhị phân, dùng chung cho mọi ô cùng cỡ
function bang(n) {
  if (T[n]) return T[n]; const tong = n * n * 2 - 2, C = new Uint16Array(tong * 4); for (let i = 0; i < tong; i++) { let id = i + 2, ax = 0, ay = 0, bx = 0, by = 0, cx = 0, cy = 0; if (id & 1) bx = by = cx = n; else ax = ay = cy = n; while ((id >>= 1) > 1) { const mx = ax + bx >> 1, my = ay + by >> 1; if (id & 1) { bx = ax; by = ay; ax = cx; ay = cy; } else { ax = bx; ay = by; bx = cx; by = cy; } cx = mx; cy = my; } C[i * 4] = ax; C[i * 4 + 1] = ay; C[i * 4 + 2] = bx; C[i * 4 + 3] = by; } return T[n] = { C, tong, cha: tong - n * n, E: new Float32Array((n + 1) * (n + 1)) };
}
const CONG = 7.86e-8;
// P: vị trí (n+1)^2 đỉnh lưới đều, xếp theo hàng. st: bước lưới (m). eh: các mức sai số cao cho phép (m), từ nhỏ tới lớn.
// Pháp tuyến không tính ở đây: mỗi ô có ảnh pháp tuyến riêng nên bớt tam giác không làm mất sáng tối của sườn dốc.
// Mỗi mức trả về { I, B }: chỉ mục tam giác theo đỉnh lưới đều, và bốn dãy đỉnh nằm trên bốn cạnh để làm diềm
export function rtin(P, n, st, eh) {
  const { C, tong, cha, E } = bang(n), W = n + 1; E.fill(0);
  for (let i = tong - 1; i >= 0; i--) {
    const k = i * 4, ax = C[k], ay = C[k + 1], bx = C[k + 2], by = C[k + 3], mx = ax + bx >> 1, my = ay + by >> 1, m = my * W + mx, L = Math.hypot(ax - bx, ay - by) * st / 2;
    let e = Math.max(E[m], Math.abs((P[(ay * W + ax) * 3 + 1] + P[(by * W + bx) * 3 + 1]) / 2 - P[m * 3 + 1]) + CONG * L * L);
    if (i < cha) { const cx = mx + my - ay, cy = my + ax - mx; e = Math.max(e, E[(ay + cy >> 1) * W + (ax + cx >> 1)], E[(by + cy >> 1) * W + (bx + cx >> 1)]); } E[m] = e;
  }
  return eh.map(h => {
    const I = [], di = (ax, ay, bx, by, cx, cy) => { const mx = ax + bx >> 1, my = ay + by >> 1; if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && E[my * W + mx] > h) { di(cx, cy, ax, ay, mx, my); di(bx, by, cx, cy, mx, my); } else I.push(ay * W + ax, by * W + bx, cy * W + cx); };
    di(0, 0, n, n, n, 0); di(n, n, 0, 0, 0, n); const co = new Uint8Array(W * W); for (const v of I) co[v] = 1; const B = [[], [], [], []]; for (let i = 0; i <= n; i++) { if (co[i]) B[0].push(i); if (co[n * W + i]) B[1].push(n * W + i); if (co[i * W]) B[2].push(i * W); if (co[i * W + n]) B[3].push(i * W + n); }
    return { I, B };
  });
}
