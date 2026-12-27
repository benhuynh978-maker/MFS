// Ống lồng tìm cửa máy bay: từ vị trí, hướng thật của máy bay tính ra chỗ áp, chỗ dừng lấy hướng trước cửa, rồi xét có trong tầm với không.
const D = Math.PI / 180, wrap = a => ((a + 540) % 360 + 360) % 360 - 180;
// Tầm của ống lồng trong game: hai đốt 14 m lồng nhau tính từ trụ xoay, đốt ngoài còn ngậm ít nhất 1 m; buồng đầu ống quay được 92 độ so với thân ống. xa, xoay: chân ống chỉ chạy trong vùng sơn quanh chỗ áp chuẩn của bến. Các giới hạn góc và vùng là ước, chưa đối chiếu
export const TAM = { min: 14, max: 28.8, goc: 92, lui: 2.2, xa: 10, xoay: 30 };
// Điểm trên máy bay: fwd mét trước gốc, right mét sang phải
export const tren = (p, fwd, right) => { const h = p.hdg * D; return [p.x + Math.sin(h) * fwd + Math.cos(h) * right, p.y + Math.cos(h) * fwd - Math.sin(h) * right]; };
// p: { x, y, hdg } máy bay theo toạ độ sân; o: { door, side } cửa cách gốc bao xa về trước, mép áp cách tim bao xa
export const cua = (p, o) => ({ dock: tren(p, o.door, -o.side), pre: tren(p, o.door, -o.side - 2.5), hd: p.hdg + 90 });
export function tam(R, c, chuan) {
  const a = c.hd * D, x = c.dock[0] - Math.sin(a) * TAM.lui - R[0], y = c.dock[1] - Math.cos(a) * TAM.lui - R[1], L = Math.hypot(x, y), goc = wrap(Math.atan2(x, y) / D - c.hd);
  const xa = chuan ? Math.hypot(c.dock[0] - chuan.dock[0], c.dock[1] - chuan.dock[1]) : 0, xoay = chuan ? wrap(c.hd - chuan.hd) : 0;
  return { ok: xa <= TAM.xa && Math.abs(xoay) <= TAM.xoay && L >= TAM.min && L <= TAM.max && Math.abs(goc) <= TAM.goc, L, goc, xa, xoay };
}
// Đường đi của mép áp: 0 chỗ chờ, 0,8 thẳng trước cửa và đã xoay song song với thân, 1 áp vào cửa
export function duong(k, park, c, hd0) {
  const s = v => v * v * (3 - 2 * v), u = s(Math.min(1, k / .8)), w = s(Math.max(0, (k - .8) / .2)), m = (a, b, t) => a + (b - a) * t;
  return { x: m(m(park[0], c.pre[0], u), c.dock[0], w), y: m(m(park[1], c.pre[1], u), c.dock[1], w), hd: hd0 + wrap(c.hd - hd0) * u };
}
