// Khách lên và xuống Hạc 220. Logic thuần, bước cố định 1/20 giây, cùng hạt thì cùng kết quả.
// Mọi người đi trên một trục một chiều (vài nhánh nhập vào). Ai cũng chỉ chờ người có u lớn hơn mình, nên không có vòng chờ và không kẹt.
import { SEATS, ROWS, BINS, GROUP, ROWX, slotS } from './plan.js';
export const DT = 1 / 20, GAP = .25, BAGL = .55, SWAP = [.58, 1.06];
const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => a - 2 * PI * Math.round(a / 2 / PI);
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const ACC = 1.1, DEC = 1.6;
// Chỗ quay người trong lối đi: khe giữa vai hai hàng ghế, gần s nhất
const gapS = s => { let b = Math.min(s, 35.6), d = 1; for (const q of ROWS) { const g = q.s + .27 + q.pitch / 2, e = Math.abs(g - s); if (e < d && e <= q.pitch / 2 + .01) { d = e; b = g; } } return b; };
export class Crowd {
  // o: { seed, pax, net, mode: 'board' | 'deboard', from: Crowd đã lên xong, bags: tỉ lệ mang vali, cap: sức chứa mỗi hộc }
  constructor(o) {
    this.o = o; this.N = o.net; this.mode = o.mode || 'board'; this.r = rng((o.seed ?? 1) * 7919 + (this.mode === 'board' ? 1 : 2)); this.t = 0; this.acc = 0; this.done = false; this.ev = []; this.player = null;
    this.gate = o.gate ?? true; this.door = o.door ?? true; this.out = 0; this.pile = []; this.ln = []; this.mvs = new Set(); this.wq = [];
    if (this.mode === 'board') this.initBoard(); else this.initDeboard(o.from || Crowd.seated({ ...o, mode: 'board' }));
    this.byId = new Map(this.P.map(p => [p.seat.id, p])); this.rows = ROWS.map(() => []); for (const p of this.P) this.rows[p.seat.ri].push(p);
  }
  emit(k, d) { this.ev.push([k, d]); if (this.ev.length > 200) this.ev.shift(); this.o.on?.(k, d); }
  rnd(a, b) { return a + (b - a) * this.r(); }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = this.r() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; }
  // Kích thước và nhịp riêng từng người
  person(seat, i) {
    const r = this.r, big = r(); return { i, seat, g: GROUP[seat.zone], sh: .40 + .08 * big, dp: .21 + .06 * big, hip: .34 + .06 * r(), hh: .115 + .02 * r(), tall: 1.52 + .30 * r(), v0: 1.05 + .3 * r(), vc: .70 + .22 * r(), look: r() * 1e9 | 0, bag: null, st: 'wait', x: 0, s: 0, h: 0, u: 0, v: 0, lane: null, todo: [], tm: 0, mv: null, mi: 0, dist: 0, act: '', idle: 0 };
  }
  initBoard() {
    const n = Math.min(SEATS.length, this.o.pax ?? 172); this.bins = BINS.map(b => ({ ...b, cap: this.o.cap ?? b.cap, use: Array(this.o.cap ?? b.cap).fill(null) }));
    this.P = this.shuffle([...SEATS]).slice(0, n).map((s, i) => this.person(s, i)); const pb = this.o.bags ?? .75;
    for (const p of this.P) if (this.r() < pb) p.bag = { own: p.i, w: .34 + .02 * this.r(), at: 'hand', x: 0, s: 0, h: 0, z: 0, hue: this.r(), bin: null };
    // Thứ tự gọi theo nhóm, ghế trong có xu hướng lên sớm hơn một chút. Một phần khách ngồi sẵn ở ghế chờ, còn lại vào từ hành lang
    for (const p of this.P) p.ord = p.g * 10 + this.r() - .3 * p.seat.k; const q = [...this.P].sort((a, b) => a.ord - b.ord); this.queue = q; const B = this.shuffle([...this.N.bench]), sit = this.shuffle([...this.P]).slice(0, Math.min(B.length - 6, n * .34 | 0));
    for (const p of sit) { const b = B.pop(); p.bench = b; p.x = b.x; p.s = b.s; p.h = b.h; p.act = 'sit'; if (p.bag) this.setBag(p, b.bx, b.bs, b.h, .115); }
    for (const p of q) if (!p.bench) p.st = 'hall'; this.hall = q.filter(p => !p.bench); this.call = -1; this.callT = 2; this.next = 0;
  }
  setBag(p, x, s, h, l, z = 0) { const b = p.bag; b.x = x; b.s = s; b.h = h; b.l = l; b.z = z; }
  // Trạng thái cuối của lượt lên, dùng cho nút bỏ qua và cho lượt xuống
  static seated(o) { const c = new Crowd({ ...o, mode: 'board' }); c.skip(); return c; }
  skip() {
    if (this.done) return; if (this.mode !== 'board') { for (const p of this.P) { p.st = 'gone'; p.mv = null; } this.out = this.P.length; this.ln.length = 0; return this.finish(); }
    for (const p of this.queue) { if (p.bag && !p.bag.bin && p.bag.at !== 'hold') { const k = this.pickSlot(p) || this.anySlot(); if (k) { p.bag.bin = k; k.b.use[k.j] = p.i; p.bag.at = 'bin'; } else { p.bag.at = 'hold'; } } else if (p.bag?.bin) p.bag.at = 'bin'; this.sitDown(p); }
    this.ln.length = 0; this.crew = null; this.pile = []; this.finish();
  }
  finish() { if (!this.done) { this.done = true; this.emit(this.mode === 'board' ? 'boarded' : 'empty'); } }
  sitDown(p) { p.st = 'seat'; p.mv = null; p.lane = null; p.swap = null; p.x = p.seat.x; p.s = p.seat.s + .27; p.h = PI; p.v = 0; p.act = 'sit'; if (p.bag?.bin) p.bag.at = 'bin'; }
  // Hộc: gần hàng mình nhất trong các chỗ ngang hoặc phía trước hàng
  pickSlot(p, all) { let best = null, bc = 1e9; const s = p.seat.s; for (const b of this.bins) for (let j = 0; j < b.cap; j++) { if (b.use[j] !== null) continue; const q = slotS(b, j); if (!all && q > s + ROWX) continue; const c = Math.abs(s - .2 - q) + (b.side === p.seat.side ? 0 : .5) + (all && q <= s ? 5 : 0); if (c < bc) { bc = c; best = { b, j, s: q }; } } return best; }
  anySlot() { for (const b of this.bins) for (let j = b.cap - 1; j >= 0; j--) if (b.use[j] === null) return { b, j, s: slotS(b, j) }; return null; }

  // ---- Làn ----
  tail(p) { return p.u - (p.tailX ?? 0) - p.dp / 2 - (p.bag && (p.bag.at === 'hand' || p.wantBag) ? BAGL : 0); }
  pathOf(p) { return this.mode === 'board' ? p.lane.p : this.N.back; }
  // Giới hạn mép trước của p vì những người ở trước
  limit(p, k) {
    let L = 1e9; const N = this.N; for (let i = k - 1; i >= 0; i--) {
      const q = this.ln[i]; let l = this.tail(q) - GAP; if (l > L + 1.5) break; const a = p.lane, b = q.lane;
      if (a !== b && a) { if (a.f != null || b.f != null) l = Math.max(l, Math.max(a.m ?? -1, b.m ?? -1) - 2.05); else if (q.u < N.uM + 1.4 && this.tail(q) > N.uS + .75) l = Math.max(l, N.uM - .75); }
      if (l < L) L = l;
    } return L;
  }
  insert(p) { const a = this.ln; let i = a.length; a.push(p); while (i > 0 && a[i - 1].u < p.u) { a[i] = a[i - 1]; i--; } a[i] = p; }
  remove(p) { const i = this.ln.indexOf(p); if (i >= 0) this.ln.splice(i, 1); }
  // Đoạn làn [lo, hi] có trống không, kể cả người đi tới có kịp dừng không
  free(p, lane, lo, hi) { for (const q of this.ln) { if (q === p) continue; if (lane && q.lane !== lane) continue; const f = q.u + q.dp / 2; if (q.u >= p.u ? this.tail(q) < hi + GAP - .01 : f + q.v * q.v / 2 / DEC + GAP - .01 > lo) return false; } return this.clear(lane, lo, hi); }
  clear(lane, lo, hi) { for (const b of this.block) if ((!b.lane || b.lane === lane) && b.hi > lo && b.lo < hi) return false; return true; }
  setPlayer(x, s, r = .22) { this.player = x === null ? null : { x, s, r }; }
  blocks() {
    this.block = []; const q = this.player; if (!q) return; const L = this.mode === 'board' ? [this.N.mainA, this.N.mainB, ...this.N.lanes] : [{ p: this.N.back, u0: 0 }], R = q.r + .32;
    for (const l of L) { const p = l.p; let lo = null, hi = 0; for (let i = 0; i <= p.n; i += 2) if ((p.X[i] - q.x) ** 2 + (p.S[i] - q.s) ** 2 < R * R) { const u = (l.u0 || 0) + p.len * i / p.n; if (lo === null) lo = u; else if (u > hi + .5 && hi) this.block.push({ lane: this.mode === 'board' ? l : null, lo, hi }), lo = u; hi = u; } if (lo !== null) this.block.push({ lane: this.mode === 'board' ? l : null, lo, hi }); }
  }
  // Đặt người lên trục tại u, vali kéo sau
  pose(p) {
    const l = p.lane, P = this.mode === 'board' ? l.p : this.N.back, o = this.mode === 'board' ? l.u0 || 0 : 0, q = P.at(p.u - o, T1); p.x = q.x; p.s = q.s; p.h = q.h;
    if (p.bag?.at === 'hand') { p.tilt = Math.min(1, (p.tilt ?? 1) + DT / .5); const d = p.dp / 2 + .24 + .11 * p.tilt, w = P.at(p.u - o - d, T2); this.setBag(p, w.x, w.s, w.h, .115 + .085 * p.tilt); }
  }
  drive(p, k) {
    const f = p.dp / 2; let L = this.limit(p, k) - f; if (p.stop !== undefined) L = Math.min(L, p.stop); for (const b of this.block) if (b.lane === null || b.lane === p.lane) if (p.u + f <= b.lo + .05) L = Math.min(L, b.lo - f - .02); else if (p.u + f < b.hi) L = p.u; if (p.yield !== undefined) L = Math.min(L, p.yield - f);
    const cab = this.mode === 'board' ? p.u > this.N.uDoor : p.u < this.N.dDoor, d = Math.max(0, L - p.u), vm = cab ? p.vc : p.v0; let v = Math.min(p.v + ACC * DT, vm, Math.sqrt(2 * DEC * d), d / DT); if (v < .004) v = 0; p.v = v; p.u += v * DT; p.dist += v * DT; p.idle = v > 0 ? 0 : p.idle + DT; p.self = p.stop !== undefined && p.stop - p.u < .015 ? (p.self || 0) + DT : d < .02 ? 0 : v > 0 ? 0 : (p.self || 0) + DT; p.act = v > .02 ? 'walk' : 'stand'; this.pose(p);
    return p.stop !== undefined && p.stop - p.u < .015;
  }
  // ---- Cử động ngoài làn: từng đoạn thẳng, đổi hướng dần ----
  move(p) {
    const m = p.mv[p.mi]; if (!m) return true; if (m.wait > 0) { m.wait -= DT; p.act = m.act || 'stand'; if (m.wait > 0) return false; m.on?.(); }
    if (m.if && !m.if()) { p.act = 'stand'; return false; }
    const tx = m.x ?? p.x, ts = m.s ?? p.s, dx = tx - p.x, ds = ts - p.s, d = Math.hypot(dx, ds), q = this.player; let v = Math.min((p.mvv || 0) + 1.2 * DT, m.v ?? .55, Math.sqrt(2 * 1.6 * d), d / DT);
    if (q && d > 1e-6) { const a = Math.hypot(p.x - q.x, p.s - q.s), b = Math.hypot(p.x + dx / d * .1 - q.x, p.s + ds / d * .1 - q.s); if (b < q.r + .34 && b < a) v = 0; }
    p.mvv = v; if (d > 1e-6 && v > 0) { p.x += dx / d * v * DT; p.s += ds / d * v * DT; p.dist += v * DT; } const h = m.h ?? p.h, dh = wrap(h - p.h), w = 4.2 * DT; p.h = Math.abs(dh) <= w ? h : p.h + Math.sign(dh) * w; p.act = v > .02 ? 'side' : 'stand';
    if (d - v * DT < .004 && Math.abs(wrap(h - p.h)) < .01) { p.x = tx; p.s = ts; p.mvv = 0; m.end?.(); if (!p.mv) return true; p.mi++; if (p.mi >= p.mv.length) { p.mv = null; return true; } } return false;
  }
  go(p, mv) { this.mvs.add(p); p.mv = mv; p.mi = 0; p.mvv = 0; p.v = 0; }

  // ---- Lên máy bay ----
  startLane(p, lane, u) { p.lane = lane; p.u = u; p.v = 0; p.st = 'lane'; this.insert(p); this.nextStop(p); }
  nextStop(p) {
    const N = this.N, S = p.seat, a = p.todo.shift(); p.job = a; p.stop = a === 'scan' ? N.uScan : a === 'door' ? N.uDoor : a === 'give' ? N.uGive : a === 'stow' ? N.uC + Math.min(p.slot.s, S.s - .45) : a === 'row' ? N.uC + S.s - .45 : undefined; p.tm = a === 'scan' ? this.rnd(2.2, 4.2) : a === 'give' ? this.rnd(3, 5) : a === 'stow' ? this.rnd(3, 6.5) : 0;
  }
  stepBoard() {
    const N = this.N; this.callT -= DT; if (this.gate && this.callT <= 0 && this.call < 3 && !this.wq.length && !(this.hall[0]?.g <= this.call) && this.queued() <= 24) { this.call++; this.callT = 6; this.wq = this.P.filter(p => p.st === 'wait' && p.g <= this.call); this.emit('call', this.call); }
    // Khách ở ghế chờ đứng dậy khi tới nhóm
    for (let i = 0; i < this.wq.length; i++) {
      const p = this.wq[i];
      p.ready ??= this.rnd(1, 22); if ((p.ready -= DT) > 0) continue; const b = p.bench, l = N.lanes[b.f]; p.u = b.u; const lo = p.u - .75, hi = p.u + .35; if (!this.free(p, l, lo, hi)) continue;
      this.wq.splice(i--, 1); p.lane = l; p.st = 'rise'; p.todo = ['scan', 'door', ...(p.bag ? ['bin'] : []), 'row']; this.insert(p); const q = l.p.at(b.u - l.u0, {}), h = q.h, dx = q.x - b.x, ds = q.s - b.s, d = Math.hypot(dx, ds); this.go(p, [{ wait: 1.2, x: q.x, s: q.s, h, v: .6 }]); if (p.bag) p.bagRun = { x0: b.bx, s0: b.bs, dx, ds, d };
    }
    const f = this.hall[0]; if (f && f.g <= this.call && (this.next -= DT) <= 0) { const l = N.mainA; f.u = f.dp / 2 + (f.bag ? BAGL : 0) + .02; if (this.free(f, null, 0, f.u + .3)) { this.hall.shift(); f.todo = ['scan', 'door', ...(f.bag ? ['bin'] : []), 'row']; f.tilt = 1; this.startLane(f, l, f.u); this.pose(f); this.next = this.rnd(.6, 2.6); } }
    for (let k = 0; k < this.ln.length; k++) {
      const p = this.ln[k]; if (p.st !== 'lane') continue; const at = this.drive(p, k);
      if (p.lane.f != null && p.u > p.lane.m) { p.lane = N.mainA; } if (!p.br && p.u > N.uS - .4 && p.u < N.uM) { p.br = 1; if (p.lane.f == null) { const n = [0, 0]; for (const q of this.ln) if (q.br && q !== p && q.u < N.uScan + .1) n[q.lane === N.mainB ? 1 : 0]++; p.lane = n[1] < n[0] ? N.mainB : N.mainA; } } if (p.lane === N.mainB && p.u > N.uM + .4) p.lane = N.mainA;
      if (at) this.arrive(p);
    }
    // Người nhường chỗ, người vào hàng
    for (const p of this.mvs) {
      if (!p.mv) { this.mvs.delete(p); continue; }
      if (p.st === 'rise') { const end = this.move(p); if (p.bag) { const b = p.bagRun, f = b.d ? clamp(1 - this.left(p) / b.d, 0, 1) : 1; this.setBag(p, b.x0 + b.dx * f, b.s0 + b.ds * f, p.h, .115); } if (end) { p.st = 'lane'; p.tilt = 0; this.nextStop(p); } }
      else { this.move(p); if (p.st === 'enter' && p.inAisle && Math.abs(p.x) > .495) { p.inAisle = 0; this.remove(p); } }
    }
    this.sort(); if (!this.sat && !this.ln.length && !this.hall.length && this.P.every(p => p.st === 'seat')) { this.sat = true; this.emit('seated'); this.crewWork(); } if (this.sat && !this.done) { if (this.crew) this.stepCrew(); else this.finish(); }
  }
  queued() { let n = 0; for (const p of this.ln) if (p.u < this.N.uDoor) n++; return n; } // còn đứng trong phòng chờ và ống
  left(p) { const m = p.mv?.[p.mi]; return m ? Math.hypot(m.x - p.x, m.s - p.s) : 0; }
  sort() { const a = this.ln; for (let i = 1; i < a.length; i++) { const p = a[i]; let j = i - 1; while (j >= 0 && (a[j].u < p.u || a[j].u === p.u && a[j].i > p.i)) { a[j + 1] = a[j]; j--; } a[j + 1] = p; } }
  arrive(p) {
    if (p.job === 'door') { if (!this.door) return; if (p.todo[0] === 'bin') { p.todo.shift(); p.slot = this.pickSlot(p); if (p.slot) { p.slot.b.use[p.slot.j] = p.i; p.bag.bin = p.slot; p.todo.unshift('stow'); } else p.todo.unshift('give'); } this.emit('greet', p); return this.nextStop(p); }
    if (p.job === 'scan') { if (!this.gate) return; p.act = 'scan'; if ((p.tm -= DT) > 0) return; this.emit('scan', p); return this.nextStop(p); }
    if (p.job === 'give') { p.act = 'give'; p.bag.z = 1; if ((p.tm -= DT) > 0) return; p.bag.at = 'pile'; p.bag.z = 0; p.bag.pile = this.pile.length; this.pile.push(p.bag); this.emit('tag', p); return this.nextStop(p); }
    if (p.job === 'stow') { p.act = 'stow'; p.bag.z = 1; if ((p.tm -= DT) > 0) return; p.bag.at = 'bin'; p.bag.z = 0; this.emit('bin', p.slot.b.id); return this.nextStop(p); }
    if (p.job === 'row') this.enter(p);
  }
  enter(p) {
    const S = p.seat, sa = S.s + ROWX, N = this.N, inn = this.rows[S.ri].filter(q => q !== p && q.seat.side === S.side && q.seat.k < S.k && q.st !== 'wait' && q.st !== 'hall' && q.st !== 'lane' && q.st !== 'rise').sort((a, b) => a.seat.k - b.seat.k);
    const goIn = () => { p.st = 'enter'; p.inAisle = 1; p.stop = undefined; const sd = Math.sign(S.x); this.go(p, [{ x: 0, s: sa, v: p.vc }, { x: S.x, s: sa, h: PI, v: .5 }, { wait: .5, x: S.x, s: S.s + .27, h: PI, v: .4, end: () => { this.sitDown(p); this.emit('sit', S.id); } }]); };
    const reg = hi => { for (const q of this.ln) if (q !== p && q.u > p.u && this.tail(q) < hi) return false; return this.clear(p.lane, p.u, hi); };
    if (!p.ask) { if (inn.some(q => q.st !== 'seat') || !reg(N.uC + sa + (inn.length ? SWAP[inn.length > 1 ? 1 : 0] + .4 : .3))) { p.self = 0; return; } // chờ người phía trước, không phải kẹt
      p.ask = inn; if (!inn.length) return goIn();
      const n = inn.length; inn.forEach((q, i) => { const off = SWAP[n - 1 - i]; q.st = 'swap'; q.lane = N.mainA; q.tailX = off + .42; q.outAt = 0; q.swapFor = p; q.back = 0; this.emit('swap', q);
        this.go(q, [{ wait: .7 + this.rnd(0, .8), x: q.seat.x, s: sa, h: PI, v: .4 }, { if: () => i === 0 || inn[0].outAt, x: 0, s: sa, h: 0, v: .5, end: () => { q.u = N.uC + sa; } }, { x: 0, s: sa + off, h: 0, v: .5, end: () => { q.outAt = 1; } }]); q.u = N.uC + sa + off; this.insert(q); }); return; }
    if (inn.length && !inn.every(q => q.outAt)) return; const all = p.ask; goIn(); p.mv.at(-1).end = () => { this.sitDown(p); this.emit('sit', S.id); };
    const L = [...all].reverse(); L.forEach((q, i) => { const pre = i ? L[i - 1] : p; this.go(q, [{ if: () => pre.st === 'seat', x: 0, s: sa, h: 0, v: .5 }, { x: q.seat.x, s: sa, h: PI, v: .5 }, { wait: .3, x: q.seat.x, s: q.seat.s + .27, h: PI, v: .4, end: () => { q.tailX = 0; this.remove(q); this.sitDown(q); } }]); });
  }
  // Tiếp viên cất vali gửi ở cửa vào chỗ trống phía sau khi lối đi đã thông; hết chỗ thì gửi hầm
  crewWork() { const jobs = []; for (const b of this.pile) { const p = this.P[b.own], k = this.pickSlot(p, true) || this.anySlot(); if (k) { k.b.use[k.j] = p.i; b.bin = k; jobs.push(b); } else { b.at = 'hold'; } } this.pile = []; if (!jobs.length) return; this.crew = { x: .95, s: 5.07, h: -PI / 2, jobs, act: 'stand', v: 0, dist: 0, sh: .44, dp: .24, hip: .38, hh: .125 }; }
  stepCrew() {
    const c = this.crew; this.mvs.clear(); if (!c.mv) { if (!c.jobs.length) { this.crew = null; return; } const b = c.jobs.shift(), s = b.bin.s; c.bag = b; b.at = 'crew'; b.z = 1; this.go(c, [{ wait: 2, x: .3, s: 5.07, h: -PI / 2, v: .8 }, { x: 0, s: 5.4, h: 0, v: .8 }, { x: 0, s, h: 0, v: 1.05 }, { wait: this.rnd(5, 8), act: 'stow', on: () => { b.at = 'bin'; b.z = 0; c.bag = null; this.emit('bin', b.bin.b.id); }, x: 0, s: s, h: 0 }, { x: 0, s, h: PI, v: 1 }, { x: 0, s: 5.4, h: PI, v: 1.15 }, { x: .95, s: 5.07, h: PI / 2, v: .8 }]); }
    this.move(c); if (c.bag) { c.bag.x = c.x; c.bag.s = c.s; }
  }

  // ---- Xuống máy bay ----
  initDeboard(c) {
    this.bins = c.bins; this.P = c.P; this.crew = null; this.pile = []; const seat = this.P; for (const p of seat) {
      this.sitDown(p); p.lane = null; p.wantBag = false; p.ready = this.rnd(1, 14); p.dist = 0; p.todo = []; p.ask = null; p.br = 0; p.stop = undefined; p.tailX = 0; const b = p.bag; p.late = false;
      if (b?.at === 'hold') { b.pile = this.pile.length; b.at = 'pile'; this.pile.push(b); p.get = 'pile'; } else if (b) { p.get = 'bin'; p.late = b.bin.s > p.seat.s + ROWX + .001; } else p.get = null;
    } this.lateQ = this.P.filter(p => p.late).sort((a, b) => a.seat.s - b.seat.s || a.seat.k - b.seat.k); this.nIn = this.P.length;
  }
  stepDeboard() {
    const N = this.N; if (!this.door) return; if (!this.opened) { this.opened = true; this.emit('stand'); }
    // Từng hàng một: hàng trước ra trước, trong hàng người sát lối đi ra trước
    const uo = q => N.dC - (q.s + ROWX), open = []; let rowsLeft = 0;
    this.rows.forEach((R, ri) => {
      if (R.out) return; let k = 0; for (const p of R) if ((p.st === 'seat' || p.st === 'edge') && !p.late) k++; if (!k) { R.out = !R.some(p => p.late); return; } const w = R.filter(p => (p.st === 'seat' || p.st === 'edge') && !p.late); rowsLeft += w.length; const q = ROWS[ri], u = uo(q); let any = false;
      for (const p of w) { if (p.st === 'edge') continue; if ((p.ready -= DT) > 0) continue; any = true; if (R.some(o => o !== p && o.seat.side === p.seat.side && o.seat.k < p.seat.k && !o.late && (o.st === 'seat' || o.st === 'edge' || o.st === 'leave' && Math.abs(o.x) > .02))) continue; if (R.some(o => o !== p && o.late && o.seat.side === p.seat.side && o.seat.k < p.seat.k)) { this.unlate(p, R); continue; }
        p.st = 'edge'; p.edge = 0; const ex = p.seat.side * (q.o - q.w + q.w / q.L.length / 2); this.go(p, [{ wait: .9 + this.rnd(0, .6), x: p.seat.x, s: p.seat.s + ROWX, h: PI, v: .5 }, { x: ex, s: p.seat.s + ROWX, h: PI, v: .55 }]); }
      for (const p of R) if (p.st === 'edge') { any = true; if (p.mv) continue; const b = p.bag; if (p.get === 'bin' && !p.edge) { if (b.bin.b.side === p.seat.side && Math.abs(b.bin.s - p.s) < .75) { p.tm = this.rnd(2.5, 5); p.edge = 1; } else p.edge = 2; } if (p.edge === 1) { p.act = 'stow'; b.at = 'lift'; b.z = 1; b.x = p.x; b.s = p.s; b.h = p.h; if ((p.tm -= DT) > 0) continue; this.took(p); p.edge = 3; }
        p.wantBag = !!p.get; p.u = u; if (!this.free(p, null, this.tail(p), u + p.dp / 2)) continue; p.st = 'leave'; p.lane = null; this.insert(p); this.go(p, [{ x: 0, s: p.s, h: PI, v: .6 }]); }
      if (any) open.push(u);
    }); for (const p of this.mvs) if (!p.mv) this.mvs.delete(p); else if (p.st === 'edge') this.move(p);
    for (let k = 0; k < this.ln.length; k++) {
      const p = this.ln[k]; if (p.st !== 'lane') continue; p.yield = undefined; const f = p.u + p.dp / 2; for (const u of open) { const y = u - .80 - GAP - .04; if (f <= y && (p.yield === undefined || y < p.yield)) p.yield = y; }
      const at = this.drive(p, k); if (p.u >= N.back.len - .05) { p.st = 'gone'; this.remove(p); k--; this.out++; this.emit('gone', p); continue; }
      if (at) { if (p.job === 'bin') { p.act = 'stow'; p.bag.x = p.x; p.bag.s = p.s; p.bag.z = 1; p.bag.at = 'lift'; if ((p.tm -= DT) > 0) continue; this.took(p); this.land(p); } else if (p.job === 'pile') { p.act = 'give'; if ((p.tm -= DT) > 0) continue; p.bag.got = p.i; this.land(p); } p.job = null; p.stop = undefined; }
    }
    for (const p of this.mvs) if (p.mv && p.st !== 'edge') { if (p.bag?.at === 'lift') { p.bag.x = p.x; p.bag.s = p.s; } if (this.move(p)) { p.st = 'lane'; p.u = N.dC - p.s; this.need(p); } else if (p.st === 'fetch') p.u = N.dC - p.s; }
    this.sort();
    // Người có vali ở phía sau hàng mình: chờ lối đi trống hẳn rồi quay lại lấy, từng người một
    if (!rowsLeft && this.lateQ.length && !this.ln.some(p => p.u < N.dDoor)) { const p = this.lateQ.shift(); if (p.st === 'seat') { p.st = 'fetch'; p.late = false; p.wantBag = !!p.get; const sa = p.seat.s + ROWX, s = p.get === 'bin' && p.bag.bin.s > sa + .001 ? Math.max(gapS(p.seat.s), gapS(p.bag.bin.s)) : sa; p.u = N.dC - sa; this.insert(p); this.go(p, [{ wait: 1, x: p.seat.x, s: sa, h: PI, v: .4 }, ...(s > sa ? [{ x: 0, s: sa, h: 0, v: .5 }, { x: 0, s, h: 0, v: .8 }] : []), { x: 0, s, h: PI, v: .5 }]); } }
    if (this.out === this.P.length) this.finish();
  }
  // Ghế trong muốn ra mà người ngoài còn chờ vali phía sau: cả hàng ấy cùng chờ
  unlate(p, R) { if (!p.late) { p.late = true; this.lateQ.push(p); this.lateQ.sort((a, b) => a.seat.s - b.seat.s || a.seat.k - b.seat.k); } }
  took(p) { const b = p.bag; b.bin.b.use[b.bin.j] = null; b.got = p.i; this.emit('bin', b.bin.b.id); }
  land(p) { p.bag.at = 'hand'; p.bag.z = 0; p.wantBag = false; p.tilt = 0; this.pose(p); }
  need(p) { if (p.edge === 3) { p.job = null; p.stop = undefined; this.land(p); } else if (p.get === 'bin') { p.job = 'bin'; p.stop = Math.max(p.u, this.N.dC - Math.min(p.bag.bin.s, p.seat.s - .45)); p.tm = this.rnd(3, 6); if (p.bag.bin.s > p.seat.s + ROWX + .001) p.stop = p.u; } else if (p.get === 'pile') { p.job = 'pile'; p.stop = this.N.dGive; p.tm = this.rnd(2, 4); } }

  step() { this.t += DT; this.blocks(); if (this.done) return; if (this.mode === 'board') this.stepBoard(); else this.stepDeboard(); }
  update(dt) { this.acc += dt; let n = 0; while (this.acc >= DT && n++ < 40) { this.acc -= DT; this.step(); } if (n > 40) this.acc = 0; }
  count() { let seat = 0, aisle = 0, wait = 0; for (const p of this.P) p.st === 'seat' ? seat++ : p.st === 'wait' || p.st === 'hall' ? wait++ : aisle++; return { seat, aisle, wait, gone: this.out }; }
}
const T1 = {}, T2 = {};
