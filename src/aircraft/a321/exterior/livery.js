// Sơn Sao La Airways cho Hạc 220: cùng hãng với máy bay cũ, bố cục riêng cho thân dài.
import { canvasTex } from '../../../world/kit.js'; import { COL, horns } from '../../../world/brand.js'; import { sides, text, rr } from '../../../exterior/paint.js'; import { FL, R, F, NOSE, DOORS, CARGO, WINQ, wins } from './form.js'; import { WINDOWS, AT } from '../cockpit/build.js';
const frame = sides(FL, R), REG = 'VN–S361', floor = -.41;
// Góc kính buồng lái trải lên mặt thân: [s, cung]. Lấy thẳng từ bản dựng trong khoang nên trong ngoài khớp nhau
export const PANES = WINDOWS.slice(0, 3).map(w => w.map(p => { const s = NOSE + p.z + AT[2], y = p.y + AT[1], t = F.pT(s), b = F.pB(s), c = F.mid(s, t, b); return [s, Math.atan2((y - c) / (y > c ? t - c : c - b), Math.abs(p.x) / F.pW(s)) * R]; }));
const path = (c, P) => { c.beginPath(); P.forEach(([s, q], i) => i ? c.lineTo(s, q) : c.moveTo(s, q)); c.closePath(); };
const doorQ = d => floor + d.h / 2;
function base(c, w, h) {
  c.fillStyle = COL.cream; c.fillRect(0, 0, w, h);
  for (const side of [1, -1]) frame(c, side, () => {
    // Dải xanh ôm bụng rồi cuộn lên đuôi như sườn đồi, ba vạch vàng mảnh dần
    const hill = o => { c.beginPath(); c.moveTo(0, -3.2); c.lineTo(4.2, -3.2); c.bezierCurveTo(12, -1.75 + o, 20, -1.62 + o, 26.4, -1.05 + o); c.bezierCurveTo(31.6, -.55 + o, 34.6, 1.2 + o, 37.2, 3.2); c.lineTo(FL, 3.2); c.lineTo(FL, -3.2); c.closePath(); };
    for (const [o, col] of [[.36, COL.gold], [.31, COL.cream], [.20, COL.gold], [.115, COL.cream], [.09, COL.gold], [0, COL.green]]) { c.fillStyle = col; hill(o); c.fill(); } c.fillStyle = COL.deep; c.fillRect(4.4, -3.2, FL, .95);
    text(c, side, side > 0 ? 12.6 : 7.0, 1.12, 1.16, 'SAO LA', '800', COL.green, 6); text(c, side, side > 0 ? 7.0 : 12.25, 1.12, .62, 'AIRWAYS', '700', '#b9791d', 14); text(c, side, 31.3, -.62, .40, REG, '600', COL.cream, 4); text(c, side, 6.4, -.92, .19, 'Hạc 220', '600', COL.green, 1);
  });
}
const lines = (c, side, k = 1) => {
  c.strokeStyle = `rgba(40,44,44,${.32 * k})`; c.lineWidth = .007; for (let s = 5.9; s < 42; s += 2.132) { c.beginPath(); c.moveTo(s, -3.2); c.lineTo(s, 3.2); c.stroke(); } for (const q of [-2.2, -1.42, .92, 1.75, 2.5]) { c.beginPath(); c.moveTo(4.2, q); c.lineTo(41, q); c.stroke(); }
  c.strokeStyle = `rgba(20,24,24,${.85 * k})`; c.lineWidth = .013; for (const d of DOORS) { rr(c, d.s, doorQ(d), d.w, d.h, .15); c.stroke(); } if (side > 0) for (const d of CARGO) { rr(c, d.s, -1.52, d.w, d.h, .1); c.stroke(); }
};
export function skin() {
  const map = canvasTex(8192, 2048, (c, w, h) => { base(c, w, h); for (const side of [1, -1]) frame(c, side, () => {
    lines(c, side); c.fillStyle = 'rgba(30,20,10,.05)'; for (let i = 0; i < 240; i++) c.fillRect(5 + Math.random() * 36, -2.4 + Math.random() * 3, .3 + Math.random() * 1.6, .006 + Math.random() * .012);
    // Viền sáng quanh cửa thoát hiểm để người ngoài thấy, tay nắm, ô kính nhỏ
    for (const d of DOORS) { const q = doorQ(d); c.strokeStyle = 'rgba(200,204,200,.9)'; c.lineWidth = .05; rr(c, d.s, q, d.w + .09, d.h + .09, .19); c.stroke(); c.fillStyle = '#12171c'; rr(c, d.s, WINQ + .02, .15, .22, .06); c.fill(); c.fillStyle = '#8f938f'; rr(c, d.s + .05, q - .12, .28, .10, .03); c.fill(); }
    for (const s of wins()) { c.fillStyle = '#b9bab4'; rr(c, s, WINQ, .30, .42, .125); c.fill(); c.fillStyle = '#12171c'; rr(c, s, WINQ, .235, .345, .10); c.fill(); }
    for (const p of PANES) { path(c, p); c.lineJoin = 'round'; c.strokeStyle = '#8d8f8a'; c.lineWidth = .15; c.stroke(); c.strokeStyle = '#17191a'; c.lineWidth = .085; c.stroke(); const q0 = Math.min(...p.map(v => v[1])), q1 = Math.max(...p.map(v => v[1])), g = c.createLinearGradient(p[0][0], q0, p[0][0] - .25, q1); g.addColorStop(0, '#07090b'); g.addColorStop(.55, '#10171d'); g.addColorStop(1, '#2a3a45'); c.fillStyle = g; c.fill(); }
    c.strokeStyle = 'rgba(40,44,44,.45)'; c.lineWidth = .009; c.beginPath(); c.moveTo(1.02, -3.2); c.lineTo(1.02, 3.2); c.stroke(); c.fillStyle = '#9a9c98'; for (const [s, q] of [[3.1, -.55], [3.1, -.85], [4.0, -1.1]]) { rr(c, s, q, .1, .1, .05); c.fill(); }
  }); }, { aniso: 16 });
  const glass = c => { for (const s of wins()) { rr(c, s, WINQ, .235, .345, .1); c.fill(); } for (const p of PANES) { path(c, p); c.fill(); } };
  const rough = canvasTex(4096, 1024, c => { c.scale(.5, .5); c.fillStyle = 'rgb(0,50,0)'; c.fillRect(0, 0, 8192, 2048); for (const side of [1, -1]) frame(c, side, () => { lines(c, side, .6); c.fillStyle = 'rgb(0,18,0)'; glass(c); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(0,${60 + Math.random() * 120 | 0},0,.25)`; c.fillRect(Math.random() * 42, -3 + Math.random() * 6, Math.random() * 1.8, Math.random() * .12); } }); }, { srgb: false });
  const glow = canvasTex(4096, 1024, c => { c.scale(.5, .5); c.fillStyle = '#000'; c.fillRect(0, 0, 8192, 2048); for (const side of [1, -1]) frame(c, side, () => { for (const s of wins()) { c.fillStyle = Math.random() < .8 ? '#ffd9a0' : '#5a4a34'; rr(c, s, WINQ - .02, .2, .3, .1); c.fill(); } }); });
  const bump = canvasTex(4096, 1024, (c, w, h) => { const im = c.createImageData(w, h), a = im.data; for (let y = 0; y < h; y++) { const v = Math.abs(Math.sin(y / h * Math.PI * 26)) ** .5; for (let x = 0; x < w; x++) { const s = x / w * FL, u = s > 4.5 && s < 41 ? Math.abs(Math.sin(s / .533 * Math.PI)) ** .5 : 1, i = (y * w + x) * 4; a[i] = a[i + 1] = a[i + 2] = 150 + 26 * u * v; a[i + 3] = 255; } } c.putImageData(im, 0, 0); c.scale(.5, .5); for (const side of [1, -1]) frame(c, side, () => { lines(c, side, 1.1); c.fillStyle = '#3a3a3a'; for (const s of wins()) { rr(c, s, WINQ, .26, .37, .11); c.fill(); } }); }, { srgb: false });
  return { map, rough, glow, bump };
}
export const finTex = () => canvasTex(2048, 2048, (c, w, h) => { c.fillStyle = COL.green; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, h, w * .6, 0); g.addColorStop(0, 'rgba(4,30,26,.75)'); g.addColorStop(1, 'rgba(20,96,78,.25)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.save(); c.scale(1.5, 1); horns(c, w * .20, h * .74, h * .60); c.restore(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 3; for (const y of [.25, .5, .75]) { c.beginPath(); c.moveTo(0, h * y); c.lineTo(w, h * y); c.stroke(); } }, { aniso: 16 });
