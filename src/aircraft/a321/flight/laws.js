// Luật điều khiển bay. Sidestick là lệnh: Normal nhận tải trọng và tốc độ nghiêng, Alternate mất bảo vệ, Direct nối thẳng, cuối cùng là cơ khí.
// Tự lái cũng đi qua đây: nó gửi góc quỹ đạo và góc nghiêng muốn có.
import { clamp, lag, toward } from '../../../systems/atmos.js'; import { G, R2D } from '../../../core/body.js'; import { KT } from '../../../flight/geo.js'; import { aProt, aMax, uOf } from './model.js';
export class Laws {
  constructor() { this.I = 0; this.phi = 0; this.mode = 'GROUND'; this.air = 0; this.flare = null; this.th = 0; this.prio = null; this.prioT = [0, 0]; this.lock = [false, false]; this.dual = false; this.abn = false; this.active = { aoa: false, pitch: false, bank: false, spd: false, g: false }; this.ctl = { pitch: 0, roll: 0, yaw: 0, tiller: 0, rudder: 0 }; this.stick = { p: 0, r: 0 }; this.qf = 0; }
  // Cộng hai cần, nút ưu tiên bấm sau cùng thì thắng, giữ 40 giây thì khoá hẳn cần kia
  sticks(L, R, press, fail, dt) {
    for (const i of [0, 1]) { if (press[i] && !this.pw?.[i]) this.prio = i; this.prioT[i] = press[i] ? this.prioT[i] + dt : 0; if (this.prioT[i] > 40) this.lock[1 - i] = true; if (press[i] && !this.pw?.[i]) this.lock[i] = false; } this.pw = [...press]; if (this.prio !== null && !press[this.prio] && !this.lock[1 - this.prio]) this.prio = null;
    const on = [0, 1].map(i => !fail[i] && !this.lock[i] && (this.prio === null || this.prio === i)), a = on[0] ? L : { p: 0, r: 0 }, b = on[1] ? R : { p: 0, r: 0 }, mv = s => Math.hypot(s.p, s.r) > .12; this.dual = mv(a) && mv(b); this.on = on; this.arrow = [0, 1].map(i => this.prio === 1 - i || this.lock[i]); this.green = [0, 1].map(i => this.prio === i && mv(i ? L : R)); return { p: clamp(a.p + b.p, -1, 1), r: clamp(a.r + b.r, -1, 1) };
  }
  step(x, man, ap, dt) {
    const { ac, f, env } = x, s = ac.surf, sw = ac.sw, law = ac.fcc.law, V = Math.max(f.tas * KT, 45), qb = .5 * 1.225 * (Math.max(f.ias, 60) * KT) ** 2, qs = clamp(3400 / qb, .1, 2.2), th = f.pitch, ph = f.roll, [p, q, r] = f.w, c = this.ctl, st = this.stick = this.sticks({ p: man.pitch, r: man.roll }, man.right || { p: 0, r: 0 }, [!!man.prioL, !!man.prioR], [ac.fail.has('sideL'), ac.fail.has('sideR')], dt), A = this.active, u = uOf(s), clean = u < .5;
    ac.stickMoved = env.onGround && (Math.hypot(st.p, st.r) > .3 || Math.abs(man.yaw) > .3); for (const k in A) A[k] = false;
    // Tư thế bất thường: bỏ bảo vệ, chỉ còn tải trọng, sau đó là Alternate tới hết chuyến
    if (!env.onGround && (Math.abs(ph) > 125 || th > 50 || th < -30 || f.alpha > 30 || f.alpha < -10 || f.ias > 440)) this.abn = true; if (env.onGround && f.gs < 5) this.abn = false; const full = law === 'NORMAL' && !this.abn, alt = law.startsWith('ALTN') || law === 'NORMAL' && this.abn, dir = law === 'DIRECT', mech = law === 'MECH'; this.law = full ? 'NORMAL' : law === 'ALTN_NP' ? law : alt ? 'ALTN' : law;
    // Mặt đất sang luật bay êm trong 5 giây sau khi qua 50 ft hoặc góc 8 độ
    const up = !env.onGround && (env.raFt > 50 || th > 8) || !env.onGround && this.air > .5; this.air = toward(this.air, up ? 1 : env.onGround ? 0 : this.air, dt / (up ? 2.5 : 1.5)); const W = this.air; const sp = Math.sign(st.p) * Math.pow(Math.abs(st.p), 1.25), cph = Math.cos(ph / R2D), cth = Math.cos(th / R2D);
    // ---- Chúi, ngóc ----
    const gnd = clamp(sp * 1.0 - q * 2.2 * (sp ? 1 : .6), -1, 1); let e = gnd, capped = false;
    if (mech) e = 0; else if (dir) { e = clamp(sp * clamp(1.1 - f.ias / 420, .35, 1) - q * .5, -1, 1); this.I = 0; }
    else if (W > 0 && !env.onGround) {
      const bk = Math.min(Math.abs(ph), 33) / R2D, n0 = cth / Math.max(Math.cos(bk), .5), hi = clean ? 2.5 : 2, lo = clean ? -1 : 0; let n;
      const low = full && env.raFt < 50 && f.vs < 0 && u > 1.5 && !ap; if (low && !this.flare) this.flare = { th, t: 0 }; if (this.flare && (env.raFt > 70 || !full)) this.flare = null;
      if (ap) n = n0 + clamp((ap.gam - this.gamma(f)) / R2D * (ap.ff != null ? 1.1 : .62) * V / G, -.35, .35) + (ap.ff || 0); else if (this.flare) { const F = this.flare; F.t += dt; if (env.raFt < 30) F.th -= (this.fl0 ??= F.th + 2, this.fl0) / 8 * dt; else this.fl0 = F.th + 2; F.th = clamp(F.th + st.p * 5.5 * dt, th - 3, th + 3); n = n0 + clamp((F.th - th) / R2D * 1.9 * V / G, -.5, .5); } else { n = n0 + (sp > 0 ? sp * (hi - 1) : sp * (1 - lo)); if (sp || Math.abs(ph) > 33) { this.gRef = null; this.gT = 0; } else if ((this.gT = (this.gT || 0) + dt) > 1.5 && env.raFt > 50) { if (this.gRef == null && Math.abs(q) < .006 && Math.abs(f.nz - n) < .06) this.gRef = this.gamma(f); if (this.gRef != null) n += clamp((this.gRef - this.gamma(f)) / R2D * .3 * V / G, -.12, .12); } } // thả tay thì giữ quỹ đạo đang có
     
      n = clamp(n, lo, hi); A.g = (n >= hi || n <= lo) && Math.abs(sp) > .9; const cap = (v, k) => { if (v < n) { n = v; if (k) A[k] = true; } }, flo = (v, k) => { if (v > n) { n = v; if (k) A[k] = true; } }, Vg = V / G / R2D;
      if (full) {
        const tm = u > 4.5 ? clamp(20 + (f.ias - 130) * .1, 20, 25) : clamp(25 + (f.ias - 140) * .1, 25, 30); cap(n0 + (tm - th) * .9 * Vg, th > tm - 4 && 'pitch'); flo(n0 + (-15 - th) * .9 * Vg, th < -11 && 'pitch');
        // Góc tấn: thả cần thì về alpha prot, kéo hết thì tới alpha max
        const aP = aProt(u) + (env.raFt < 50 ? 1 : 0), aL = aP + Math.max(0, st.p) * (aMax(u) - aP), da = (f.alpha - (this.a0 ?? f.alpha)) / dt; this.a0 = f.alpha; this.adot = lag(this.adot || 0, da, .15, dt); const nA = f.nz + (aL - f.alpha - this.adot * .55) * .16; if (f.alpha > aP - 1.5) { cap(nA); if (f.alpha > aP - .3) A.aoa = this.hold = true; }
        // Đã vào bảo vệ thì giữ alpha prot, chỉ nhả khi đẩy cần quá nửa hoặc đẩy nhẹ quá nửa giây
        this.push = st.p < -.03 ? (this.push || 0) + dt : 0; if (ap || st.p < -.5 || this.push > .5 || env.raFt < 50) this.hold = false; if (this.hold) flo(Math.min(nA, n0 + (tm - th) * .9 * Vg));
        // Quá tốc độ: tính trước 6 giây theo đà tăng hay giảm. Phần đà giảm là để hãm dao động, thiếu nó thì ghìm cần là mũi máy bay lên xuống mãi
        const vm = Math.min(x.fac?.vmo ?? 350, 350) + 6, ax = clamp(x.afs?.ax || 0, -6, 6) * 6, hot = Math.max(f.ias - vm, (f.mach - .83) * 550) + ax; if (hot > 0) A.spd = true; if (hot > -50) flo(n0 + clamp(hot * .04, -2, .75));
      } else if (alt && law !== 'ALTN_NP') { const v = x.fac?.vls ?? 130; if (f.ias < v - 5 && !env.onGround) cap(n0 + Math.max(-.25, (f.ias - v + 5) * .012) + Math.max(0, sp) * .6); /* chỉ gợi chúi nhẹ, người lái kéo là thắng */ if (f.ias > 345) flo(n0 + (f.ias - 345) * .01); }
      ac.alphaProt = A.aoa; this.nCmd = n; const qr = (n - cth * cph) * G / V + 0, er = (qr - q) + .9 * (n - f.nz) * G / V, k = 7.5; const raw = (k * er + this.I) * qs; capped = Math.abs(raw) > 1; if (!capped || Math.sign(er) !== Math.sign(this.I)) this.I = clamp(this.I + er * 10 * dt, -6, 6); const fly = clamp(raw, -1, 1); e = gnd * (1 - W) * (env.raFt < 50 ? 1 : 0) + fly * W;
    } else { this.flare = null; this.hold = false; this.I = clamp(this.surfE(f) / qs, -1, 1) * 0; ac.alphaProt = false; }
    if (env.onGround) this.fl0 = undefined;
    // Tự trim: bánh trim trên bệ quay thật. Dừng khi đang bảo vệ góc tấn, trong flare, hoặc người lái đang giữ bánh
    if (W >= 1 && (full || alt) && !A.aoa && !(env.raFt < 50) && ac.fcc.auth.ths && !this.trimHeld) { const d = clamp(f.surf.e * 1.6, -.7, .7); if (Math.abs(f.surf.e) > .008) sw.pitchTrim = clamp(sw.pitchTrim + d * dt * (clean ? .5 : 1), -4, 13.5); } if (env.onGround && this.wasAir && f.gs < 15) { sw.pitchTrim = toward(sw.pitchTrim, 0, dt * .5); if (!sw.pitchTrim) this.wasAir = false; } if (!env.onGround && env.raFt > 200) this.wasAir = true;
    // Sau khi bung tấm cản, kể cả lúc nảy: giới hạn góc để khỏi chạm đuôi
    if (s.gsOut && (env.onGround || s.airT < 2) && law !== 'MECH') e = Math.min(e, clamp(((q * R2D > 3 ? 4 : 7) - th) * .12 - q * 1.6, -.4, 1));
    c.pitch = e;
    // ---- Nghiêng ----
    const pd = p * R2D; let a;
    if (mech) a = 0; else if (full && !env.onGround) {
      const bm = A.spd ? 40 : A.aoa ? 45 : 67; if (ap) this.phi = ap.bank; else { const rate = Math.sign(st.r) * Math.pow(Math.abs(st.r), 1.3) * 15; this.phi = clamp(this.phi + rate * dt, ph - 14, ph + 14); this.phi = clamp(this.phi, -bm, bm); if (Math.abs(st.r) < .04) { if (Math.abs(this.phi) > 33) this.phi = toward(this.phi, Math.sign(this.phi) * 33, dt * 8); else if (Math.abs(this.phi) < 1.2) this.phi = toward(this.phi, 0, dt); } A.bank = Math.abs(ph) > 60; }
      const pc = clamp((this.phi - ph) * 1.25, -15, 15); a = (pc / R2D * 107 / V * 1.4 + (pc - pd) / R2D * 1.6 * Math.min(1, qs * 1.3)); const wp = clamp(W * 2, 0, 1); a = a * wp + st.r * .8 * (1 - wp);
    } else { a = st.r * (env.onGround ? 1 : clamp(1.15 - f.ias / 450, .35, 1)) - (alt || dir ? pd / R2D * .35 : 0); this.phi = ph; if (ap && !env.onGround) { const pc = clamp((ap.bank - ph) * 1.1, -10, 10); a = pc / R2D * 107 / V * 1.4 + (pc - pd) / R2D * 1.4 * qs; } }
    c.roll = clamp(a, -1, 1);
    // ---- Hướng ---- giảm lắc và phối hợp rẽ do FAC, giới hạn góc bánh lái theo tốc độ
    const fac = ac.fcc.n('fac') > 0, lim = clamp(1.2 - f.ias / 330, .18, 1), yd = fac && !env.onGround ? clamp((Math.sin(ph / R2D) * G / V * cth - r) * 1.7 * Math.min(1, qs * 2) - f.beta / R2D * .4, -.3, .3) : 0; c.yaw = clamp(man.yaw, -1, 1); c.rudder = clamp((c.yaw + (sw.rudTrim || 0) / 25 + (ap?.yaw || 0)) * lim + yd, -1, 1); c.tiller += ((man.tiller || 0) - c.tiller) * Math.min(1, dt * 5); this.lim = lim; return c;
  }
  surfE(f) { return f.surf.e; }
  gamma(f) { const V = Math.max(Math.hypot(f.v[0], f.v[1], f.v[2]), 20); return Math.asin(clamp(f.vs / V, -1, 1)) * R2D; }
}
