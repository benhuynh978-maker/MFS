// Hồ sơ máy bay Hạc 220: mọi thứ mã chung cần biết về nó. Chỉ có logic, chạy được trong Node. Phần hình ở view.js.
import { Aircraft, defaultEnv } from './systems/aircraft.js'; import { A321 } from './flight/model.js'; import { Laws } from './flight/laws.js'; import { Fm } from './avionics/fm.js'; import { Afs } from './avionics/afs.js'; import { Efis } from './avionics/efis.js'; import { Mcdu } from './avionics/mcdu.js'; import { Deck } from './cockpit/deck.js'; import { PHASES, CHECK, relight } from './procs/procs.js'; import { load, perf, ths } from './procs/perf.js'; import { Robot } from './dev/robot.js';
import { FIX } from '../../avionics/navdata.js'; import { FT, KT } from '../../flight/geo.js';
const hot = g => g.ac.engines.some(e => e.running);
export const P = {
  id: 'a321', name: 'Hạc 220', Deck, Robot, PHASES, CHECK, load, perf, geom: { nose: 15.55, base: 16.9, tail: 9.7, clear: -24, sit: 3.33, main: [1.35, 3.8], line: 1 }, boQua: true, // bước không áp dụng cho chuyến này thì không giữ pha lại
  make(s, ground) {
    s.ac = new Aircraft(); s.env = defaultEnv(); s.f = new A321(s.ac, ground); s.fmc = s.fm = new Fm(); s.af = s.afs = new Afs(); s.efis = new Efis(); s.laws = new Laws(); s.cdu = new Mcdu(s, 1); s.cdu2 = new Mcdu(s, 2); s.clock = () => s.utc ?? (8.5 + s.time / 3600 + 17) % 24;
    // Khung dùng chung mỗi nhịp, thêm phần riêng của máy bay này
    Object.defineProperty(s, 'x', { get() { return { ac: s.ac, f: s.f, env: s.env, fmc: s.fm, fm: s.fm, afs: s.afs, laws: s.laws, efis: s.efis, radios: s.radios, magVar: s.f.x > 0 ? 0 : -1, baro: s.efis.alt(s.f), stickP: s.laws.stick.p, fac: s.afs.fac }; } });
  },
  fan: 34.9, apuN: .01, // vạch quạt CFM56-5B: 36 cánh, 83,3 vòng/giây ở 100 % N1; vòng quay APU tính theo phần trăm
  controls(s, x, dt) { const ap = s.afs.step(x, dt, s.man); return s.laws.step(x, s.man, ap, dt); },
  start(ac, kg, fast) { ac.fuel.load(kg); if (fast) ac.adirs.forEach(a => a.alignTime = 60); },
  // Câu hỏi trạng thái
  q: {
    park: ac => ac.sw.parkBrk === 'ON', beacon: ac => ac.sw.beacon === 'ON', gearUp: ac => ac.sw.gearLever === 'UP', ias: v => v < 30 ? '--' : Math.round(v), onLoc: g => ['LOC', 'LOC*'].includes(g.af.lat), flapText: ac => ac.surf.real, trim: ac => ac.sw.pitchTrim, clack: false,
    epumps: ac => [!!ac.hyd.bRun, !!ac.hyd.yRun], signs: ac => [ac.cab.smoke, ac.cab.belts], wipers: ac => [ac.sw.wiperL, ac.sw.wiperR].map(v => ({ SLOW: 'LOW', FAST: 'HIGH' })[v] || 'PARK'), wiperPow: ac => ac.elec.dc[0],
    lights(ac) { const c = ac.cab; return { nav: c.nav, strobe: c.strobe, beacon: c.beacon, ldg: c.landOn || [false, false], turn: [c.turn, c.turn], taxi: c.nose === 'TAXI' || c.nose === 'TO', to: c.nose === 'TO', logo: c.logo, wing: c.wing, well: false }; },
  },
  // Cách ghi số của một nút khi rê chuột
  show(id, v, s) {
    const F = s.afs.fcu, sg = (x, n = 0) => (x > 0 ? '+' : '') + x.toFixed(n).replace('.', ','); if (/^thr\d/.test(id)) return v < -.5 ? `đảo chiều ${Math.round(-v * 5)}%` : v < .5 ? 'idle' : Math.abs(v - 25) < .6 ? 'nấc CL' : Math.abs(v - 35) < .6 ? 'nấc FLX/MCT' : v > 44.4 ? 'nấc TOGA' : `${Math.round(v)}°`;
    if (id === 'fcuSpd') return F.sel ? F.mach ? 'M ' + v.toFixed(2).replace('.', ',') : Math.round(v) + ' kt' : 'máy tự tính'; if (id === 'fcuHdg') return F.hsel ? String(Math.round(v) || 360).padStart(3, '0') + '°' : 'theo tuyến'; if (id === 'fcuAlt') return v.toLocaleString('vi-VN') + ' ft'; if (id === 'fcuVs') return s.afs.ver === 'V/S' || s.afs.ver === 'FPA' ? F.trk ? sg(v, 1) + '°' : sg(v) + ' ft/phút' : 'chưa dùng';
    if (/^baro/.test(id)) return s.efis.side[id === 'baroR' ? 1 : 0].std ? 'STD' : Math.round(v) + ' hPa'; if (/^rmp/.test(id)) return v.toFixed(3); if (id === 'speedbrake') return s.ac.sw.gndSplrs === 'ARM' ? 'ARM' : v < .02 ? 'cất' : Math.round(v * 100) + '%'; if (id === 'pitchTrim') return `${v < 0 ? 'DN' : 'UP'} ${Math.abs(v).toFixed(1).replace('.', ',')}`; if (id === 'rudTrim') return `${v < 0 ? 'L' : 'R'} ${Math.abs(v).toFixed(1).replace('.', ',')}`; return undefined;
  },
  // Số cất cánh in trên tờ kế hoạch
  brief(p) { const q = perf(p); return [['V1 / VR / V2', `${q.v1} / ${q.vr} / ${q.v2} kt`], ['Cánh tà, bánh trim', `CONF ${q.conf}, ${ths(q.ths)}`], ['Ga giảm (FLEX)', `${q.flex} °C`]]; },
  doors: { early: ['1R', '4R', 'FWD CARGO'], late: ['1L'], stuck: 'AFT CARGO', say: 'Trang DOOR còn AFT CARGO màu hổ phách, khoang sau kẹt đệm cửa. Đang sửa, chờ thêm chút.' },
  text: { cdu: 'MCDU', fms: 'MCDU', reg: 'VN-S361' }, seats: 220,
  menu(ac) { for (const [k, v] of [['bat1', 'AUTO'], ['bat2', 'AUTO'], ['extPwr', 'IN'], ['navLogo', '1']]) ac.set(k, v); },
  onDeck(g, id) { const pw = g.ac.elec.batBus; if (id === 'fireTest1' && pw) g.flag.fire1 = true; if (id === 'fireTest2' && pw) g.flag.fire2 = true; if (id === 'apuTest' && pw) g.flag.apuTest = true; if (id === 'dfdrEvent' && pw) { g.log.add('dfdr' + Math.round(g.sim.time), 'Tổ bay đánh dấu máy ghi dữ liệu', 0); g.emit('note', 'Đã đánh dấu thời điểm này trên máy ghi dữ liệu bay.'); } if (id === 'callMech' && pw && g.ph <= 3) g.ground(); if (/^call(Fwd|Aft|All)$/.test(id) && pw) g.emit('cabin', 'attend'); },
  // Việc của mặt đất và tiếp viên theo thời gian: chốt lái mũi khi có xe kéo, báo cabin sẵn sàng
  step(g, dt) {
    relight(g); this.overrun(g);
    const { ac, env, flag, f } = g, c = g.cab_ ||= { t: 0, air: false }; ac.nwPin = !!g.sim.push || g.done('PUSH') && !flag.tugOff && flag.closed; ac.groundCrew = env.onGround && f.gs < .5 && (!flag.closed || !!flag.onStand);
    const low = !env.onGround && g.fmc.phase === 'DES' && env.altFt < 10500; if (!env.onGround && env.raFt > 1500 && !c.air) { c.air = true; c.t = 0; ac.fm.cabReady = false; } if (flag.vacated && ac.fm.cabReady) ac.fm.cabReady = false;
    const want = !c.air ? !!flag.closed && hot(g) && env.onGround : low; if (!ac.fm.cabReady && want && !flag.vacated && ac.sw.seatBelts === 'ON') { c.t += dt; if (c.t > (c.air ? 55 : 75)) { ac.fm.cabReady = true; g.emit('cabinMsg', c.air ? 'Cabin sẵn sàng hạ cánh.' : 'Cabin sẵn sàng cất cánh.'); } }
  },
  // Chạy quá đầu đường băng lúc còn nhanh là tai nạn. Chỉ xét khi đã ở trong đường băng đó rồi đi ra khỏi hai đầu
  overrun(g) {
    const { f, env } = g; if (!env.onGround || f.crashed || f.gs < 12) { if (!env.onGround) g.rwIn = null; return; } const p = g.local(g.apt, f.x, f.y, 0);
    for (const r of g.nets[g.apt].rw) { const [s, t] = r.st(p); if (Math.abs(t) < 30 && s > 0 && s < r.len) g.rwIn = r; } if (g.rwIn) { const [s, t] = g.rwIn.st(p); if (Math.abs(t) < 70 && (s > g.rwIn.len + 60 || s < -60)) f.crashed = 'Lao khỏi cuối đường băng'; }
  },
  redo: ['DESCENT', k => /^(DESCENT\.(react|ils)|APPROACH\.|LANDING\.)/.test(k)],
  goAround(g) {
    const { fmc, f } = g, mk = (id, o = {}) => ({ id, x: FIX[id].x, y: FIX[id].y, via: 'DIR', ...o }), L = fmc.build(), i = L.findIndex(l => l.id === 'DL902'), tail = L.slice(i).map(l => ({ ...l, gap: false })), alt = m => ['@', Math.round(m / FT / 10) * 10];
    fmc.tmp = null; fmc.legs = [{ id: 'PPOS', x: f.x, y: f.y, via: 'DIR' }, mk('DL501', { alt: alt(1860) }), ...tail]; fmc.idx = 1; fmc.fromPt = { x: f.x, y: f.y, df: true }; fmc.hold = null; fmc.prof = null; g.keep = null;
  },
  // Sự kiện thật vượt lên trước bước đang chờ, thì sang pha
  jump(g) { const { f, env } = g, alt = f.h / FT; return { POWER: g.latched.has('POWER.ext') && g.fmc.posInit && g.mode === 'line' && g.fmc.route.to, PREFLIGHT: g.done('PUSH'), FMC: g.done('PUSH'), BEFORE_START: g.flag.pushed, PUSH: g.done('TAXI') && f.gs > 2 && (!g.flag.relight || !env.onGround), BEFORE_TAXI: g.done('TAXI') && f.gs > 2.5 && g.toHold < 900, TAXI: g.done('LINEUP') && g.onRunway(), TAKEOFF: !env.onGround && env.raFt > 1500, CLIMB: alt > 22700, CRUISE: g.fmc.phase === 'DES' && alt < 19000, DESCENT: g.done('ILS') && env.raFt < 3200 && !env.onGround, APPROACH: env.raFt < 450 && g.done('ILS'), LANDING: g.flag.vacated && g.done('TAXIIN'), AFTER_LDG: g.flag.onStand && g.flag.bothOff }; },
  // Giới hạn và lỗi riêng của máy bay này trong nhật ký chấm điểm
  rules: {
    roll(l, g) {
      const { ac, sw, af, f } = g, w = ac.warn; if (w.list.some(x => x.id.startsWith('cfg')) || w.cfg.length) l.add('config', 'Cất cánh khi ECAM còn báo CONFIG', 12); if (!w.tested) l.add('tocfg', 'Cất cánh mà chưa nhấn T.O CONFIG', 3); if (g.sim.radios.xpdr.mode !== 'TA/RA') l.add('xpdr', 'Cất cánh khi TCAS chưa ở TA/RA', 3); if (sw.landLtL !== 'ON') l.add('lts', 'Cất cánh không bật đèn đáp', 2); if (!af.srs) l.add('srs', 'Chạy đà mà FMA không có SRS: thiếu V2 hoặc FD', 5); if (ac.surf.ab.arm !== 'MAX') l.add('rto', 'Cất cánh khi AUTO BRK chưa ở MAX', 2);
      if (Math.min(sw.thr1, sw.thr2) < 33) l.add('det', 'Chạy đà khi cần ga chưa tới nấc FLX hoặc TOGA', 4); if (!g.flag.apuTest) l.add('apuf', 'Nổ APU khi chưa thử báo cháy', 2); if (Math.max(...ac.surf.temp) > 300) l.add('brkhot', 'Cất cánh khi phanh trên 300 °C', 6); void f;
    },
    speeds(l, g, dt) { const { ac, f, sw, env } = g, s = ac.surf; if (s.real !== '0') l.hold('flap', f.ias > s.vfe + 4, 1, dt, `Quá tốc độ flaps ${s.real}: ${f.ias.toFixed(0)} kt, giới hạn ${s.vfe}`, 5); l.hold('gear', s.gear.some(x => x > .1) && f.ias > (sw.gearLever === 'UP' ? 224 : 284), 1, dt, 'Quá tốc độ thu hoặc thả càng', 5); l.hold('vmo', f.ias > 354 || f.mach > .826, 1, dt, 'Vượt VMO/MMO', 6); l.hold('lvrclb', Math.max(sw.thr1, sw.thr2) > 26.5 && ['CLIMB', 'CRUISE'].includes(g.fmc.ph) && env.raFt > 1800, 25, dt, 'Để cần ga ở FLX hoặc TOGA khi LVR CLB đã nháy', 3); l.hold('ice', Math.max(...ac.engines.map(e => e.ice)) > .45, 5, dt, 'Bay trong mây lạnh mà không bật ENG ANTI ICE', 4); l.hold('sbthr', sw.speedbrake > .1 && Math.min(...ac.engines.map(e => e.n1)) > 60, 12, dt, 'Kéo tấm cản khi ga còn lớn', 2); },
    warn(l, g, dt) { const { ac, af, sim } = g; l.hold('shaker', ac.alphaProt && !ac.apOn || ac.stallWarn, .5, dt, 'Bay chậm tới mức máy phải tự giữ góc tấn (alpha prot)', 10); l.hold('floor', !!af.floor, .3, dt, 'Alpha floor: máy tự đẩy hết ga cứu tốc độ', 8); l.hold('dual', sim.laws.dual, 1, dt, 'Hai sidestick cùng động (DUAL INPUT)', 2); l.hold('cabin', ac.air.cabWarn, 1, dt, 'Độ cao cabin quá 9.550 ft', 10); },
    unstable(g) { const { ac, f, env, fmc, sw } = g, s = ac.surf, v = fmc.apprRef?.vref || 140, hw = Math.max(0, f.tas - f.gs / KT), bad = []; if (f.ias > v + 10 + Math.min(15, hw) || f.ias < v - 5) bad.push(`tốc độ ${f.ias.toFixed(0)} so với VAPP ${v}`); if (env.vsFpm < -1100) bad.push(`xuống ${Math.round(-env.vsFpm)} ft/phút`); if (!s.gearDown) bad.push('càng chưa khoá'); if (s.real !== 'FULL' && !(s.real === '3' && sw.gpwsLdg3 === 'ON')) bad.push(`flaps mới ở ${s.real}`); return bad; },
  },
};
