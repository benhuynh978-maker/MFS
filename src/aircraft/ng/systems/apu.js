import { toward, lag } from '../../../systems/atmos.js';
export class Apu {
  constructor() { this.n = 0; this.egt = 25; this.door = 0; this.state = 'OFF'; this.t = 0; this.readyT = 0; this.fault = false; this.lowOilTrip = false; this.starterOn = false; this.offT = 1e9; this.earlyBleed = false; }
  get ready() { return this.state === 'RUN' && this.n >= 0.95; }
  event(ac, id, pos) {
    if (id !== 'apu') return;
    if (pos === 'START' && this.state === 'OFF' && ac.elec.batBus && ac.sw.bat === 'ON' && ac.sw.fireHandleApu === 'IN') { this.state = 'DOOR'; this.fault = false; this.t = 0; }
    if (pos === 'OFF' && this.state === 'RUN') { this.state = 'COOL'; this.t = 0; }
    else if (pos === 'OFF' && (this.state === 'DOOR' || this.state === 'START')) this.state = 'DOWN';
  }
  step(ac, env, dt) {
    this.t += dt; this.starterOn = false;
    const ecu = ac.sw.bat === 'ON' && ac.elec.batBus, fuel = ac.fuel.apuFeed;
    if (!['OFF', 'DOWN'].includes(this.state)) {
      if (!ecu || ac.sw.fireHandleApu !== 'IN') this.state = 'DOWN';
      else if (!fuel && this.state !== 'DOOR') { this.state = 'DOWN'; this.fault = true; }
    }
    switch (this.state) {
      case 'DOOR': this.door = toward(this.door, 1, dt / 20); if (this.door >= 1) { this.state = 'START'; this.t = 0; } break;
      case 'START':
        this.starterOn = this.n < 0.5;
        if (ac.elec.battV < 16 && !ac.elec.bus[0]) { this.state = 'DOWN'; this.fault = true; break; }
        this.n = toward(this.n, 1, dt * (this.n < 0.1 ? 0.012 : 0.022));
        this.egt = lag(this.egt, this.n > 0.08 ? 760 - 260 * this.n : env.oatC, 4, dt);
        if (this.n >= 0.95) { this.state = 'RUN'; this.t = 0; this.readyT = 0; } break;
      case 'RUN':
        this.n = toward(this.n, 1, dt * 0.02); this.readyT += dt;
        this.egt = lag(this.egt, 410 + (ac.elec.sel.includes('apu') ? 60 : 0) + ac.air.apuLoad * 9, 6, dt);
        if (ac.air.apuValve && this.readyT < 60) this.earlyBleed = true; break;
      case 'COOL': this.egt = lag(this.egt, 400, 8, dt); if (this.t > 60) this.state = 'DOWN'; break;
      case 'DOWN':
        this.n = toward(this.n, 0, dt * 0.03); this.door = toward(this.door, 0, dt / 20);
        if (this.n <= 0 && this.door <= 0) this.state = 'OFF';
    }
    if (['OFF', 'DOWN'].includes(this.state)) this.egt = lag(this.egt, env.oatC, 90, dt);
    this.offT = this.ready ? 0 : this.offT + dt;
    this.lowOil = !['OFF', 'DOWN'].includes(this.state) && this.n < 0.6;
  }
}
