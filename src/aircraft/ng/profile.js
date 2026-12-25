// Hồ sơ máy bay cũ: mọi thứ code chung cần biết về nó. Chỉ có logic, chạy được trong Node. Phần hình ở view.js.
import { Aircraft, defaultEnv } from './systems/aircraft.js'; import { FlightModel } from './flight/model.js'; import { Fmc } from './avionics/fmc.js'; import { AutoFlight } from './avionics/autoflight.js'; import { Efis } from './avionics/efis.js'; import { Cdu } from './avionics/cdu.js'; import { Deck } from './cockpit/deck.js'; import { Robot } from './dev/robot.js'; import { PHASES, CHECK } from './procs/procs.js';
import { clamp } from '../../systems/atmos.js'; import { FIX, APPR } from '../../avionics/navdata.js'; import { FT } from '../../flight/geo.js';
const on = (ac, k) => ac.sw[k] === 'ON';
export const P = {
  id: 'ng', name: 'Nhạn 180', Deck, Robot, PHASES, CHECK,
  // nose: gốc mô hình tới bánh mũi; base: khoảng cách trục bánh; tail: góc bắt đầu quệt đuôi; clear: đuôi đã ra khỏi đường băng; sit: gốc cao bao nhiêu khi đứng; main: bánh chính ở sau và lệch bên
  geom: { nose: 14.2, base: 15.55, tail: 10.8, clear: -18, sit: 3.02, main: [1.4, 2.9] },
  make(s, ground) { s.ac = new Aircraft(); s.env = defaultEnv(); s.f = new FlightModel(s.ac, ground); s.fmc = new Fmc(); s.af = new AutoFlight(); s.efis = new Efis(); s.cdu = new Cdu(s); },
  // Cần lái của người cộng với autopilot thành lệnh cho cánh lái
  controls(s, x, dt) { const o = s.af.step(x, dt, s.man), m = s.man, ap = s.af.engaged; return { pitch: clamp(o.pitch + (ap ? 0 : m.pitch), -1, 1), roll: clamp(o.roll + (ap ? 0 : m.roll), -1, 1), yaw: m.yaw, tiller: m.tiller }; },
  start(ac, b, fast) { const w = Math.min(b, 7800); ac.fuel.q = { l: w / 2, r: w / 2, c: Math.max(0, b - w) }; if (fast) ac.irs.forEach(i => i.alignTime = 60); },
  // Câu hỏi trạng thái
  q: {
    park: ac => ac.sw.parkBrake === 'ON', beacon: ac => ac.sw.antiCol === 'ON', gearUp: ac => ac.sw.gearLever === 'UP', onLoc: g => g.af.roll === 'VOR/LOC', flapText: ac => ac.sw.flapLever, trim: ac => ac.sw.stabTrim,
    epumps: ac => [on(ac, 'hydElec1') && ac.elec.bus[0], on(ac, 'hydElec2') && ac.elec.bus[1]], signs: ac => [ac.sw.noSmoking, ac.sw.seatBelts], wipers: ac => [ac.sw.wiperL, ac.sw.wiperR], wiperPow: ac => ac.elec.dc[0],
    lights(ac) { const e = ac.elec, p1 = e.bus[0], p2 = e.bus[1], rt = [on(ac, 'ldgRetL'), on(ac, 'ldgRetR')]; return { nav: ac.sw.posLt !== 'OFF' && e.batBus, strobe: ac.sw.posLt === 'STROBE' && p1, beacon: on(ac, 'antiCol') && p1, ldg: [(on(ac, 'ldgFixL') || rt[0]) && p1, (on(ac, 'ldgFixR') || rt[1]) && p2], turn: [on(ac, 'rwyTurnL') && p1, on(ac, 'rwyTurnR') && p2], taxi: on(ac, 'taxiLt') && p1 && ac.surf.gear[0] > .5, logo: on(ac, 'logoLt') && p1, wing: on(ac, 'wingLt') && p1, well: on(ac, 'wheelWell') && p1 && ac.surf.gear[1] > .05 }; },
  },
  // Cách ghi số của một nút khi rê chuột
  show: (id, v) => /^throttle|^reverse|Lt$/.test(id) ? Math.round(v * 100) + '%' : /^vhf|^nav/.test(id) ? v.toFixed(3) : undefined,
  doors: { early: ['FWD SERVICE', 'AFT SERVICE', 'EQUIP'], late: ['FWD ENTRY', 'AFT ENTRY', 'FWD CARGO'], stuck: 'AFT CARGO', say: 'Đèn AFT CARGO còn sáng, khoang sau kẹt đệm cửa. Đang sửa, chờ thêm chút.' },
  text: { cdu: 'CDU', fms: 'FMC', reg: 'VN-S361' }, seats: 176,
  menu(ac) { for (const [k, v] of [['bat', 'ON'], ['grdPwr', 'ON'], ['posLt', 'STEADY'], ['logoLt', 'ON']]) ac.set(k, v); },
  onDeck(g, id) { if (id === 'fireTest') g.flag.fireTest = true; if (id === 'sixPack' && g.ac.engines.every(e => e.running)) g.flag.recall = true; if (id === 'grdCall' && g.ph <= 3) g.ground(); if (id === 'attend' && g.ac.elec.batBus) g.emit('cabin', 'attend'); },
  goAround(g) { const L = APPR.ILSX09.legs, mk = (l, alt) => ({ ...l, x: FIX[l.id].x, y: FIX[l.id].y, alt: alt || l.alt }); const K = g.fmc.legs; const alt = m => ['@', Math.round(m / FT)]; const base = Object.fromEntries((g.keep || K).map(l => [l.id, l])); g.fmc.legs = [mk({ id: 'DL501' }, alt(1860)), ...['DL902', 'DL900', 'FAF09', 'RW09'].map(i => ({ ...(base[i] || mk(L.find(q => q.id === i))) }))]; g.fmc.idx = 0; g.fmc.from = { x: g.f.x, y: g.f.y }; g.fmc.phase = 'DES'; },
  // Sự kiện thật vượt lên trước bước đang chờ, thì sang pha
  jump(g) { const { f, env } = g; return { POWER: g.latched.has('POWER.gpu') && g.fmc.pos && g.mode === 'line' && g.fmc.route.dest, PREFLIGHT: g.done('PUSH'), FMC: g.done('PUSH'), BEFORE_START: g.flag.pushed, PUSH: g.done('TAXI') && f.gs > 2, BEFORE_TAXI: g.done('TAXI') && f.gs > 2.5 && g.toHold < 900, TAXI: g.done('LINEUP') && g.onRunway(), TAKEOFF: !env.onGround && env.raFt > 1500, CLIMB: f.h / FT > 22700, CRUISE: g.fmc.phase === 'DES' && f.h / FT < 19000, DESCENT: g.done('ILS') && env.raFt < 3200 && !env.onGround, APPROACH: env.raFt < 450 && g.done('ILS'), LANDING: g.flag.vacated && g.done('TAXIIN'), AFTER_LDG: g.flag.onStand && g.flag.bothOff }; },
  // Giới hạn và lỗi riêng của máy bay này trong nhật ký chấm điểm
  rules: {
    roll(l, g) { if (g.ac.toConfig.length) l.add('config', 'Cất cánh khi còn cảnh báo TAKEOFF CONFIG', 12); if (g.sim.radios.xpdr.mode !== 'TA/RA') l.add('xpdr', 'Cất cánh khi transponder chưa ở TA/RA', 3); if (g.sw.ldgFixL !== 'ON') l.add('lts', 'Cất cánh không bật đèn hạ cánh', 2); },
    speeds(l, g, dt) { const { ac, f, sw } = g, s = ac.surf; const F = Math.max(s.flap, +sw.flapLever || 0), lim = F > 30.5 ? 162 : F > 25.5 ? 175 : F > 15.5 ? 190 : F > 10.5 ? 200 : F > 5.5 ? 210 : F > .5 ? 250 : 999; l.hold('flap', f.ias > lim + 3, 1, dt, `Quá tốc độ flap ${F.toFixed(0)}: ${f.ias.toFixed(0)} kt, giới hạn ${lim}`, 5); l.hold('gear', s.gear.some(x => x > .1) && f.ias > (sw.gearLever === 'UP' ? 238 : 273), 1, dt, 'Quá tốc độ thu hoặc thả càng', 5); l.hold('vmo', f.ias > 343 || f.mach > .825, 1, dt, 'Vượt VMO/MMO', 6); },
    warn(l, g, dt) { const { ac } = g; l.hold('shaker', ac.warn.aural?.shaker, .3, dt, 'Rung cần: gần thất tốc', 10); l.hold('cabin', ac.air.cabWarn, 1, dt, 'Áp suất cabin quá cao độ 10.000 ft', 10); },
    unstable(g) { const { ac, f, env, fmc } = g, s = ac.surf; const v = fmc.apprRef?.vref || 140, bad = []; if (f.ias > v + 20 || f.ias < v - 3) bad.push(`tốc độ ${f.ias.toFixed(0)} so với VREF ${v}`); if (env.vsFpm < -1100) bad.push(`xuống ${Math.round(-env.vsFpm)} ft/phút`); if (!s.gearDown) bad.push('càng chưa khoá'); if (s.flap < 29) bad.push('flap chưa đủ'); return bad; },
  },
};
