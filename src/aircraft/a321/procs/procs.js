// Quy trình Hạc 220 theo nếp Airbus: nút theo bảng, đèn trắng phải tắt, ECAM nhắc việc. Mỗi bước đọc trạng thái thật của hệ thống.
// Bước: [mã, tên, vì sao, nút, ok(g), do(d, g), điều kiện]. do chỉ dùng cho tổ bay máy và kiểm thử.
import { blockFuel } from '../../../game/brief.js'; import { sw, S, near, seq, turn } from '../../../game/kit.js'; import { AIRPORTS } from '../../../avionics/navdata.js'; import { perf, ths, CG, MDA } from './perf.js';
const sec = (g, p) => g.atc.done.has(p), P1 = k => d => d.act(k), all = (g, ks, v) => ks.every(k => g.sw[k] === v), PUMPS = ['lPump1', 'lPump2', 'ctrXfrL', 'ctrXfrR', 'rPump1', 'rPump2'], IRS = ['ir1', 'ir2', 'ir3'], LAND = ['landLtL', 'landLtR'], MAS = ['engMaster1', 'engMaster2'], ft = g => g.f.h / .3048;
const zfw = g => (g.plan.zfw / 1000).toFixed(1), blk = g => (blockFuel(g.plan) / 1000).toFixed(1), pf = g => perf(g.plan), arrT = g => Math.round(g.plan.wx.arr.oat - 6), thr = g => Math.max(g.sw.thr1, g.sw.thr2), rwyKey = g => 'L' + (Object.keys(AIRPORTS.VVTS.runways).indexOf(g.plan.dep) + 2);
// Tần số vô tuyến trên RMP: chỉnh ô STBY rồi bấm nút chuyển
export const tune = (d, f, n = 1) => { const r = d.rmp[n - 1], c = () => r.sby[r.sel - 1]; for (let i = 0; i < 30 && Math.floor(c() + 1e-6) !== Math.floor(f + 1e-6); i++) d.act(`rmp${n}Knob`, 10 * Math.sign(Math.floor(f) - Math.floor(c() + 1e-6))); for (let i = 0; i < 45 && Math.abs(c() - f) > .012; i++) d.act(`rmp${n}Knob`, 1); return d.act(`rmp${n}Xfr`); };
// Khung chỉ của bước chuyển tần số: xoay ô STBY tới khi đúng số, rồi nút chuyển, rồi thôi (còn lại là nhấn T)
// Đài cũ bàn giao xong (mã h) mới sáng nút đổi tần số; đổi sớm thì bỏ lỡ lời bàn giao
const BAN = (h, f) => g => sec(g, h) ? RM(f)(g) : [], cgT = (h, ai, t) => g => sec(g, h) ? 'Chuyển ' + t : `Chờ ${ai} bàn giao, rồi chuyển ${t}`;
const RM = f => g => { const r = g.deck.rmp[0]; return near(g.radios.vhf[0].act, f, .003) ? [] : r.sel !== 1 ? ['rmp1Vhf1'] : near(r.sby[0], f, .003) ? ['rmp1Xfr'] : ['rmp1Knob']; };
// Đặt nhiều nút, mỗi nút một vị trí. want cho khung chỉ biết nút nào còn thiếu
const M = (o, khi) => Object.assign((d, g) => { if (!khi || khi(g)) for (const k in o) d.set(k, o[k]); }, { want: o });
// Nổ máy: đọc động cơ ngay lúc này, không nhớ là đã từng nổ. Đang nổ thì không chỉ vào công tắc nữa, vì bấm thêm lần là tắt máy.
// Công tắc đã ON mà máy không nổ và FADEC không còn thử (tắt giữa chừng, nổ hụt hai lần) thì phải về OFF rồi bật lại
export const both = g => g.ac.engines.every(e => e.stable); const treo = (g, n) => { const e = g.ac.engines[n - 1]; return g.sw['engMaster' + n] === 'ON' && !e.lit && (!e.seq || e.seq.st === 'dead'); };
const MAY = (n, truoc, vi) => { const k = 'engMaster' + n; return ['m' + n, g => treo(g, n) ? `Máy ${n} không nổ: ENG MASTER ${n} về OFF rồi bật lại` : g.sw[k] === 'ON' ? `Máy ${n} đang nổ, chờ N2 đứng quanh 60 %` : truoc + `ENG MASTER ${n} ON`, vi, g => g.sw[k] !== 'ON' || treo(g, n) ? [k] : [], g => g.ac.engines[n - 1].stable, Object.assign((d, g) => { if (treo(g, n)) d.set(k, 'OFF'); else if (g.sw.engMode === 'IGN' && (n === 2 || g.ac.engines[1].stable)) d.set(k, 'ON'); }, { want: g => ({ [k]: treo(g, n) ? 'OFF' : 'ON' }) })]; };
const NOAPU = [g => g.sw.apuMaster === 'ON' ? ['apuStart'] : ['apuMaster'], (d, g) => { d.set('apuMaster', 'ON'); if (g.ac.apu.flap > .98 && !g.ac.apu.lit) d.act('apuStart'); }];
// Máy đã nổ mà tắt lại khi còn dưới đất, trước cất cánh: quay về pha nổ máy, làm lại các bước liên quan. Đã kéo cần chữa cháy thì không nhắc nổ lại
export function relight(g) {
  const { ac, env, flag, f, latched } = g, E = ac.engines, on = g.lit_ ||= [false, false]; if (flag.landed || !env.onGround || f.gs > 15) return;
  const off = [1, 2].filter(n => on[n - 1] && !E[n - 1].running && g.sw['engFire' + n] === 'IN'); E.forEach((e, i) => { if (e.stable) on[i] = true; else if (!e.running) on[i] = false; });
  if (off.length) { flag.relight = true; for (const n of off) { g.log.add('tat' + n, `Động cơ ${n} tắt sau khi đã nổ, phải nổ lại`, 3); g.emit('note', `Động cơ ${n} đã tắt. Dừng lại, kéo phanh đỗ và nổ lại máy ${n}.`); } g.again(['PUSH', k => /^(PUSH\.(apur|bleed|ign)|BEFORE_TAXI\.(mode|ab|apu))$/.test(k) || off.some(n => k === 'PUSH.m' + n)]); }
  if (both(g)) flag.relight = false; else if (g.phase.id === 'PUSH') for (const [k, ok] of [['apur', ac.apu.avail], ['bleed', g.sw.apuBleed === 'ON'], ['ign', g.sw.engMode === 'IGN']]) if (!ok && latched.has('PUSH.' + k) && !g.missed.includes('PUSH.' + k)) latched.delete('PUSH.' + k);
}
const BARO = ['baroL', 'baroR', 'isisBaro'], sides = g => [...g.efis.side, g.efis.isis], qnhOk = q => g => sides(g).every(s => !s.std && near(s.baro, q(g), .6)), setQnh = q => (d, g) => BARO.forEach((k, i) => { const s = sides(g)[i]; if (s.std) d.act(k, 1, i === 2 ? 'pull' : 'push'); for (let n = 0; n < 90 && Math.abs(s.baro - q(g)) > .5; n++) d.act(k, Math.sign(q(g) - s.baro)); });
const setAlt = v => (d, g) => { d.set('fcuAltStep', '1000'); turn('fcuAlt', g => g.af.fcu.alt / 1000, () => v / 1000)(d, g); }, dQ = g => g.plan.wx.dep.qnh, aQ = g => g.plan.wx.arr.qnh;
// PERF mở đúng trang pha đang bay, rồi NEXT PHASE tới APPR
const toAppr = g => ({ CLIMB: 3, CRUISE: 2, DESCENT: 1 }[g.fmc.ph] ?? 0);
export const PHASES = [
  { id: 'POWER', name: 'Cấp điện', steps: [
    ['bat', 'BAT 1 và BAT 2 ở AUTO', 'Nhìn điện áp hai ô số trước: phải trên 25,5 V. Ắc quy nuôi mạng thiết yếu tới khi có nguồn khác.', ['bat1', 'bat2'], sw(['bat1', 'bat2'], 'AUTO'), S(['bat1', 'bat2'], 'AUTO')],
    ['ext', 'EXT PWR: đèn AVAIL xanh thì nhấn', 'Nhấn một lần là nối, đèn đổi thành ON xanh dương. Để lâu bằng ắc quy thì chỉ còn chừng nửa giờ.', ['extPwr'], g => g.ac.elec.ext && g.ac.elec.ac.every(Boolean), P1('extPwr')],
    ['ir', 'Ba núm ADIRS về NAV', 'IR cần đứng yên vài phút mới biết đâu là bắc và đứng thẳng. Quên thì PFD không có tư thế.', IRS, sw(IRS, 'NAV'), S(IRS, 'NAV')],
    ['apuf', 'APU FIRE: giữ nút TEST', 'Nghe chuông, thấy đèn APU FIRE, SQUIB và DISCH. Phải thử xong mới được nổ APU.', ['apuTest'], g => g.ac.apu.tested || g.flag.apuTest, P1('apuTest')],
    ['nav', 'NAV & LOGO ở 1', 'Có người trên máy bay thì phải có đèn vị trí.', ['navLogo'], g => g.sw.navLogo !== 'OFF', S(['navLogo'], '1')],
  ] },
  { id: 'FMC', name: 'Nạp MCDU', steps: [
    ['init', 'INIT: tuyến VVTS/VVDL, dự bị, số hiệu, cost index, mực bay', 'FROM/TO nạp hai sân bay, ALTN là sân quay về. Cost index 30 cho tốc độ leo và bay bằng.', seq('INIT', '"VVTS/VVDL', 'R1', '"VVTS', 'L2', '"SLA361', 'L3', '"30', 'L5', '"FL230', 'L6'), g => g.fmc.route.to === 'VVDL' && !!g.fmc.flt && g.fmc.ci != null && g.fmc.crz === 23000],
    ['irs', 'IRS INIT: đưa vị trí cho ADIRS', 'Nhấn ALIGN ON REF, dòng chữ đổi thành CONFIRM, nhấn lần nữa. Thiếu bước này thì IR không vào được NAV.', seq('INIT', 'R3', 'R6', 'R6'), g => g.fmc.posInit],
    ['dep', g => `F-PLN: đường băng ${g.plan.dep}, phương thức đi ${g.plan.sid.replace('ANTRI', 'ANTRI ')}`, 'Nhấn phím trái cạnh VVTS, chọn DEPARTURE, đường băng, SID. Đường màu vàng là bản nháp, INSERT mới thành thật.', g => seq('FPLN', 'L1', 'L1', rwyKey(g), 'L2', 'R6'), g => g.fmc.route.depRwy === g.plan.dep && !!g.fmc.route.sid && !g.fmc.tmp],
    ['arr', 'F-PLN: ILS X 09, DILIN 2E, chuyển tiếp ANTRI', 'Phím trái số 6 là sân đến. Chọn ARRIVAL, kiểu tiếp cận, STAR, rồi TRANS và INSERT.', seq('FPLN', 'L6', 'R1', 'L2', 'L2', 'L2', 'R6'), g => !!g.fmc.route.appr && !!g.fmc.route.star && !g.fmc.tmp && g.fmc.legs.at(-1)?.id === 'RW09' && !g.fmc.legs.some(l => l.gap)],
    ['wt', g => `INIT trang 2: ZFW ${zfw(g)}/${CG}, dầu ${blk(g)} tấn`, 'Lấy từ tờ kế hoạch. Mọi tốc độ và dự báo dầu đều tính từ hai số này.', g => seq('INIT', 'RIGHT', `"${zfw(g)}/${CG}`, 'R1', `"${blk(g)}`, 'R2'), g => near(g.fmc.w.zfw || 0, g.plan.zfw, 300) && near(g.fmc.w.block || 0, blockFuel(g.plan), 500) && !!g.fmc.w.zfwcg],
    ['to', g => { const p = pf(g); return `PERF TAKE OFF: V1 ${p.v1}, VR ${p.vr}, V2 ${p.v2}, flaps ${p.conf}/${ths(p.ths)}, FLEX ${p.flex}`; }, 'Hãng này không để máy tính tự nghĩ ra tốc độ. Số do tờ kế hoạch tính theo trọng lượng và đường băng, tổ bay nhập.', g => { const p = pf(g); return seq('PERF', '"' + p.v1, 'L1', '"' + p.vr, 'L2', '"' + p.v2, 'L3', `"${p.conf}/${ths(p.ths)}`, 'R3', '"' + p.flex, 'R4'); }, g => { const p = pf(g), t = g.fmc.to; return near(t.v1 || 0, p.v1, 4) && near(t.vr || 0, p.vr, 4) && near(t.v2 || 0, p.v2, 4) && t.flaps && t.ths != null && t.flex != null; }],
  ] },
  { id: 'PREFLIGHT', name: 'Chuẩn bị buồng lái', steps: [
    ['oxy', 'CREW SUPPLY ON (tắt đèn OFF trắng)', 'Mặt nạ của tổ bay phải có áp suất trước chuyến bay. Nếp chung trên trần: đèn trắng nào còn sáng là còn việc.', ['crewOxy'], sw(['crewOxy'], 'ON'), S(['crewOxy'], 'ON')],
    ['pumps', 'Sáu nút dầu: L TK, CTR TK, R TK', 'Máy này không có bơm ở bình giữa. Hai nút CTR TK XFR mở van để dầu giữa chảy sang bình cánh.', PUMPS, sw(PUMPS, 'ON'), S(PUMPS, 'ON')],
    ['fire', 'ENG 1 và ENG 2 FIRE: giữ nút TEST', 'Chuông liên tục, cần FIRE đỏ, SQUIB và DISCH sáng ở cả hai bình.', g => g.flag.fire1 ? ['fireTest2'] : ['fireTest1'], g => g.flag.fire1 && g.flag.fire2, d => { d.act('fireTest1'); d.act('fireTest2'); }],
    ['signs', 'NO SMOKING ở AUTO, EMER EXIT LT ở ARM', 'Mất điện là lối thoát tự sáng. SEAT BELTS để sau khi nạp dầu xong.', ['noSmoking', 'emerExitLt'], g => g.sw.noSmoking !== 'OFF' && g.sw.emerExitLt === 'ARM', M({ noSmoking: 'AUTO', emerExitLt: 'ARM' })],
    ['strobe', 'STROBE ở AUTO', 'Nháy khi rời đất. Bật ON khi vào đường băng.', ['strobe'], g => g.sw.strobe !== 'OFF', S(['strobe'], 'AUTO')],
    ['press', 'LDG ELEV ở AUTO, đèn tăng áp tắt hết', 'Máy tính tăng áp lấy độ cao Liên Khương từ MCDU. Xoay tay thì phải tự đặt đúng 3.150 ft.', g => g.sw.ldgElev < -2.5 ? ['pressMode'] : ['ldgElev'], g => g.sw.ldgElev < -2.5 && g.sw.pressMode === 'AUTO', d => d.set('ldgElev', -3)],
    ['baro', g => `QNH ${dQ(g)}: hai núm trên FCU và ISIS`, 'Ba đồng hồ độ cao phải khớp nhau. Sai 1 hPa là sai khoảng 8 m.', g => BARO.filter((_, i) => sides(g)[i].std || !near(sides(g)[i].baro, dQ(g), .6)), g => qnhOk(dQ)(g), setQnh(dQ)],
    ['clr', 'Xin huấn lệnh đường dài (Delivery 121.8)', 'Trên RMP: xoay ô STBY/CRS tới 121.800, bấm nút mũi tên hai chiều. Nhấn T để mở vô tuyến.', RM(121.8), g => sec(g, 'CLR')],
    ['sqk', g => `Mã phát đáp ${g.plan.squawk}`, 'Gõ đủ bốn số trên bảng ATC. Số cũ mất khi gõ số đầu tiên.', g => [...new Set([...g.plan.squawk])].map(c => 'xpdr' + c), g => String(g.sim.radios.xpdr.code).padStart(4, '0') === g.plan.squawk, (d, g) => [...g.plan.squawk].forEach(c => d.act('xpdr' + c))],
    ['fcu', 'FCU: độ cao 9.000, SPD và HDG là vạch kèm chấm trắng', 'Vạch với chấm nghĩa là máy tính đang giữ (managed). Nhấn núm HDG để arm NAV. Kéo núm là mình tự chọn.', g => { const F = g.af.fcu; return !near(F.alt, 9000, 50) ? ['fcuAlt'] : F.sel ? ['fcuSpd'] : ['fcuHdg']; }, g => near(g.af.fcu.alt, 9000, 50) && !g.af.fcu.sel && !g.af.fcu.hsel, (d, g) => { setAlt(9000)(d, g); if (g.af.fcu.sel) d.act('fcuSpd', 1, 'push'); if (g.af.fcu.hsel) d.act('fcuHdg', 1, 'push'); }],
    ['fd', 'FD bật cả hai bên', 'Không có FD thì đẩy ga cất cánh sẽ không có SRS.', g => g.af.fd[0] ? ['fdR'] : ['fdL'], g => g.af.fd[0] && g.af.fd[1], (d, g) => { if (!g.af.fd[0]) d.act('fdL'); if (!g.af.fd[1]) d.act('fdR'); }],
  ] },
  { id: 'BEFORE_START', name: 'Trước khi nổ máy', steps: [
    ['board', 'Chờ khách lên đủ', 'Tiếp viên trưởng báo khi cabin xong. Trong lúc chờ, soát lại MCDU và huấn lệnh. Nhấn J để tua nhanh.', [], g => g.flag.boarded],
    ['doors', 'Đóng cửa: gọi mặt đất (CALLS, MECH)', 'Trang DOOR trên ECAM phải xanh hết. Cửa còn mở thì không được đẩy.', ['callMech'], g => g.flag.boarded && !g.ac.doorOpen, P1('callMech')],
    ['apu', 'APU: MASTER SW ON, chờ rồi START', 'Cửa gió mở mất khoảng 6 giây. Đèn AVAIL xanh là dùng được. Theo dõi trên trang APU.', NOAPU[0], g => g.ac.apu.avail, NOAPU[1]],
    ['extoff', 'EXT PWR: nhấn để tắt', 'APU gánh điện rồi mới rút xe điện. Đèn trở lại AVAIL xanh.', ['extPwr'], g => !g.ac.elec.ext && g.ac.apu.avail, (d, g) => { if (g.ac.elec.ext) d.act('extPwr'); }],
    ['belt', 'SEAT BELTS ON', 'Nạp dầu xong, cửa đóng, khách phải ngồi yên từ lúc đẩy.', ['seatBelts'], sw(['seatBelts'], 'ON'), S(['seatBelts'], 'ON')],
    ['push', 'Xin đẩy lùi và nổ máy (Ground 121.9)', 'Ở Tân Sơn Nhất, đẩy lùi và nổ máy được cấp cùng lúc.', RM(121.9), g => sec(g, 'PUSH')],
    ['beacon', 'BEACON ON', 'Đèn đỏ nháy nghĩa là động cơ sắp chạy. Người dưới đất nhìn đèn này.', ['beacon'], sw(['beacon'], 'ON'), S(['beacon'], 'ON')],
    ['xp', 'Phát đáp ở AUTO', 'Radar mặt đất thấy máy bay ngay khi lăn. TCAS vẫn để STBY.', ['xpdrMode'], g => g.sw.xpdrMode !== 'STBY', S(['xpdrMode'], 'AUTO')],
  ], check: 'beforeStart' },
  { id: 'PUSH', name: 'Đẩy lùi và nổ máy', steps: [
    ['brk', 'PARK BRK OFF, bắt đầu đẩy lùi', 'ECAM phải hiện NW STRG DISC: chốt lái mũi đã cắm, xe kéo mới lái được. Nhìn đồng hồ áp suất phanh về 0.', ['parkBrk'], g => !!g.sim.push || g.flag.pushed, S(['parkBrk'], 'OFF')],
    ['apur', 'Nổ lại cần khí nén: APU MASTER SW ON, chờ rồi START', 'APU đã tắt mà máy còn lại ở vòng không tải thì không đủ khí để quay máy kia. Dừng hẳn, kéo phanh đỗ rồi nổ APU.', NOAPU[0], g => g.sw.apuMaster === 'ON' && g.ac.apu.avail || both(g), NOAPU[1], g => !!g.flag.relight],
    ['bleed', 'APU BLEED ON', 'Khí nén của APU quay máy khởi động. Pack tự đóng khi nổ máy, không phải tắt tay.', ['apuBleed'], g => g.sw.apuBleed === 'ON' || both(g), S(['apuBleed'], 'ON')],
    ['stop', 'Đẩy xong: PARK BRK ON', 'Xe kéo dừng hẳn mới tháo thanh nối.', ['parkBrk'], g => g.flag.pushed && g.sw.parkBrk === 'ON'],
    ['ign', 'ENG MODE về IGN/START', 'Trang ENGINE tự hiện. FADEC lo đánh lửa, nhiên liệu và tự huỷ nếu quá nhiệt.', ['engMode'], g => g.sw.engMode === 'IGN' || both(g), S(['engMode'], 'IGN')],
    MAY(2, '', 'Máy 2 nuôi hệ thống vàng, có áp suất cho phanh đỗ. Gạt một lần rồi để yên. Xem N2 lên, 16 % có đánh lửa, 22 % có dầu, rồi EGT.'),
    MAY(1, 'Máy 2 ổn định: ', 'N2 máy 2 đứng quanh 60 % và ô N2 hết nền xám rồi mới bật máy 1. Bật cả hai cùng lúc thì thiếu khí, nổ chậm.'),
  ] },
  { id: 'BEFORE_TAXI', name: 'Sau khi nổ máy', steps: [
    ['mode', 'ENG MODE về NORM', 'Để ở IGN thì đánh lửa liên tục, mòn bugi, và pack không mở lại ngay.', ['engMode'], sw(['engMode'], 'NORM'), S(['engMode'], 'NORM')],
    ['ab', 'APU BLEED OFF', 'Động cơ cấp khí nén rồi. Để cả hai thì khói APU có thể vào cabin.', ['apuBleed'], sw(['apuBleed'], 'OFF'), S(['apuBleed'], 'OFF')],
    ['apu', 'APU MASTER SW OFF', 'APU chạy nguội thêm một phút rồi tự dừng.', ['apuMaster'], sw(['apuMaster'], 'OFF'), S(['apuMaster'], 'OFF')],
    ['spl', 'Kéo cần SPEED BRAKE lên: GND SPLRS ARMED', 'Bỏ cất cánh hay chạm bánh là tấm cản tự bung khi cần ga về 0.', ['gndSplrs'], sw(['gndSplrs'], 'ARM'), S(['gndSplrs'], 'ARM')],
    ['rud', 'RUD TRIM về 0', 'Nhấn RESET, ô số phải hiện 0,0.', ['rudReset'], g => near(g.sw.rudTrim, 0, .15), P1('rudReset')],
    ['flaps', g => `FLAPS ${pf(g).conf}`, 'Đúng số đã nhập ở PERF. Màn hình trên hiện S và F xanh khi chạy xong.', ['flapLever'], g => g.sw.flapLever === g.fmc.to.flaps && g.ac.surf.real === g.sw.flapLever, (d, g) => d.set('flapLever', g.fmc.to.flaps || '2')],
    ['trim', g => `Bánh PITCH TRIM: ${ths(pf(g).ths)}`, 'Đặt theo trọng tâm. Trên trời máy bay tự trim, dưới đất phải quay tay.', ['pitchTrim'], g => g.fmc.to.ths != null && near(g.sw.pitchTrim, g.fmc.to.ths, .3), (d, g) => d.set('pitchTrim', g.fmc.to.ths ?? .7)],
    ['ctl', 'Thử cánh lái hết hành trình', 'Trang F/CTL tự hiện khi động cần. Kéo, đẩy, nghiêng hai bên, đạp hai bên, xem từng mặt lái chạy đủ và đúng chiều.', ['ecpFCtl'], g => g.flag.ctl === 63],
  ], check: 'afterStart' },
  { id: 'TAXI', name: 'Lăn ra đường băng', steps: [
    ['taxi', 'Xin lăn (Ground 121.9)', 'Không được động đậy trên đường lăn khi chưa có lệnh.', RM(121.9), g => sec(g, 'TAXI')],
    ['lt', 'NOSE LT ở TAXI, RWY TURN OFF ON', 'Người dưới đất thấy đèn mũi là biết máy bay sắp lăn.', ['noseLt', 'rwyTurn'], g => g.sw.noseLt !== 'OFF' && g.sw.rwyTurn === 'ON', M({ noseLt: 'TAXI', rwyTurn: 'ON' })],
    ['ab', 'AUTO BRK MAX', 'Bỏ cất cánh thì phanh hết cỡ ngay khi kéo ga về. Đèn ON xanh dương là đã nhận.', ['autoBrkMax'], g => g.ac.surf.ab.arm === 'MAX', (d, g) => { if (g.ac.surf.ab.arm !== 'MAX') d.act('autoBrkMax'); }],
    ['wxr', 'Radar thời tiết và PWS', 'WXR ở 1, PWS ở AUTO. Báo gió cắt chỉ có khi PWS bật.', ['wxrSys', 'wxrPws'], g => g.sw.wxrSys !== 'OFF' && g.sw.wxrPws === 'AUTO', M({ wxrSys: '1', wxrPws: 'AUTO' })],
    ['cross', 'Giữ trước đường băng đang chắn ngang, chỉ cắt ngang khi có lệnh', 'Đường lăn này đi qua một đường băng khác. Dừng trước vạch, nghe Ground, đọc lại rồi mới đi.', ['parkBrk'], g => sec(g, 'CROSS'), undefined, g => !!g.route?.cross],
    ['roll', 'Lăn tới điểm chờ, dưới 20 kt', 'Thân dài: bánh mũi ở sau lưng 5 mét, bánh chính sau nữa. Cho mũi vượt tim đường lăn rồi mới bẻ lái, cua dưới 10 kt.', ['parkBrk'], g => g.flag.atHold],
    ['cfg', 'Nhấn T.O CONFIG', 'Máy tự soát flaps, trim, phanh, cửa. T.O MEMO phải xanh hết, không còn dòng xanh dương.', ['toCfg'], g => g.ac.warn.cfgOk && g.ac.fm.cabReady, P1('toCfg')],
    ['twr', cgT('TWRH', 'Ground', 'Tower 118.7, báo sẵn sàng'), 'Ground bàn giao trước điểm chờ. Dừng trước vạch, không vượt.', BAN('TWRH', 118.7), g => sec(g, 'LINEUP')],
    ['tcas', 'TCAS ở TA/RA', 'Bật tránh va chạm trước khi lên đường băng.', ['tcasMode'], sw(['tcasMode'], 'TA/RA'), S(['tcasMode'], 'TA/RA')],
  ], check: 'beforeTakeoff' },
  { id: 'TAKEOFF', name: 'Cất cánh', steps: [
    ['lts', 'STROBE ON, LAND ON, NOSE ở T.O', 'Để máy bay khác và chim thấy mình.', ['strobe', ...LAND, 'noseLt'], g => g.sw.strobe === 'ON' && all(g, LAND, 'ON') && g.sw.noseLt === 'TO', M({ strobe: 'ON', landLtL: 'ON', landLtR: 'ON', noseLt: 'TO' })],
    ['tkof', 'Chờ lệnh cất cánh', 'Line up and wait nghĩa là vào tim đường băng rồi đứng chờ.', [], g => sec(g, 'TKOF')],
    ['thr', 'Đẩy ga 50 % N1, ổn định, rồi tới nấc FLX/MCT', 'Hai máy lên đều rồi mới đẩy tiếp. FMA phải hiện MAN FLX, SRS, NAV. Cần ga không tự chạy, tay phải đưa.', ['thr1', 'thr2'], g => g.af.srs && g.f.ias > 40 || !g.env.onGround],
    ['vr', 'ROTATE: kéo êm và đều, 3 độ mỗi giây', 'Kéo liền tay cho tới khi rời đất rồi theo SRS, khoảng 15 độ. Đừng giật và đừng giữ mũi cao mà chưa rời đất: thân dài, chạm đuôi ở 9,7 độ khi bánh còn trên đường băng.', [], g => !g.env.onGround && g.env.raFt > 35],
    ['gear', 'Leo dương: càng UP', 'Nhìn kim tốc độ lên và độ cao radio tăng, rồi mới thu.', ['gearLever'], sw(['gearLever'], 'UP'), S(['gearLever'], 'UP')],
  ] },
  { id: 'CLIMB', name: 'Leo ban đầu', steps: [
    ['ap', 'Trên 100 ft: AP1', 'Từ đây sidestick để yên. Đẩy cần mạnh tay là tự lái ngắt.', ['fcuAp1'], g => g.af.engaged || ft(g) > 6000, (d, g) => { if (!g.af.engaged && g.env.raFt > 400) d.act('fcuAp1'); }],
    ['cl', 'LVR CLB nháy: kéo hai cần về nấc CL', 'Tới 1.500 ft trên sân. Vào nấc CL thì tự động ga mới nhận việc, FMA hiện THR CLB.', ['thr1', 'thr2'], g => near(g.sw.thr1, 25, 1.5) && near(g.sw.thr2, 25, 1.5) && !g.env.onGround && ft(g) > 900],
    ['fl', 'Thu flaps: qua F thì 1, qua S thì 0', 'Chữ F và S xanh trên thang tốc độ. Thu dưới các mốc này là mất lực nâng.', ['flapLever'], g => g.sw.flapLever === '0' && g.ac.surf.real === '0'],
    ['app', cgT('APPH', 'Tower', 'Approach 125.5'), 'Tower bàn giao sau khi rời đất.', BAN('APPH', 125.5), g => sec(g, 'APP')],
    ['spl', 'GND SPLRS DISARM, NOSE và RWY TURN OFF', 'Đẩy cần SPEED BRAKE xuống. Đèn mũi tự tắt theo càng nhưng công tắc vẫn phải về OFF.', ['gndSplrs', 'noseLt', 'rwyTurn'], g => g.sw.gndSplrs === 'DISARM' && g.sw.noseLt === 'OFF' && g.sw.rwyTurn === 'OFF', M({ gndSplrs: 'DISARM', noseLt: 'OFF', rwyTurn: 'OFF' })],
    ['fl230', 'Được leo thì đặt FCU 23.000 và nhấn núm', 'Xoay chưa đủ. Nhấn núm ALT để leo theo máy tính (CLB). Kéo thì leo thẳng, bỏ qua các mốc.', ['fcuAlt'], g => near(g.af.fcu.alt, 23000, 50) && sec(g, 'FL230') && (['CLB', 'OP CLB', 'ALT*', 'ALT', 'ALT CRZ'].includes(g.af.ver) || ft(g) > 20000), (d, g) => { if (sec(g, 'FL230')) { setAlt(23000)(d, g); if (!['CLB', 'OP CLB'].includes(g.af.ver)) d.act('fcuAlt', 1, 'push'); } }],
    ['ten', 'Qua 10.000 ft: LAND RETRACT, SEAT BELTS AUTO, STROBE AUTO', 'Đèn đáp gập vào bụng cánh cho bớt cản. Dưới 10.000 ft máy tính tự giữ 250 kt.', [...LAND, 'seatBelts'], g => ft(g) > 10000 && all(g, LAND, 'RETRACT') && g.sw.seatBelts !== 'ON', (d, g) => { if (ft(g) > 10000) { S(LAND, 'RETRACT')(d); d.set('seatBelts', 'AUTO'); d.set('strobe', 'AUTO'); } }],
  ], check: 'afterTakeoff' },
  { id: 'CRUISE', name: 'Lên FL230 và bay bằng', steps: [
    ['acc', cgT('ACCH', 'Approach', 'Ho Chi Minh Control 120.1'), 'Trung tâm đường dài quản lý FL230.', BAN('ACCH', 120.1), g => sec(g, 'ACC')],
    ['std', 'Qua 13.000 ft: kéo hai núm BARO và núm ISIS về STD', 'Trên độ cao chuyển tiếp mọi máy bay dùng chung 1013 hPa để giữ đúng khoảng cách với nhau.', g => BARO.filter((_, i) => !sides(g)[i].std), g => g.efis.side.every(s => s.std) && g.efis.isis.std || g.fmc.phase === 'DES', (d, g) => { if (ft(g) > 13000) BARO.forEach((k, i) => { if (!sides(g)[i].std) d.act(k, 1, 'pull'); }); }],
    ['lvl', 'Ổn định FL230, FMA hiện ALT CRZ', 'Xem trang CRUISE: dầu từng bên, độ cao cabin khoảng 4.500 ft. Vào mây mà ECAM báo ICE DETECTED thì bật ENG 1, ENG 2 ANTI ICE.', [], g => ft(g) > 22800 || g.fmc.phase === 'DES'],
    ['appr', g => `PERF APPR: QNH ${aQ(g)}, ${arrT(g)} °C, gió ${String(g.plan.wx.arr.windDir || 360).padStart(3, '0')}/${g.plan.wx.arr.windKt}, MDA ${MDA}`, 'Từ gió và trọng lượng, máy tính ra VAPP. Độ cao tối thiểu nhập ở đây thì tiếng MINIMUM mới kêu.', g => seq('PERF', ...Array(toAppr(g)).fill('R6'), '"' + aQ(g), 'L1', '"' + arrT(g), 'L2', `"${String(g.plan.wx.arr.windDir || 360).padStart(3, '0')}/${g.plan.wx.arr.windKt}`, 'L3', '"' + MDA, 'R2'), g => near(g.fmc.appr.qnh || 0, aQ(g), 1) && near(g.fmc.appr.mda || 0, MDA, 15) && g.fmc.appr.wspd != null],
    ['ab', 'AUTO BRK MED', 'Đường băng dài 3.250 m. MED giảm tốc 3 m/s², hai giây sau khi tấm cản bung.', ['autoBrkMed', 'autoBrkLo'], g => ['LO', 'MED'].includes(g.ac.surf.ab.arm), P1('autoBrkMed')],
    ['desc', 'Nhận lệnh hạ, đặt FCU 6.000', 'Máy bay chưa xuống ngay. Độ cao mới nằm chờ tới khi nhấn núm.', ['fcuAlt'], g => sec(g, 'DESC') && g.af.fcu.alt < 7000, (d, g) => { if (sec(g, 'DESC')) setAlt(6000)(d, g); }],
    ['td', 'Tới mũi tên hạ độ cao (T/D): nhấn núm ALT', 'FMA đổi sang DES. Quên nhấn thì máy bay bay ngang qua điểm hạ, ECAM không nhắc.', ['fcuAlt'], g => ['DES', 'OP DES', 'EXP DES', 'V/S', 'FPA'].includes(g.af.ver) && g.env.vsFpm < -300 && ft(g) < 22900 || ft(g) < 20000 && g.fmc.phase === 'DES', (d, g) => { if (g.fmc.prof && g.fmc.dg < g.fmc.prof.tod + 1.5 * 1852 && sec(g, 'DESC')) d.act('fcuAlt', 1, 'push'); }],
  ] },
  { id: 'DESCENT', name: 'Hạ độ cao', steps: [
    ['lk', cgT('LKH', 'Control', 'Liên Khương 118.4'), 'Đài chỉ huy tại sân nhận máy bay đến.', BAN('LKH', 118.4), g => sec(g, 'LKIN')],
    ['q', g => `Dưới 11.000 ft: nhấn núm BARO, QNH ${aQ(g)}`, 'Rời STD, về QNH sân đến, cả ISIS. Quên bước này là sai độ cao so với núi.', g => BARO.filter((_, i) => sides(g)[i].std || !near(sides(g)[i].baro, aQ(g), .6)), g => qnhOk(aQ)(g), (d, g) => { if (ft(g) < 11200) setQnh(aQ)(d, g); }],
    ['l10', 'Dưới 10.000 ft: LAND ON, SEAT BELTS ON', 'Khu vực đông máy bay và chim. Cabin bắt đầu dọn.', [...LAND, 'seatBelts'], g => all(g, LAND, 'ON') && g.sw.seatBelts === 'ON', M({ landLtL: 'ON', landLtR: 'ON', seatBelts: 'ON' }, g => ft(g) < 10000)],
    ['ls', 'Nhấn LS hai bên', 'Hiện thang LOC và G/S trên PFD. Kiểm tần số 110.90 và chữ nhận diện ở góc dưới.', g => g.efis.side[0].ls ? ['lsR'] : ['lsL'], g => g.efis.side.every(s => s.ls), (d, g) => g.efis.side.forEach((s, i) => { if (!s.ls) d.act('ls' + 'LR'[i]); })],
    ['react', 'Đã thu flaps, bay bằng 6.100: PERF, ACTIVATE APPR, CONFIRM', 'Sau khi bay lại, máy tính ở pha GO AROUND và giữ green dot. Phải tự bật lại pha tiếp cận thì tốc độ mới giảm theo flaps.', seq('PERF', 'L6', 'L6'), g => !g.flag.ga || g.fmc.ph === 'APPROACH', null, g => g.flag.ga],
    ['ils', 'Được phép ILS: nhấn APPR, rồi AP2', 'FMA cột ba, bốn hiện LOC và G/S xanh dương là đang chờ bắt. Có APPR mới nối được hai tự lái.', g => g.af.armV.has('G/S') || /G\/S|LAND/.test(g.af.ver) ? ['fcuAp2'] : ['fcuAppr'], g => sec(g, 'ILS') && (g.af.armV.has('G/S') || ['G/S*', 'G/S', 'LAND'].includes(g.af.ver)), (d, g) => { if (sec(g, 'ILS')) { if (!g.af.armV.has('G/S') && !/G\/S|LAND/.test(g.af.ver)) d.act('fcuAppr'); if (g.af.engaged && !g.af.ap[1]) d.act('fcuAp2'); } }],
  ], check: 'approach' },
  { id: 'APPROACH', name: 'Tiếp cận', steps: [
    ['act', 'Pha APPR đã bật', 'Qua điểm DECEL máy tính tự vào pha tiếp cận và giảm về green dot. Đang bay HDG thì phải tự ACTIVATE ở trang PERF.', [], g => ['APPROACH', 'GO AROUND'].includes(g.fmc.ph)],
    ['f1', 'FLAPS 1, rồi 2', 'Thả theo vạch VFE NEXT hổ phách trên thang tốc độ. Mỗi nấc máy tính tự hạ đích xuống S rồi F.', ['flapLever'], g => ['2', '3', 'FULL'].includes(g.sw.flapLever)],
    ['gs', 'FMA: LOC rồi G/S', 'Từ đây xuống 3 độ tới đầu đường băng. Khi G/S xanh lá thì xoay FCU về độ cao bay lại 6.100 (vòng ngoài của núm ở nấc 100).', ['fcuAlt', 'fcuAltStep'], g => ['G/S', 'G/S*', 'LAND', 'FLARE'].includes(g.af.ver) || !g.af.engaged && g.env.raFt < 2500],
    ['gear', 'Càng DOWN', 'Ba tam giác xanh. Khoảng 2.000 ft trên sân.', ['gearLever'], g => g.sw.gearLever === 'DN' && g.ac.surf.gearDown],
    ['spl', 'GND SPLRS ARMED, NOSE ở T.O, RWY TURN ON', 'Không arm thì phải có đảo chiều tấm cản mới bung.', ['gndSplrs', 'noseLt', 'rwyTurn'], g => g.sw.gndSplrs === 'ARM' && g.sw.noseLt !== 'OFF', M({ gndSplrs: 'ARM', noseLt: 'TO', rwyTurn: 'ON' })],
    ['full', 'FLAPS 3, rồi FULL', 'Ổn định ở 1.000 ft: đúng VAPP, càng, flaps, ga không ở idle. Không ổn định thì TOGA, bay lại.', ['flapLever'], g => g.ac.surf.real === 'FULL' || g.sw.gpwsLdg3 === 'ON' && g.ac.surf.real === '3'],
    ['clr', 'Nhận lệnh hạ cánh', 'Không có câu "cleared to land" thì không được chạm bánh.', [], g => sec(g, 'LAND')],
    ['memo', 'LDG MEMO: năm dòng đều xanh', 'Dưới 2.000 ft trên sân ECAM hiện LDG MEMO. Dòng nào còn xanh dương là còn việc. Đủ rồi mới đọc checklist.', [], g => g.ac.warn.memo.kind === 'LDG' || g.env.raFt < 800],
  ], check: 'landing' },
  { id: 'LANDING', name: 'Hạ cánh', steps: [
    ['man', 'Ngắt AP bằng nút đỏ trên sidestick, hoặc để tự hạ cánh', 'Lái tay thì ngắt trước độ cao tối thiểu. Muốn tự hạ thì FMA phải là CAT 3 và hai AP cùng nối.', ['apDiscL'], g => !g.af.engaged && g.env.raFt < 1500 || g.f.touch],
    ['flare', '30 ft: nâng mũi nhẹ. RETARD: hai cần ga về IDLE', 'Máy bay tự chúi xuống từ 50 ft nên phải giữ cần kéo nhẹ. Cần ga còn ở CL thì tấm cản không bung.', ['thr1', 'thr2'], g => !!g.f.touch],
    ['rev', 'Đảo chiều hết cỡ, giảm tốc', 'Kéo lẫy, đưa cần về REV MAX. Dưới 70 kt về REV IDLE, dưới 40 kt thì đóng. Phanh tự động giữ tới dừng hẳn: đạp phanh một cái để nhả rồi mới lăn ra.', ['rev1', 'rev2'], g => g.f.touch && g.f.gs < 15],
    ['vac', 'Rời đường băng', 'Đạp phanh nhẹ để ngắt phanh tự động. Ra khỏi vạch chờ rồi mới làm việc khác.', [], g => g.flag.vacated],
  ] },
  { id: 'AFTER_LDG', name: 'Sau hạ cánh', steps: [
    ['tx', 'Xin lăn về bến', 'Đài cho số bến và đường lăn.', [], g => sec(g, 'TAXIIN')],
    ['clean', 'GND SPLRS DISARM, FLAPS 0', 'Thu gọn để không va xe mặt đất.', ['gndSplrs', 'flapLever'], g => g.sw.gndSplrs === 'DISARM' && g.sw.flapLever === '0', M({ gndSplrs: 'DISARM', flapLever: '0' })],
    ['lts', 'LAND RETRACT, STROBE AUTO, NOSE ở TAXI', 'Đừng làm loá mắt người dẫn.', [...LAND, 'strobe', 'noseLt'], g => all(g, LAND, 'RETRACT') && g.sw.strobe === 'AUTO' && g.sw.noseLt !== 'TO', M({ landLtL: 'RETRACT', landLtR: 'RETRACT', strobe: 'AUTO', noseLt: 'TAXI' })],
    ['xp', 'TCAS ở STBY, radar và PWS OFF', 'Sóng radar chiếu vào người đứng ở bãi đỗ là nguy hiểm.', ['tcasMode', 'wxrSys', 'wxrPws'], g => g.sw.tcasMode === 'STBY' && g.sw.wxrSys === 'OFF' && g.sw.wxrPws === 'OFF', M({ tcasMode: 'STBY', wxrSys: 'OFF', wxrPws: 'OFF' })],
    ['apu', 'APU: MASTER SW ON, START', 'Vào bến là tắt động cơ, phải có APU gánh điện.', g => g.sw.apuMaster === 'ON' ? ['apuStart'] : ['apuMaster'], g => g.ac.apu.avail, (d, g) => { d.set('apuMaster', 'ON'); if (g.ac.apu.flap > .98 && !g.ac.apu.lit) d.act('apuStart'); }],
    ['fan', 'Phanh nóng quá 300 °C: BRK FAN ON', 'Xem đèn HOT hổ phách và trang WHEEL. Không làm nguội thì chuyến sau không được cất cánh.', ['brkFan'], g => g.sw.brkFan === 'ON' || Math.max(...g.ac.surf.temp) < 300, S(['brkFan'], 'ON')],
    ['park', 'Vào bến, PARK BRK ON', 'Theo người ra hiệu, bánh mũi đúng vạch dừng.', ['parkBrk'], g => g.flag.onStand && g.sw.parkBrk === 'ON'],
  ], check: 'afterLanding' },
  { id: 'SHUTDOWN', name: 'Tắt máy', steps: [
    ['ab', 'APU BLEED ON', 'Giữ điều hoà cho khách sau khi tắt máy. APU đã nối điện sẵn, tắt động cơ là nó nhận.', ['apuBleed'], g => g.sw.apuBleed === 'ON' || g.flag.bothOff, S(['apuBleed'], 'ON')],
    ['cut', 'ENG MASTER 1 và 2 OFF', 'Để động cơ chạy idle tối thiểu 3 phút sau hạ cánh cho nguội đều.', MAS, sw(MAS, 'OFF'), S(MAS, 'OFF')],
    ['belt', 'SEAT BELTS OFF', 'Khách được đứng dậy.', ['seatBelts'], sw(['seatBelts'], 'OFF'), S(['seatBelts'], 'OFF')],
    ['bcn', 'N1 dưới 5 %: BEACON OFF', 'Mặt đất chờ đèn này tắt mới lại gần.', ['beacon'], sw(['beacon'], 'OFF'), (d, g) => { if (g.ac.engines.every(e => e.n1 < 5)) d.set('beacon', 'OFF'); }],
    ['pump', 'Sáu nút dầu OFF', 'Không để bơm chạy không.', PUMPS, sw(PUMPS, 'OFF'), S(PUMPS, 'OFF')],
    ['lt', 'NOSE và RWY TURN OFF', 'Đỡ chói người ở mặt đất.', ['noseLt', 'rwyTurn'], sw(['noseLt', 'rwyTurn'], 'OFF'), S(['noseLt', 'rwyTurn'], 'OFF')],
  ], check: 'parking' },
  { id: 'SECURE', name: 'Rời máy bay', steps: [
    ['ir', 'Ba núm ADIRS OFF', 'Chờ 10 giây sau đó mới cắt điện để IR cất dữ liệu.', IRS, sw(IRS, 'OFF'), S(IRS, 'OFF')],
    ['oxy', 'CREW SUPPLY OFF', '', ['crewOxy'], sw(['crewOxy'], 'OFF'), S(['crewOxy'], 'OFF')],
    ['lts', 'EMER EXIT LT, NO SMOKING, STROBE, NAV & LOGO OFF', 'Quên EMER EXIT LT thì đèn lối thoát tự sáng khi ngắt điện, cạn pin.', ['emerExitLt', 'noSmoking', 'strobe', 'navLogo'], sw(['emerExitLt', 'noSmoking', 'strobe', 'navLogo'], 'OFF'), S(['emerExitLt', 'noSmoking', 'strobe', 'navLogo'], 'OFF')],
    ['ab', 'APU BLEED OFF, APU MASTER SW OFF', 'APU chạy nguội 60 giây rồi mới dừng.', ['apuBleed', 'apuMaster'], sw(['apuBleed', 'apuMaster'], 'OFF'), S(['apuBleed', 'apuMaster'], 'OFF')],
    ['flap', 'Chờ APU dừng và cửa gió đóng', 'Cắt ắc quy khi cửa còn mở thì cửa kẹt mở, mưa vào APU. Đợi dòng FLAP OPEN trên trang APU mất.', ['ecpApu'], g => g.ac.apu.n < 1 && g.ac.apu.flap < .02],
    ['bat', 'BAT 1 và BAT 2 OFF', 'Máy bay ngủ.', ['bat1', 'bat2'], sw(['bat1', 'bat2'], 'OFF'), S(['bat1', 'bat2'], 'OFF')],
  ], check: 'secure' },
];
// Checklist: [câu gọi, câu đáp mong đợi, ok, trạng thái đang thấy]
const V = k => g => '' + g.sw[k], lp = (...a) => g => a.map(k => g.sw[k]).join(' / '), memo = g => { const L = g.ac.warn.memo.l.filter(z => z[2] === false).map(z => z[1]); return g.ac.warn.memo.kind ? L.length ? 'còn ' + L.join(', ') : 'xanh hết' : 'chưa hiện MEMO'; }, memoOk = k => g => g.ac.warn.memo.kind === k && !g.ac.warn.memo.l.some(z => z[2] === false);
export const CHECK = {
  beforeStart: { name: 'BEFORE START', items: [['Cockpit preparation', 'COMPLETED', g => all(g, PUMPS, 'ON') && g.sw.crewOxy === 'ON', g => `bơm dầu ${PUMPS.filter(k => g.sw[k] === 'ON').length}/6, oxy ${g.sw.crewOxy}`], ['Gear pins and covers', 'REMOVED', () => true, () => 'theo báo cáo đi kiểm tra'], ['Signs', 'ON / AUTO', g => g.sw.seatBelts === 'ON' && g.sw.noSmoking !== 'OFF', lp('seatBelts', 'noSmoking')], ['ADIRS', 'NAV', g => g.ac.adirs.every(a => a.nav), g => g.ac.adirs.map(a => a.nav ? 'NAV' : a.align ? 'ALIGN' : 'OFF').join(' / ')], ['Fuel quantity', g => `${(blockFuel(g.plan) / 1000).toFixed(1)} T`, g => g.ac.fuel.total > g.plan.fuel.min - 300, g => `${(g.ac.fuel.total / 1000).toFixed(1)} t`], ['T.O data', 'SET', g => !!(g.fmc.to.v1 && g.fmc.to.vr && g.fmc.to.v2 && g.fmc.to.flaps), g => `V1 ${g.fmc.to.v1 || '---'}, VR ${g.fmc.to.vr || '---'}, V2 ${g.fmc.to.v2 || '---'}`], ['Baro ref', g => `QNH ${dQ(g)} SET`, g => qnhOk(dQ)(g), g => sides(g).map(s => s.std ? 'STD' : Math.round(s.baro)).join(' / ')], ['Windows and doors', 'CLOSED', g => !g.ac.doorOpen && all(g, ['winL', 'winR'], 'CLOSED'), g => Object.entries(g.ac.doors).filter(d => d[1]).map(d => d[0]).join(', ') || 'đóng hết'], ['Beacon', 'ON', sw(['beacon'], 'ON'), V('beacon')], ['Thrust levers', 'IDLE', g => near(thr(g), 0, .5), g => thr(g).toFixed(0)], ['Parking brake', 'ON', g => g.sw.parkBrk === 'ON', V('parkBrk')]] },
  afterStart: { name: 'AFTER START', items: [['Anti-ice', 'OFF', sw(['wingAi', 'engAi1', 'engAi2'], 'OFF'), lp('engAi1', 'engAi2', 'wingAi')], ['ECAM status', 'CHECKED', g => !g.ac.warn.status(g.ac).any && !g.ac.warn.list.length, g => g.ac.warn.list.map(x => x.sys).join(', ') || 'NORMAL'], ['Pitch trim', g => `${ths(g.fmc.to.ths ?? 0)} SET`, g => near(g.sw.pitchTrim, g.fmc.to.ths ?? 0, .4), g => ths(g.sw.pitchTrim)], ['Rudder trim', 'ZERO', g => near(g.sw.rudTrim, 0, .3), g => g.sw.rudTrim.toFixed(1)]] },
  beforeTakeoff: { name: 'BEFORE TAKEOFF', items: [['Flight controls', 'CHECKED', g => g.flag.ctl === 63, g => g.flag.ctl === 63 ? 'đủ hành trình' : 'chưa đủ sáu hướng'], ['Flight instruments', 'CHECKED', g => g.ac.adirs.every(a => a.nav) && g.efis.side.every(s => near(s.baro, dQ(g), .6)), g => g.efis.side.map(s => Math.round(s.baro)).join(' / ')], ['Flap setting', g => `CONF ${g.fmc.to.flaps}`, g => g.ac.surf.real === g.fmc.to.flaps, g => 'CONF ' + g.ac.surf.real], ['V1, VR, V2 / FLX TEMP', g => `${g.fmc.to.v1}, ${g.fmc.to.vr}, ${g.fmc.to.v2} / ${g.fmc.to.flex ?? 'TOGA'}`, g => !!(g.fmc.to.v1 && g.fmc.to.v2), g => 'đủ'], ['ATC', g => `SET ${g.plan.squawk}`, g => String(g.sim.radios.xpdr.code).padStart(4, '0') === g.plan.squawk && g.sw.xpdrMode !== 'STBY', g => `${g.sim.radios.xpdr.code}, ${g.sw.xpdrMode}`], ['ECAM memo', 'T.O NO BLUE', memoOk('TO'), memo], ['Cabin crew', 'ADVISED', g => g.ac.fm.cabReady, g => g.ac.fm.cabReady ? 'cabin sẵn sàng' : 'cabin chưa báo'], ['TCAS', 'TA/RA', sw(['tcasMode'], 'TA/RA'), V('tcasMode')], ['Engine mode selector', 'AS RQRD', g => g.sw.engMode !== 'CRANK', V('engMode')], ['Packs', 'AS RQRD', () => true, lp('pack1', 'pack2')]] },
  afterTakeoff: { name: 'AFTER TAKEOFF / CLIMB', items: [['Landing gear', 'UP', g => g.sw.gearLever === 'UP' && g.ac.surf.gearUp, g => `${g.sw.gearLever}, ${g.ac.surf.gearUp ? 'đã khoá' : 'chưa khoá'}`], ['Flaps', 'ZERO', g => g.ac.surf.real === '0', g => g.ac.surf.real], ['Packs', 'ON', sw(['pack1', 'pack2'], 'ON'), lp('pack1', 'pack2')], ['Baro ref', g => ft(g) > 13000 ? 'STD SET' : 'QNH, STD ở 13.000 ft', g => ft(g) < 13300 || g.efis.side.every(s => s.std), g => g.efis.std ? 'STD' : 'QNH ' + Math.round(g.efis.baro)]] },
  approach: { name: 'APPROACH', items: [['ECAM status', 'CHECKED', g => !g.ac.warn.list.some(x => x.lvl > 1 && x.id !== 'apOff'), g => g.ac.warn.list.map(x => x.sys).join(', ') || 'NORMAL'], ['Seat belts', 'ON', sw(['seatBelts'], 'ON'), V('seatBelts')], ['Baro ref', g => `QNH ${aQ(g)} SET`, g => qnhOk(aQ)(g), g => sides(g).map(s => s.std ? 'STD' : Math.round(s.baro)).join(' / ')], ['Minimum', `MDA ${MDA} SET`, g => near(g.fmc.appr.mda || 0, MDA, 15), g => '' + (g.fmc.appr.mda ?? 'chưa nhập')], ['Auto brake', 'MED', g => ['LO', 'MED'].includes(g.ac.surf.ab.arm), g => g.ac.surf.ab.arm || 'OFF'], ['Engine mode selector', 'AS RQRD', g => g.sw.engMode !== 'CRANK', V('engMode')]] },
  landing: { name: 'LANDING', items: [['Cabin crew', 'ADVISED', g => g.ac.fm.cabReady, g => g.ac.fm.cabReady ? 'cabin sẵn sàng' : 'cabin chưa báo'], ['A/THR', 'SPEED', g => ['ACT', 'ARM'].includes(g.af.at) || g.env.raFt < 100, g => g.af.at], ['ECAM memo', 'LDG NO BLUE', memoOk('LDG'), memo]] },
  afterLanding: { name: 'AFTER LANDING', items: [['Radar', 'OFF', sw(['wxrSys'], 'OFF'), V('wxrSys')], ['Predictive windshear', 'OFF', sw(['wxrPws'], 'OFF'), V('wxrPws')]] },
  parking: { name: 'PARKING', items: [['APU bleed', 'ON', sw(['apuBleed'], 'ON'), V('apuBleed')], ['Engines', 'OFF', sw(MAS, 'OFF'), lp(...MAS)], ['Seat belts', 'OFF', sw(['seatBelts'], 'OFF'), V('seatBelts')], ['Exterior lights', 'SET', g => g.sw.beacon === 'OFF' && g.sw.noseLt === 'OFF' && all(g, LAND, 'RETRACT'), lp('beacon', 'noseLt', 'navLogo')], ['Fuel pumps', 'OFF', sw(PUMPS, 'OFF'), g => PUMPS.filter(k => g.sw[k] === 'ON').length + ' còn bật'], ['Parking brake', 'ON', sw(['parkBrk'], 'ON'), V('parkBrk')]] },
  secure: { name: 'SECURING THE AIRCRAFT', items: [['ADIRS', 'OFF', sw(IRS, 'OFF'), lp(...IRS)], ['Oxygen', 'OFF', sw(['crewOxy'], 'OFF'), V('crewOxy')], ['APU bleed', 'OFF', sw(['apuBleed'], 'OFF'), V('apuBleed')], ['Emergency exit light', 'OFF', sw(['emerExitLt'], 'OFF'), V('emerExitLt')], ['Signs', 'OFF', sw(['seatBelts', 'noSmoking'], 'OFF'), lp('seatBelts', 'noSmoking')], ['APU and BAT', 'OFF', sw(['apuMaster', 'bat1', 'bat2'], 'OFF'), lp('apuMaster', 'bat1', 'bat2')]] },
};
