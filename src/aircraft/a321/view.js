// Phần hình và lời của Hạc 220, nạp trong trình duyệt. Giao diện chung chỉ hỏi qua đây.
import { CB } from './cabin/mat.js'; import { P } from './profile.js'; import { hands } from './hands.js'; import { aural } from './aural.js'; import { Sound } from './sound.js'; import { Cockpit, EYE, WINDOWS } from './cockpit/build.js'; import { WIPE } from './cockpit/shell.js'; import { Plane } from './exterior/plane.js'; import { SEAT, WX } from './exterior/cabin.js'; import { Cabin } from './cabin/build.js'; import { Khach } from './cabin/khach.js'; import { than } from './exterior/than.js'; import { X, MEN, defects, service, bridge } from './exterior/ground.js';
// Nhìn nhanh từng bảng, phím 1 tới 8: hướng, ngước, góc mở, dời mắt x y z, nghiêng đầu.
// Bảng trần có nhiều góc: toàn cảnh, rồi từng cụm gần đủ đọc chữ, nhấn lại phím 2 để sang cụm kế
const LOOKS = { 1: [0, -15, 60, 0, 0, 0], 2: [[10, 55, 66, 0.4, -0.115, 0.4, 0, 'Toàn bảng trần'], [19.9, 30.1, 30, .329, -.095, .3, -16.7, 'Đèn, APU, chống băng, áp suất'], [28, 43.7, 34, .329, -.095, .3, -24.1, 'Điện, điều hoà'], [64.2, 66.6, 36, .329, -.095, .3, -60.4, 'Cháy, thuỷ lực, nhiên liệu'], [12.3, 39.9, 36, .167, -.095, .3, -10.6, 'Cảnh báo mặt đất, oxy, gọi tiếp viên'], [48.1, 75.7, 36, .167, -.095, .3, -46.2, 'ADIRS, máy tính lái'], [37.6, 34.1, 36, .45, -.095, .3, -31.1, 'Khoang hàng, thông gió, đề tay']], 3: [31, -19, 38, .06, 0, -.05], 4: [24, -52, 50, .34, .06, .10], 5: [23, -43, 32, .22, .04, .02], 6: [-62, -8, 66, 0, 0, 0], 7: [33, -26, 40, .10, 0, 0], 8: [0, -27, 32, 0, 0, 0] };
// Điểm đi kiểm tra vòng ngoài: [mã, tên, cần xem gì, góc nhìn, lỗi có thể có]
const WALK = [
  ['nose', 'Mũi và ống đo tốc độ', 'Ống pitot phải trống, không bao che, không vết chim va. Ba ống này nuôi ba máy tính dữ liệu bay.', { tx: -1.3, ty: -.1, tz: -17.5, az: -36, el: -3, r: 4.2 }, 'pitot'],
  ['ng', 'Càng mũi', 'Lốp không rách, càng không rỉ dầu, chốt an toàn phải được rút.', { tx: 0, ty: -2.1, tz: -15.55, az: 24, el: 4, r: 4.8 }, 'pin'],
  ['e2', 'Động cơ phải', 'Miệng hút trống, cánh quạt không mẻ, nắp vỏ đã khoá, bốn cửa đảo chiều nằm phẳng.', { tx: 5.75, ty: -1.6, tz: -4.6, az: 36, el: 13, r: 6.6, fov: 50 }],
  ['rw', 'Cánh phải và nhiên liệu', 'Mép trước sạch, tấm chắn đầu cánh nguyên vẹn, xe dầu đã nối dây tiếp đất.', { tx: 11, ty: .1, tz: .5, az: 58, el: 9, r: 16 }],
  ['mg', 'Càng chính phải', 'Độ mòn lốp, chốt báo mòn phanh, đường ống thuỷ lực trong hốc càng.', { tx: 3.8, ty: -2.2, tz: 1.35, az: 206, el: 1, r: 4.4, fov: 52 }],
  ['cg', 'Khoang hàng sau', 'Cửa khoang phải phẳng với thân và tay khoá nằm sát.', { tx: 1.8, ty: -1, tz: 8.9, az: 74, el: -3, r: 4.6 }, 'door'],
  ['tl', 'Đuôi và ống xả APU', 'Bánh lái độ cao, bánh lái hướng không kẹt. Thân dài nên phải tìm vết quệt dưới bụng đuôi.', { tx: 0, ty: 1.9, tz: 19.5, az: 152, el: 5, r: 16 }],
  ['lw', 'Cánh trái', 'Cánh tà đã thu, đèn vị trí đỏ còn nguyên, không rò nhiên liệu.', { tx: -11, ty: .1, tz: 1, az: -118, el: 9, r: 16 }],
  ['e1', 'Động cơ trái', 'Miệng hút trống, không có vật lạ trên mặt sân phía trước.', { tx: -5.75, ty: -1.6, tz: -4.4, az: -24, el: -1, r: 8.4 }]];
// Lỗi do người lái gây ra, ghi trong nhật ký
const FV = { hotStart1: 'Động cơ 1 đề quá nhiệt', hotStart2: 'Động cơ 2 đề quá nhiệt', egtOver1: 'Động cơ 1 quá nhiệt', egtOver2: 'Động cơ 2 quá nhiệt', irsMoved: 'Máy bay di chuyển khi IRS đang căn chỉnh', masks: 'Mặt nạ dưỡng khí trong cabin đã bung', flapOver: 'Cánh tà quá tốc', gearOver: 'Càng quá tốc', apuFlapOpen: 'Cắt điện khi cửa hút APU còn mở', fuelSpill: 'Dầu tràn ra lỗ thông hơi', tireBurst: 'Nổ lốp vì phanh quá nóng', idg1Off: 'Máy phát 1 đã bị ngắt khỏi trục', idg2Off: 'Máy phát 2 đã bị ngắt khỏi trục', tailStrike: 'Đuôi quệt đường băng' };
// Nhắc phím ở chuyến đầu
const TIPS = {
  TAXI: ['Lăn bánh', 'Giữ [R] cho máy bay chuyển bánh rồi [Shift] [F] kéo ga về 0. [Q] [E] rẽ mũi, [B] phanh. Dưới 20 kt, vào cua dưới 10 kt.'],
  TAKEOFF: ['Cất cánh', 'Giữ [R] đẩy ga tới khoảng 50% N1, chờ hai máy đều rồi đẩy tiếp tới nấc FLX. Cần TOGA thì nhấn [X]. Giữ nhẹ [W] tới 80 kt. Tới VR thì giữ [S], nâng mũi từ từ tới 15°, thả ra là máy bay giữ nguyên. [G] thu càng. LVR CLB nháy thì [F] về nấc CL.'],
  CRUISE: ['Bay bằng', 'Nhấn [J] để tua nhanh khi autopilot đang giữ máy bay, [Shift] [J] để về bình thường.'],
  LANDING: ['Hạ cánh', '[Z] ngắt autopilot. Cần ga cứ để ở nấc CL. Từ 40 ft giữ nhẹ [S], nghe "Retard" thì [Shift] [F] kéo ga về 0. Bánh chạm đất thì giữ [Space] đảo chiều, [B] phanh.']
};
export default {
  id: P.id, P, H: hands, aural, Sound, Cockpit, Plane, Cabin, Khach, hetKhoang: () => { CB.uIn.value = 0; }, than, EYE, WINDOWS, WIPE, SEAT, LOOKS, WALK, FV, TIPS, lean: p => p.y < .8 && p.x > .08 && p.x < .32 ? [.62, .1] : p.y > 1.45 ? [Math.max(-.12, Math.min(.36, (p.x + .53) * .62)), -.08, .28] : null, ground: { X, MEN, defects, service, bridge },
  // Đèn soi cánh; mặt kính ngoài của cửa sổ khách theo độ cao
  LAMP: { wing: [2.75, .35, -8.2], wingD: [.74, -.13, .66], wingE: 9, wingI: 420, well: [0, -1.4, 1.35] }, cabX: y => WX(y) - .087
};
