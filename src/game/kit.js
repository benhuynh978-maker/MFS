// Khuôn dùng chung khi viết quy trình của một máy bay: điều kiện theo vị trí nút, thao tác, chuỗi phím.
export const W = (f, k, v) => Object.assign(f, { want: Object.fromEntries(k.map(i => [i, v])) }), sw = (k, v) => W(g => k.every(i => g.sw[i] === v), k, v), S = (k, v) => W(d => k.forEach(i => d.set(i, v)), k, v), near = (a, b, e) => Math.abs(a - b) <= e;
// Chuỗi bắt đầu bằng dấu " thì gõ từng chữ
export const seq = (...a) => a.flatMap(k => k.startsWith('"') ? [...k.slice(1)].map(c => 'cdu:' + (c === ' ' ? 'SP' : c)) : ['cdu:' + k]);
// Xoay một núm tới khi số đọc được bằng số cần
export const turn = (id, get, val, big = 1) => (d, g) => { for (let n = 0; n < 900 && Math.abs(get(g) - val(g)) > 1e-6; n++) { const e = val(g) - get(g); d.act(id, Math.sign(e) * (big > 1 && Math.abs(e) >= big ? big : 1)); } };
