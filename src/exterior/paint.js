// Đồ nghề vẽ sơn thân máy bay bằng canvas: hệ toạ độ mét trên thân, chữ hai bên, vỏ cánh.

// side: +1 bên phải (mũi ở bên phải người xem), -1 bên trái. Toạ độ: s mét từ mũi, q mét cung tính từ ngang thân, dương lên trên
export const sides = (FL, R) => { const SX = 8192 / FL, SY = 2048 / (2 * Math.PI * R); return (c, side, fn) => { c.save(); if (side > 0) { c.translate(0, 2048 - 2048 * 0.25); c.scale(SX, -SY); } else { c.translate(0, 2048 * 0.25); c.scale(SX, SY); } fn(side); c.restore(); }; };
export const text = (c, side, s, q, size, str, font, col, sp = 0) => { c.save(); c.translate(s, q); c.scale(side > 0 ? -size / 100 : size / 100, -size / 100); c.font = `${font} 100px "Be Vietnam Pro"`; c.letterSpacing = sp + 'px'; c.fillStyle = col; c.textBaseline = 'alphabetic'; c.textAlign = side > 0 ? 'right' : 'left'; c.fillText(str, 0, 0); c.restore(); };
export const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, r); };
