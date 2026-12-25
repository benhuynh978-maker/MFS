// Sơn Sao La Airways: vẽ bằng canvas. Kích thước theo mét trên thân, mỗi bên một nửa.
import * as THREE from 'three'; import { canvasTex } from '../../../world/kit.js'; import { COL, horns } from '../../../world/brand.js'; export { COL, horns };
export const FL = 39.5, R = 1.95;
const SX = 8192 / FL, SY = 2048 / (2 * Math.PI * R);
// side: +1 bên phải (mũi ở bên phải người xem), -1 bên trái. Toạ độ: s mét từ mũi, q mét cung tính từ ngang thân, dương lên trên
export const frame = (c, side, fn) => { c.save(); if (side > 0) { c.translate(0, 2048 - 2048 * 0.25); c.scale(SX, -SY); } else { c.translate(0, 2048 * 0.25); c.scale(SX, SY); } fn(side); c.restore(); };
export const text = (c, side, s, q, size, str, font, col, sp = 0) => { c.save(); c.translate(s, q); c.scale(side > 0 ? -size / 100 : size / 100, -size / 100); c.font = `${font} 100px "Be Vietnam Pro"`; c.letterSpacing = sp + 'px'; c.fillStyle = col; c.textBaseline = 'alphabetic'; c.textAlign = side > 0 ? 'right' : 'left'; c.fillText(str, 0, 0); c.restore(); };
export const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, r); };
export const DOORS = [{ s: 4.65, w: 0.86, h: 1.83, l: 1 }, { s: 4.65, w: 0.76, h: 1.65, l: -1 }, { s: 31.2, w: 0.76, h: 1.75, l: 1 }, { s: 31.2, w: 0.76, h: 1.65, l: -1 }], CARGO = [{ s: 9.1, w: 1.22, h: 0.88 }, { s: 25.6, w: 1.22, h: 0.84 }], EXITS = [16.9, 17.75];
export const wins = () => { const a = []; for (let s = 6.55; s < 30.1; s += 0.508) if (!EXITS.some(e => Math.abs(e - s) < 0.2)) a.push(s); return a; };
export const COCKPIT_WIN = [[[1.70, 1.10], [2.50, 1.86], [2.34, 2.96], [1.56, 2.96]], [[1.82, 0.92], [2.62, 0.72], [2.96, 1.36], [2.63, 1.74]], [[2.75, 0.70], [3.36, 0.72], [3.44, 1.20], [3.09, 1.30]]];
export function base(c, w, h, reg = 'VN–S361') {
  c.fillStyle = COL.cream; c.fillRect(0, 0, w, h);
  for (const side of [1, -1]) frame(c, side, () => {
    // Mảng xanh từ bụng vuốt lên đuôi, viền vàng
    const sweep = o => { c.beginPath(); c.moveTo(0, -3.1); c.lineTo(3, -3.1); c.bezierCurveTo(9, -1.85 + o, 17, -1.62 + o, 22.5, -1.1 + o); c.bezierCurveTo(27, -0.6 + o, 29.8, 1.2 + o, 32.2, 3.1); c.lineTo(FL, 3.1); c.lineTo(FL, -3.1); c.closePath(); };
    c.fillStyle = COL.gold; sweep(0.13); c.fill(); c.fillStyle = COL.green; sweep(0); c.fill(); c.fillStyle = COL.deep; c.fillRect(3.4, -3.1, FL - 3.4, 1.0);
    text(c, side, side > 0 ? 9.7 : 6.3, 0.98, 1.02, 'SAO LA', '800', COL.green, 6); text(c, side, side > 0 ? 6.3 : 10.9, 0.98, 0.56, 'AIRWAYS', '500', COL.gold, 14); text(c, side, 27.4, -0.62, 0.36, reg, '600', COL.cream, 4);
    text(c, side, 7.0, -0.72, 0.17, 'Cất cánh từ đại ngàn', '500', COL.green, 1);
  });
}
export const lines = (c, side, k = 1) => {
  c.strokeStyle = `rgba(40,44,44,${0.34 * k})`; c.lineWidth = 0.007; for (let s = 5.6; s < 38; s += 2.05) { c.beginPath(); c.moveTo(s, -3.1); c.lineTo(s, 3.1); c.stroke(); } for (const q of [-2.1, -1.35, 0.75, 1.6, 2.35]) { c.beginPath(); c.moveTo(3.9, q); c.lineTo(36.5, q); c.stroke(); }
  c.strokeStyle = `rgba(20,24,24,${0.85 * k})`; c.lineWidth = 0.013; for (const d of DOORS) if (d.l === -side) { rr(c, d.s, -0.12, d.w, d.h, 0.13); c.stroke(); } if (side > 0) for (const d of CARGO) { rr(c, d.s, -1.55, d.w, d.h, 0.1); c.stroke(); } for (const s of EXITS) { rr(c, s, 0.18, 0.51, 0.97, 0.09); c.stroke(); }
};
export function fuselage() {
  const map = canvasTex(8192, 2048, (c, w, h) => { base(c, w, h); for (const side of [1, -1]) frame(c, side, () => {
    lines(c, side); c.fillStyle = 'rgba(30,20,10,.05)'; for (let i = 0; i < 240; i++) { const s = 5 + Math.random() * 32, q = -2.4 + Math.random() * 3; c.fillRect(s, q, 0.3 + Math.random() * 1.6, 0.006 + Math.random() * 0.012); }
    for (const s of wins()) { c.fillStyle = '#b9bab4'; rr(c, s, 0.36, 0.30, 0.42, 0.125); c.fill(); c.fillStyle = '#12171c'; rr(c, s, 0.36, 0.235, 0.345, 0.10); c.fill(); } for (const s of EXITS) { c.fillStyle = '#12171c'; rr(c, s, 0.36, 0.235, 0.345, 0.10); c.fill(); }
    for (const d of DOORS) if (d.l === -side) { c.fillStyle = '#12171c'; rr(c, d.s, 0.42, 0.16, 0.26, 0.07); c.fill(); c.fillStyle = '#8f938f'; rr(c, d.s + 0.05, -0.1, 0.3, 0.09, 0.03); c.fill(); }
    for (const p of COCKPIT_WIN) { c.beginPath(); p.forEach(([s, q], i) => i ? c.lineTo(s, q) : c.moveTo(s, q)); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = '#8d8f8a'; c.lineWidth = 0.15; c.stroke(); c.strokeStyle = '#1d2021'; c.lineWidth = 0.085; c.stroke(); /* kính tối dần xuống chân, phía trên ánh trời */ const q0 = Math.min(...p.map(v => v[1])), q1 = Math.max(...p.map(v => v[1])), g = c.createLinearGradient(p[0][0], q0, p[0][0] - .25, q1); g.addColorStop(0, '#07090b'); g.addColorStop(.55, '#10171d'); g.addColorStop(1, '#2a3a45'); c.fillStyle = g; c.fill(); }
    c.strokeStyle = 'rgba(40,44,44,.45)'; c.lineWidth = .009; c.beginPath(); c.moveTo(1.06, -3.1); c.lineTo(1.06, 3.1); c.stroke(); /* mép nắp ra đa */
    c.fillStyle = '#9a9c98'; for (const [s, q] of [[2.5, -0.35], [2.5, -0.62], [3.4, -0.9]]) { rr(c, s, q, 0.1, 0.1, 0.05); c.fill(); }
  }); }, { aniso: 16 });
  const rough = canvasTex(4096, 1024, (c, w, h) => { c.scale(0.5, 0.5); c.fillStyle = 'rgb(0,50,0)'; c.fillRect(0, 0, 8192, 2048); for (const side of [1, -1]) frame(c, side, () => { lines(c, side, 0.6); c.fillStyle = 'rgb(0,18,0)'; for (const s of [...wins(), ...EXITS]) { rr(c, s, 0.36, 0.235, 0.345, 0.1); c.fill(); } for (const p of COCKPIT_WIN) { c.beginPath(); p.forEach(([s, q], i) => i ? c.lineTo(s, q) : c.moveTo(s, q)); c.closePath(); c.fill(); } for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(0,${60 + Math.random() * 120 | 0},0,.25)`; c.fillRect(Math.random() * 38, -3 + Math.random() * 6, Math.random() * 1.8, Math.random() * 0.12); } }); }, { srgb: false });
  const glow = canvasTex(4096, 1024, (c) => { c.scale(0.5, 0.5); c.fillStyle = '#000'; c.fillRect(0, 0, 8192, 2048); for (const side of [1, -1]) frame(c, side, () => { for (const s of [...wins(), ...EXITS]) { c.fillStyle = Math.random() < 0.8 ? '#ffd9a0' : '#5a4a34'; rr(c, s, 0.34, 0.2, 0.3, 0.1); c.fill(); } }); });
  // Gân tôn: vỏ hơi phồng giữa các khung và xà dọc, mép cửa và ô cửa sổ lõm xuống. Làm ánh phản chiếu gợn như vỏ nhôm thật
  const bump = canvasTex(4096, 1024, (c, w, h) => { const im = c.createImageData(w, h), a = im.data; for (let y = 0; y < h; y++) { const v = Math.abs(Math.sin(y / h * Math.PI * 26)) ** .5; for (let x = 0; x < w; x++) { const s = x / w * FL, u = s > 4 && s < 36 ? Math.abs(Math.sin(s / .508 * Math.PI)) ** .5 : 1, k = 150 + 26 * u * v, i = (y * w + x) * 4; a[i] = a[i + 1] = a[i + 2] = k; a[i + 3] = 255; } } c.putImageData(im, 0, 0); c.scale(.5, .5); for (const side of [1, -1]) frame(c, side, () => { lines(c, side, 1.1); c.fillStyle = '#3a3a3a'; for (const s of [...wins(), ...EXITS]) { rr(c, s, .36, .26, .37, .11); c.fill(); } }); }, { srgb: false });
  return { map, rough, glow, bump };
}
export const finTex = () => canvasTex(2048, 2048, (c, w, h) => { c.fillStyle = COL.green; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, h, w * 0.6, 0); g.addColorStop(0, 'rgba(4,30,26,.75)'); g.addColorStop(1, 'rgba(20,96,78,.25)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.save(); c.scale(1.55, 1); horns(c, w * 0.17, h * 0.70, h * 0.58); c.restore(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 3; for (const y of [0.25, 0.5, 0.75]) { c.beginPath(); c.moveTo(0, h * y); c.lineTo(w, h * y); c.stroke(); } }, { aniso: 16 });
export const wingTex = () => canvasTex(2048, 2048, (c, w, h) => { c.fillStyle = '#b4b8b8'; c.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) for (let j = 0; j < 9; j++) { const k = 172 + Math.random() * 14 | 0; c.fillStyle = `rgb(${k},${k + 3},${k + 3})`; c.fillRect(i * w / 26, j * h / 9, w / 26, h / 9); } c.strokeStyle = 'rgba(50,56,58,.5)'; c.lineWidth = 2; for (let i = 0; i < 26; i++) { c.beginPath(); c.moveTo(i * w / 26, 0); c.lineTo(i * w / 26, h); c.stroke(); } for (let j = 0; j < 9; j++) { c.beginPath(); c.moveTo(0, j * h / 9); c.lineTo(w, j * h / 9); c.stroke(); } c.fillStyle = 'rgba(60,62,60,.10)'; for (let i = 0; i < 500; i++) c.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 30 + Math.random() * 160); c.fillStyle = 'rgba(40,44,46,.55)'; for (let i = 0; i < 60; i++) { c.beginPath(); c.arc(Math.random() * w, h * (0.3 + Math.random() * 0.4), 4, 0, 7); c.fill(); } }, { aniso: 16 });
