// Số đo gốc của ô kính buồng lái Hạc 220: khoang trong (shell.js) và vỏ ngoài (exterior/mui.js) cùng lấy từ đây
import { V } from '../../../world/kit.js'; import { mx } from '../../../cockpit/rig.js'; import { NOSE } from '../exterior/form.js';
// Mắt cơ trưởng cách mũi 2,41 m, cách trục 0,53 m: bản vẽ tầm nhìn trong tài liệu sân bay của hãng. Gốc khoang đặt theo đó
export const AT = [0, -.04, -18.37], Z0 = NOSE + AT[2];
// Ba ô kính bên phải đo từ cùng bản vẽ, thứ tự: dưới trong, dưới ngoài, trên ngoài, trên trong
export const WR = [[V(.03, .985, -.874), V(.87, 1.025, -.43), V(.75, 1.46, -.04), V(.03, 1.43, -.42)], [V(.93, 1.02, -.39), V(1.33, .925, .35), V(.99, 1.48, .35), V(.80, 1.47, -.01)], [V(1.40, .925, .42), V(1.55, .97, .92), V(1.25, 1.37, .92), V(1.06, 1.48, .42)]];
export const WINDOWS = [...WR, ...WR.map(mx)];
// Bề dày từ mặt kính trong ra mặt vỏ ngoài của ba ô (trước, giữa, sau): đặt sao cho vỏ phải nắn ít nhất. exterior/mui.js dựng vỏ theo số này
export const DAY = [.030, .018, .014];
