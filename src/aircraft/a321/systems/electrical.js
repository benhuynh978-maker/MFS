// Mạng điện: hai máy phát động cơ, APU, điện mặt đất, máy phát khẩn (tua bin gió), hai ắc quy, bộ đổi điện.
// Ưu tiên: máy phát của chính bên đó, rồi điện mặt đất, rồi APU, rồi máy phát bên kia. Không bao giờ ghép song song.
import { clamp, toward } from '../../../systems/atmos.js';
export class Electrical {
  constructor() {
    this.bat = [0, 1].map(() => ({ ah: 21.5, v: 25.7, a: 0, on: false })); this.ext = false; this.idgOff = [false, false]; this.feed = [null, null]; this.ac = [false, false]; this.acEss = this.acShed = false; this.essSrc = null; this.essT = 0;
    this.dc = [false, false]; this.dcBat = this.dcEss = this.dcShed = false; this.tieT = 0; this.ratOut = false; this.rat = 0; this.ratGen = false; this.emer = false; this.inv = false; this.galley = false; this.load = { gen1: 0, gen2: 0, apu: 0, ext: 0, emer: 0 }; this.idgT = [60, 60];
  }
  get bus() { return this.ac; }
  get batBus() { return this.dcBat || this.dcEss; }
  get hot() { return this.bat.map(b => b.v > 16); }
  extAvail(env) { return !!env.gpu && env.onGround; }
  // Máy phát i có đang phát ra điện chuẩn không, chưa kể nút bấm
  genOk(ac, i) { const e = ac.engines[i]; return e.lit && e.n2 > 56 && !this.idgOff[i] && ac.sw['engFire' + (i + 1)] === 'IN' && !ac.fail.has('gen' + (i + 1)); }
  event(ac, id, pos, env) {
    if (pos !== 'IN') return;
    if (id === 'extPwr') this.ext = this.ext ? false : this.extAvail(env); else if (id === 'ratEmer') { if (!env.onGround || env.iasKt > 60) { this.ratOut = this.ratGen = true; } } else if (id === 'ratHyd') { if (env.iasKt > 60) this.ratOut = true; }
    else if (id === 'idg1' || id === 'idg2') { const i = +id[3] - 1; if (ac.engines[i].n2 > 14) { this.idgOff[i] = true; ac.fault(id + 'Off'); } }
  }
  step(ac, env, dt) {
    const { sw } = ac, was = this.ac.some(Boolean); if (!this.extAvail(env)) this.ext = false;
    this.gen = [0, 1].map(i => this.genOk(ac, i) && sw['gen' + (i + 1)] === 'ON'); this.apuOn = ac.apu.avail && sw.apuGen === 'ON' && !ac.fail.has('apuGen');
    const own = [this.gen[0] && sw.gen1Line === 'ON' ? 'gen1' : null, this.gen[1] ? 'gen2' : null], tie = sw.busTie === 'AUTO', com = this.ext ? 'ext' : this.apuOn ? 'apu' : null;
    this.feed = [0, 1].map(i => ac.fail.has('ac' + (i + 1)) ? null : own[i] ?? (tie ? com ?? own[1 - i] : null)); this.ac = this.feed.map(Boolean);
    // Mất cả hai bên khi đang bay thì tua bin gió tự bung
    if (!this.ac.some(Boolean) && !env.onGround && env.iasKt > 100 && !this.ratOut) { this.ratOut = this.ratGen = true; ac.note('ratAuto'); }
    this.rat = toward(this.rat, this.ratOut && env.iasKt > 100 ? 1 : 0, dt / (this.ratOut ? 7 : 20)); this.emer = !this.ac.some(Boolean) && this.ratGen && this.rat > .95 && ac.hyd.b > 1600;
    // AC thiết yếu: tự sang AC 2 sau 5 giây khi mất AC 1
    const alt = sw.acEss === 'ALTN'; this.essT = !alt && !this.ac[0] && this.ac[1] ? this.essT + dt : 0; let src = alt ? (this.ac[1] ? 'ac2' : null) : this.ac[0] ? 'ac1' : this.essT > 5 ? 'ac2' : null;
    const b = this.bat, sel = b.map((x, i) => sw['bat' + (i + 1)] === 'AUTO' && x.v > 17), slow = env.iasKt < 100, tr = [this.ac[0] && !ac.fail.has('tr1'), this.ac[1] && !ac.fail.has('tr2')], anyTr = tr[0] || tr[1], onBat = !anyTr && !this.emer;
    this.inv = !src && !this.emer && onBat && (env.iasKt > 50 ? sel[0] || sel[1] : sel[0] && sel[1]); if (!src) src = this.emer ? 'emer' : this.inv ? 'inv' : null; if (ac.fail.has('acEss')) src = null;
    this.essSrc = src; this.acEss = !!src; this.acShed = this.acEss && src !== 'inv';
    // Một chiều. Bên mất bộ nắn thì lấy qua DC BAT sau 5 giây
    this.tieT = tr[0] !== tr[1] ? this.tieT + dt : 0; const xt = this.tieT > 5; this.dc = [tr[0] || tr[1] && xt, tr[1] || tr[0] && xt]; this.dcBat = anyTr || slow && (sel[0] || sel[1]); this.dcEss = anyTr || this.emer || sel[0] || sel[1]; this.dcShed = this.dcEss && !(onBat && !env.onGround);
    const nGen = this.gen.filter(Boolean).length; this.galley = sw.galley === 'AUTO' && this.ac.every(Boolean) && !(nGen === 1 && !env.onGround && !this.apuOn); this.cabin = sw.commercial === 'ON' && this.ac.some(Boolean);
    // Ắc quy: nuôi mạng, nạp lại, điện áp tụt theo dòng
    const need = onBat && (sel[0] || sel[1]) ? 34 + (this.inv ? 14 : 0) : 0, start = ac.apu.starter && !anyTr ? 190 : ac.apu.starter ? 60 : 0, n = sel.filter(Boolean).length || 1;
    b.forEach((x, i) => { x.on = sel[i]; const out = sel[i] ? (need + start) / n : 0; const chg = sel[i] && anyTr && !start && x.ah < 22.8 ? Math.min(35, (23 - x.ah) * 9) : 0; x.a = chg - out; x.ah = clamp(x.ah + (chg - out - (sel[i] ? 0 : .02)) * dt / 3600, 0, 23); const soc = x.ah / 23, v = (soc < .03 ? 8 + soc * 400 : 22.6 + 3.3 * Math.pow(soc, .5)) - out * .011; x.v = toward(x.v, chg ? 27.8 : anyTr && sel[i] ? 28 : v, dt * 3); });
    // Tải máy phát, phần trăm của 90 kVA
    const use = [22 + (this.galley ? 14 : 0) + (ac.hyd?.bRun ? 6 : 0) + (this.cabin ? 6 : 0), 20 + (this.galley ? 14 : 0) + (ac.hyd?.yRun ? 8 : 0) + (this.cabin ? 5 : 0)]; for (const k in this.load) this.load[k] = 0; this.feed.forEach((s, i) => { if (s) this.load[s] += use[i]; }); if (this.emer) this.load.emer = 35;
    this.idgT = this.idgT.map((t, i) => { const on = ac.engines[i].n2 > 14 && !this.idgOff[i]; return t + ((ac.fail.has('idg' + (i + 1)) && on ? 195 : on ? 75 + this.load['gen' + (i + 1)] * .5 : env.oatC) - t) * dt / 200; });
    this.lost = was && !this.ac.some(Boolean);
  }
}
