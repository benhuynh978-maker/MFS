// Số liệu tính trước cho một chuyến của Hạc 220: trọng lượng, dầu, tốc độ cất cánh, nhiệt độ FLEX. Tờ kế hoạch, MCDU và chấm điểm cùng đọc ở đây.
import { vTo, thsFor, fuelToGo } from '../flight/speeds.js'; import { OEW, MZFW } from '../flight/model.js'; import { blockFuel } from '../../../game/brief.js';
export const CG = 27, MDA = 3570, LDGELEV = 3150;
// Quãng đường 142 NM khi cất cánh về tây, 122 NM khi về đông. Cùng công thức với máy tính bay
export function load(pax, cargo, dep) { const zfw = Math.min(MZFW - 100, Math.round(OEW + pax * 88 + cargo)), d = dep.startsWith('25') ? 142 : 122; return { zfw, trip: Math.round((100 + fuelToGo(d, 0, true, 23000, zfw + 5000)) / 10) * 10, taxi: 200, cont: 200, altn: 1450, reserve: 1150, flap: 2, ldgFlap: 'FULL' }; }
// FLEX: máy bay càng nhẹ thì giảm lực được càng nhiều. Đường băng ướt thì giảm ít hơn
export function perf(p) { const tow = p.zfw + blockFuel(p) - p.fuel.taxi, v = vTo(tow, '2', p.wet); return { ...v, tow, conf: '2', cg: CG, ths: thsFor(CG), flex: Math.max(p.wx.dep.oat + 8, Math.min(p.wet ? 46 : 54, Math.round(50 - (tow - 74300) / 800))) }; }
export const ths = v => `${v < 0 ? 'DN' : 'UP'}${Math.abs(v).toFixed(1)}`;
