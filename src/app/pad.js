// Tay cầm và cần lái. Chỉ thiết bị trình duyệt nhận là "standard" mới có hai cần kiểu tay cầm; mọi thiết bị khác là cần lái,
// ở đó trục 2, 3 thường là cần ga nên không được dùng để quay đầu. Phần đọc là hàm thuần để kiểm thử được.
import { S, save } from './settings.js';
export const AXES = [['pitch', 'Chúi, ngóc', 'Kéo cần hết về phía mình'], ['roll', 'Nghiêng', 'Nghiêng cần hết sang phải'], ['yaw', 'Bánh lái', 'Xoay cần hoặc đạp hết sang phải'], ['thr', 'Cần ga', 'Đẩy cần ga hết lên phía trước'], ['lookX', 'Quay đầu ngang', 'Đẩy cần nhìn sang phải'], ['lookY', 'Quay đầu dọc', 'Kéo cần nhìn xuống dưới']];
export const BTNS = [['brake', 'Phanh chân, giữ'], ['rev', 'Đảo chiều lực đẩy, giữ'], ['apDisc', 'Ngắt autopilot'], ['toga', 'TO/GA'], ['gear', 'Càng'], ['flapUp', 'Flap thu một nấc'], ['flapDn', 'Flap thả một nấc'], ['park', 'Phanh tay'], ['view', 'Đổi góc nhìn'], ['radio', 'Vô tuyến'], ['check', 'Checklist'], ['pause', 'Tạm dừng']];
const PAD = { ax: { roll: [0, 1], pitch: [1, 1], lookX: [2, 1], lookY: [3, 1] }, pair: { yaw: [4, 5], thr: [6, 7] }, bt: { brake: 0, toga: 1, apDisc: 2, gear: 3, park: 8, pause: 9, view: 11, flapUp: 12, flapDn: 13, radio: 14, check: 15 } };
// Chrome và Edge trên Windows xếp trục theo mã HID: X Y Z Rx Ry Rz Slider Dial Wheel Hat. Z hoặc Slider là cần ga, Rz là xoay cần
const STICK = { ax: { roll: [0, 1], pitch: [1, 1], yaw: [5, 1] }, thrAny: [6, 2], hat: 9, bt: { brake: 0, apDisc: 1 } };
export const isPad = p => p.mapping === 'standard', guess = p => isPad(p) ? PAD : STICK;
export const profile = p => { const g = guess(p), c = S.joy?.[p.id]; return c ? { ...g, ...c, thrAny: c.ax?.thr !== undefined ? null : g.thrAny } : g; };
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), DZ = .1;
// Vùng chết ở giữa, và coi là hết hành trình từ 0,93 vì nhiều cần không bao giờ báo tới 1
export const curve = v => { const a = Math.abs(v || 0); return a < DZ ? 0 : Math.sign(v) * Math.min(1, (a - DZ) / (.93 - DZ)) ** 1.6; };
// Độ nhạy dưới 100% chỉ làm dịu quanh giữa, đẩy hết cần vẫn phải ra hết cánh lái
export const gain = (v, k) => k >= 1 ? cl(v * k, -1, 1) : v * k + v ** 3 * (1 - k);
export const hatDir = v => { const i = (v + 1) * 3.5, n = Math.round(i); if (!(v >= -1.05 && v <= 1.05) || Math.abs(i - n) > .12) return [0, 0]; const a = n * Math.PI / 4; return [Math.round(Math.sin(a)), Math.round(-Math.cos(a))]; };
// Trục chưa động tới thì chưa có tiếng nói: cần ga nằm sẵn ở đâu cũng không kéo ga trong buồng lái theo, cần nhìn kẹt không làm xoay hình
const awake = (st, i, v, d = .25) => { const m = st.w ||= {}, r = m[i] ||= { v0: v, on: false }; if (!r.on && Math.abs(v - r.v0) > d) r.on = true; return r.on; };
export function read(p, prof, st) {
  const A = i => p.axes[i] ?? 0, B = i => p.buttons[i]?.value || 0, ax = k => { const m = prof.ax?.[k]; return m ? A(m[0]) * m[1] : 0; }, pr = k => { const m = prof.pair?.[k]; return m && !prof.ax?.[k] ? B(m[1]) - B(m[0]) : 0; }, o = { id: p.id };
  o.p = curve(ax('pitch')); o.r = curve(ax('roll')); o.y = curve(ax('yaw')) || pr('yaw'); o.t = pr('thr'); o.lx = o.ly = 0;
  for (const [k, n] of [['lookX', 'lx'], ['lookY', 'ly']]) { const m = prof.ax?.[k]; if (!m) continue; const v = A(m[0]), c = (st.c ||= {}); if (Math.abs(v) < DZ) c[k] = true; if (c[k]) o[n] = curve(v * m[1]); }
  if (prof.hat != null && p.axes.length > prof.hat) { const [x, y] = hatDir(A(prof.hat)); o.lx ||= x * .5; o.ly ||= y * .5; }
  let th = prof.ax?.thr; if (!th && prof.thrAny) { st.th ??= prof.thrAny.find(i => i < p.axes.length && awake(st, i, A(i))) ?? null; if (st.th != null) th = [st.th, -1]; }
  if (th && awake(st, 'g' + th[0], A(th[0]), .04)) { const v = cl((A(th[0]) * th[1] + .96) / 1.92, 0, 1); if (st.tv === undefined || Math.abs(v - st.tv) > .006) { st.tv = v; o.thr = v; } }
  o.hit = new Set(); const b0 = st.b ||= {}; for (const k in prof.bt) { const v = B(prof.bt[k]) > .5; if (v && !b0[k]) o.hit.add(k); b0[k] = v; } o.b = !!b0.brake; o.rev = !!b0.rev; return o;
}
const ST = {}; export const pads = () => [...(navigator.getGamepads?.() || [])].filter(p => p?.connected && p.axes.length > 1);
// Gộp mọi thiết bị đang cắm: cần lái, cụm cần ga và bàn đạp rời đều dùng được cùng lúc
export function readAll() {
  const o = { p: 0, r: 0, y: 0, t: 0, lx: 0, ly: 0, b: false, rev: false, hit: new Set() }, L = pads(); if (!L.length) return null;
  for (const p of L) { const q = read(p, profile(p), ST[p.index + p.id] ||= {}); for (const k of ['p', 'r', 'y', 't', 'lx', 'ly']) if (Math.abs(q[k]) > Math.abs(o[k])) o[k] = q[k]; if (q.thr !== undefined) o.thr = q.thr; o.b ||= q.b; o.rev ||= q.rev; q.hit.forEach(h => o.hit.add(h)); } return o;
}
export const bindAx = (p, k, m) => { const c = S.joy[p.id] ||= {}, g = profile(p); c.ax = { ...g.ax, [k]: m }; save(); }, bindBt = (p, k, i) => { const c = S.joy[p.id] ||= {}, b = { ...profile(p).bt }; for (const q in b) if (b[q] === i) delete b[q]; if (i == null) delete b[k]; else b[k] = i; c.bt = b; save(); }, resetPad = p => { delete S.joy[p.id]; save(); };
// So với lúc bắt đầu gán: trục nào lệch nhiều nhất, nút nào vừa bấm
export const snap = p => ({ a: [...p.axes], b: p.buttons.map(b => b.pressed) });
export const movedAx = (p, s) => { let k = null, m = .5; p.axes.forEach((v, i) => { const d = v - s.a[i]; if (Math.abs(v) <= 1.05 && Math.abs(s.a[i]) <= 1.05 && Math.abs(d) > m) { m = Math.abs(d); k = [i, Math.sign(d)]; } }); return k; };
export const pressedBt = (p, s) => { const i = p.buttons.findIndex((b, n) => b.pressed && !s.b[n]); return i < 0 ? null : i; };
