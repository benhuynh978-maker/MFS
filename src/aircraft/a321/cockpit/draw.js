// Đồ nghề vẽ màn hình 640 x 640 của Hạc 220. Mọi hàm nhận c là canvas 2D hoặc máy ghi lệnh vẽ.
export const D = Math.PI / 180, G = '#22e04a', M = '#ff62e6', C = '#36d8f5', A = '#ff9f1c', R = '#ff2d22', W = '#f0f2f0', Y = '#ffe52a', GR = '#5d656a', DK = '#3b4247', FN = 'B612', FM = '"B612 Mono"';
export const COLS = { g: G, m: M, c: C, a: A, r: R, w: W, y: Y };
export const pad = (n, k) => String(Math.round(n)).padStart(k, '0');
export const T = (c, s, x, y, z = 22, col = W, al = 'center', b = 0, f = FN) => { c.font = `${b ? 700 : 400} ${z}px ${f}`; c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(s, x, y); };
export const L = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[i], p[i + 1]); c.stroke(); };
export const poly = (c, fill, st, w, ...p) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[i], p[i + 1]); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (st) { c.strokeStyle = st; c.lineWidth = w; c.stroke(); } };
export const circ = (c, x, y, r, st, w = 2.5, fill, a0 = 0, a1 = 7) => { c.beginPath(); c.arc(x, y, r, a0, a1); if (fill) { c.fillStyle = fill; c.fill(); } if (st) { c.strokeStyle = st; c.lineWidth = w; c.stroke(); } };
export const clip = (c, x, y, w, h, fn) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); fn(); c.restore(); };
export const box = (c, x, y, w, h, st, lw = 2, fill) => { if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); } if (st) { c.strokeStyle = st; c.lineWidth = lw; c.strokeRect(x, y, w, h); } };
export const blank = c => { c.fillStyle = '#000'; c.fillRect(0, 0, 640, 640); };
// Nhiều chữ khác màu trên một dòng, canh trái từ x. Trả x cuối
export const run = (c, x, y, z, ...a) => { for (let i = 0; i < a.length; i += 2) { const s = String(a[i]); T(c, s, x, y, z, a[i + 1], 'left'); x += c.measureText(s).width; } return x; };
export const mid = (c, x, y, z, ...a) => { c.font = `400 ${z}px ${FN}`; let w = 0; for (let i = 0; i < a.length; i += 2) w += c.measureText(String(a[i])).width; return run(c, x - w / 2, y, z, ...a); };
