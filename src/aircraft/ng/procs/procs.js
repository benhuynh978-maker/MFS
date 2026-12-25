// Quy trình theo từng pha. Mỗi bước đọc trạng thái thật của hệ thống; ok() quyết định, không đếm lần bấm.
// Bước: [mã, tên, vì sao, nút, ok(g), do(d, g)]. do chỉ dùng cho kiểm thử tự động.
import { blockFuel } from '../../../game/brief.js';
const W = (f, k, v) => Object.assign(f, { want: Object.fromEntries(k.map(i => [i, v])) }), sw = (k, v) => W(g => k.every(i => g.sw[i] === v), k, v), S = (k, v) => W(d => k.forEach(i => d.set(i, v)), k, v), near = (a, b, e) => Math.abs(a - b) <= e, seq = (...a) => a.flatMap(k => k.startsWith('"') ? [...k.slice(1)].map(c => 'cdu:' + (c === ' ' ? 'SP' : c)) : ['cdu:' + k]);
const turn = (id, get, val, big = 1) => (d, g) => { for (let n = 0; n < 900 && Math.abs(get(g) - val(g)) > 1e-6; n++) { const e = val(g) - get(g); d.act(id, Math.sign(e) * (big > 1 && Math.abs(e) >= big ? big : 1)); } };
export const runway = g => g.plan.dep, depCrs = g => g.plan.dep.startsWith('25') ? 250 : 70, DA = 3570, LANDALT = 3150;
const zfw = g => (g.plan.zfw / 1000).toFixed(1), res = g => ((g.plan.fuel.altn + g.plan.fuel.reserve) / 1000).toFixed(1);
const tuned = f => g => Math.abs(g.sim.radios.vhf[0].act - f) < .003;
export const tuneSteps = (d, n, f, kind = 'vhf') => { const r = d.s.radios[kind][n], st = kind === 'vhf' ? .025 : .05, k = kind + (n + 1); for (let i = 0; i < 30 && Math.floor(r.sby + 1e-6) !== Math.floor(f + 1e-6); i++) d.act(k + 'M', Math.sign(Math.floor(f) - Math.floor(r.sby + 1e-6))); for (let i = 0; i < 45 && Math.abs(r.sby - f) > st / 2; i++) d.act(k + 'K', 1); d.act(k + 'Swap'); };
const sec = (g, p) => g.atc.done.has(p);
export const PHASES = [
  { id: 'POWER', name: 'Cấp điện', steps: [
    ['bat', 'Bật ắc quy (BAT)', 'Ắc quy nuôi đèn báo và mạch khởi động. Máy bay nguội không có nguồn nào khác.', ['bat'], sw(['bat'], 'ON'), S(['bat'], 'ON')],
    ['stby', 'STANDBY POWER ở AUTO', 'Mất cả hai máy phát thì ắc quy sẽ tự nuôi các màn hình chính.', ['stbyPwr'], sw(['stbyPwr'], 'AUTO'), S(['stbyPwr'], 'AUTO')],
    ['gpu', 'Nối điện mặt đất (GRD PWR ON)', 'Xe điện đã cắm sẵn, đèn GRD POWER AVAILABLE sáng. Dùng nó để khỏi cạn ắc quy và khỏi chạy APU sớm.', ['grdPwr'], g => g.ac.elec.bus[0] && g.ac.elec.bus[1], d => d.act('grdPwr', 1)],
    ['irs', 'Hai IRS về NAV', 'Con quay cần thời gian căn chỉnh và máy bay phải đứng yên. Bật sớm để kịp giờ.', ['irsL', 'irsR'], sw(['irsL', 'irsR'], 'NAV'), S(['irsL', 'irsR'], 'NAV')],
    ['fire', 'Thử báo cháy (OVHT/FIRE)', 'Nghe chuông, thấy đèn đỏ. Phải biết mạch báo cháy còn sống trước khi đề máy.', ['fireTest'], g => g.flag.fireTest, d => d.act('fireTest', 1)],
  ] },
  { id: 'FMC', name: 'Nạp máy tính bay', steps: [
    ['pos', 'Vị trí hiện tại', 'IRS phải được cho biết máy bay đang ở đâu thì mới căn chỉnh xong. Vị trí GPS ở trang 2 là chính xác nhất, chép sang ô SET IRS POS.', seq('INITREF', 'R6', '"VVTS', 'L2', 'NEXT', 'R4', 'PREV', 'R4'), g => g.ac.posInit],
    ['rte', 'Tuyến SLA361 VVTS → VVDL', 'Đường hàng không của chuyến này đi qua ANTRI.', seq('RTE', '"VVTS', 'L1', '"VVDL', 'R1', '"SLA361', 'R2', 'NEXT', '"ANTRI', 'R1'), g => g.fmc.route.dest === 'VVDL' && g.fmc.route.flt && g.fmc.route.enr?.includes('ANTRI')],
    ['sid', 'Đường băng, SID, STAR và ILS', 'Chọn đúng đường băng cất cánh, rồi phương thức đi và đến. EXEC mới có hiệu lực.', g => seq('DEPARR', g.plan.sid === 'ANTRI2D' ? 'L1' : 'L2', 'R2', 'R6', 'L1', 'L2', 'R1', 'R6', 'R6', 'EXEC'), g => g.fmc.act && g.fmc.route.depRwy === g.plan.dep && g.fmc.route.appr && g.fmc.legs.at(-1)?.id === 'RW09'],
    ['perf', 'PERF INIT: ZFW, dự trữ, cost index, mực bay', 'Trọng lượng quyết định tốc độ. Nhập sai ZFW thì V1, VR, V2 sai theo.', g => seq('INITREF', '"' + zfw(g), 'L3', '"' + res(g), 'L4', '"30', 'L5', '"230', 'R1', 'EXEC'), g => g.fmc.perfReady() && near(g.fmc.perf.zfw, g.plan.zfw, 300)],
    ['to', 'TAKEOFF REF: flap 5, V1, VR, V2', 'Tốc độ hiện trên PFD và dải trim xanh lấy từ trang này.', seq('INITREF', '"5', 'L1', 'R1', 'R2', 'R3'), g => !!g.fmc.toReady()],
  ] },
  { id: 'PREFLIGHT', name: 'Chuẩn bị buồng lái', steps: [
    ['yd', 'Yaw damper ON', 'Dập lắc ngang. Có thuỷ lực B thì đèn mới tắt hẳn.', ['yawDamper'], sw(['yawDamper'], 'ON'), S(['yawDamper'], 'ON')],
    ['emer', 'Đèn thoát hiểm ARMED', 'Mất điện là lối thoát tự sáng.', ['emerLights'], sw(['emerLights'], 'ARMED'), S(['emerLights'], 'ARMED')],
    ['signs', 'Cấm hút thuốc và dây an toàn ON', 'Khách phải ngồi yên từ lúc đẩy lùi.', ['noSmoking', 'seatBelts'], sw(['noSmoking', 'seatBelts'], 'ON'), S(['noSmoking', 'seatBelts'], 'ON')],
    ['wheat', 'Sưởi kính ON, bốn công tắc', 'Kính ấm chịu va chim tốt hơn và không mờ sương. Cần khoảng 10 phút trước cất cánh.', ['wHeatLS', 'wHeatLF', 'wHeatRF', 'wHeatRS'], sw(['wHeatLS', 'wHeatLF', 'wHeatRF', 'wHeatRS'], 'ON'), S(['wHeatLS', 'wHeatLF', 'wHeatRF', 'wHeatRS'], 'ON')],
    ['press', 'Tăng áp: FLT ALT 23000, LAND ALT 3150', 'Liên Khương cao 962 m. Để LAND ALT của Tân Sơn Nhất thì lúc hạ cánh cabin sẽ lệch áp.', ['fltAlt', 'landAlt', 'pressMode'], g => near(g.sw.fltAlt, 23000, 1) && near(g.sw.landAlt, LANDALT, 60) && g.sw.pressMode === 'AUTO', d => { for (let i = 0; i < 80 && d.get('fltAlt') < 23000; i++) d.act('fltAlt', 1); for (let i = 0; i < 90 && d.get('landAlt') < LANDALT; i++) d.act('landAlt', 1); }],
    ['pos', 'Đèn vị trí STEADY', 'Báo máy bay đang có điện, có người.', ['posLt'], g => g.sw.posLt !== 'OFF', S(['posLt'], 'STEADY')],
    ['baro', 'Đặt QNH hai đồng hồ cao độ', 'Sai 1 hPa là sai khoảng 8 m.', ['efisBaro'], g => !g.efis.std && near(g.efis.baro, g.plan.wx.dep.qnh, .6), turn('efisBaro', g => Math.round(g.efis.baro), g => Math.round(g.plan.wx.dep.qnh))],
    ['clr', 'Xin huấn lệnh đường dài (Delivery 121.8)', 'Chưa có huấn lệnh thì chưa được bay tuyến này. Nhấn T để mở vô tuyến.', ['vhf1M', 'vhf1K', 'vhf1Swap', 'micVhf1'], g => sec(g, 'CLR')],
    ['sqk', 'Transponder: mã được cấp', 'Radar nhận ra SAO LA 361 bằng bốn số này.', ['xpdr1', 'xpdr2', 'xpdr3', 'xpdr4'], g => String(g.sim.radios.xpdr.code).padStart(4, '0') === g.plan.squawk, (d, g) => { for (let i = 0; i < 4; i++) for (let n = 0; n < 8 && d.get('xpdr' + (i + 1)) !== +g.plan.squawk[i]; n++) d.act('xpdr' + (i + 1), 1); }],
    ['mcp', 'MCP: V2, hướng đường băng, 9000 ft', 'Flight director lấy V2 làm mốc leo. Độ cao đặt theo huấn lệnh khởi hành.', ['mcpSpdSel', 'mcpHdgSel', 'mcpAltSel'], g => g.fmc.to.v2 && near(g.af.mcp.spd, g.fmc.to.v2, 1) && near(((g.af.mcp.hdg - depCrs(g) + 540) % 360) - 180, 0, 3) && near(g.af.mcp.alt, 9000, 50), (d, g) => { turn('mcpSpdSel', g => g.af.mcp.spd, g => g.fmc.to.v2)(d, g); turn('mcpHdgSel', g => g.af.mcp.hdg, depCrs)(d, g); turn('mcpAltSel', g => g.af.mcp.alt / 100, () => 90)(d, g); }],
    ['fd', 'Flight director ON, cả hai bên', 'Hai thanh chỉ dẫn trên PFD.', ['fdL', 'fdR'], g => g.af.fd[0] && g.af.fd[1], S(['fdL', 'fdR'], 'ON')],
    ['rto', 'Autobrake RTO', 'Bỏ cất cánh trên 90 kt thì phanh hết cỡ ngay khi kéo ga về.', ['autobrake'], sw(['autobrake'], 'RTO'), S(['autobrake'], 'RTO')],
    ['mins', 'Minimums BARO 3570 ft', 'Độ cao quyết định ILS X 09 là 1089 m. Đặt sẵn để khỏi quên lúc bận.', ['efisMins', 'efisMinsRef'], g => g.efis.minsType === 'BARO' && near(g.efis.mins, DA, 10), (d, g) => { if (g.efis.minsType !== 'BARO') d.act('efisMinsRef'); for (let i = 0; i < 900 && Math.abs(g.efis.mins - DA) > .5; i++) { const e = DA - g.efis.mins; d.act('efisMins', Math.abs(e) >= 100 ? Math.sign(e) * 10 : Math.sign(e)); } }],
    ['nav', 'NAV 1 và 2 chờ 110.9, course 87', 'Tần số ILS Liên Khương nằm sẵn ở ô chờ.', ['nav1M', 'nav1K', 'nav1Swap'], g => g.sim.radios.nav.every(n => near(n.act, 110.9, .01) || near(n.sby, 110.9, .01))],
  ], check: 'preflight' },
  { id: 'BEFORE_START', name: 'Trước khi nổ máy', steps: [
    ['board', 'Chờ khách lên đủ', 'Tiếp viên trưởng báo khi cabin xong. Trong lúc chờ, soát lại FMC và huấn lệnh. Nhấn J để tua nhanh.', [], g => g.flag.boarded],
    ['doors', 'Đóng cửa: gọi mặt đất (GRD CALL)', 'Mặt đất đóng khoang, rút ống lồng và xe. Chưa đóng cửa thì không được đẩy.', ['grdCall'], g => g.flag.boarded && !Object.values(g.ac.doors).some(Boolean), d => d.act('grdCall')],
    ['apu', 'Khởi động APU', 'APU cho điện và khí nén để đề máy sau khi rút xe điện.', ['apu'], g => g.ac.apu.ready, d => d.set('apu', 'START')],
    ['apugen', 'Hai công tắc APU GEN ON', 'Chuyển hai bus sang APU, sau đó mới rút điện mặt đất.', ['apuGenL', 'apuGenR'], g => g.ac.elec.feed.every(x => x === 'apu'), d => { d.act('apuGenL', 1); d.act('apuGenR', 1); }],
    ['pumps', 'Bốn bơm nhiên liệu cánh ON', 'Không có bơm thì động cơ hút kém và đèn LOW PRESSURE sáng. Thùng giữa rỗng nên để tắt.', ['fuelL1Aft', 'fuelL1Fwd', 'fuelR2Fwd', 'fuelR2Aft'], sw(['fuelL1Aft', 'fuelL1Fwd', 'fuelR2Fwd', 'fuelR2Aft'], 'ON'), S(['fuelL1Aft', 'fuelL1Fwd', 'fuelR2Fwd', 'fuelR2Aft'], 'ON')],
    ['hyd', 'Hai bơm thuỷ lực điện ON', 'Có áp suất cho phanh và cánh lái trước khi động cơ chạy.', ['hydElec1', 'hydElec2'], sw(['hydElec1', 'hydElec2'], 'ON'), S(['hydElec1', 'hydElec2'], 'ON')],
    ['trim', 'Trim theo CDU', 'Trim ngoài dải xanh thì cất cánh nặng mũi hoặc chổng mũi, và còi CONFIG kêu.', ['stabTrim'], g => g.fmc.to.trim && near(g.sw.stabTrim, g.fmc.to.trim, .35), (d, g) => { for (let i = 0; i < 60 && Math.abs(g.sw.stabTrim - g.fmc.to.trim) > .2; i++) d.act('stabTrim', Math.sign(g.fmc.to.trim - g.sw.stabTrim)); }],
    ['push', 'Xin đẩy lùi và nổ máy (Ground 121.9)', 'Ở Tân Sơn Nhất, đẩy lùi và nổ máy được cấp cùng lúc.', ['vhf1M', 'vhf1K', 'vhf1Swap'], g => sec(g, 'PUSH')],
    ['beacon', 'Đèn chống va chạm ON', 'Đèn đỏ nháy nghĩa là động cơ sắp chạy. Người dưới đất nhìn đèn này.', ['antiCol'], sw(['antiCol'], 'ON'), S(['antiCol'], 'ON')],
  ], check: 'beforeStart' },
  { id: 'PUSH', name: 'Đẩy lùi và nổ máy', steps: [
    ['brk', 'Nhả phanh tay, bắt đầu đẩy lùi', 'Xe kéo không thắng nổi phanh. Phanh chưa nhả mà đẩy là gãy chốt.', ['parkBrake'], g => !!g.sim.push || g.flag.pushed, d => d.set('parkBrake', 'OFF')],
    ['packs', 'Hai PACK OFF', 'Dồn khí nén cho đề máy.', ['packL', 'packR'], g => g.sw.packL === 'OFF' && g.sw.packR === 'OFF' || g.flag.eng2, S(['packL', 'packR'], 'OFF')],
    ['bleed', 'APU BLEED ON', 'Khí nén từ APU quay máy khởi động. Nhìn kim DUCT PRESS lên trên 25 psi.', ['apuBleed'], g => g.sw.apuBleed === 'ON' || g.flag.eng1, S(['apuBleed'], 'ON')],
    ['stop', 'Đẩy xong: kéo phanh tay', 'Xe kéo dừng hẳn mới tháo thanh nối.', ['parkBrake'], g => g.flag.pushed && g.sw.parkBrake === 'ON'],
    ['s2', 'ENGINE START 2 về GRD', 'Động cơ 2 đề trước.', ['start2'], g => g.ac.engines[1].n2 > 20 || g.flag.eng2, S(['start2'], 'GRD')],
    ['l2', 'N2 đạt 25%: cần số 2 lên IDLE', 'Đưa nhiên liệu vào sớm hơn thì EGT vọt quá giới hạn 725°C.', ['startLever2'], g => g.flag.eng2, S(['startLever2'], 'IDLE')],
    ['s1', 'ENGINE START 1 về GRD', 'Chờ động cơ 2 ổn định ở vòng idle rồi mới làm.', ['start1'], g => g.ac.engines[0].n2 > 20 || g.flag.eng1, S(['start1'], 'GRD')],
    ['l1', 'N2 đạt 25%: cần số 1 lên IDLE', 'Theo dõi áp suất dầu, N1 quay, EGT.', ['startLever1'], g => g.flag.eng1, S(['startLever1'], 'IDLE')],
  ] },
  { id: 'BEFORE_TAXI', name: 'Trước khi lăn', steps: [
    ['gens', 'GEN 1 và GEN 2 ON', 'Chuyển điện sang máy phát của động cơ.', ['gen1', 'gen2'], g => g.ac.elec.feed[0] === 'gen1' && g.ac.elec.feed[1] === 'gen2', d => { d.act('gen1', 1); d.act('gen2', 1); }],
    ['probe', 'Sưởi đầu dò ON', 'Pitot đóng băng thì đồng hồ tốc độ nói dối.', ['probeA', 'probeB'], sw(['probeA', 'probeB'], 'ON'), S(['probeA', 'probeB'], 'ON')],
    ['pk', 'PACK AUTO, ISOLATION AUTO, APU BLEED OFF', 'Động cơ cấp khí nén. Quên tắt APU BLEED thì đèn DUAL BLEED sáng.', ['packL', 'packR', 'isoValve', 'apuBleed'], g => g.sw.packL === 'AUTO' && g.sw.packR === 'AUTO' && g.sw.isoValve === 'AUTO' && g.sw.apuBleed === 'OFF', d => { S(['packL', 'packR', 'isoValve'], 'AUTO')(d); d.set('apuBleed', 'OFF'); }],
    ['apuoff', 'APU OFF', 'Không cần nữa. APU tự làm nguội rồi tắt.', ['apu'], sw(['apu'], 'OFF'), S(['apu'], 'OFF')],
    ['cont', 'ENGINE START về CONT', 'Đánh lửa liên tục khi cất cánh, đề phòng hút nước mưa.', ['start1', 'start2'], sw(['start1', 'start2'], 'CONT'), S(['start1', 'start2'], 'CONT')],
    ['flaps', 'Flap 5', 'Đủ lực nâng ở tốc độ cất cánh. Chờ đèn xanh LE FLAPS EXT.', ['flapLever'], g => g.sw.flapLever === '5' && g.ac.surf.le > .98, S(['flapLever'], '5')],
    ['ctl', 'Thử cánh lái hết hành trình', 'Kéo, đẩy, nghiêng trái, phải, đạp hai bên. Xem chỉ thị ở trang SYS.', ['mfdSys'], g => g.flag.ctl === 63],
    ['recall', 'Recall: nhấn six-pack', 'Gọi lại mọi cảnh báo còn treo. Không nhóm nào sáng là tốt.', ['sixPack'], g => g.flag.recall, d => d.act('sixPack')],
  ], check: 'beforeTaxi' },
  { id: 'TAXI', name: 'Lăn ra đường băng', steps: [
    ['taxi', 'Xin lăn (Ground 121.9)', 'Không được động đậy trên đường lăn khi chưa có lệnh.', ['vhf1Swap'], g => sec(g, 'TAXI')],
    ['lt', 'Đèn TAXI ON', 'Người dưới đất thấy đèn taxi là biết máy bay sắp lăn.', ['taxiLt'], sw(['taxiLt'], 'ON'), S(['taxiLt'], 'ON')],
    ['cross', 'Giữ trước đường băng đang chắn ngang, chỉ cắt ngang khi có lệnh', 'Đường lăn này đi qua một đường băng khác. Dừng trước vạch, nghe Ground, đọc lại rồi mới đi.', ['parkBrake'], g => sec(g, 'CROSS'), undefined, g => !!g.route?.cross],
    ['roll', 'Lăn tới điểm chờ, dưới 20 kt', 'Vào cua dưới 10 kt. Nhấn M xem bản đồ sân bay có đường được cấp.', ['parkBrake'], g => g.flag.atHold],
    ['twr', 'Chuyển Tower 118.7, báo sẵn sàng', 'Ground bàn giao trước điểm chờ. Dừng trước vạch, không vượt.', ['vhf1M', 'vhf1K', 'vhf1Swap'], g => sec(g, 'LINEUP')],
  ], check: 'beforeTakeoff' },
  { id: 'TAKEOFF', name: 'Cất cánh', steps: [
    ['ldg', 'Đèn hạ cánh ON, STROBE ON', 'Để máy bay khác và chim thấy mình.', ['ldgFixL', 'ldgFixR', 'posLt'], g => g.sw.ldgFixL === 'ON' && g.sw.ldgFixR === 'ON' && g.sw.posLt === 'STROBE', d => { S(['ldgFixL', 'ldgFixR'], 'ON')(d); d.set('posLt', 'STROBE'); }],
    ['tara', 'Transponder TA/RA', 'Bật tránh va chạm trước khi lên đường băng.', ['xpdrMode'], g => g.sim.radios.xpdr.mode === 'TA/RA', S(['xpdrMode'], 'TA/RA')],
    ['arm', 'A/T ARM, LNAV, VNAV', 'Đặt sẵn chế độ. LNAV tự bắt ở 50 ft, VNAV ở 400 ft.', ['atArm', 'mcpLnav', 'mcpVnav'], g => g.af.atArm && (g.af.armR === 'LNAV' || g.af.roll === 'LNAV') && (g.af.armP === 'VNAV' || /VNAV/.test(g.af.pitch || '')), (d, g) => { if (!g.af.atArm) d.act('atArm'); if (g.af.armR !== 'LNAV') d.act('mcpLnav'); if (g.af.armP !== 'VNAV') d.act('mcpVnav'); }],
    ['tkof', 'Chờ lệnh cất cánh', 'Line up and wait nghĩa là vào tim đường băng rồi đứng chờ.', [], g => sec(g, 'TKOF')],
    ['thr', 'Đẩy ga 40% N1, ổn định, nhấn TO/GA', 'Hai động cơ phải lên đều rồi mới đẩy hết, nếu không mũi sẽ quăng sang bên.', ['throttle1', 'throttle2', 'toga'], g => g.af.at === 'N1' && g.f.ias > 40 || !g.env.onGround],
    ['vr', 'VR: kéo cần êm, 3 độ mỗi giây, tới 15°', 'Kéo nhanh thì đuôi chạm đường băng. Giữ thanh flight director.', [], g => !g.env.onGround && g.env.raFt > 35],
    ['gear', 'Leo dương: càng UP', 'Càng thả làm máy bay leo kém hẳn.', ['gearLever'], g => g.sw.gearLever === 'UP' || g.sw.gearLever === 'OFF' && g.ac.surf.gear.every(x => x < .01), S(['gearLever'], 'UP')],
  ] },
  { id: 'CLIMB', name: 'Leo ban đầu', steps: [
    ['cmd', 'Trên 800 ft: CMD A', 'Giao tay lái cho autopilot để lo flap, vô tuyến.', ['cmdA'], g => g.af.ap.a || g.af.ap.b || g.f.h > 3000, d => d.act('cmdA')],
    ['fl1', 'Thu flap theo tốc độ: 1 rồi UP', 'Thu khi kim tốc độ qua mốc flap xanh trên thang. Thu sớm là mất lực nâng.', ['flapLever'], g => g.sw.flapLever === '0' && g.ac.surf.flap < .1, null],
    ['app', 'Chuyển Approach 125.5', 'Tower bàn giao sau khi rời đất.', ['vhf1Swap'], g => sec(g, 'APP')],
    ['goff', 'Cần càng về OFF, autobrake OFF', 'Xả áp suất khỏi hệ thống càng.', ['gearLever', 'autobrake'], g => g.sw.gearLever === 'OFF' && g.sw.autobrake === 'OFF', d => { d.set('gearLever', 'OFF'); d.set('autobrake', 'OFF'); }],
    ['stoff', 'ENGINE START OFF', 'Hết giai đoạn cần đánh lửa liên tục. Trong mưa thì giữ CONT.', ['start1', 'start2'], sw(['start1', 'start2'], 'OFF'), S(['start1', 'start2'], 'OFF')],
    ['fl230', 'Đặt MCP 23000 khi được leo', 'Autopilot chỉ leo tới số đặt trên MCP.', ['mcpAltSel'], g => near(g.af.mcp.alt, 23000, 50) && sec(g, 'FL230'), (d, g) => { if (sec(g, 'FL230')) turn('mcpAltSel', g => g.af.mcp.alt / 100, () => 230)(d, g); }],
    ['ten', 'Qua 10.000 ft: tắt đèn hạ cánh, belts AUTO', 'Dưới 10.000 ft giữ 250 kt và bật đèn.', ['ldgFixL', 'ldgFixR', 'seatBelts'], g => g.f.h / .3048 > 10000 && g.sw.ldgFixL === 'OFF' && g.sw.ldgFixR === 'OFF', (d, g) => { if (g.f.h / .3048 > 10000) { S(['ldgFixL', 'ldgFixR'], 'OFF')(d); d.set('seatBelts', 'AUTO'); } }],
  ], check: 'afterTakeoff' },
  { id: 'CRUISE', name: 'Lên FL230 và bay bằng', steps: [
    ['acc', 'Chuyển Ho Chi Minh Control 120.1', 'Trung tâm đường dài quản lý FL230.', ['vhf1Swap'], g => sec(g, 'ACC')],
    ['std', 'Qua 13.100 ft: đồng hồ cao độ về STD', 'Trên độ cao chuyển tiếp, mọi máy bay dùng chung 1013 hPa để giữ đúng khoảng cách với nhau.', ['efisStd'], g => g.efis.std || g.fmc.phase === 'DES', (d, g) => { if (!g.efis.std && g.f.h / .3048 > 13124) d.act('efisStd'); }],
    ['lvl', 'Ổn định FL230', 'Kiểm nhiên liệu từng thùng, áp suất cabin, tuyến.', [], g => g.f.h / .3048 > 22800 || g.fmc.phase === 'DES'],
    ['vref', 'APPROACH REF: flap 30, VREF', 'VREF tính theo trọng lượng lúc hạ cánh.', seq('INITREF', 'R2', 'R4'), g => g.fmc.apprRef?.vref, null],
    ['ab', 'Autobrake 3', 'Đường băng dài 3250 m, dốc lên. Mức 3 dư sức, kể cả khi ướt.', ['autobrake'], g => ['2', '3', 'MAX'].includes(g.sw.autobrake), S(['autobrake'], '3')],
    ['ils', 'NAV active 110.9, course 87', 'Bật ILS lên ô đang dùng và nghe nhận diện ILK.', ['nav1Swap', 'nav2Swap', 'mcpCrsL', 'mcpCrsR'], g => g.sim.radios.nav.every(n => near(n.act, 110.9, .01)) && near(g.af.mcp.crs[0], 87, 1), null],
    ['desc', 'Nhận lệnh hạ, đặt MCP 6000', 'VNAV chỉ xuống khi số MCP thấp hơn. Đặt trước điểm hạ độ cao.', ['mcpAltSel'], g => sec(g, 'DESC') && g.af.mcp.alt < 7000, (d, g) => { if (sec(g, 'DESC')) turn('mcpAltSel', g => g.af.mcp.alt / 100, () => 60)(d, g); }],
  ], check: 'descent' },
  { id: 'DESCENT', name: 'Hạ độ cao', steps: [
    ['lk', 'Chuyển Liên Khương 118.4', 'Đài chỉ huy tại sân nhận máy bay đến.', ['vhf1Swap'], g => sec(g, 'LKIN')],
    ['q', 'QNH Liên Khương', 'Qua mực chuyển tiếp thì rời STD, về QNH sân đến. Quên bước này là sai độ cao so với núi.', ['efisBaro', 'efisStd'], g => !g.efis.std && near(g.efis.baro, g.plan.wx.arr.qnh, .6), null],
    ['l10', 'Dưới 10.000 ft: đèn hạ cánh, belts ON', 'Khu vực đông máy bay và chim.', ['ldgFixL', 'ldgFixR', 'seatBelts'], g => g.sw.ldgFixL === 'ON' && g.sw.ldgFixR === 'ON' && g.sw.seatBelts === 'ON', d => { S(['ldgFixL', 'ldgFixR'], 'ON')(d); d.set('seatBelts', 'ON'); }],
    ['ils', 'Được phép ILS: nhấn APP', 'APP bắt localizer rồi glideslope. Nhấn khi đã cắt vào hướng 87.', ['mcpApp'], g => sec(g, 'ILS') && (g.af.roll === 'VOR/LOC' || g.af.armR === 'VOR/LOC'), null],
  ], check: 'approach' },
  { id: 'APPROACH', name: 'Tiếp cận', steps: [
    ['f5', 'Flap 1, rồi 5', 'Giảm tốc theo từng nấc, không thả flap quá tốc.', ['flapLever'], g => +g.sw.flapLever >= 5, null],
    ['gs', 'Bắt glideslope', 'Từ đây xuống 3 độ tới đầu đường băng.', [], g => g.af.pitch === 'G/S' || !g.af.engaged && g.env.raFt < 2500, null],
    ['gear', 'Càng DOWN, flap 15', 'Ba đèn xanh mới là khoá.', ['gearLever', 'flapLever'], g => g.sw.gearLever === 'DN' && g.ac.surf.gearDown && +g.sw.flapLever >= 15, null],
    ['sb', 'Speedbrake ARMED, ENGINE START CONT', 'Chạm bánh là tấm cản lưng tự bật, dồn trọng lượng xuống bánh.', ['speedbrake', 'start1', 'start2'], g => g.ac.surf.sbArmed && g.sw.start1 === 'CONT' && g.sw.start2 === 'CONT', d => { d.s.ac.set('speedbrake', .08); S(['start1', 'start2'], 'CONT')(d); }],
    ['f30', 'Flap 30, tốc độ VREF + 5', 'Ổn định trước 1000 ft. Không ổn định thì bay lại.', ['flapLever', 'mcpSpdSel'], g => +g.sw.flapLever >= 30 && g.ac.surf.flap > 29, null],
    ['clr', 'Nhận lệnh hạ cánh', 'Không có câu "cleared to land" thì không được chạm bánh.', [], g => sec(g, 'LAND')],
  ], check: 'landing' },
  { id: 'LANDING', name: 'Hạ cánh', steps: [
    ['man', 'Ngắt autopilot, lái tay', 'Máy bay này không tự hạ cánh. Ngắt trước độ cao quyết định.', ['apDisc'], g => !g.af.engaged && g.env.raFt < 1500 || g.f.touch, null],
    ['flare', 'Kéo nhẹ từ 30 ft, thu ga về idle', 'Chạm bánh chính trước, giữ tim đường băng.', [], g => !!g.f.touch, null],
    ['rev', 'Đảo chiều lực đẩy, giảm tốc', 'Kéo reverse ngay khi bánh mũi chạm. Dưới 60 kt thì trả về.', ['reverse1', 'reverse2'], g => g.f.touch && g.f.gs < 15, null],
    ['vac', 'Rời đường băng', 'Ra khỏi vạch chờ rồi mới dừng lại làm việc khác.', [], g => g.flag.vacated],
  ] },
  { id: 'AFTER_LDG', name: 'Sau hạ cánh', steps: [
    ['tx', 'Xin lăn về bến', 'Đài cho số bến và đường lăn.', [], g => sec(g, 'TAXIIN')],
    ['clean', 'Speedbrake DOWN, flap UP, autobrake OFF', 'Thu gọn để không va xe mặt đất.', ['speedbrake', 'flapLever', 'autobrake'], g => g.sw.speedbrake < .02 && g.sw.flapLever === '0' && g.sw.autobrake === 'OFF', d => { d.s.ac.set('speedbrake', 0); d.set('flapLever', '0'); d.set('autobrake', 'OFF'); }],
    ['lts', 'Tắt đèn hạ cánh và strobe, bật TAXI', 'Đừng làm loá mắt người dẫn.', ['ldgFixL', 'ldgFixR', 'posLt', 'taxiLt'], g => g.sw.ldgFixL === 'OFF' && g.sw.ldgFixR === 'OFF' && g.sw.posLt === 'STEADY', d => { S(['ldgFixL', 'ldgFixR'], 'OFF')(d); d.set('posLt', 'STEADY'); }],
    ['apu', 'Khởi động APU', 'Vào bến là tắt động cơ, phải có APU gánh điện.', ['apu'], g => g.ac.apu.ready, d => d.set('apu', 'START')],
    ['xp', 'Transponder XPNDR, đầu dò AUTO, START OFF', 'Dừng cảnh báo va chạm khi đã ở mặt đất.', ['xpdrMode', 'probeA', 'probeB', 'start1', 'start2'], g => !['TA', 'TA/RA'].includes(g.sim.radios.xpdr.mode) && g.sw.probeA === 'AUTO' && g.sw.start1 === 'OFF' && g.sw.start2 === 'OFF', d => { d.set('xpdrMode', 'XPNDR'); S(['probeA', 'probeB'], 'AUTO')(d); S(['start1', 'start2'], 'OFF')(d); }],
    ['park', 'Vào bến, kéo phanh tay', 'Theo người ra hiệu, bánh mũi đúng vạch dừng.', ['parkBrake'], g => g.flag.onStand && g.sw.parkBrake === 'ON'],
  ] },
  { id: 'SHUTDOWN', name: 'Tắt máy', steps: [
    ['gen', 'APU GEN ON', 'Chuyển điện trước khi tắt động cơ để cabin không tối.', ['apuGenL', 'apuGenR'], g => g.ac.elec.feed.every(x => x === 'apu') || g.flag.bothOff, d => { d.act('apuGenL', 1); d.act('apuGenR', 1); }],
    ['cut', 'Hai cần khởi động CUTOFF', 'Để động cơ chạy idle tối thiểu 3 phút sau hạ cánh cho nguội đều.', ['startLever1', 'startLever2'], sw(['startLever1', 'startLever2'], 'CUTOFF'), S(['startLever1', 'startLever2'], 'CUTOFF')],
    ['belt', 'Tắt biển dây an toàn', 'Khách được đứng dậy.', ['seatBelts'], sw(['seatBelts'], 'OFF'), S(['seatBelts'], 'OFF')],
    ['bcn', 'Tắt đèn chống va chạm khi N2 xuống', 'Mặt đất chờ đèn này tắt mới lại gần.', ['antiCol'], sw(['antiCol'], 'OFF'), (d, g) => { if (g.ac.engines.every(e => e.n2 < 20)) d.set('antiCol', 'OFF'); }],
    ['pump', 'Tắt bơm nhiên liệu và bơm thuỷ lực điện', 'Không để bơm chạy khô.', ['fuelL1Aft', 'fuelL1Fwd', 'fuelR2Fwd', 'fuelR2Aft', 'hydElec1', 'hydElec2'], g => ['fuelL1Aft', 'fuelL1Fwd', 'fuelR2Fwd', 'fuelR2Aft', 'hydElec1', 'hydElec2'].every(k => g.sw[k] === 'OFF'), S(['fuelL1Aft', 'fuelL1Fwd', 'fuelR2Fwd', 'fuelR2Aft', 'hydElec1', 'hydElec2'], 'OFF')],
    ['taxioff', 'Tắt đèn TAXI', 'Đỡ chói người ở mặt đất.', ['taxiLt'], sw(['taxiLt'], 'OFF'), S(['taxiLt'], 'OFF')],
  ], check: 'shutdown' },
  { id: 'SECURE', name: 'Rời máy bay', steps: [
    ['irs', 'Hai IRS OFF', 'Kết thúc dẫn đường.', ['irsL', 'irsR'], sw(['irsL', 'irsR'], 'OFF'), S(['irsL', 'irsR'], 'OFF')],
    ['em', 'Đèn thoát hiểm OFF', 'Nếu quên, đèn tự sáng khi ngắt điện và cạn pin.', ['emerLights'], sw(['emerLights'], 'OFF'), S(['emerLights'], 'OFF')],
    ['wh', 'Sưởi kính OFF, PACK OFF', '', ['wHeatLS', 'wHeatLF', 'wHeatRF', 'wHeatRS', 'packL', 'packR'], g => ['wHeatLS', 'wHeatLF', 'wHeatRF', 'wHeatRS', 'packL', 'packR'].every(k => g.sw[k] === 'OFF'), S(['wHeatLS', 'wHeatLF', 'wHeatRF', 'wHeatRS', 'packL', 'packR'], 'OFF')],
    ['apu', 'APU OFF, chờ dừng hẳn', 'Tắt ắc quy khi APU còn quay thì mất chữa cháy cho nó.', ['apu'], g => g.sw.apu === 'OFF' && g.ac.apu.n < .2, S(['apu'], 'OFF')],
  ], check: 'secure', last: ['bat', 'Ắc quy OFF', 'Máy bay ngủ.', ['bat'], sw(['bat'], 'OFF'), S(['bat'], 'OFF')] },
];
{ const p = PHASES.at(-1); p.steps.push(p.last); }
// Checklist: [câu gọi, câu đáp mong đợi, ok, trạng thái đang thấy]
const V = k => g => g.sw[k], lp = (...a) => g => a.map(k => g.sw[k]).join(' / ');
export const CHECK = {
  preflight: { name: 'PREFLIGHT', items: [['Window heat', 'ON', sw(['wHeatLS', 'wHeatLF', 'wHeatRF', 'wHeatRS'], 'ON'), lp('wHeatLS', 'wHeatLF', 'wHeatRF', 'wHeatRS')], ['Pressurization mode selector', 'AUTO', sw(['pressMode'], 'AUTO'), V('pressMode')], ['Flight instruments', g => `QNH ${g.plan.wx.dep.qnh}, không cờ`, g => near(g.efis.baro, g.plan.wx.dep.qnh, .6) && g.ac.irs.every(i => i.nav), g => `${Math.round(g.efis.baro)}, IRS ${g.ac.irs.every(i => i.nav) ? 'NAV' : 'đang căn chỉnh'}`], ['Parking brake', 'SET', sw(['parkBrake'], 'ON'), V('parkBrake')], ['Engine start levers', 'CUTOFF', sw(['startLever1', 'startLever2'], 'CUTOFF'), lp('startLever1', 'startLever2')]] },
  beforeStart: { name: 'BEFORE START', items: [['Flight deck door', 'CLOSED AND LOCKED', g => g.efis.door === 'AUTO', g => g.efis.door], ['Fuel', g => `${Math.round(blockFuel(g.plan) / 100) / 10} t, PUMPS ON`, g => ['fuelL1Aft', 'fuelL1Fwd', 'fuelR2Fwd', 'fuelR2Aft'].every(k => g.sw[k] === 'ON') && g.ac.fuel.total > g.plan.fuel.min - 250, g => `${(g.ac.fuel.total / 1000).toFixed(1)} t, bơm ${['fuelL1Aft', 'fuelL1Fwd', 'fuelR2Fwd', 'fuelR2Aft'].filter(k => g.sw[k] === 'ON').length}/4`], ['Passenger signs', 'SET', g => g.sw.seatBelts === 'ON' && g.sw.noSmoking !== 'OFF', lp('noSmoking', 'seatBelts')], ['MCP', g => `V2 ${g.fmc.to.v2 || '---'}, HDG ${depCrs(g)}, ALT 9000`, g => near(g.af.mcp.spd, g.fmc.to.v2 || 0, 1) && near(g.af.mcp.hdg, depCrs(g), 3) && near(g.af.mcp.alt, 9000, 50), g => `${g.af.mcp.spd}, ${Math.round(g.af.mcp.hdg)}, ${g.af.mcp.alt}`], ['Takeoff speeds', g => `V1 ${g.fmc.to.v1 || '---'}, VR ${g.fmc.to.vr || '---'}, V2 ${g.fmc.to.v2 || '---'}`, g => !!g.fmc.toReady(), g => g.fmc.toReady() ? 'đủ' : 'chưa có'], ['CDU preflight', 'COMPLETED', g => !!(g.fmc.act && g.fmc.toReady()), g => g.fmc.act ? 'tuyến có, performance ' + (g.fmc.toReady() ? 'đủ' : 'thiếu') : 'chưa có tuyến'], ['Rudder and aileron trim', 'FREE AND 0', g => near(g.sw.ailTrim, 0, .03) && near(g.sw.rudTrim, 0, .03), g => `${g.sw.ailTrim.toFixed(2)} / ${g.sw.rudTrim.toFixed(2)}`], ['Stabilizer trim', g => `${g.fmc.to.trim ?? '--'} UNITS`, g => g.fmc.to.trim && near(g.sw.stabTrim, g.fmc.to.trim, .4), g => g.sw.stabTrim.toFixed(1)], ['Anti-collision light', 'ON', sw(['antiCol'], 'ON'), V('antiCol')]] },
  beforeTaxi: { name: 'BEFORE TAXI', items: [['Generators', 'ON', g => g.ac.elec.feed[0] === 'gen1' && g.ac.elec.feed[1] === 'gen2', g => g.ac.elec.feed.map(x => x || 'mất').join(' / ')], ['Probe heat', 'ON', sw(['probeA', 'probeB'], 'ON'), lp('probeA', 'probeB')], ['Anti-ice', g => 'OFF', g => g.sw.wingAI === 'OFF' && g.sw.engAI1 === 'OFF' && g.sw.engAI2 === 'OFF', lp('wingAI', 'engAI1', 'engAI2')], ['Isolation valve', 'AUTO', sw(['isoValve'], 'AUTO'), V('isoValve')], ['Engine start switches', 'CONT', sw(['start1', 'start2'], 'CONT'), lp('start1', 'start2')], ['Recall', 'CHECKED', g => g.flag.recall && g.ac.warn.grp.size === 0, g => !g.flag.recall ? 'chưa nhấn' : [...g.ac.warn.grp].join(', ') || 'sạch'], ['Autobrake', 'RTO', sw(['autobrake'], 'RTO'), V('autobrake')], ['Engine start levers', 'IDLE DETENT', sw(['startLever1', 'startLever2'], 'IDLE'), lp('startLever1', 'startLever2')], ['Flight controls', 'CHECKED', g => g.flag.ctl === 63, g => g.flag.ctl === 63 ? 'đủ hành trình' : 'chưa đủ sáu hướng'], ['Ground equipment', 'CLEAR', g => !g.sim.push && !g.sim.f.towing, g => g.sim.push ? 'xe kéo còn nối' : 'trống']] },
  beforeTakeoff: { name: 'BEFORE TAKEOFF', items: [['Flaps', '5, GREEN LIGHT', g => near(g.ac.surf.flap, +g.fmc.to.flaps || 5, .3) && g.ac.surf.le > .98, g => `${g.ac.surf.flap.toFixed(0)}, ${g.ac.surf.le > .98 ? 'đèn xanh' : 'đang chạy'}`], ['Stabilizer trim', g => `${g.fmc.to.trim ?? '--'} UNITS`, g => near(g.sw.stabTrim, g.fmc.to.trim || 0, .5), g => g.sw.stabTrim.toFixed(1)]] },
  afterTakeoff: { name: 'AFTER TAKEOFF', items: [['Engine bleeds', 'ON', sw(['bleed1', 'bleed2'], 'ON'), lp('bleed1', 'bleed2')], ['Packs', 'AUTO', sw(['packL', 'packR'], 'AUTO'), lp('packL', 'packR')], ['Landing gear', 'UP AND OFF', g => g.sw.gearLever === 'OFF' && g.ac.surf.gear.every(x => x < .01), g => `${g.sw.gearLever}, ${g.ac.surf.gear.every(x => x < .01) ? 'đã khoá' : 'chưa khoá'}`], ['Flaps', 'UP, NO LIGHTS', g => g.ac.surf.flap < .1 && g.ac.surf.le < .02, g => g.ac.surf.flap.toFixed(0)]] },
  descent: { name: 'DESCENT', items: [['Pressurization', 'LAND ALT 3150', g => near(g.sw.landAlt, LANDALT, 60), g => '' + g.sw.landAlt], ['Recall', 'CHECKED', g => g.ac.warn.grp.size === 0, g => [...g.ac.warn.grp].join(', ') || 'sạch'], ['Autobrake', '3', g => ['2', '3', 'MAX'].includes(g.sw.autobrake), V('autobrake')], ['Landing data', g => `VREF ${g.fmc.apprRef?.vref || '---'}, MINIMUMS ${DA}`, g => !!g.fmc.apprRef?.vref && near(g.efis.mins, DA, 10), g => `${g.fmc.apprRef?.vref || 'chưa chọn'}, ${g.efis.mins}`]] },
  approach: { name: 'APPROACH', items: [['Altimeters', g => `QNH ${g.plan.wx.arr.qnh}`, g => !g.efis.std && near(g.efis.baro, g.plan.wx.arr.qnh, .6), g => g.efis.std ? 'STD' : Math.round(g.efis.baro)]] },
  landing: { name: 'LANDING', items: [['Engine start switches', 'CONT', sw(['start1', 'start2'], 'CONT'), lp('start1', 'start2')], ['Speedbrake', 'ARMED', g => g.ac.surf.sbArmed, g => g.ac.surf.sbArmed ? 'ARMED' : g.sw.speedbrake.toFixed(2)], ['Landing gear', 'DOWN', g => g.sw.gearLever === 'DN' && g.ac.surf.gearDown, g => g.ac.surf.gearDown ? 'ba đèn xanh' : 'chưa khoá'], ['Flaps', '30, GREEN LIGHT', g => g.ac.surf.flap > 29, g => g.ac.surf.flap.toFixed(0)]] },
  shutdown: { name: 'SHUTDOWN', items: [['Fuel pumps', 'OFF', sw(['fuelL1Aft', 'fuelL1Fwd', 'fuelR2Fwd', 'fuelR2Aft'], 'OFF'), g => ['fuelL1Aft', 'fuelL1Fwd', 'fuelR2Fwd', 'fuelR2Aft'].filter(k => g.sw[k] === 'ON').length + ' còn bật'], ['Probe heat', 'AUTO', sw(['probeA', 'probeB'], 'AUTO'), lp('probeA', 'probeB')], ['Hydraulic panel', 'SET', sw(['hydElec1', 'hydElec2'], 'OFF'), lp('hydElec1', 'hydElec2')], ['Flaps', 'UP', g => g.ac.surf.flap < .1, g => g.ac.surf.flap.toFixed(0)], ['Parking brake', 'SET', sw(['parkBrake'], 'ON'), V('parkBrake')], ['Engine start levers', 'CUTOFF', sw(['startLever1', 'startLever2'], 'CUTOFF'), lp('startLever1', 'startLever2')]] },
  secure: { name: 'SECURE', items: [['IRSs', 'OFF', sw(['irsL', 'irsR'], 'OFF'), lp('irsL', 'irsR')], ['Emergency exit lights', 'OFF', sw(['emerLights'], 'OFF'), V('emerLights')], ['Window heat', 'OFF', sw(['wHeatLS', 'wHeatLF', 'wHeatRF', 'wHeatRS'], 'OFF'), lp('wHeatLS', 'wHeatLF', 'wHeatRF', 'wHeatRS')], ['Packs', 'OFF', sw(['packL', 'packR'], 'OFF'), lp('packL', 'packR')]] },
};
