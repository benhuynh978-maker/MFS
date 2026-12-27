// Tiếng thu và tiếng tự chế của Hạc 220. Mỗi tiếng có tên; bản cắt riêng trên máy này (assets/rieng/a321, ngoài git) được ưu tiên,
// rồi tới bản tự chế (assets/sfx). Không có tệp nào thì lớp tiếng tổng hợp cũ trong app/audio.js tự chạy thay.
// Độ to ghi bằng LUFS ở loa khi hai thanh âm lượng để 100: nền thấp hơn lời đài và cảnh báo ít nhất 6 dB ở mọi pha bay.
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, D = Math.PI / 180;
export const db = v => v > 1e-5 ? 20 * Math.log10(v) : -120, add = (...L) => 10 * Math.log10(L.reduce((s, x) => s + 10 ** (x / 10), 0));
const lerp = (K, x) => { let i = 1; while (i < K.length - 1 && x > K[i][0]) i++; const [a, p] = K[i - 1], [b, q] = K[i]; return p + (q - p) * cl((x - a) / (b - a)); };
export const LOUD = { voice: -16, crc: -18, sc: -17, radio: -17, max: -23, free: -16.5 }; // max: trần nền khi đang có lời nói, chuông; free: trần lúc không ai nói, để tiếng động cơ lên hết theo cần ga
// Vòng quay N2 (%) ứng với giây thứ mấy của bản thu nổ máy: trong buồng lái (London) và ngoài trời (CFM56)
export const NO = { e_start: [[15.5, 0], [22.6, 14], [33, 21], [46.7, 29], [58, 36], [60.7, 42]], x_start: [[15.5, 0], [22.6, 11], [33, 18], [46.7, 25], [58, 31], [60.7, 36]], a_start: [[0, 0], [100, 38]] };
// Bảng trộn: từ trạng thái máy bay ra độ to từng lớp. Tách riêng để kiểm thử không cần trình duyệt
// Có lời đài hoặc chuông thì nền phải lùi bao nhiêu dB: ít nhất 6, nền đang to thì lùi về tận -25 LUFS
export const lui = L => Math.max(6, L + 25);
export function mix(s) {
  const { inn, win } = s, out = !inn && !win, o = {}, put = (k, v) => { if (v > -75) o[k] = Math.min(o[k] ?? -120, 0) > -120 ? add(o[k], v) : v; }, fo = out ? db(s.att) : 0;
  // Nổ máy từng giai đoạn: khí thổi khi van mở, rô to rít cao dần theo N2, lửa bén rồi rền, van đóng thì hơi tắt, cuối cùng nhường cho tiếng không tải
  const st = (i, e, up) => { const n = e.n2 / 100, het = db(1 - sm(.52, .605, n)); if (e.van > .02) put('st_hoi:' + i, -33 + up + db(e.van)); if (e.no) { put('st_quay:' + i, -32 + up + 24 * Math.log10(Math.max(.02, n) / .5) + het); if (e.lit) put('st_chay:' + i, -31 + up + db(sm(.2, .32, n)) + het); } };
  s.eng.forEach((e, i) => {
    const n1 = e.n1 / 100, n2 = e.n2 / 100, low = cl(n2 / .607), p = sm(.24, .72, n1), w = 40 * Math.log10(Math.max(.05, n1) / .9), idle = 44 * Math.log10(Math.max(.02, low)) + 20 * Math.max(0, n1 - .2), run = e.on ? db(1 - sm(.55, .605, n2)) : -120;
    if (!out) { put('e_idle:' + i, (win ? -31 : -33) + idle + db(Math.cos(p * Math.PI / 2)) + (e.on ? db(sm(.5, .605, n2)) : 0)); if (e.on) put('e_start:' + i, (win ? -27 : -27) + run); st(i, e, 3); const hi = (win ? -20 : -20.5) + w + db(Math.sin(p * Math.PI / 2)); if (win && s.k_to) put('k_to:' + i, hi); else { put('e_to:' + i, hi + db(1 - s.air)); put('e_climb:' + i, hi - 3 + db(s.air)); } put('dao:' + i, (win ? -21 : -21.5) + db(e.rev) + 30 * Math.log10(Math.max(.05, n1) / .7)); }
    else { const f = s.front, far = fo + (e.gan || 0); st(i, e, 9 + far); put('x_idle:' + i, -27 + idle + far + db(Math.cos(p * Math.PI / 2)) + (e.on ? db(sm(.5, .605, n2)) : 0)); if (e.on) put('x_start:' + i, -20 + run + far); put('x_to:' + i, -16 + w + far + db(Math.sin(p * Math.PI / 2)) + 4 * f); put('x_roar:' + i, -14 + w * 1.15 + far + db(Math.sin(p * Math.PI / 2)) - 7 * f + (e.rev > .5 ? 3 : 0)); }
  });
  const a = s.apu / 100; if (a > .02) { const L = (out ? -27 + db(cl(18 / Math.max(18, s.dTail))) : win ? -44 : -53) + 24 * Math.log10(a); put(s.apuOn ? 'a_start' : 'a_run', L); }
  // Điện, quạt, điều hoà
  if (inn) { if (s.bat) put('n_pin', -47); if (s.ac) put('n_dien', -41); } if (!out) { const v = s.fan * .35 + s.pack * .5; if (v > 0) put('n_quat', (win ? -34 : -34) + db(cl(v, 0, 1.3))); }
  if (s.yel) put('h_bom', out ? -34 + db(cl(12 / Math.max(12, s.d))) : win ? -42 : -56); if (s.ptu) put('p_run', out ? -24 + db(cl(18 / Math.max(18, s.d))) : win ? -25 : -37); if (s.brk) put('fan', out ? -31 + db(cl(8 / Math.max(8, s.d))) : win ? -46 : -54);
  // Gió, rung, bánh lăn
  const q = s.ias / 300, near = out ? -9 + db(cl(1 - s.d / 300)) : 0; if (q > .1) { put(win && s.k_bay ? 'k_bay' : 'gio', (win ? -29 : -28.5) + 36 * Math.log10(q) + near); const b = s.air * ((s.gear * .8 * cl(s.ias / 200) ** 2) ** 2 + (s.flap / 40 * .5 * cl(s.ias / 170) ** 2) ** 2 + (s.spl * cl(s.ias / 220) ** 2) ** 2) ** .5; put('rung', (win ? -28 : -30) + db(b) + near); }
  if (out && s.wind > 4) put('gio', -40 + 22 * Math.log10(s.wind / 10)); if (s.gnd && s.gs > .4) put('lan', Math.min(-27, -29 + 21 * Math.log10(s.gs / 65)) + near);
  if (s.gearMv) put('g_chay', (inn ? -31 : win ? -29 : -34) + near); if (s.flapMv) put('f_run', (win ? -28 : inn ? -46 : -36) + near);
  if (s.rain > .02) put('mua', (out ? -38 : -34) + 14 * Math.log10(s.rain) + (out ? 0 : 11 * cl(s.ias / 160)));
  if (s.tug) put('xekeo', (out ? -28 + db(cl(12 / Math.max(12, s.dTug))) : inn ? -47 : -50)); if (s.jet && s.gs < 3) put('ong', out ? -30 + db(cl(12 / Math.max(12, s.dJet))) : -48);
  // Chặn tổng nền trong máy bay để đài và cảnh báo luôn nổi lên. Lúc im lời thì trần cao hơn, có lời thì update() dìm về dưới trần thấp
  if (!out) { const t = add(-120, ...Object.values(o)), over = t - (s.free ? LOUD.free : LOUD.max); if (over > 0) for (const k in o) o[k] -= over; } return o;
}
export class Sound {
  constructor(a) {
    this.a = a; const c = a.c, g = (v, to) => a.g(v, to); this.M = {}; this.B = new Map(); this.N = new Map(); this.n = 0; this.pv = {}; this.duck = 1; this.amb = g(0, a.master); this.xlp = a.f('lowpass', 16000, .4, this.amb); this.alert = g(1, a.master); a.warn.disconnect(); a.warn.connect(this.alert); this.hot = 0;
    this.ready = this.load(c).catch(e => console.warn('Tiếng Hạc 220', e.message));
  }
  // Danh sách trước, tệp tải lần lượt để không khựng hình
  async load(c) {
    const get = async (d, k) => { const r = await fetch(d + 'danh_sach.json').catch(() => null); if (!r?.ok) return; for (const [n, m] of Object.entries(await r.json())) if (!this.M[n]) this.M[n] = { ...m, u: d + n + '.ogg', k }; };
    if (!globalThis.WEB || globalThis.WEB.rieng) await get('/assets/rieng/a321/', 'rieng'); await get('/assets/sfx/', 'che'); const first = n => /^(pb|pr|num|tg|can|nac|bat|ext|n_|w_)/.test(n) ? 0 : /^(c_|a_|x_)/.test(n) ? 1 : 2;
    for (const n of Object.keys(this.M).sort((x, y) => first(x) - first(y))) { if (this.dead) return; const b = await fetch(this.M[n].u).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && c.decodeAudioData(b)).catch(() => null); if (b) this.B.set(n, b); } this.done = true;
  }
  has(k) { return this.B.has(k); }
  stop() { this.dead = true; for (const o of this.N.values()) try { o.s.stop(); } catch { /* đã dừng */ } this.N.clear(); this.a.warn.disconnect(); this.a.warn.connect(this.a.cab); this.a.rad.gain.value = 1.1; this.amb.disconnect(); this.alert.disconnect(); this.a.off.clear(); }
  // Vòng lặp hoặc tiếng dài đang chạy. L: độ to mong muốn; gọi mỗi khung, ngừng gọi thì tự tắt dần
  on(id, L, { rate = 1, to = this.amb, t = .12, from, pan } = {}) {
    const k = id.split(':')[0], b = this.B.get(k), m = this.M[k]; if (!b || L < -72) return null; const c = this.a.c, now = c.currentTime; let o = this.N.get(id);
    if (!o) { if (m.lap === 0 && from === undefined) return null; const s = c.createBufferSource(), g = c.createGain(); g.gain.value = 0; s.buffer = b; s.loop = !!m.lap; s.connect(g); if (pan !== undefined && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(to); } else g.connect(to); const at = from ?? Math.random() * b.duration; s.playbackRate.value = rate; s.start(now, Math.min(at, b.duration - .05)); o = { s, g, v: -1, r: rate, pos: at, last: now }; this.N.set(id, o); s.onended = () => { g.disconnect(); if (this.N.get(id) === o) this.N.delete(id); }; }
    o.pos += (now - o.last) * o.r; o.last = now; const v = 10 ** ((L - m.L) / 20); if (Math.abs(v - o.v) > .01 * Math.max(v, o.v) || o.v < 0) { o.g.gain.setTargetAtTime(v, now, t); o.v = v; } if (Math.abs(rate - o.r) > .002) { o.s.playbackRate.setTargetAtTime(rate, now, .06); o.r = rate; } o.f = this.n; return o;
  }
  sweep() { const now = this.a.c.currentTime; for (const [id, o] of this.N) if (o.f !== this.n) { if (o.v !== 0) { o.g.gain.setTargetAtTime(0, now, id.startsWith('w_') ? .012 : .12); o.v = 0; o.off = now; } else if (now - o.off > 1.2) { try { o.s.stop(); } catch { /* đã dừng */ } this.N.delete(id); } } else o.off = now; this.n++; }
  // Tiếng một lần
  one(k, L, { to = this.amb, rate = 1, at = 0, pan } = {}) { const b = this.B.get(k); if (!b || this.a.c.state !== 'running') return false; const c = this.a.c, s = c.createBufferSource(), g = c.createGain(); g.gain.value = 10 ** ((L - this.M[k].L) / 20); s.buffer = b; s.playbackRate.value = rate; s.connect(g); let p = g; if (pan && c.createStereoPanner) { p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); } p.connect(to); s.start(c.currentTime + at); s.onended = () => { g.disconnect(); p.disconnect(); }; return true; }
  pick(k, n) { let i = Math.random() * n | 0; if (i === this.li) i = (i + 1) % n; this.li = i; return k + i; }
  click(k, ok = true) {
    if (!ok) return false; const r = .95 + Math.random() * .1, to = this.a.cab; if (k === 'lever') { const p = this.a.app.sim.ac.sw, l = p.flapLever, s = p.speedbrake, was = this.lv; this.lv = l + '|' + s; return this.one(was !== undefined && was !== this.lv ? 'nac' : 'can', -24, { to, rate: r }); }
    if (k === 'kn' || k === 'knob' || k === 'ax') return this.one(this.pick('num', 3), -31, { to, rate: r }); if (k === 'pb' || k === 'key') { if (this.has('pb2')) { const i = Math.random() * 3 | 0; this.one('pr' + i, -30, { to, rate: r, at: .10 }); return this.one('pb' + i, -26, { to, rate: r }); } return false; }
    return this.one(this.pick('tg', 3), -26, { to, rate: r });
  }
  // Mỗi giọng đài thu một mức khác nhau: đưa về cùng độ to, tính trên các khúc 50 ms có tiếng nói
  even(b) { const d = b.getChannelData(0), n = b.sampleRate / 20 | 0, E = []; for (let i = 0; i + n < d.length; i += n) { let s = 0; for (let j = i; j < i + n; j += 4) s += d[j] * d[j]; E.push(s * 4 / n); } const m = Math.max(...E, 1e-9), A = E.filter(e => e > m * .02), r = Math.sqrt(A.reduce((p, q) => p + q, 0) / Math.max(1, A.length)); return r > 1e-4 ? cl(.11 / r, .25, 4) : 1; }
  chime(n) { const m = this.a.app.view.mode; return this.one(n === 1 ? 'ding1' : 'ding2', m === 'win' ? -22 : -33, { to: this.a.cab }); }
  buzz() { return this.one('w_buz', -24, { to: this.a.cab }); }
  touch(k) { return this.one('cham', (this.mode === 'ext' ? -26 : -17) + (k - 1) * 9); }
  call(k) { const n = 'c_' + k; if (!this.has(n)) return false; this.one(n, LOUD.voice, { to: this.a.warn }); this.hot = Math.max(this.hot, this.a.c.currentTime + this.M[n].s); return this.M[n].s; }
  // Bản thu nổ máy, nổ APU bám vòng quay thật: lệch giây nào thì chạy nhanh chậm nhẹ để đuổi theo, lệch quá thì nhảy lại
  chase(id, L, x, o) { const k = id.split(':')[0], w = lerp(NO[k], x), c = this.N.get(id), e = c ? w - c.pos : 0; if (c && Math.abs(e) > 4) { c.f = -1; this.N.delete(id); this.N.set(id + '~' + this.n, c); } this.on(id, L, { ...o, rate: cl(1 + e * .25, .8, 1.25), from: w }); }
  update(x) {
    const { a } = this, { app } = a, { sim, ops, P } = app, { ac, f } = sim, { run, inn, win, out, att, dop, front, d, dx, dy, dh } = x, s = ac.surf, e = ac.elec, pv = this.pv, now = a.c.currentTime; this.sweep(); this.mode = out ? 'ext' : win ? 'win' : 'ck'; const slow = app.warpK < 1.6;
    // Lớp tổng hợp cũ nhường chỗ cho tiếng đã có tệp
    const Z = a.off, sw = (k, ...p) => { const h = this.has(k); for (const q of p) h ? Z.add(q) : Z.delete(q); return h; }; a.E.forEach(o => { sw('e_idle', o.roar.gain, o.jet.gain, o.fanG.gain, o.sawG.gain, o.coreG.gain); }); sw('a_run', a.apuG.gain, a.apuWG.gain); sw('n_quat', a.eqG.gain, a.eqTG.gain, a.acG.gain); sw('h_bom', a.hyG.gain); sw('gio', a.windG.gain, a.wind2G.gain); sw('rung', a.bufG.gain); sw('lan', a.rollG.gain); sw('g_chay', a.gearG.gain, a.gearWG.gain); sw('f_run', a.flG.gain); sw('mua', a.rainG.gain, a.rn2G.gain); if (!this.has('e_idle') !== !this.has('x_idle')) a.E.forEach(o => [o.roar, o.jet, o.fanG, o.sawG, o.coreG].forEach(q => Z.delete(q.gain)));
    // Đài nói, lời máy, chuông: nền nhường 6 dB
    const W = ac.warn.aural, cry = !out && run && (W.crc || W.cav || W.stall) || now < this.hot, /* paOn: tiếp viên đang phát thanh */ dk = a.talk || win && a.paOn || cry ? 10 ** (-lui(this.tong ?? -120) / 20) : 1; this.duck += (dk - this.duck) * cl(x.dt / (dk < this.duck ? .08 : .45)); const base = run || app.state === 'menu' ? 1 : app.state === 'walk' ? .8 : .12; a.set(this.amb.gain, base * this.duck, .06); a.set(this.xlp.frequency, out ? cl(17000 * Math.exp(-d / 900), 500, 17000) : 17000, .1); a.set(a.rad.gain, 1.1 * RAD, .1);
    const h = f.hdg * D, flapMv = pv.fl !== undefined && Math.abs(s.flap - pv.fl) + Math.abs((s.slat || 0) - pv.sl) > 1e-5, gd = s.gear.reduce((p, q) => p + q, 0) / 3, dMv = Math.abs(s.gearDoor - (pv.gd ?? s.gearDoor)) > 1e-5, gMv = s.gear.some(g => g > .005 && g < .995), rain = cl((app.wx?.rainMm || 0) / 7) * (app.wx?.clouds?.[0] && app.cam.h > app.wx.clouds[0].top ? 0 : 1), tp = ops.tugS !== 'gone' && ops.tp, B = ops.a?.B?.find(q => q.s.ref === ops.s?.ref), jet = !!B && Math.abs(B.k - (pv.bk ?? B.k)) > 1e-6; pv.bk = B?.k;
    this.air = (this.air ?? +!sim.env.onGround) + ((sim.env.onGround ? 0 : 1) - (this.air ?? +!sim.env.onGround)) * cl(x.dt / 2);
    ac.engines.forEach((g, i) => { const q = pv['e' + i] ||= { on: false, n: g.n2 }; if (!slow || g.n2 > 60.6 || !g.startValve && !g.lit || g.n2 < q.n - .3) q.on = false; else if (g.n2 > 15.5 && g.n2 < 58 && (g.startValve || g.lit)) q.on = true; q.n = Math.max(g.n2, q.n - x.dt * 2); if (g.n2 < 1) q.n = g.n2; }); const an = ac.apu.n; pv.aOn = slow && an > .5 && an < 99 && an > (pv.an ?? an) - 1e-6 && !!(ac.apu.starter || ac.apu.lit); pv.an = an;
    const S = { inn, win, att, front, d, eng: ac.engines.map((g, i) => ({ n1: g.n1, n2: g.n2, rev: cl(g.rev || 0), on: pv['e' + i].on && this.has(out ? 'x_start' : 'e_start'), van: slow ? cl(g.startValve || 0) : 0, lit: !!g.lit, no: slow && this.has('st_quay') && (pv['e' + i].on || g.startValve > .02 || !!g.seq && g.n2 > 1), gan: out ? this.gan(i, x, h) : 0 })), free: true, apu: an, apuOn: pv.aOn && this.has('a_start'), dTail: Math.hypot(dx + Math.sin(h) * 18, dy + Math.cos(h) * 18, dh), bat: e.dcBat || e.dcEss, ac: e.ac.some(Boolean), fan: e.ac.some(Boolean) ? 1 : 0, pack: cl((ac.air.packFlow[0] || 0) + (ac.air.packFlow[1] || 0), 0, 2), yel: !!ac.hyd.yRun, ptu: !!ac.hyd.ptu && slow, brk: !!s.fan, ias: Math.max(0, f.ias), air: this.air, gear: gd, flap: s.flap, spl: s.spoiler || 0, gnd: sim.env.onGround && !f.crashed, gs: f.gs, wind: Math.hypot(...(f.wind || [0, 0]).slice(0, 2)) * 1.94, gearMv: (gMv || dMv) && slow, flapMv: flapMv && slow, rain, tug: !!tp && app.state !== 'menu' && (ops.tugS === 'leave' || !!f.towing), dTug: tp ? Math.hypot(app.cam.x - tp[0], app.cam.y - tp[1]) : 999, jet, dJet: d, k_to: this.has('k_to'), k_bay: this.has('k_bay') };
    const L = this.L = mix(S), qn = S.ias / 300, R = { e_climb: n => cl(n / 84, .55, 1.15), e_to: n => cl(n / 90, .5, 1.12), k_to: n => cl(n / 90, .5, 1.12), dao: n => cl(n / 72, .6, 1.15), x_to: n => cl(n / 90, .45, 1.12), x_roar: n => cl(.55 + n / 200, .5, 1.1) };
    this.tong = add(-120, ...Object.values(L)); for (const id in L) {
      const [k, i] = id.split(':'), g = i !== undefined ? ac.engines[i] : null, pan = g ? (out ? undefined : (i === '1' ? 1 : -1) * (k.startsWith('st_') || k === 'e_start' ? .62 : .28)) : undefined, to = out ? this.xlp : this.amb;
      if (k === 'e_start' || k === 'x_start') this.chase(id, L[id], g.n2, { to: out ? this.side(i, x) : to, pan }); else if (k === 'p_run' && this.has('p_b0')) continue; else if (k === 'st_quay') this.on(id, L[id], { to: out ? this.side(i, x) : to, pan, rate: cl(g.n2 / 50, .12, 1.3) * (out ? dop : 1) }); else if (k === 'st_hoi') this.on(id, L[id], { to: out ? this.side(i, x) : to, pan, rate: .8 + .35 * cl(g.n2 / 50) }); else if (k === 'st_chay') this.on(id, L[id], { to: out ? this.side(i, x) : to, pan }); else if (k === 'a_start') this.chase(id, L[id], S.apu, { to });
      else if (g) this.on(id, L[id], { to: out ? this.side(i, x) : to, pan, rate: (R[k] ? R[k](g.n1) : cl(g.n2 / 60.7, .25, 1.35)) * (out ? dop : 1) * (i === '1' ? 1.006 : 1) });
      else this.on(id, L[id], { to, rate: k === 'a_run' ? cl(S.apu / 100, .3, 1) * (out ? dop : 1) : k === 'gio' || k === 'k_bay' ? .86 + .18 * qn : k === 'lan' ? cl(.62 + S.gs / 160, .62, 1.1) : k === 'xekeo' ? ops.tugS === 'leave' ? 1.35 : 1.15 : 1 });
    }
    // Đóng điện: công tắc tơ kêu khi thanh dẫn vừa có điện hoặc đổi nguồn
    if (run && !out && slow) { const b = e.bat.map(q => q.on), src = e.ext ? 'ext' : e.feed.join(); b.forEach((v, i) => { const w = ac.sw['bat' + (i + 1)]; if (pv['b' + i] !== undefined && pv['b' + i] !== w) this.one('bat' + (i + 1), inn ? -25 : -40, { at: .8 }); pv['b' + i] = w; }); if (pv.src !== undefined && pv.src !== src) this.one(e.ext && !pv.ext ? 'extpwr' : 'bat2', inn ? (e.ext && !pv.ext ? -23 : -31) : -42, { at: .25 }); pv.src = src; pv.ext = e.ext; void b; } else pv.src = undefined;
    // Cánh tà: mô tơ lên vòng, chạy đều, xuống vòng
    if (slow) { const v = L.f_run ?? (win ? -28 : inn ? -46 : -36); if (flapMv && !pv.fm) this.one('f_on', v); if (!flapMv && pv.fm && (pv.fq = (pv.fq || 0) + x.dt) > .12) { this.one('f_off', v); pv.fm = 0; } if (flapMv) { pv.fm = 1; pv.fq = 0; } }
    // Càng: cửa hốc, ba nhát khoá theo từng chân
    if (pv.gr && run) { const v = (inn ? -22 : win ? -20 : -30); s.gear.forEach((g, i) => { const w = pv.gr[i], far = inn && i ? -7 : 0; if (g > .995 && w <= .995 || g < .005 && w >= .005) this.one('g_khoa', v + far, { rate: i ? .92 : 1.08 }); }); if (s.gearDoor > .97 && pv.gd <= .97 || s.gearDoor < .02 && pv.gd >= .02) this.one('g_cua', v - 3); } pv.gr = [...s.gear]; pv.gd = s.gearDoor; pv.fl = s.flap; pv.sl = s.slat || 0;
    // Từng mốc nổ máy: van mở, bén lửa, van đóng; trái hay phải theo đúng máy đang nổ
    if (run && slow) ac.engines.forEach((g, i) => { const q = pv['e' + i], v = g.startValve || 0, o = { pan: out ? undefined : i ? .62 : -.62, to: out ? this.side(i, x) : this.amb }, lv = out ? -18 + db(att) + S.eng[i].gan : win ? -23 : -24; if (q.v !== undefined) { if (v > .05 && q.v <= .05) this.one('st_mo', lv, o); if (g.lit && !q.l && g.n2 < 45 && v > .5) this.one('st_lua', lv + 1, o); if (v < .9 && q.v >= .9 && g.n2 > 45) this.one('st_ngat', lv, o); } q.v = v; q.l = g.lit; });
    // PTU: mỗi lần van mở một tiếng sủa, mở lâu thì mô tơ hú liền; nhịp do áp hai hệ quyết định (systems/hydraulics.js)
    if (S.ptu && this.has('p_b0')) { const h = ac.hyd, v = L.p_run ?? -120, dai = h.ptuV && (h.ptuB === 1 ? h.pt < 3.5 ? 'p_on' : 'p_run' : h.pt > .3 && 'p_run'); if (h.ptuB > (pv.pB || 0) && h.ptuB > 1) this.one(this.pick('p_b', 6), v + 2, { rate: .97 + Math.random() * .06 }); if (dai) this.on(dai, v, { from: dai === 'p_on' ? 0 : undefined, t: .04 }); pv.pB = h.ptuB; } else { if (S.ptu && !pv.ptu) this.one('p_on', L.p_run); pv.pB = 0; } pv.ptu = S.ptu; if (pv.cg && !ac.cargoMove) this.one('h_khoa', out ? -26 : -42); pv.cg = ac.cargoMove; { const k = ac.doors['1L']; if (pv.dr && !k) this.one('cuak', out ? -28 : -25); pv.dr = k; }
    // Khe tấm bê tông: bánh mũi rồi bánh chính
    if (S.gnd && run && f.gs > 1.5 && app.warpK < 3 && this.has('khe')) { this.jt = (this.jt || 0) + f.gs * x.dt; if (this.jt > 7.5) { this.jt = 0; const v = -41 + 5 * Math.log10(cl(f.gs, 2, 70) / 5) - 10 * sm(15, 45, f.gs) + (out ? -8 : 0) + Math.random() * 3; /* càng nhanh nhịp càng dày, từng nhịp phải nhỏ lại kẻo dồn thành tiếng gầm */ this.one('khe', v, { rate: .95 + Math.random() * .1 }); this.one('khe', v - 3, { rate: .82, at: Math.min(.8, 16.9 / f.gs) }); } }
    // Gạt mưa: mỗi lượt đi hoặc về một tiếng, bám đúng cần gạt trên kính
    if (!out) app.glass?.w.forEach((w, i) => { const h = w.s > 0 ? w.s < .5 ? 1 : 2 : 0; if (h && h !== pv['w' + i]) this.one('gat', (inn ? -30 : -60) - (i ? 4 : 0) - (rain ? 0 : -4), { rate: cl(w.v || 1, .8, 1.6) }); pv['w' + i] = h; });
  }
  // Đứng gần máy nào thì máy đó to hơn: chênh dB so với khoảng cách tính tới gốc máy bay
  gan(i, x, h) { const r = i ? 5.75 : -5.75, a = 5.5, ex = x.dx - Math.sin(h) * a - Math.cos(h) * r, ey = x.dy - Math.cos(h) * a + Math.sin(h) * r; return cl(1.6 * db(Math.max(8, x.d) / Math.max(8, Math.hypot(ex, ey, x.dh))), -6, 8); }
  // Mỗi động cơ một phía khi nhìn từ ngoài
  side(i, x) { const p = this['p' + i] ||= (() => { const q = this.a.c.createStereoPanner(); q.connect(this.xlp); return q; })(); this.a.set(p.pan, cl(this.a.E[i].pan.pan.value * .8 + (i === '1' ? .1 : -.1), -1, 1), .1); return p; }
}
export const RAD = 1;
