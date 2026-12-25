// Ghép các hệ thống. fail: danh sách điểm hỏng, đợt này chỉ kiểm thử dùng; đợt sau thêm hỏng hóc chỉ cần thêm tên vào đây.
import { CONTROLS } from './controls.js'; import { Electrical } from './electrical.js'; import { Hydraulics } from './hydraulics.js'; import { Fuel } from './fuel.js'; import { Apu } from './apu.js'; import { Engine } from './engine.js'; import { Air } from './air.js'; import { Adiru, Fcc } from './adirs.js'; import { Surfaces } from './surfaces.js'; import { Ice, Fire, Cabin } from './misc.js'; import { Fwc } from './fwc.js'; import { clamp } from '../../../systems/atmos.js';
export const defaultEnv = () => ({ onGround: true, altFt: 33, raFt: 0, iasKt: 0, tasKt: 0, mach: 0, gsKt: 0, wheelKt: 0, vsFpm: 0, oatC: 28, icing: false, humid: false, gpu: false });
export class Aircraft {
  constructor(sw = {}) {
    this.sw = {}; for (const [k, c] of Object.entries(CONTROLS)) if (c.def !== undefined) this.sw[k] = c.def; Object.assign(this.sw, sw); this.fail = new Set();
    this.elec = new Electrical(); this.hyd = new Hydraulics(); this.fuel = new Fuel(); this.apu = new Apu(); this.engines = [new Engine(0), new Engine(1)]; this.air = new Air(); this.adirs = [1, 2, 3].map(n => new Adiru(n)); this.fcc = new Fcc(); this.surf = new Surfaces(); this.ice = new Ice(); this.fire = new Fire(); this.cab = new Cabin(); this.warn = new Fwc();
    // Bốn cặp cửa khách, hai cửa hàng, cửa khoang điện tử. slide: đã gài cầu trượt
    this.doors = { '1L': true, '1R': false, '2L': false, '2R': false, '3L': false, '3R': false, '4L': false, '4R': true, 'FWD CARGO': true, 'AFT CARGO': true, AVIONICS: false }; this.slide = false; this.cargoMove = false;
    // Số máy tính bay đưa sang, tự động ga đưa lệnh lực
    this.fm = { flex: null, destElev: null, posInit: false, cabReady: false, ldgConf: 'FULL' }; this.athr = { on: false, n1: null, lock: null, floor: false }; this.apOn = false; this.alpha = 2; this.alphaProt = false; this.massKg = 68000; this.decel = this.dragDecel = 0; this.nwPin = false; this.faults = new Map(); this.notes = []; this.time = 0; this.spring = {}; this.winOpen = 0;
  }
  get doorOpen() { return Object.values(this.doors).some(Boolean); }
  fault(id) { if (!this.faults.has(id)) { this.faults.set(id, this.time); this.notes.push([this.time, 'fault', id]); } }
  note(id) { const l = this.last ||= {}; if (this.time - (l[id] ?? -99) < 5) return; l[id] = this.time; this.notes.push([this.time, 'note', id]); }
  // Đặt vị trí một nút. Trả false nếu bị khoá cơ khí hoặc nút chưa mô phỏng
  set(id, pos) {
    const c = CONTROLS[id]; if (!c) throw new Error('Không có nút ' + id); if (c.sim === false || c.type === 'sys' || c.type === 'kn') return false; const env = this.env || defaultEnv(), sw = this.sw;
    if (c.type === 'ax') {
      pos = clamp(+pos, c.min, c.max); const t = /^thr([12])$/.exec(id); if (t) { if (pos < 0 && sw['rev' + t[1]] !== 'UP') pos = 0; if (pos > .5) sw['rev' + t[1]] = 'DOWN'; } sw[id] = pos; return true;
    }
    if (!c.pos.includes(pos)) throw new Error(`${id}: vị trí ${pos} không hợp lệ`); if (id === 'gearLever' && pos === 'UP' && (env.onGround || !this.elec.batBus && this.surf.wowAny)) return false; if (/^rev[12]$/.test(id) && pos === 'UP' && (sw['thr' + id[3]] > .6)) return false; if (/^win[LR]$/.test(id) && pos === 'OPEN' && (this.air.diff > .2 || env.iasKt > 200)) return false;
    if (id === 'flapLever' && Math.abs(c.pos.indexOf(pos) - c.pos.indexOf(sw[id])) > 1) { /* đi lần lượt qua các cổng */ } sw[id] = pos; if (c.spring && (!c.springFrom || c.springFrom === pos) && pos !== c.spring) this.spring[id] = c.hold ? .6 : .25; if (/^rev/.test(id) && pos === 'DOWN' && sw['thr' + id[3]] < 0) sw['thr' + id[3]] = 0;
    for (const m of [this.elec, this.apu, this.fire, this.surf, this.ice, this.cab, this.warn]) m.event?.(this, id, pos, env); return true;
  }
  hold(id, pos = 'IN') { const r = this.set(id, pos); if (r !== false) this.spring[id] = Infinity; return r; }
  release(id) { if (this.spring[id]) this.spring[id] = 0; }
  press(id) { this.set(id, 'IN'); }
  step(env, dt) {
    this.env = env; this.time += dt; const { sw } = this; this.winOpen = (sw.winL === 'OPEN' ? 1 : 0) + (sw.winR === 'OPEN' ? 1 : 0);
    this.elec.step(this, env, dt); this.hyd.step(this, env, dt); this.fuel.step(this, env, dt); this.apu.step(this, env, dt); for (const e of this.engines) e.step(this, env, dt); this.air.step(this, env, dt); for (const a of this.adirs) a.step(this, env, dt); this.fcc.step(this, env, dt); this.surf.step(this, env, dt); this.ice.step(this, env, dt); this.fire.step(this, env, dt); this.cab.step(this, env, dt); this.warn.step(this, env, dt);
    for (const id in this.spring) if ((this.spring[id] -= dt) <= 0) { delete this.spring[id]; const c = CONTROLS[id]; sw[id] = c.spring; for (const m of [this.cab]) m.event?.(this, id, c.spring, env); }
  }
  // Màn hình và máy nào có điện
  get powered() { const e = this.elec; return { pfd1: e.acEss, nd1: e.acShed, ewd: e.acEss, sd: e.ac[1], pfd2: e.ac[1], nd2: e.ac[1], isis: e.dcEss, mcdu1: e.acEss, mcdu2: e.ac[1], fcu: e.acEss || e.dcEss, rmp1: e.dcEss, rmp2: e.dc[0], radio: e.dcEss }; }
}
