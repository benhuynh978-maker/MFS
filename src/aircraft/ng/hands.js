// Tay lái của máy bay cũ: ý định của người chơi (phím, chuột, cần lái) biến thành nút và cần nào.
import { keyPitch } from '../../flight/assist.js'; import { CONTROLS } from './systems/controls.js'; import { S } from '../../app/settings.js'; import { gain } from '../../app/pad.js';
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), to = (a, b, d) => a < b ? Math.min(b, a + d) : Math.max(b, a - d), T2 = ['throttle1', 'throttle2'];
export const hands = {
  // Bấm chuột vào một nút. Trả true nếu đã xử lý riêng
  click(I, id) { if (id !== 'parkBrake') return false; this.park(I.app); return true; },
  spring: id => !!CONTROLS[id]?.spring, isButton: id => CONTROLS[id]?.type === 'button',
  nudge: id => id === 'yawDamper' ? 'Yaw damper chưa giữ được: FLT CONTROL B phải ở ON.' : /^reverse/.test(id) ? 'Chỉ kéo đảo chiều khi ga ở idle và bánh đã chạm đất.' : 'Nút này đã ở hết nấc.',
  tiller: 'tiller',
  drag(I, id, dx, dy, e) { const { ac } = I.app.sim; const up = -dy * .0042; if (/^throttle/.test(id)) { for (const k of e.altKey ? [id] : ['throttle1', 'throttle2']) ac.set(k, cl(ac.sw[k] + up, 0, 1)); I.app.sim.af.manThr?.(); } else if (/^reverse/.test(id)) for (const k of ['reverse1', 'reverse2']) ac.set(k, cl(ac.sw[k] - up * 1.6, 0, 1)); else if (id === 'speedbrake') ac.set(id, cl(ac.sw[id] - up, 0, 1)); else if (CONTROLS[id]?.type === 'axis') ac.set(id, ac.sw[id] + up * (CONTROLS[id].max - CONTROLS[id].min)); },
  park(app) { const { deck, sim, audio } = app, on = sim.ac.sw.parkBrake === 'ON'; if (!on) sim.ac.surf.pedal = [.6, .6]; deck.set('parkBrake', on ? 'OFF' : 'ON'); audio?.click('lever'); },
  gear(app, two) { const { deck, sim } = app; const r = deck.set('gearLever', sim.ac.sw.gearLever === 'DN' ? 'UP' : sim.ac.sw.gearLever === 'UP' && !two ? 'OFF' : 'DN'); if (two) return; if (r === false || sim.env.onGround) app.ui.note('Cần càng bị khoá khi máy bay còn trên mặt đất.'); app.audio?.click('lever'); },
  flap(app, d, q) { app.deck.act('flapLever', d); if (!q) app.audio?.click('lever'); },
  spoiler(app) { const { sim } = app, s = sim.ac.sw.speedbrake; sim.ac.set('speedbrake', s < .03 ? .08 : s < .2 ? (sim.env.onGround ? 1 : .6) : 0); app.audio?.click('lever'); },
  toga: app => app.deck.act('toga'), apOff: app => app.deck.act('apDisc'), atOff: app => app.deck.act('atDisc'),
  // Mỗi khung hình: trục phím và cần lái đi vào điều khiển bay, ga, phanh, trim. a: { ax(phím dương, phím âm), g cần lái, P, R, Y, an cần thật, sn độ nhạy, cp trong buồng lái, br phanh, th ga, shift, rev }
  fly(I, dt, a) {
    const { app } = I, { sim } = app, m = sim.man, { ac, env, f } = sim, { ax, g, P, R, Y, an, sn, br, th, shift, rev } = a;
    const hd = !P && !R && S.assist && !an && !env.onGround && !sim.af.engaged; const q = cl(180 / Math.max(f.ias, 90), .5, 1.5) ** 2; const kp = S.assist && !an && !env.onGround && !sim.af.engaged; if (!kp) { I.att.p = f.pitch; I.att.k = 0; } if (R || env.onGround || !hd) I.att.r = Math.abs(f.roll) < 2.5 ? 0 : cl(f.roll, -30, 30); const kb = 1.5 * sn * dt;
    if (kp) keyPitch(I.att, m, f, P, dt, sn); if (hd) { m.roll = to(m.roll, cl((I.att.r - f.roll) * .025 - f.w[0] * .7, -.4, .4), dt * 3); } else if (an) { m.pitch = gain(P, sn); m.roll = gain(R, sn); } else { if (!kp) m.pitch = P && S.assist && f.ias > 95 ? to(m.pitch, cl(m.pitch + (P * .056 * sn - f.w[1]) * 9, -.95, .95), dt * 1.8) : to(m.pitch, P * (env.onGround ? 1 : .62), P ? kb : dt * 3); m.roll = to(m.roll, R * (env.onGround ? 1 : .7), R ? kb * 1.3 : dt * 3); }
    if (S.assist && !env.onGround && !sim.af.engaged && Math.abs(m.pitch) > .06) ac.set('stabTrim', ac.sw.stabTrim + m.pitch * dt * .22); const kt = f.gs * 1.944; m.yaw = to(m.yaw, Y, dt * 2.2); m.tiller = I.till ? I.till : to(m.tiller, env.onGround && kt < 45 ? Y * cl(kt < 9 ? 1 : 81 / (kt * kt) + .04, .05, 1) : 0, dt * .9); ac.set('tiller', m.tiller);
    const pd = ac.surf.pedal; if (!(ac.sw.parkBrake === 'ON')) ac.surf.pedal = pd.map(v => to(v, br ? .8 : 0, dt * 1.6)); else ac.surf.pedal = [0, 0];
    // Shift + R/F: chạm một lần là ga chạy hết hành trình. Space khi bánh đã chạm đất: tự kéo ga về idle trước rồi mới mở reverse, đúng khoá liên động; thả ra thì đóng
    if (th) I.thGo = shift ? (th > 0 ? 1 : 0) : null; if (g?.thr !== undefined && !rev && !I.rv) { I.thGo = null; for (const i of T2) ac.set(i, g.thr); sim.af.manThr?.(); } if (rev && Math.max(ac.sw.throttle1, ac.sw.throttle2) > .001) I.thGo = 0;
    if (I.thGo != null) { if (I.thGo === 0 && env.onGround && sim.af.at) app.deck.act('atDisc'); for (const i of T2) ac.set(i, to(ac.sw[i], I.thGo, dt * 2.6)); if (T2.every(i => ac.sw[i] === I.thGo)) I.thGo = null; } else if (th) for (const i of T2) ac.set(i, cl(ac.sw[i] + th * dt * .28, 0, 1));
    if (rev || I.rv) { const v = rev ? .85 : 0; ac.set('reverse1', v); ac.set('reverse2', v); I.rv = ac.sw.reverse1 > 0; } const tr = ax(['Quote'], ['Semicolon']); if (tr) ac.set('stabTrim', ac.sw.stabTrim + tr * dt * .4);
  }
};
