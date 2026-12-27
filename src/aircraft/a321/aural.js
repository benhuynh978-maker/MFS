// Tiếng của máy tính cảnh báo Hạc 220. a: bộ âm thanh, on: đang ngồi trong buồng lái và game đang chạy.
// Chuông liên tục cho cảnh báo đỏ, ba nốt kèn khi ngắt autopilot, một tiếng ngân cho mức hổ phách, dế kêu cùng STALL.
import { S } from '../../app/settings.js';
const chime = (a, at = 0, v = .13) => { for (const [k, q] of [[1, 1], [2, .42], [3.01, .2]]) a.hit({ f: 1046 * k, d: 1.1 / k, v: v * q, a: .002, at, to: a.warn }); };
export function aural(a, { V, on, run }) {
  const { app } = a, { sim } = app, W = sim.ac.warn.aural, pv = a.pv, t = a.c.currentTime, Q = a.snd, own = k => !!Q?.has(k), LP = (k, L) => { if (on) Q.on(k, L, { to: a.warn, t: .008, from: 0 }); }, tick = (k, gap, f) => { if (on && t >= (a[k] || 0)) { a[k] = t + gap; f(); } };
  // Tiếng ngân liên tục: hai nốt gần nhau, lặp nhanh
  if (W.crc) own('w_crc') ? LP('w_crc', -18) : tick('tCrc', .29, () => { for (const [i, f] of [1174, 1568].entries()) for (const [k, q] of [[1, 1], [2.02, .4]]) a.hit({ f: f * k, d: .30 / k, v: .13 * q, a: .002, at: i * .07, to: a.warn }); });
  if (W.cav && !W.crc) own('w_cav') ? tick('tCav', 1.215, () => Q.one('w_cav', -18, { to: a.warn })) : tick('tCav', 1.25, () => { [[0, 784], [.11, 1046], [.22, 1318], [.36, 1046], [.47, 1318]].forEach(([at, f]) => { a.hit({ f, d: .13, v: .15, w: 'triangle', a: .004, at, to: a.warn }); a.hit({ f: f * 2, d: .1, v: .045, a: .004, at, to: a.warn }); }); });
  if (W.stall && own('w_stall')) tick('tStl', 1.2, () => Q.one('w_stall', -17, { to: a.warn })); else if (W.stall) { tick('tCri', .058, () => a.hit({ n: 'white', f: 4300, Q: 9, d: .026, v: .34, to: a.warn })); tick('tStl', 1.45, () => a.call('stall')); }
  // Độ cao: ba nốt đều kéo dài tới khi máy bay về lại độ cao đã đặt hoặc nhấn MASTER WARN
  if (sim.efis.cChord && !W.crc) own('w_cchord') ? LP('w_cchord', -19) : tick('tAlt', .95, () => a.alt());
  // Bơm chuyển PTU: tiếng sủa đều dưới sàn giữa thân, khoang khách nghe rõ, buồng lái chỉ thoáng, ngoài trời nghe khi đứng gần
  if (!own('p_run') && sim.ac.hyd.ptu && run && app.warpK < 3) { const m = app.view.nghe, c = app.cam, f = sim.f, v = m === 'win' ? .30 : m === 'ck' ? .05 : .55 * Math.min(1, 18 / Math.max(18, Math.hypot(c.x - f.x, c.y - f.y, c.h - f.h))); const nb = sim.ac.hyd.ptuB; if (nb ? nb !== a.nPtu : t >= (a.tPtu || 0)) { a.nPtu = nb; a.tPtu = t + .78; const to = m === 'win' || m === 'ck' ? a.cab : a.shellG; a.hit({ f: 168, f2: 96, d: .26, v, a: .03, w: 'sawtooth', to }); a.hit({ n: 'pink', f: 420, f2: 240, Q: 2.2, d: .24, v: v * 1.3, a: .03, to }); a.hit({ f: 340, f2: 200, d: .16, v: v * .3, a: .02, w: 'triangle', to }); } }
  // Núm loa trên bảng phi công chỉnh tiếng vô tuyến; cửa sổ trượt mở thì nghe gió ngoài
  a.set(a.radio.gain, S.radio / 100 * (.12 + .88 * Math.min(1, sim.ac.sw.spkL / .7)), .1); if (on && sim.ac.winOpen) V(a.acG.gain, .10 + sim.f.ias / 900, .3);
  if (pv.sc !== undefined && W.sc > pv.sc && on) own('w_sc') ? Q.one('w_sc', -17, { to: a.warn }) : chime(a); pv.sc = W.sc; const hs = !on && !run; if (hs) V(a.hornG.gain, 0, .02);
}
// Lời máy của riêng máy bay này. Trả true nếu đã tự phát
aural.own = (a, k) => { if (k === 'triclick') { if (a.snd?.one('w_tri', -20, { to: a.warn })) return true; for (const at of [0, .13, .26]) a.hit({ n: 'white', f: 2300, Q: 1.6, d: .03, v: .34, at, to: a.warn }); return true; } if (k === 'gpwsTest') { a.call('test'); return true; } return false; };
