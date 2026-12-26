// Tay lái của Hạc 220: phím, chuột, cần lái biến thành sidestick, cần ga có nấc, núm kéo và nhấn.
import { CONTROLS } from './systems/controls.js'; import { S } from '../../app/settings.js'; import { gain } from '../../app/pad.js';
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), to = (a, b, d) => a < b ? Math.min(b, a + d) : Math.max(b, a - d), T2 = ['thr1', 'thr2'], DET = [0, 25, 35, 45], REV = ['rev1', 'rev2'];
// Cần ga hít vào nấc khi ở gần
export const snap = v => { const d = DET.find(q => Math.abs(q - v) < 1.7); return d ?? v; };
// Đi một đoạn từ a: chạm nấc thì dừng lại ở nấc, trả [vị trí mới, có dừng không]
export const ride = (a, d) => { const b = cl(a + d, 0, 45), n = DET.find(q => d > 0 ? q > a + .01 && q <= b : q < a - .01 && q >= b); return n === undefined ? [b, false] : [n, true]; };
const setT = (ac, v, k = T2) => k.map(i => ac.set(i, v));
export const hands = {
  // Trả true nếu đã xử lý. d: 1 chuột trái hoặc lăn lên, -1 chuột phải hoặc lăn xuống
  click(I, id, d = 1, e, h) {
    const { deck, sim, audio, ui } = I.app, c = CONTROLS[id], cdu = /^cdu2?:/.test(id); if (cdu) { if (e?.type === 'wheel') return true; const ok = deck.act(id, 1); audio?.click('pb', ok !== false); return true; } if (!c) return false; const wheel = e?.type === 'wheel', big = e?.shiftKey ? 10 : 1, say = (k, ok) => { audio?.click(k, ok !== false); return true; };
    if (c.sim === false) { if (!wheel) { deck.act(id, d); ui?.note(`${c.ten}: chưa mô phỏng.`); say('pb', false); } return true; }
    if (deck.guarded(id)) { const u = deck.lid(id); if (!u) { if (!wheel) { deck.open[id] = 1; say('tg'); } return true; } if (d < 0 && c.type !== 'sel') { deck.open[id] = 0; return say('tg'); } }
    if (c.type === 'kn') { const how = wheel || !e ? 'turn' : d > 0 ? 'push' : 'pull', rmp = /^rmp/.test(id); const ok = rmp ? deck.act(id, d * (h?.item?.ring || big > 1 ? 10 : 1)) : deck.act(id, d * (how === 'turn' ? big : 1), how); if (ok === false && how !== 'turn' && sim.afs.why) ui?.note(sim.afs.why); return say('kn', ok); }
    if (c.type === 'mo') { if (wheel) return true; const why = sim.afs.why; sim.afs.why = ''; const ok = deck.act(id, 1); if (ok === false && sim.afs.why) ui?.note(sim.afs.why); sim.afs.why ||= why; if (e?.type === 'pointerdown') deck.hold(id); return say('pb', ok); }
    if (/^rev/.test(id)) { const up = sim.ac.sw[id] === 'UP'; let ok = true; for (const k of e?.altKey ? [id] : REV) ok = deck.set(k, up ? 'DOWN' : 'UP') && ok; if (!ok) ui?.note(this.nudge(id)); return say('lever', ok); }
    if (id === 'parkBrk' && !wheel) { this.park(I.app); return true; } if (id === 'gearLever') { this.gear(I.app); return true; } return false;
  },
  release(I) { I.app.deck.release(); },
  // Giữ chuột có lặp không: núm FCU và baro thì mỗi lần bấm là một lệnh
  repeats: id => CONTROLS[id]?.type === 'ax' || /^rmp/.test(id),
  spring: id => !!CONTROLS[id]?.spring, isButton: id => CONTROLS[id]?.type === 'mo',
  nudge: id => /^rev/.test(id) ? 'Kéo cần ga về nấc idle rồi mới nhấc được cần đảo chiều.' : id === 'gearLever' ? 'Cần càng bị khoá khi bánh còn chạm đất.' : /^win/.test(id) ? 'Khoang đang có áp, không mở được cửa sổ.' : id === 'speedbrake' ? 'Phanh gió bị khoá từ nấc cánh tà 3.' : 'Đã hết nấc bên này. Nhấn chuột phải để gạt về chiều kia.',
  tiller: 'tiller',
  drag(I, id, dx, dy, e) {
    const { app } = I, { ac } = app.sim, up = -dy; if (/^thr/.test(id)) { const L = e.altKey ? [id] : T2, rv = L.every(k => ac.sw['rev' + k[3]] === 'UP'); for (const k of L) { const r = I.tl ||= {}; if (I.app.input.dn && r.dn !== I.app.input.dn || e.type === 'wheel') { r.dn = I.app.input.dn; r.thr1 = ac.sw.thr1; r.thr2 = ac.sw.thr2; } r[k] = cl(r[k] + up * (e.type === 'wheel' ? .3 : .15), rv ? -20 : 0, rv ? 0 : 45); const was = ac.sw[k], v = snap(r[k]); ac.set(k, v); if (was !== v && DET.includes(v)) app.audio?.click('tg'); } return; }
    if (id === 'speedbrake') { if (ac.set(id, cl(ac.sw[id] - up * .006, 0, 1)) === false) app.ui?.note(this.nudge(id)); } else if (id === 'pitchTrim') ac.set(id, cl(ac.sw[id] - up * .03, -4, 13.5));
  },
  park(app) { const { deck, sim, audio } = app; deck.act('parkBrk', 1); audio?.click('lever'); void sim; },
  gear(app, two) { const { deck, sim } = app, r = deck.set('gearLever', sim.ac.sw.gearLever === 'DN' ? 'UP' : 'DN'); if (r === false && !two) app.ui.note(this.nudge('gearLever')); app.audio?.click('lever', r !== false); },
  flap(app, d, q) { app.deck.act('flapLever', d); if (!q) app.audio?.click('lever'); },
  // Phím /: dưới đất hoặc đã thả càng thì kéo ARM, trên không thì phanh gió nửa, hết, cất
  spoiler(app) { const { ac, env } = app.sim, v = ac.sw.speedbrake; if (v > .02) ac.set('speedbrake', v < .6 ? 1 : 0); else if (env.onGround || ac.sw.gearLever === 'DN') app.deck.act('gndSplrs', 1); else if (ac.set('speedbrake', .5) === false) app.ui.note(this.nudge('speedbrake')); app.audio?.click('lever'); },
  toga(app) { const I = app.input; setT(app.sim.ac, 45); I.thGo = null; app.audio?.click('lever'); }, apOff: app => { app.deck.act('apDiscL'); app.audio?.click('pb'); }, atOff: app => { app.deck.act('athrDisc'); app.audio?.click('pb'); },
  // Mỗi khung hình. Sidestick ra lệnh tải trọng và tốc độ nghiêng nên phím chỉ cần bẻ êm, thả ra là máy bay giữ nguyên
  fly(I, dt, a) {
    const { app } = I, { sim } = app, m = sim.man, { ac, env, f } = sim, { ax, g, P, R, Y, an, sn, br, th, shift, rev } = a, gd = env.onGround, kt = f.gs * 1.944, sw = ac.sw;
    if (an) { m.pitch = gain(P, sn); m.roll = gain(R, sn); } else { const fl = !gd && env.raFt < 60, lp = gd ? kt > 60 ? .72 : 1 : fl ? .5 : .42, lr = gd ? 1 : .62; I.kh = P || R ? (I.kh || 0) + dt : 0; const k = gd ? 1 : Math.min(1, .55 + I.kh * .5); m.pitch = to(m.pitch, P * lp * (fl ? 1 : k), (P ? 1.5 * sn : 4) * dt); m.roll = to(m.roll, R * lr * k, (R ? 2.2 * sn : 5) * dt); }
    // Đặt ga cất cánh rồi thì phím chỉ còn là bàn đạp (bánh mũi ±6°), không quay tay lái mũi nữa. Ga quá mức lăn (từ 9 tới 11) là đang dựng máy 50 % N1 trên băng: tay lái mũi thu dần còn vài độ
    // Chạy nhanh trên băng: phím đặt tốc độ quay mũi (3 độ mỗi giây), thả ra thì chân tự ghìm cho mũi đứng lại. Joystick đạp thẳng như cũ
    const ga = Math.max(sw.thr1, sw.thr2), ghim = gd && (kt > 40 || ga >= 11 && kt > 5) && (!g || ax(['KeyE'], ['KeyQ'])); m.yaw = to(m.yaw, ghim ? cl((Y * 3 - f.w[2] * 57.3) * .3, -1, 1) : Y, dt * 2.2); m.tiller = I.till ? I.till : to(m.tiller, gd && kt < 45 && ga < 30 ? Y * Math.min(cl(kt < 9 ? 1 : 81 / (kt * kt) + .04, .05, 1), cl(1 - (ga - 9) / 2, .06, 1)) : 0, dt * .9); ac.set('tiller', m.tiller); ac.surf.pedal = ac.surf.pedal.map(v => to(v, br ? .8 : 0, dt * 1.6));
    // Đảo chiều: ga về idle trước, nhấc cần đảo chiều, rồi kéo lùi. Thả phím thì về idle và gập cần
    if (rev || I.rv) { I.thGo = null; const t = Math.max(sw.thr1, sw.thr2); if (rev && gd) { if (t > 0) for (const k of T2) ac.set(k, to(sw[k], 0, dt * 90)); else { for (const k of REV) if (sw[k] !== 'UP') ac.set(k, 'UP'); for (const k of T2) ac.set(k, to(sw[k], -20, dt * 30)); I.rv = true; } } else { for (const k of T2) ac.set(k, to(sw[k], 0, dt * 60)); if (T2.every(k => sw[k] >= 0)) { for (const k of REV) ac.set(k, 'DOWN'); I.rv = false; } } }
    else if (g?.thr !== undefined) { const v = snap(cl((g.thr - .04) / .92, 0, 1) * 45); I.thGo = null; for (const k of T2) if (sw[k] !== v) ac.set(k, v); }
    else if (th && shift) I.thGo = th > 0 ? 45 : 0;
    else if (th) { I.thGo = null; if ((I.det = (I.det || 0) - dt) <= 0) { const s = sw.thr1 < 25 ? 15 : 12; let [v, hit] = ride(sw.thr1, th * dt * s); for (const k of T2) ac.set(k, v); if (hit) { I.det = .45; app.audio?.click('tg'); } } } else I.det = 0;
    if (I.thGo != null) { for (const k of T2) ac.set(k, to(sw[k], I.thGo, dt * 60)); if (T2.every(k => sw[k] === I.thGo)) I.thGo = null; }
    const tr = ax(['Quote'], ['Semicolon']); sim.laws.trimHeld = !!tr; if (tr) ac.set('pitchTrim', cl(sw.pitchTrim + tr * dt * 1.6, -4, 13.5));
  }
};
