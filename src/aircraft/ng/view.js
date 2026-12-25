// Phần hình và lời của máy bay cũ, nạp trong trình duyệt. Giao diện chung chỉ hỏi qua đây.
import { P } from './profile.js'; import { hands } from './hands.js'; import { aural } from './aural.js'; import { Cockpit, EYE, WINDOWS } from './cockpit/build.js'; import { Plane } from './exterior/plane.js'; import { SEAT } from './exterior/cabin.js'; import { X, MEN, defects } from './exterior/ground.js';
// Nhìn nhanh từng bảng, phím 1 tới 8: hướng, ngước, góc mở, dời mắt x y z
const LOOKS = { 1: [0, -12.5, 56, 0, 0, 0], 2: [7, 50, 60, .40, -.04, .14], 3: [28, -17, 34, .06, 0, -.05], 4: [20, -50, 50, .34, .06, .10], 5: [10, -47, 34, .28, .04, .02], 6: [-62, -8, 66, 0, 0, 0], 7: [44, -9, 48, .06, 0, 0], 8: [0, -28, 25, 0, 0, 0] };
const LOOKN = { 1: 'Phía trước', 2: 'Bảng trên đầu', 3: 'Bảng autopilot', 4: 'Bệ giữa', 5: 'Máy tính bay (CDU)', 6: 'Cửa kính trái', 7: 'Màn hình giữa', 8: 'PFD và ND nhìn gần' };
// Điểm đi kiểm tra vòng ngoài: [mã, tên, cần xem gì, góc nhìn, lỗi có thể có]
const WALK = [
  ['nose', 'Mũi và ống đo tốc độ', 'Ống pitot phải trống, không bao che, không vết chim va. Ống này cho biết tốc độ khi chạy đà.', { tx: -1.0, ty: -.3, tz: -15.6, az: -34, el: -3, r: 3.7 }, 'pitot'], ['ng', 'Càng mũi', 'Lốp không rách, càng không rỉ dầu, chốt an toàn phải được rút.', { tx: 0, ty: -1.7, tz: -14.0, az: 24, el: 4, r: 4.6 }, 'pin'], ['e2', 'Động cơ phải', 'Miệng hút trống, cánh quạt không mẻ, nắp vỏ đã khoá.', { tx: 4.8, ty: -1.45, tz: -6.9, az: 36, el: 15, r: 5.4, fov: 50 }], ['rw', 'Cánh phải và nhiên liệu', 'Mép trước sạch, đèn vị trí xanh lục còn nguyên, xe dầu đã nối dây tiếp đất.', { tx: 11, ty: .2, tz: .5, az: 58, el: 9, r: 15 }], ['mg', 'Càng chính phải', 'Độ mòn lốp, đĩa phanh, đường ống thuỷ lực trong hốc càng.', { tx: 2.7, ty: -1.75, tz: 1.3, az: 206, el: 1, r: 3.9, fov: 52 }], ['cg', 'Khoang hàng sau', 'Cửa khoang phải phẳng với thân và tay khoá nằm sát.', { tx: 1.6, ty: -1.1, tz: 7.6, az: 126, el: 2, r: 5.6 }, 'door'], ['tl', 'Đuôi và ống xả APU', 'Bánh lái độ cao, bánh lái hướng không kẹt. Dưới bụng đuôi không có vết quệt đường băng.', { tx: 0, ty: 2.2, tz: 18, az: 152, el: 5, r: 15 }], ['lw', 'Cánh trái', 'Cánh tà đã thu, đèn vị trí đỏ còn nguyên, không rò nhiên liệu.', { tx: -11, ty: .2, tz: 1, az: -118, el: 9, r: 15 }], ['e1', 'Động cơ trái', 'Miệng hút trống, không có vật lạ trên mặt sân phía trước.', { tx: -4.8, ty: -1.4, tz: -6.6, az: -24, el: -1, r: 7.6 }]];
// Lỗi do người lái gây ra, ghi trong nhật ký
const FV = { earlyFuel1: 'Động cơ 1 mở nhiên liệu quá sớm', earlyFuel2: 'Động cơ 2 mở nhiên liệu quá sớm', wetStart1: 'Động cơ 1 ngập nhiên liệu', wetStart2: 'Động cơ 2 ngập nhiên liệu', starterLimit1: 'Máy đề 1 chạy quá lâu', starterLimit2: 'Máy đề 2 chạy quá lâu', irsMoved: 'Máy bay di chuyển khi IRS đang căn chỉnh', masks: 'Mặt nạ dưỡng khí trong cabin đã bung', hotStart1: 'Động cơ 1 đề quá nhiệt', hotStart2: 'Động cơ 2 đề quá nhiệt', flapOverspeed: 'Cánh tà quá tốc', gearOverspeed: 'Càng quá tốc', tailStrike: 'Đuôi quệt đường băng', dualBleedThrust: 'Tăng ga khi còn DUAL BLEED' };
// Nhắc phím ở chuyến đầu
const TIPS = {
  TAXI: ['Lăn bánh', 'Giữ [R] cho máy bay chuyển bánh rồi giữ [F] kéo ga về. [Q] [E] rẽ mũi, [B] phanh. Dưới 20 kt, vào cua dưới 10 kt.'],
  TAKEOFF: ['Cất cánh', 'Giữ [R] đẩy ga tới 40% N1, chờ hai máy đều rồi nhấn [X]. [Q] [E] giữ giữa vạch. Nghe "Rotate" thì giữ [S], nâng mũi từ từ tới 15°. [G] thu càng.'],
  CRUISE: ['Bay bằng', 'Nhấn [J] để tua nhanh khi autopilot đang giữ máy bay, [Shift] [J] để về bình thường.'],
  LANDING: ['Hạ cánh', '[Z] ngắt autopilot, [Shift] [Z] ngắt ga tự động. Từ 30 ft giữ nhẹ [S], [Shift] [F] kéo ga về idle. Bánh chạm đất thì giữ [Space] đảo chiều, [B] phanh.']
};
export default {
  id: P.id, P, H: hands, aural, Cockpit, Plane, EYE, WINDOWS, SEAT, LOOKS, WALK, FV, TIPS, ground: { X, MEN, defects },
  // Đèn soi cánh và hốc càng; mặt kính ngoài của cửa sổ khách theo độ cao
  LAMP: { wing: [1.95, .55, -6.2], well: [0, -1.3, 1.2] }, cabX: y => -1.735 + (y - .35) ** 2 * .115 - .087
};
