import { CONTROLS } from './controls.js'; import { Electrical } from './electrical.js'; import { Apu } from './apu.js'; import { Fuel } from './fuel.js';
import { Engine } from './engine.js'; import { Air } from './air.js'; import { Hydraulics } from './hydraulics.js'; import { Surfaces } from './surfaces.js';
import { Irs, Ice, Fire } from './misc.js'; import { Warnings } from './warnings.js'; import { clamp } from '../../../systems/atmos.js';
export const defaultEnv = () => ({ onGround: true, altFt: 33, raFt: 0, iasKt: 0, tasKt: 0, mach: 0, gsKt: 0, wheelKt: 0, vsFpm: 0, oatC: 28, icing: false, humid: false, gpu: false });
export class Aircraft {
  constructor(sw = {}) {
    this.sw = Object.fromEntries(Object.entries(CONTROLS).map(([k, c]) => [k, c.def])); Object.assign(this.sw, sw);
    this.elec = new Electrical(); this.apu = new Apu(); this.fuel = new Fuel(); this.engines = [new Engine(0), new Engine(1)]; this.air = new Air(); this.hyd = new Hydraulics();
    this.surf = new Surfaces(); this.irs = [new Irs('L'), new Irs('R')]; this.ice = new Ice(); this.fire = new Fire(); this.warn = new Warnings();
    this.doors = { 'FWD ENTRY': true, 'AFT ENTRY': false, 'FWD SERVICE': true, 'AFT SERVICE': false, 'FWD CARGO': true, 'AFT CARGO': true, EQUIP: false };
    this.coolFail = [false, false]; this.stallMargin = 20; this.toConfig = []; this.faults = new Map(); this.notes = []; this.time = 0; this.spring = {}; this.posInit = false;
  }
  fault(id) { if (!this.faults.has(id)) { this.faults.set(id, this.time); this.notes.push([this.time, 'fault', id]); } }
  note(id) { this.notes.push([this.time, 'note', id]); }
  // Đặt vị trí một nút. Trả false nếu bị khoá cơ khí hoặc vị trí không hợp lệ.
  set(id, pos) {
    const c = CONTROLS[id]; if (!c) throw new Error('Không có nút ' + id);
    // Khoá liên động cần ga: chỉ nhấc được cần reverse khi ga ở idle, đang mở reverse thì không đẩy ga được
    if (c.type === 'axis' && /^(throttle|reverse)[12]$/.test(id) && +pos > this.sw[id]) { const n = id.at(-1); if (id[0] === 'r' ? this.sw['throttle' + n] > 0.04 : this.sw['reverse' + n] > 0.05) return false; }
    if (c.type === 'axis') { this.sw[id] = clamp(+pos, c.min, c.max); return true; }
    if (!c.pos.includes(pos)) throw new Error(`${id}: vị trí ${pos} không hợp lệ`);
    const env = this.env || defaultEnv();
    if (id === 'gearLever' && pos === 'UP' && env.onGround) return false;                       // khoá cần càng trên mặt đất
    if (id === 'parkBrake' && pos === 'ON' && Math.max(...this.surf.pedal) < 0.3 && this.sw.parkBrake === 'OFF' && !this.easyPark) return false;
    this.sw[id] = pos;
    if (c.spring && (!c.springFrom || c.springFrom === pos) && pos !== c.spring) this.spring[id] = 0.35;
    for (const m of [this.elec, this.apu, this.air, this.fire]) m.event?.(this, id, pos, env);
    return true;
  }
  hold(id, pos) { this.set(id, pos); this.spring[id] = Infinity; }
  release(id) { if (this.spring[id]) this.spring[id] = 0; }
  press(id) { this.warn.event(this, id); }
  step(env, dt) {
    this.env = env; this.time += dt;
    this.elec.step(this, env, dt); this.fuel.step(this, env, dt); this.apu.step(this, env, dt);
    for (const e of this.engines) e.step(this, env, dt);
    this.air.step(this, env, dt); this.hyd.step(this, env, dt); this.surf.step(this, env, dt); this.ice.step(this, env, dt);
    for (const i of this.irs) i.step(this, env, dt); this.fire.step(this, env, dt); this.warn.step(this, env, dt);
    if (this.air.dualBleed && Math.max(this.sw.throttle1, this.sw.throttle2) > 0.12) this.fault('dualBleedThrust');
    for (const id in this.spring) if ((this.spring[id] -= dt) <= 0) { delete this.spring[id]; this.sw[id] = CONTROLS[id].spring; }
  }
  get powered() { return { capt: this.elec.dcStby, fo: this.elec.dc[1], lower: this.elec.dc[1], isfd: this.elec.batBus, cdu: this.elec.acStby, radio: this.elec.dcStby }; }
}
