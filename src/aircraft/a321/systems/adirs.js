// Ba bộ ADIRU (đo khí và quán tính) và bảy máy tính lái ELAC, SEC, FAC. Luật bay là kết quả suy từ thứ gì còn sống, không phải công tắc.
import { toward } from '../../../systems/atmos.js';
export class Adiru {
  constructor(n) { this.n = n; this.t = 0; this.alignTime = 600; this.state = 'OFF'; this.moved = false; this.offT = 0; this.batT = 0; this.onBat = false; this.adrT = 0; }
  // Dữ liệu dùng được: att tư thế và hướng, nav vị trí, adr tốc độ và độ cao
  step(ac, env, dt) {
    const { sw, elec, fail } = ac, m = sw['ir' + this.n], pwr = elec.acEss && this.n !== 2 || elec.ac[1] && this.n === 2 || elec.hot.some(Boolean) && elec.batBus, bat = pwr && !elec.ac.some(Boolean);
    if (!pwr || m === 'OFF') { this.offT += dt; if (this.offT > 3 || !pwr) { this.state = 'OFF'; this.t = this.batT = this.adrT = 0; this.moved = this.posSet = false; } this.att = this.nav = this.adr = this.align = this.onBat = false; if (!pwr || this.offT > 3) return; } else this.offT = 0; if (m === 'OFF') return;
    if (this.state === 'OFF') { this.state = m === 'NAV' ? 'ALIGN' : 'ATT'; this.t = this.batT = 0; } if (m === 'ATT') { if (this.state !== 'ATT') this.t = 0; this.state = 'ATT'; } else if (this.state === 'ATT') { this.state = 'ALIGN'; this.t = 0; } this.batT += dt; this.onBat = bat || this.batT > 1 && this.batT < 6; this.t += dt; this.adrT += dt;
    if (this.state === 'ALIGN') { if (env.gsKt > .6 || !env.onGround) { this.t = 0; this.moved = true; ac.fault('irsMoved'); } else if (this.t > 5) this.moved = false; if (this.t >= this.alignTime) { if (ac.fm.posInit) { this.state = 'NAV'; } else this.needPos = true; } } if (this.state === 'NAV') this.needPos = false;
    const ok = sw['irPb' + this.n] === 'ON' && !fail.has('ir' + this.n); this.att = ok && this.t > Math.min(30, this.alignTime * .3) || ok && this.state === 'NAV'; this.nav = ok && this.state === 'NAV'; this.align = this.state === 'ALIGN'; this.adr = this.adrT > 4 && sw['adr' + this.n] === 'ON' && !fail.has('adr' + this.n);
  }
  get left() { return this.state === 'ALIGN' ? Math.max(0, Math.ceil((this.alignTime - this.t) / this.alignTime * 10)) : 0; }
}
const LIST = [['elac1', e => e.dcEss], ['elac2', e => e.dc[1]], ['sec1', e => e.dcEss], ['sec2', e => e.dc[1]], ['sec3', e => e.dc[1]], ['fac1', e => e.acEss && e.dcShed], ['fac2', e => e.ac[1] && e.dc[1]]];
export class Fcc {
  constructor() { this.ok = {}; this.pw = {}; for (const [k] of LIST) { this.ok[k] = false; this.pw[k] = 0; } this.law = 'NORMAL'; this.latch = false; this.dir = false; }
  n(k) { return Object.keys(this.ok).filter(i => i.startsWith(k) && this.ok[i]).length; }
  step(ac, env, dt) {
    const { sw, elec, fail, hyd, adirs, surf } = ac; for (const [k, p] of LIST) { this.pw[k] = p(elec) && sw[k] === 'ON' ? this.pw[k] + dt : 0; this.ok[k] = this.pw[k] > 2 && !fail.has(k); }
    const ir = adirs.filter(a => a.att).length, adr = adirs.filter(a => a.adr).length, E = this.n('elac'), S = this.n('sec'), F = this.n('fac'); this.ir = ir; this.adrN = adr;
    // Cánh nâng, cánh liệng, spoiler còn thuỷ lực không
    const g = hyd.ok('g'), b = hyd.ok('b'), y = hyd.ok('y'); this.elev = (E || S) && (g || b || y); this.ail = E && (g || b); this.auth = { pitch: this.elev ? g && (b || y) || b && y ? 1 : .75 : 0, roll: this.ail ? (S && (g || b || y) ? 1 : .7) : S && (g || b || y) ? .55 : 0, yaw: g || b || y ? 1 : 0, ths: g || y };
    let law = 'NORMAL', why = ''; if (!E && !S) law = 'MECH'; else if (ir === 0) { law = 'DIRECT'; why = 'IR'; } else if (adr === 0 || !g && !b || fail.has('slatSfcc')) { law = 'ALTN_NP'; why = adr ? 'HYD' : 'ADR'; } else if (adr === 1 || ac.adrBad && !env.onGround || !E || !S || ir === 1 || !F || !g && !y || !env.onGround && !elec.ac[0] && !elec.ac[1] || fail.has('elevL') || fail.has('elevR')) law = 'ALTN';
    // Ở Alternate mà thả càng, tự lái đã tắt: thành Direct cho tới khi chạm đất
    if (env.onGround) this.dir = false; if (law.startsWith('ALTN') && surf.gearDown && !env.onGround && !ac.apOn) this.dir = true; if (law === 'NORMAL') this.dir = false; this.base = law; this.why = why; this.law = this.dir && law.startsWith('ALTN') ? 'DIRECT' : law; this.prot = this.law === 'NORMAL';
  }
}
