// Lời thoại cố định: kết xuất sẵn thành tiếng bằng tools/make_voice.py vào assets/voice. Khoá là tên tệp.
export const VI = {
  g_hear: 'Mặt đất nghe đây.', g_board: 'Khách còn đang lên. Xong sẽ báo.', g_close: 'Đang đóng cửa, rút ống lồng và dọn xe. Khoảng nửa phút.', g_cargo: 'Đèn AFT CARGO còn sáng, khoang sau kẹt đệm cửa. Đang sửa, chờ thêm chút.', g_ready: 'Cửa đã đóng, ống lồng đã rút. Sẵn sàng đẩy lùi.', g_gpu: 'Đã rút điện mặt đất.', g_push: 'Phanh đã nhả. Bắt đầu đẩy, được phép nổ máy.', g_brk: 'Xe kéo đã nối. Buồng lái nhả phanh tay.', g_done: 'Đẩy xong. Kéo phanh tay.', g_clear: 'Xe kéo và chốt lái đã tháo, người đứng bên trái. Đi an toàn.',
  g_short: 'Chưa tới vạch. Lăn thêm, thật chậm.', g_over: 'Quá vạch rồi. Nhả phanh tay, xe kéo sẽ đẩy lùi.', g_tow: 'Quá vạch rồi. Xe kéo đang đẩy lùi về vạch.', g_berth: 'Đã đúng vạch. Kéo phanh tay.', g_jet: 'Máy bay đỗ lệch quá, ống lồng không cập được.',
  g_door: 'Trang DOOR còn AFT CARGO màu hổ phách, khoang sau kẹt đệm cửa. Đang sửa, chờ thêm chút.',
  c_to: 'Cabin sẵn sàng cất cánh.', c_ldg: 'Cabin sẵn sàng hạ cánh.',
  c_boarded: 'Khách đã lên đủ, cabin sẵn sàng đóng cửa.', c_attend: 'Cabin nghe đây.',
  p_welcome: 'Kính chào quý khách trên chuyến bay SLA 361 của Sao La Airways, từ Thành phố Hồ Chí Minh đi Đà Lạt. Thời gian bay khoảng ba mươi lăm phút. Xin quý khách cất hành lý, ngồi đúng số ghế và thắt dây an toàn.',
  p_taxi: 'Tiếp viên ngồi vào ghế, chuẩn bị cất cánh.',
  p_climb: 'Thưa quý khách, máy bay đang lên độ cao bay bằng. Phía dưới là đồng bằng Đông Nam Bộ. Quý khách nên thắt dây an toàn trong suốt thời gian ngồi tại ghế.',
  p_descent: 'Thưa quý khách, chúng ta bắt đầu hạ độ cao xuống sân bay Liên Khương. Xin quý khách dựng lưng ghế, gấp bàn ăn, mở tấm che cửa sổ và thắt dây an toàn.',
  p_land: 'Tiếp viên chuẩn bị hạ cánh.',
  p_arrive: 'Chào mừng quý khách đến với cao nguyên Lâm Đồng. Xin quý khách ngồi yên tại chỗ cho đến khi máy bay dừng hẳn và đèn báo thắt dây tắt. Cảm ơn quý khách đã bay cùng Sao La Airways.',
};
// Cách đọc khác cách viết
export const SAYV = { g_door: 'Trang cửa còn khoang hàng sau màu hổ phách, cửa kẹt đệm. Đang sửa, chờ thêm chút.', g_cargo: 'Đèn cửa khoang hàng sau còn sáng, cửa kẹt đệm. Đang sửa, chờ thêm chút.', p_welcome: 'Kính chào quý khách trên chuyến bay ba sáu một của hãng hàng không Sao La, từ Thành phố Hồ Chí Minh đi Đà Lạt. Thời gian bay khoảng ba mươi lăm phút. Xin quý khách cất hành lý, ngồi đúng số ghế và thắt dây an toàn.', p_arrive: 'Chào mừng quý khách đến với cao nguyên Lâm Đồng. Xin quý khách ngồi yên tại chỗ cho đến khi máy bay dừng hẳn và đèn báo thắt dây tắt. Cảm ơn quý khách đã bay cùng hãng hàng không Sao La.' };
export const EN = { p_welcome_en: 'Good day, ladies and gentlemen, and welcome aboard this flight to Dalat. Please stow your bags and fasten your seat belt.', p_arrive_en: 'Ladies and gentlemen, welcome to Dalat. Please stay seated with your seat belt fastened until the aircraft has come to a complete stop.' };
// Lời máy của buồng lái
export const CALL = { 2500: 'Twenty five hundred.', 1000: 'One thousand.', 500: 'Five hundred.', 100: 'One hundred.', 50: 'Fifty.', 40: 'Forty.', 30: 'Thirty.', 20: 'Twenty.', 10: 'Ten.', approaching: 'Approaching minimums.', minimums: 'Minimums!', test: 'Ground proximity test.', pullup: 'Pull up!', sinkrate: 'Sink rate!', terrain: 'Terrain! Terrain!', gear: 'Too low, gear!', flaps: 'Too low, flaps!', dontsink: "Don't sink!", glideslope: 'Glide slope!', bank: 'Bank angle!', 400: 'Four hundred.', 300: 'Three hundred.', 200: 'Two hundred.', 5: 'Five.', retard: 'Retard! Retard!', minimum: 'Minimum.', hundredAbove: 'Hundred above.', speed: 'Speed! Speed! Speed!', pitch: 'Pitch! Pitch!', dual: 'Dual input.', prioL: 'Priority left.', prioR: 'Priority right.', stall: 'Stall! Stall!' };
export const BYTEXT = Object.fromEntries(Object.entries(VI).map(([k, v]) => [v, k]));
