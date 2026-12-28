// Khu: một nơi duy nhất quyết định khung hình này vẽ nhóm nào. Máy bay chia thành khu nối nhau bằng cửa: ngoài trời, buồng lái, khoang, ống lồng.
// Máy quay đứng ở một khu, thấy khu đó và khu bên kia những cửa đang mở. Muốn thêm nơi mới (phòng chờ, nhà ga, đường phố) thì thêm khu và cửa ở đây.
export const KHU = { NGOAI: 'ngoai', BUONG: 'buong', KHOANG: 'khoang', ONG: 'ong' };
// Nhìn từ ngoài: gần hơn bấy nhiêu mét thì vẽ đồ thật thay cho bản rút gọn. eco: 0 cao, 1 vừa, 2 thấp
const XA = { buong: [26, 18, 9], khoang: [38, 26, 14] };
// Máy quay đang ở khu nào. mode: góc nhìn; di: chỗ đứng khi đi bộ {x, s}; co: máy bay có khoang khách dựng xong
export const oKhu = (mode, di) => mode === 'ck' ? KHU.BUONG : mode === 'win' ? KHU.KHOANG : mode !== 'walk' ? KHU.NGOAI : di.x < -1.9 ? KHU.ONG : di.s < 3.76 ? KHU.BUONG : KHU.KHOANG;
// o: {khu, mode, di, cua: id => độ mở 0..1, coKhoang, xaMui: cách buồng lái, xaCua: cách cửa mở gần nhất (Infinity nếu đóng hết), eco}
export function thay({ khu, mode, di, cua, coKhoang, xaMui = Infinity, xaCua = Infinity, eco = 0 }) {
  const ck = coKhoang && mode === 'walk' ? cua('ck') : 0, r = { khu, trongMay: khu !== KHU.NGOAI, buong: false, khoang: false, ong: false, vo: true, buongNho: false, kinhKhach: mode === 'win', duc: false };
  if (khu === KHU.BUONG) { r.buong = true; r.khoang = coKhoang && mode === 'walk' && ck > .01; r.vo = false; }
  else if (khu === KHU.KHOANG) { r.khoang = coKhoang; r.buong = ck > .01; r.vo = !coKhoang; }
  else if (khu === KHU.ONG) { r.khoang = coKhoang && di.x > -30; r.buong = ck > .01; }
  else { r.buong = xaMui < XA.buong[eco]; r.khoang = coKhoang && xaCua < XA.khoang[eco]; }
  r.ong = r.trongMay && mode !== 'ck'; r.buongNho = !r.buong; r.duc = r.khoang; // vỏ đục lỗ ở cửa đang mở khi có khoang phía sau
  r.trong = khu === KHU.KHOANG && coKhoang; // mắt ở hẳn trong khoang: càng, bụng, ruột động cơ khỏi vẽ
  r.bongTrong = khu === KHU.BUONG || khu === KHU.KHOANG; // lớp bóng gần nhất chỉ dành cho nội thất
  return r;
}
