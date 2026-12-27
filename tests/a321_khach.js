// Trọng tài cho mô phỏng khách: mỗi bước dựng lại hình chữ nhật xoay của người và vali rồi xét chồng lấn, tốc độ, đứng kẹt.
// Hai tầng: thấp là hông, chân, vali (dưới tay ghế); cao là vai. Chưa xét tay chân và vali đang nhấc, phần đó kiểm bằng hình ở bước nhân vật.
import { Crowd, DT } from '../src/aircraft/a321/cabin/crowd.js'; import { SEATBOX, SOLID, ROWS, NET } from '../src/aircraft/a321/cabin/plan.js';
export const NETS = { VVTS: NET('VVTS'), VVDL: NET('VVDL') };
const box = (x, s, h, w, l, o) => ({ x, s, w: w / 2, l: l / 2, ax: Math.cos(h), as: -Math.sin(h), bx: Math.sin(h), bs: Math.cos(h), r: Math.hypot(w, l) / 2, ...o }); // a là trục ngang, b là trục dọc
export const EPS = .004;
export function pen(a, b) { // độ chồng (mét), 0 là không chạm
  const dx = b.x - a.x, ds = b.s - a.s; if (dx * dx + ds * ds > (a.r + b.r) ** 2) return 0; let m = 1e9;
  for (const [ux, us] of [[a.ax, a.as], [a.bx, a.bs], [b.ax, b.as], [b.bx, b.bs]]) { const g = Math.abs(dx * ux + ds * us) - (a.w * Math.abs(a.ax * ux + a.as * us) + a.l * Math.abs(a.bx * ux + a.bs * us) + b.w * Math.abs(b.ax * ux + b.as * us) + b.l * Math.abs(b.bx * ux + b.bs * us)); if (g >= 0) return 0; m = Math.min(m, -g); }
  return m;
}
const rect = q => box((q.x0 + q.x1) / 2, (q.s0 + q.s1) / 2, 0, q.x1 - q.x0, q.s1 - q.s0, q), SO = SOLID.map(rect), SOK = Array.from({ length: 41 }, (_, i) => SO.filter(w => w.s0 < i + 1 && w.s1 > i - 1)), SB = SEATBOX.map(rect), SBK = Array.from({ length: 40 }, (_, i) => SB.filter(w => Math.abs(w.s - i) < 1.4));
export function shapes(p) { const o = { p }, sit = p.act === 'sit', low = sit ? box(p.x + Math.sin(p.h) * .10, p.s + Math.cos(p.h) * .10, p.h, p.hip, .50, { ...o, lo: 1 }) : box(p.x, p.s, p.h, p.hip, p.hh * 2, { ...o, lo: 1 }), a = [low, box(p.x, p.s, p.h, p.sh, p.dp, { ...o, lo: 0 })]; if (p.bag && p.bag.at === 'hand' && !p.bag.z) a.push(box(p.bag.x, p.bag.s, p.bag.h, p.bag.w, p.bag.l * 2, { ...o, lo: 1, bag: 1 })); return a; }
export function referee(c, o = {}) {
  const bad = [], seen = new Set(), last = new Map(), say = (k, p, q, v) => { const id = k + p?.i + '/' + (q?.i ?? q); if (!seen.has(id)) { seen.add(id); bad.push({ k, t: +c.t.toFixed(2), p: p && `${p.i}:${p.seat?.id}:${p.st}:${p.job || ''}`, q: q?.seat ? `${q.i}:${q.seat.id}:${q.st}` : q, v: +v.toFixed(3), x: +p?.x.toFixed(2), s: +p?.s.toFixed(2) }); } };
  let idleMax = 0; const cells = Array.from({ length: 128 * 256 }, () => []), key = b => (Math.floor(b.x) + 64 & 127) * 256 + (Math.floor(b.s) + 128 & 255), put = L => { for (const b of L) cells[b.key = key(b)].push(b); }, del = L => { for (const b of L) { const a = cells[b.key], i = a.indexOf(b); a[i] = a.at(-1); a.pop(); } };
  return {
    bad, get idle() { return idleMax; }, look() {
      const P = c.crew ? [...c.P, c.crew] : c.P, mv = [], pl = c.player && { ...box(c.player.x, c.player.s, 0, c.player.r * 1.7, c.player.r * 1.7), i: 'người chơi' };
      // Chỉ dựng lại và xét ai vừa đổi chỗ; hai người cùng đứng yên thì đã xét ở bước trước
      for (const p of P) {
        if (p.st === 'hall') continue; let l = last.get(p); if (l?.rest && p.st === 'seat') continue; if (p.st === 'gone') { if (l) { del(l.S); last.delete(p); } continue; } if (p.st === 'lane' && p.job) idleMax = Math.max(idleMax, p.self || 0); const b = p.bag, hand = b?.at === 'hand' && !b.z; const sig = p.x + p.s * 7.13 + p.h * 3.7 + (hand ? b.x * 1.9 + b.s * 2.3 + b.h + b.l : 0) + (p.act === 'sit' ? 99 : 0); if (l && l.sig === sig) continue;
        if (l) { const d = Math.hypot(p.x - l.x, p.s - l.s), m = Math.max(p.v0 || 1.2, 1.2) * DT + .006; if (d > m) say('nhảy', p, 0, d); del(l.S); } l = { x: p.x, s: p.s, sig, S: shapes(p), rest: p.st === 'seat' }; last.set(p, l); put(l.S); mv.push(p);
      }
      for (const p of mv) {
        const S = last.get(p).S; if (p.s > 3 && Math.abs(p.x) < 2.6) for (const b of S) { for (const w of SOK[Math.round(b.s)] || []) { const v = pen(b, w); if (v > EPS) say('vách', p, w.id, v); } if (b.lo) for (const w of SBK[Math.round(b.s)] || []) { if ( (p.st !== 'lane' && p.seat && w.r === p.seat.r)) continue; const v = pen(b, w); if (v > EPS) say(b.bag ? 'vali-ghế' : 'ghế', p, 'hàng ' + w.r, v); } }
        for (const b of S) { if (pl && p.st !== 'seat') { const v = pen(b, pl); if (v > EPS) say('người chơi', p, 'pl', v); } for (let i = Math.floor(b.x - .72), i1 = Math.floor(b.x + .72); i <= i1; i++) for (let j = Math.floor(b.s - .72), j1 = Math.floor(b.s + .72); j <= j1; j++) { const a = cells[(i + 64 & 127) * 256 + (j + 128 & 255)]; for (let n = 0; n < a.length; n++) { const q = a[n]; if (q.lo !== b.lo || q.p === p || (q.x - b.x) ** 2 + (q.s - b.s) ** 2 > .7) continue; const v = pen(b, q); if (v > EPS) say(b.bag || q.bag ? 'vali-người' : 'người', p, q.p, v); } } }
      }
    }
  };
}
// Chạy trọn một lượt, xét mỗi bước. max: giờ chót, giây
export function run(o, max = 3000, each) { const c = new Crowd(o), R = referee(c); let hold = 0; while (!c.done && c.t < max) { each?.(c); c.step(); R.look(); if (R.bad.length > 40) break; } return { c, bad: R.bad, idle: R.idle, t: c.t, done: c.done }; }
