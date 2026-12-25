import { toward, lag, clamp, psiAt, altAt } from '../../../systems/atmos.js';
export class Air {
  constructor() { this.duct = [0, 0]; this.iso = 0; this.apuValve = false; this.apuLoad = 0; this.trip = [false, false]; this.packTrip = [false, false]; this.packFlow = [0, 0]; this.engValve = [false, false]; this.leak = [false, false]; this.leakT = [40, 40];
    this.cabP = 14.69; this.cabAlt = 33; this.cabVs = 0; this.valvePos = 1; this.autoFail = false; this.altnActive = false; this.offSched = false; this.maxAlt = 0; this.horn = false; this.hornCut = false; this.masks = false; this.cabT = [28, 28, 28]; this.ctrlFail = [false, false]; this.fieldAlt = null; }
  event(ac, id, pos) {
    if (id === 'tripReset' && pos === 'IN') { this.trip = this.trip.map((t, i) => t && this.tripCause?.[i]); this.packTrip = [false, false]; }
    if (id === 'altHornCut' && pos === 'IN') this.hornCut = true;
  }
  step(ac, env, dt) {
    const { sw, elec, engines: E } = ac, dc = elec.batBus;
    this.engValve = [0, 1].map(i => dc && sw['bleed' + (i + 1)] === 'ON' && !this.trip[i] && E[i].running && sw['fireHandle' + (i + 1)] === 'IN');
    this.apuValve = dc && sw.apuBleed === 'ON' && ac.apu.ready && sw.apu !== 'OFF';
    // Isolation valve: motor AC bus 1. Mất điện thì đứng yên tại chỗ
    const corner = ['packL', 'packR', 'bleed1', 'bleed2'].some(k => sw[k] === 'OFF');
    const want = sw.isoValve === 'OPEN' || (sw.isoValve === 'AUTO' && corner);
    if (elec.bus[0]) this.iso = toward(this.iso, want ? 1 : 0, dt / 2);
    const isoOpen = this.iso > 0.5;
    this.dualBleed = this.apuValve && (sw.bleed1 === 'ON' || (sw.bleed2 === 'ON' && isoOpen));
    const src = [0, 1].map(i => this.engValve[i] ? { p: clamp(26 + (E[i].n2 - 59) * 0.6, 20, 44), c: 2.2 } : null);
    const apu = this.apuValve ? { p: 42, c: 1 } : null;
    // Tải trên từng ống
    const packOn = [['packL', 0], ['packR', 1]].map(([k, i]) => sw[k] !== 'OFF' && !this.packTrip[i] && (elec.bus[i] || elec.dcStby));
    // AUTO tự lên lưu lượng cao khi chỉ còn một pack (trên không, đã thu flap), hoặc khi chỉ dùng khí của APU
    const one = packOn[0] !== packOn[1] && !env.onGround && ac.surf.flap < 0.5, apuOnly = this.apuValve && sw.bleed1 === 'OFF' && sw.bleed2 === 'OFF';
    this.packHigh = ['packL', 'packR'].map((k, i) => packOn[i] && (sw[k] === 'HIGH' || one || apuOnly));
    const load = [0, 1].map(i => (packOn[i] ? (this.packHigh[i] ? 11 : 8) + (sw[i ? 'recircR' : 'recircL'] === 'AUTO' ? 0 : 1.5) : 0) + (E[i].startValve > 0.5 ? 10 : 0) + (this.wingAI(ac, i) ? 7 : 0) + (sw['engAI' + (i + 1)] === 'ON' && E[i].running ? 2 : 0));
    const solve = (srcs, L) => { srcs = srcs.filter(Boolean); if (!srcs.length) return 0; const p = Math.max(...srcs.map(s => s.p)), c = srcs.reduce((a, s) => a + s.c, 0); return Math.max(0, p - L / c); };
    const tgt = isoOpen ? Array(2).fill(solve([src[0], src[1], apu], load[0] + load[1])) : [solve([src[0], apu], load[0]), solve([src[1]], load[1])];
    this.duct = this.duct.map((d, i) => lag(d, tgt[i], 1.1, dt));
    this.apuLoad = apu ? (isoOpen ? load[0] + load[1] : load[0]) : 0;
    this.packFlow = packOn.map((on, i) => on ? clamp((this.duct[i] - 9) / 9, 0, 1) * (this.packHigh[i] ? 1.35 : 1) : 0);
    this.leakT = this.leakT.map((t, i) => lag(t, this.leak[i] && this.duct[i] > 10 ? 180 : 40, 12, dt));
    this.overheat = this.leakT.map(t => t > 125 || (sw.ovhtTest === 'IN' && dc));
    const flow = this.packFlow[0] + this.packFlow[1];
    // Pack ở HIGH thì quạt tuần hoàn tự dừng: một pack dừng quạt trái, hai pack dừng cả hai (dưới đất quạt phải vẫn chạy)
    const nH = (sw.packL === 'HIGH') + (sw.packR === 'HIGH'), halt = [env.onGround ? nH === 2 : nH > 0, !env.onGround && nH === 2];
    this.recirc = ['recircL', 'recircR'].map((k, i) => sw[k] === 'AUTO' && !!elec.bus[i] && !halt[i]);
    // TRIM AIR OFF: đủ hai pack thì pack trái theo buồng lái, pack phải theo trung bình hai khoang khách; một pack thì theo trung bình cả ba
    const k0 = [sw.tempCont, sw.tempFwd, sw.tempAft], c2 = (k0[1] + k0[2]) / 2, c3 = (k0[0] + k0[1] + k0[2]) / 3, set = sw.trimAir === 'ON' ? k0 : packOn[0] && packOn[1] ? [k0[0], c2, c2] : [c3, c3, c3], mix = this.recirc.filter(Boolean).length ? 1 : 1.5;
    this.cabT = this.cabT.map((t, i) => flow > 0.2 ? lag(t, 18 + set[i] * 12, 420 * mix, dt) : lag(t, env.onGround ? env.oatC + 5 : 12, 1500, dt));
    this.pressurize(ac, env, dt, flow);
  }
  wingAI(ac, i) { return ac.ice.wingValve > 0.5; }
  pressurize(ac, env, dt, flow) {
    const { sw, elec } = ac, amb = psiAt(env.altFt), inflow = flow * 0.05, leak = Math.max(0, this.cabP - amb) * 0.005;
    if (this.fieldAlt === null || env.onGround) this.fieldAlt = env.altFt;
    const diff = this.cabP - amb, dc = elec.dc[0] || elec.dcStby, mode = sw.pressMode;
    const primary = mode === 'ALTN' ? 1 : 0;
    const ok = [0, 1].map(i => dc && !this.ctrlFail[i]);
    const auto = mode !== 'MAN' && (ok[primary] || ok[1 - primary]);
    this.altnActive = mode === 'ALTN' || (mode === 'AUTO' && !ok[0] && ok[1]);
    this.autoFail = mode !== 'MAN' && ((!ok[0] && !(mode === 'ALTN' && ok[1])) || diff > 8.75 || this.cabAlt > 15800);
    const K = 1, out = Math.sqrt(Math.max(diff, 0)); let d;   // lưu lượng qua van tỉ lệ căn bậc hai chênh áp
    if (auto) {
      const land = sw.landAlt, flt = Math.max(sw.fltAlt, 0);
      if (env.onGround) { const thr = Math.max(sw.throttle1, sw.throttle2) > 0.5 ? 0.1 : 0; this.tgt = Math.min(psiAt(env.altFt) + thr, 14.9); }
      else {
        const top = clamp(altAt(psiAt(Math.max(flt, env.altFt)) + 8.35), Math.min(land, 8000), 8000), f0 = this.fieldAlt;
        const descending = env.vsFpm < -300 && this.crz;
        if (Math.abs(env.altFt - flt) < 1000) this.crz = true;
        this.offSched = !this.crz && env.vsFpm < -500 && env.altFt < flt - 1500 && env.altFt > f0 + 3000;
        const frac = clamp((env.altFt - f0) / Math.max(1000, flt - f0), 0, 1);
        const c = descending || this.landing ? land - 200 : f0 + (Math.max(top, f0 > 6000 ? f0 : Math.min(top, 8000)) - f0) * frac; if (descending) this.landing = true;
        this.tgt = psiAt(c);
      }
      if (env.onGround) { this.crz = this.landing = this.offSched = false; }
      const err = this.tgt - this.cabP, up = 0.0045, dn = 0.0055;   // psi/s, khoảng 350 và 500 ft/phút
      d = clamp(err / 5, env.onGround ? -0.05 : -dn, env.onGround ? 0.05 : up);
      if (diff > 8.45) d = Math.min(d, -0.01);
      if (this.cabAlt > 14500) d = 1;
      const dMax = inflow - leak, dMin = inflow - leak - K * out; const want = d; d = clamp(d, dMin, dMax);
      this.valvePos = lag(this.valvePos, want > dMax ? 0 : env.onGround && diff < 0.05 && !(this.tgt > amb + 0.05) ? 1 : clamp((dMax - d) / (K * Math.max(out, 0.3)), 0, 1), 1.5, dt);
    } else {
      if (mode === 'MAN' && dc) this.valvePos = clamp(this.valvePos + (sw.outflow === 'OPEN' ? 1 : sw.outflow === 'CLOSE' ? -1 : 0) * dt / 20, 0, 1);
      d = inflow - leak - this.valvePos * K * out;
    }
    if (diff > 8.95) d = Math.min(d, -0.05);
    const old = this.cabAlt; this.cabP += d * dt; if (this.cabP < amb) this.cabP = lag(this.cabP, amb, 1, dt);
    this.cabAlt = altAt(this.cabP); this.cabVs = lag(this.cabVs, (this.cabAlt - old) / dt * 60, 3, dt); this.diff = this.cabP - amb;
    this.maxAlt = Math.max(this.maxAlt, this.cabAlt);
    this.cabWarn = this.cabAlt > 10000 && elec.batBus; if (this.cabAlt < 10000) this.hornCut = false; this.horn = this.cabWarn && !this.hornCut;
    if ((this.cabAlt > 14000 || sw.passOxy === 'ON') && elec.batBus && !this.masks) { this.masks = true; ac.fault('masks'); }
  }
}
