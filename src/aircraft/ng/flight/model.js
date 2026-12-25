// Vật lý bay 6 bậc tự do. Trục thân: x trước, y phải, z xuống. Vị trí: x đông, y bắc (m), h (m trên mực biển).
// Hệ số khí động là ước lượng cho phản lực thân hẹp, chỉnh theo tốc độ thất tốc, tốc độ V và góc chúi đã biết.
import { FT, KT } from '../../../flight/geo.js';
import { clamp, lag, toward } from '../../../systems/atmos.js';
const G = 9.80665, R2D = 180 / Math.PI, S = 124.6, B = 34.3, C = 3.96;
export const OEW = 41800, MTOW = 79015, MLW = 66360, MZFW = 62731;
const tab = (xs, ys) => x => { if (x <= xs[0]) return ys[0]; for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]); return ys.at(-1); };
const F = [0, 1, 2, 5, 10, 15, 25, 30, 40];
const flapCL = tab(F, [0, .12, .2, .36, .46, .56, .72, .82, .95]), flapCD = tab(F, [0, .006, .009, .014, .02, .027, .042, .056, .083]), flapCm = tab(F, [0, -.005, -.01, -.02, -.03, -.045, -.07, -.09, -.11]);
const slatMax = tab(F, [1.25, 1.55, 1.62, 1.76, 1.86, 1.97, 2.2, 2.36, 2.5]), bareMax = tab(F, [1.25, 1.3, 1.34, 1.4, 1.48, 1.55, 1.68, 1.76, 1.85]);
export const clMax = (flap, le = 1, ice = 0) => (bareMax(flap) + (slatMax(flap) - bareMax(flap)) * le) * (1 - 0.25 * ice);
// Tốc độ thất tốc 1g (kt CAS) và các tốc độ vận hành
export const vStall = (kg, flap) => Math.sqrt(2 * kg * G / (1.225 * S * clMax(flap))) / KT;
export const vRef = (kg, flap) => Math.round(1.23 * vStall(kg, flap));
export const vSpeeds = (kg, flap, wet = false) => { const vs = vStall(kg, flap), v2 = Math.round(1.13 * vs), vr = Math.round(v2 - 5 - (79000 - kg) / 9000); return { v1: Math.max(110, vr - (wet ? 9 : 2)), vr, v2 }; };
export const GEAR = [{ x: 14.2, y: 0, z: 3.05, k: 3.2e5, c: 5.5e4 }, { x: -1.35, y: -2.86, z: 3.15, k: 1.25e6, c: 1.9e5 }, { x: -1.35, y: 2.86, z: 3.15, k: 1.25e6, c: 1.9e5 }];
const rot = (q, v) => { const [w, x, y, z] = q, [a, b, c] = v, tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
const irot = (q, v) => rot([q[0], -q[1], -q[2], -q[3]], v);
export const quat = (hdg, pitch, roll) => { const [y, p, r] = [hdg, pitch, roll].map(a => a / R2D / 2), cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(r), sr = Math.sin(r); return [cr * cp * cy + sr * sp * sy, sr * cp * cy - cr * sp * sy, cr * sp * cy + sr * cp * sy, cr * cp * sy - sr * sp * cy]; };
export class FlightModel {
  constructor(ac, ground = () => 0) { this.ac = ac; this.ground = ground; this.x = 0; this.y = 0; this.h = 3.1; this.q = quat(0, 0, 0); this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.zfw = 56000; this.cg = 0.22; this.surf = { e: 0, a: 0, r: 0 }; this.wow = [0, 0, 0]; this.comp = [0, 0, 0]; this.anchor = [null, null, null]; this.wind = [0, 0, 0]; this.gust = [0, 0, 0]; this.turb = 0; this.seed = 1234; this.friction = 0.75; this.nose = 0; this.wheelSpd = 0; this.accel = [0, 0, -G]; this.crashed = null; this.touch = null; this.towing = null; this.alpha = this.beta = this.ias = this.tas = this.mach = this.vs = 0; this.nz = 1; this.pitch = this.roll = this.hdg = 0; this.isaDev = 13; this.qnh = 1010; this.slip = 0; }
  place(x, y, hdg, h = null) { this.x = x; this.y = y; this.q = quat(hdg, 0, 0); this.h = h ?? this.ground(x, y) + 3.02; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.anchor = [null, null, null]; this.derive(); }
  fly(x, y, h, hdg, iasKt, pitch = 3) { this.x = x; this.y = y; this.h = h; this.q = quat(hdg, pitch, 0); const t = this.air(h), tas = iasKt * KT * Math.sqrt(1.225 / t.rho), a = hdg / R2D; this.v = [Math.cos(a) * tas + this.wind[0], Math.sin(a) * tas + this.wind[1], 0]; this.w = [0, 0, 0]; this.derive(); }
  rnd() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296 - 0.5; }
  air(h) { const T0 = 288.15 - 0.0065 * h, p = 101325 * Math.pow(T0 / 288.15, 5.2559) * (this.qnh / 1013.25), T = T0 + this.isaDev; return { T, p, rho: p / (287.05 * T), a: Math.sqrt(1.4 * 287.05 * T) }; }
  get mass() { return this.zfw + this.ac.fuel.total; }
  derive() { const f = rot(this.q, [1, 0, 0]), r = rot(this.q, [0, 1, 0]), d = rot(this.q, [0, 0, 1]); this.pitch = Math.asin(clamp(-f[2], -1, 1)) * R2D; this.hdg = (Math.atan2(f[1], f[0]) * R2D + 360) % 360; this.roll = Math.atan2(r[2], d[2]) * R2D; this.gs = Math.hypot(this.v[0], this.v[1]); this.track = this.gs > 0.5 ? (Math.atan2(this.v[1], this.v[0]) * R2D + 360) % 360 : this.hdg; this.vs = -this.v[2]; const g = this.ground(this.x, this.y); this.ra = this.h - g - 3.02; }
  step(ctl, env, dt) {
    const ac = this.ac, s = ac.surf, sw = ac.sw, air = this.air(this.h), m = this.mass, au = s.auth || { pitch: 1, roll: 1, yaw: 1, rate: 1 };
    // Nhiễu động: gió giật lọc bậc một, mạnh dần theo mức turb
    const L = [6, 6, 2.5]; this.gust = this.gust.map((g, i) => g + (-g / L[i] + this.rnd() * this.turb * [2.2, 2.2, 1.7][i] * Math.sqrt(12 / L[i] * 2 / dt) * 0.55) * dt);
    const hAgl = Math.max(1, this.ra ?? 1), shear = clamp(0.55 + 0.45 * Math.log(1 + hAgl / 8) / 3.2, 0.55, 1.25);
    const W = [this.wind[0] * shear + this.gust[0], this.wind[1] * shear + this.gust[1], (this.wind[2] || 0) + this.gust[2] * clamp(hAgl / 60, 0, 1)];
    const vb = irot(this.q, [this.v[0] - W[0], this.v[1] - W[1], this.v[2] - W[2]]), V = Math.hypot(...vb), Vs = Math.max(V, 1);
    this.tas = V / KT; this.mach = V / air.a; const al = V > 8 ? Math.atan2(vb[2], Math.max(vb[0], 0.1)) : 0, be = V > 8 ? Math.asin(clamp(vb[1] / Vs, -1, 1)) : 0; this.alpha = al * R2D; this.beta = be * R2D;
    const qb = 0.5 * air.rho * V * V, qc = air.p * (Math.pow(1 + 0.2 * this.mach ** 2, 3.5) - 1); this.ias = 340.29 * Math.sqrt(5 * (Math.pow(qc / 101325 + 1, 2 / 7) - 1)) / KT;
    // Cánh lái đi theo cần có giới hạn tốc độ và quyền điều khiển
    const lim = clamp(1.15 - this.ias / 420, 0.3, 1), sf = this.surf; sf.e = toward(sf.e, clamp(ctl.pitch, -1, 1) * au.pitch, dt * 3 * au.rate); sf.a = toward(sf.a, clamp(ctl.roll + sw.ailTrim * 0.15, -1, 1) * au.roll, dt * 3.2 * au.rate);
    const yd = s.yd ? clamp(-this.w[2] * 1.3 + Math.sin(this.roll / R2D) * G / Vs * 1.3, -0.12, 0.12) : 0; sf.r = toward(sf.r, clamp((ctl.yaw + sw.rudTrim * 0.4) * lim + (s.wowAny ? 0 : yd), -1, 1) * au.yaw, dt * 3);
    // Lực nâng
    const flap = s.flap, ge = clamp(1 - this.ra / 17, 0, 1) ** 2, cla = 5.5 / Math.sqrt(1 - Math.min(this.mach, 0.8) ** 2 * 0.6), cmx = clMax(flap, s.le, ac.ice.wing);
    let cl = 0.2 + flapCL(flap) + cla * al * (1 + 0.06 * ge), aSt = (cmx - 0.2 - flapCL(flap)) / cla; const over = al - aSt * 0.92;
    if (over > 0) { const n = aSt * 0.92, c0 = 0.2 + flapCL(flap) + cla * n; cl = c0 + (cmx - c0) * (1 - Math.exp(-over * 14)) - Math.max(0, over - 0.05) * 3.2; } cl = Math.max(cl, -1.1);
    this.stallMargin = (aSt - al) * R2D; const iceSys = sw.engAI1 === 'ON' || sw.engAI2 === 'ON' || ac.ice.wingUsed; ac.stallMargin = V > 25 && !s.wowAny ? (aSt - al) * R2D - (iceSys ? 3 : 1.7) : 20;
    const qh = this.w[1] * C / (2 * Vs), gnd = s.gndSpoiler ? 1 : 0; const lift = cl * (1 - 0.32 * s.spoiler * (s.wowAny ? 1 : 0.55) - 0.38 * gnd) + 4.5 * qh + 0.35 * sf.e * 0.3 * -1;
    const mdr = Math.max(0, this.mach - 0.77), gear = s.gear.reduce((a, b) => a + b, 0) / 3;
    const cd = 0.0205 + 0.0415 * cl * cl * (1 - 0.35 * ge) + flapCD(flap) + 0.017 * gear + 0.045 * s.spoiler + 0.03 * gnd + 12 * mdr * mdr + 0.03 * ac.ice.wing + Math.max(0, over) * 1.2 + 0.4 * be * be;
    const ph = this.w[0] * B / (2 * Vs), rh = this.w[2] * B / (2 * Vs), roll = sf.a * (0.045 + 0.028 * (s.spoilAvail ?? 1));
    const cy = -0.85 * be + 0.17 * sf.r * -1 * 0.4, qS = qb * S, ca = Math.cos(al), sa = Math.sin(al);
    const Fa = [qS * (lift * sa - cd * ca), qS * cy, qS * (-lift * ca - cd * sa)];
    const stab = 0.07 * (sw.stabTrim - 3.25), cmA = -1.45 - (0.25 - this.cg) * 5.5;
    const cm = cmA * al + stab + flapCm(flap) + 0.85 * sf.e - 24 * qh + (gear - 1) * 0.004 - Math.max(0, over) * 1.4 + 0.03 * s.spoiler;
    const Ma = [qS * B * (-0.11 * be - 0.46 * ph + 0.14 * rh + roll + 0.012 * sf.r + (over > 0 ? this.rnd() * 0.05 : 0)), qS * C * cm, qS * B * (0.14 * be - 0.05 * ph - 0.21 * rh + 0.1 * sf.r - 0.004 * sf.a)];
    // Động cơ
    const T = ac.engines.map(e => (e.thrust || 0) * 4.44822); Fa[0] += T[0] + T[1]; Ma[1] += (T[0] + T[1]) * 1.35; Ma[2] += (T[0] - T[1]) * 4.83;
    // Càng và lốp
    const Fw = [0, 0, m * G], comp0 = this.comp.slice(); let wh = 0; const bk = s.brake, ab = s.abDecel || 0, nws = s.nwsOk && !this.towing ? clamp((ctl.tiller || 0) * 78 + ctl.yaw * 7, -78, 78) : this.towing ? this.towing.steer : this.nose * 0.98; this.nose = toward(this.nose, nws, dt * 32);
    const kmx = this.friction;
    GEAR.forEach((g, i) => {
      if (s.gear[i] < 0.95 && !s.wowAny) { this.wow[i] = 0; this.comp[i] = 0; return; }
      const r = rot(this.q, [g.x, g.y, g.z]), px = this.x + r[1], py = this.y + r[0], gz = this.ground(px, py), depth = gz - (this.h - r[2]); this.comp[i] = clamp(depth, 0, 0.9); if (depth <= 0) { this.wow[i] = 0; this.anchor[i] = null; return; }
      const rate = clamp((depth - comp0[i]) / dt, -4, 6), k = g.k * (1 + 2.2 * Math.max(0, depth - 0.35)), N = clamp(k * depth + g.c * (rate < 0 ? .45 : 1) * rate, 0, 4.5e6); this.wow[i] = N;
      const wv = rot(this.q, [this.w[1] * g.z - this.w[2] * g.y, this.w[2] * g.x - this.w[0] * g.z, this.w[0] * g.y - this.w[1] * g.x]), pv = [this.v[0] + wv[0], this.v[1] + wv[1]];
      const st = (this.hdg + (i ? 0 : this.nose)) / R2D, fx = Math.cos(st), fy = Math.sin(st), vl = pv[0] * fx + pv[1] * fy, vt = -pv[0] * fy + pv[1] * fx; if (i) wh += Math.max(0, vl) / 2;
      const b = i ? bk[i - 1] : 0, spd = Math.abs(vl), hydro = kmx < 0.5 && spd > 55 ? 0.6 : 1, muMax = kmx * hydro, abF = i && ab ? Math.min(muMax * 0.6, Math.max(0, ab - this.otherDecel) * m / Math.max(N, 1e4) / 2) : 0;
      let mu = 0.012 + Math.max(b * muMax * (s.antiskid ? 0.62 : spd > 15 ? 0.42 : 0.6), abF), Fl = -Math.sign(vl) * mu * N * Math.min(1, spd / 0.15), Ft;
      // Đứng yên và có phanh: neo lốp vào một điểm để không trôi
      if (Math.hypot(pv[0], pv[1]) < 0.25 && (b > 0.04 || this.gs < 0.02) && !this.towing) { const A = this.anchor[i] ||= [px, py], dx = A[1] - py, dy = A[0] - px, F0 = 1.6e6; const FN = clamp(dx * F0 - pv[0] * 1.2e5, -muMax * N, muMax * N), FE = clamp(dy * F0 - pv[1] * 1.2e5, -muMax * N, muMax * N); if (b > 0.04) { const lim = mu * N; Fl = clamp(FN * fx + FE * fy, -lim, lim); } Ft = -FN * fy + FE * fx; }
      else { this.anchor[i] = null; const sl = Math.atan2(vt, Math.max(spd, 1.2)); Ft = -muMax * N * Math.tanh(sl * (i ? 9 : 7)) * Math.min(1, Math.hypot(vl, vt) / 0.1); const tot = Math.hypot(Fl, Ft), mx = muMax * N; if (tot > mx) { Ft *= mx / tot; Fl *= mx / tot; } }
      const Fn = [Fl * fx - Ft * fy, Fl * fy + Ft * fx, -N]; Fw[0] += Fn[0]; Fw[1] += Fn[1]; Fw[2] += Fn[2];
      const Fb = irot(this.q, Fn); Ma[0] += g.y * Fb[2] - g.z * Fb[1]; Ma[1] += g.z * Fb[0] - g.x * Fb[2]; Ma[2] += g.x * Fb[1] - g.y * Fb[0];
    });
    const was = s.wowAny; s.wowAny = this.wow[1] + this.wow[2] > 2e4; this.wheelSpd = lag(this.wheelSpd, s.wowAny ? wh / KT : 0, s.wowAny ? 0.15 : 4, dt); this.slip = lag(this.slip, Math.abs(this.beta), 0.3, dt);
    if (this.towing) { const t = this.towing, h = this.hdg / R2D, e = t.v - (this.v[0] * Math.cos(h) + this.v[1] * Math.sin(h)), f = clamp(e * m * 0.9, -9e4, 9e4); Fw[0] += f * Math.cos(h); Fw[1] += f * Math.sin(h); }
    if (!was && s.wowAny && this.air0 > 3) { const sink = this.v[2] + (this.ground(this.x + this.v[1] * 0.1, this.y + this.v[0] * 0.1) - this.ground(this.x, this.y)) * 10; this.touch = { vs: -sink * 196.85, // so với mặt đường băng, đường dốc cũng tính đúng
       pitch: this.pitch, roll: this.roll, ias: this.ias, x: this.x, y: this.y, nz: 1, t: 0, n: (this.touch?.n || 0) + 1 }; if (sink > 6 || s.gear.some(g => g < 0.95)) this.crashed = s.gear.some(g => g < 0.95) ? 'Chạm đất khi càng chưa khoá' : 'Chạm đất quá mạnh'; }
    this.air0 = s.wowAny ? 0 : (this.air0 || 0) + dt;
    // Tích phân
    const Fe = rot(this.q, Fa), acc = [0, 1, 2].map(i => (Fe[i] + Fw[i]) / m); this.accel = acc; this.nz = -irot(this.q, [acc[0], acc[1], acc[2] - G])[2] / G; if (this.touch && this.touch.t < 1.2) { this.touch.t += dt; this.nzF = lag(this.nzF ?? 1, this.nz, .07, dt); this.touch.nz = Math.max(this.touch.nz, this.nzF); } else this.nzF = this.nz;   // máy ghi dữ liệu lọc bớt đỉnh nhọn
    const h = this.hdg / R2D; this.fwdAcc = acc[0] * Math.cos(h) + acc[1] * Math.sin(h); const idleD = (qS * cd - T[0] - T[1]) / m; this.otherDecel = Math.max(0, idleD);
    this.v = this.v.map((v, i) => v + acc[i] * dt); const I = [1.0e6 + 9 * this.ac.fuel.total * 6, 3.4e6 * (m / 62000), 4.4e6 * (m / 62000)], w = this.w;
    this.w = [w[0] + (Ma[0] + (I[1] - I[2]) * w[1] * w[2]) / I[0] * dt, w[1] + (Ma[1] + (I[2] - I[0]) * w[2] * w[0]) / I[1] * dt, w[2] + (Ma[2] + (I[0] - I[1]) * w[0] * w[1]) / I[2] * dt];
    this.x += this.v[1] * dt; this.y += this.v[0] * dt; this.h -= this.v[2] * dt;
    const [qw, qx, qy, qz] = this.q, [p, q, r] = this.w, k = dt / 2, n = [qw - k * (qx * p + qy * q + qz * r), qx + k * (qw * p + qy * r - qz * q), qy + k * (qw * q - qx * r + qz * p), qz + k * (qw * r + qx * q - qy * p)], l = Math.hypot(...n); this.q = n.map(v => v / l); this.derive();
    if (this.ra < -1.2 && !this.crashed) this.crashed = 'Va chạm địa hình'; if (s.wowAny && Math.abs(this.roll) > 13) this.crashed ||= 'Cánh chạm đất'; if (s.wowAny && this.pitch > 11.5) { this.tail = true; ac.fault('tailStrike'); }
    // Chuyển sang môi trường cho lõi hệ thống
    const pa = (1 - Math.pow(air.p / 101325, 1 / 5.2559)) * 44330.8 / FT; this.iasI = ac.pitotBlock ? (s.wowAny ? 0 : Math.min(400, Math.sqrt(Math.max(0, 2 * (101325 - air.p)) / 1.225) / KT)) : this.ias * (1 - .6 * (ac.ice.pitot?.[0] || 0)); Object.assign(env, { iasInd: this.iasI, onGround: s.wowAny, altFt: pa, raFt: Math.max(0, this.ra / FT), iasKt: V > 10 ? this.ias : 0, tasKt: this.tas, mach: this.mach, gsKt: this.gs / KT, wheelKt: this.wheelSpd, vsFpm: this.vs / FT * 60, oatC: air.T - 273.15 });
    return env;
  }
}
