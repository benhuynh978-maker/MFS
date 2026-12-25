import { clamp, toward } from '../../../systems/atmos.js';
export class Electrical {
  constructor() {
    this.battAh = 46; this.battV = 25; this.sel = [null, null]; this.feed = [null, null];
    this.bus = [false, false]; this.tr = [false, false, false]; this.dc = [false, false];
    this.batBus = this.dcStby = this.acStby = false; this.driveOff = [false, false];
    this.main = [false, false]; this.galley = [false, false]; this.autoOnline = false; this.apuWasFeeding = false;
    this.battAmps = 0;
  }
  avail(ac, src, env) {
    const e = ac.engines;
    if (src === 'gpu') return !!env.gpu && env.onGround;
    if (src === 'apu') return ac.apu.ready && ac.sw.apu !== 'OFF';
    const i = src === 'gen1' ? 0 : 1;
    return e[i].n2 > 54 && !this.driveOff[i] && ac.sw['fireHandle' + (i + 1)] === 'IN';
  }
  event(ac, id, pos, env) {
    const on = pos === 'ON', s = this.sel;
    if (id === 'grdPwr') {
      if (on && this.avail(ac, 'gpu', env) && this.batBus) this.sel = ['gpu', 'gpu'];
      if (pos === 'OFF') this.sel = s.map(x => x === 'gpu' ? null : x);
    } else if (id === 'gen1' || id === 'gen2') {
      const i = id === 'gen1' ? 0 : 1;
      if (on && this.avail(ac, id, env)) s[i] = id;
      if (pos === 'OFF' && s[i] === id) s[i] = null;
    } else if (id === 'apuGenL' || id === 'apuGenR') {
      const i = id === 'apuGenL' ? 0 : 1;
      if (on && this.avail(ac, 'apu', env)) { this.sel = s.map(x => x === 'gpu' ? null : x); this.sel[i] = 'apu'; }
      if (pos === 'OFF' && s[i] === 'apu') s[i] = null;
    } else if (id === 'drive1' || id === 'drive2') {
      const i = id === 'drive1' ? 0 : 1;
      if (pos === 'DISCONNECT' && ac.sw['startLever' + (i + 1)] === 'IDLE' && ac.engines[i].n2 > 20 && this.batBus) this.driveOff[i] = true;
    }
  }
  step(ac, env, dt) {
    const sw = ac.sw, had = [...this.bus];
    this.sel = this.sel.map(x => x && this.avail(ac, x, env) ? x : null);
    // APU đang gánh mà mất trên không: máy phát động cơ tự nối, một lần mỗi chuyến
    if (this.apuWasFeeding && !env.onGround && !this.autoOnline && !this.sel.includes('apu')) {
      ['gen1', 'gen2'].forEach((g, i) => { if (!this.sel[i] && this.avail(ac, g, env)) { this.sel[i] = g; this.autoOnline = true; } });
    }
    this.apuWasFeeding = this.sel.includes('apu');
    const tie = sw.busTrans === 'AUTO';
    this.feed = [0, 1].map(i => this.sel[i] ?? (tie ? this.sel[1 - i] : null));
    this.bus = this.feed.map(Boolean);
    this.tr = [this.bus[0], this.bus[1] || (tie && this.bus[0]), this.bus[1]];
    this.dc = tie ? [this.tr.some(Boolean), this.tr.some(Boolean)] : [this.tr[0], this.tr[1] || this.tr[2]];
    const batt = this.battV > 18, batOn = sw.bat === 'ON';
    this.batBus = this.tr[2] || (batOn && batt);
    const mode = sw.stbyPwr;
    // Trên mặt đất, AUTO không tự chuyển standby bus sang ắc quy (K)
    const xfer = mode === 'BAT' ? batt && batOn : mode === 'AUTO' && !env.onGround && batt && batOn;
    this.dcStby = mode !== 'OFF' && ((mode === 'AUTO' && this.dc[0]) || xfer);
    this.acStby = mode !== 'OFF' && ((mode === 'AUTO' && this.bus[0]) || xfer);
    // Sa thải tải khi chỉ còn một nguồn trên không
    const one = !env.onGround && new Set(this.feed.filter(Boolean)).size === 1;
    const util = sw.cabUtil === 'ON';
    this.main = [this.bus[0] && util && !(one && this.feed[0] === 'apu'), this.bus[1] && util && !one];
    this.galley = [...this.main]; this.ife = sw.ifeSeat === 'ON' && !!this.bus[1];
    let amps = 0;
    if (batOn && !this.tr[2]) amps += 12;
    if (xfer && !(mode === 'AUTO' && this.bus[0])) amps += 45;
    if (ac.apu.starterOn && !this.bus[0]) amps += 260;
    this.battAmps = amps;
    if (amps) this.battAh = Math.max(0, this.battAh - amps * dt / 3600);
    else if (this.bus[1]) this.battAh = Math.min(48, this.battAh + 20 * dt / 3600);
    const soc = this.battAh / 48;
    const v = (soc < 0.03 ? 12 : 22 + 3.4 * Math.pow(soc, 0.6)) - amps * 0.012 + (this.bus[1] && !amps ? 2.6 : 0);
    this.battV = toward(this.battV, clamp(v, 0, 30), dt * 4);
    this.justLost = had.map((h, i) => h && !this.bus[i]);
  }
}
