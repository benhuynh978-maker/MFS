// Nạp tệp trong data/world. Trên máy: đọc thẳng tệp gốc. Bản web (tools/build_web.mjs đặt globalThis.WEB): tệp đã đổi dạng rồi nén gzip và cắt khúc, ở đây ghép lại.
export const net = { on: null, fail: null, got: 0 }; const zz = v => (v >>> 1) ^ -(v & 1), nap = ms => new Promise(r => setTimeout(r, ms));
export const med = (a, b, c) => c >= (a > b ? a : b) ? (a < b ? a : b) : c <= (a < b ? a : b) ? (a > b ? a : b) : a + b - c;
async function part(url) { // một khúc, đếm byte để vẽ tiến độ, hỏng mạng thì thử lại
  for (let k = 0; ; k++) { let n = 0; try { const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + url); const L = [], rd = r.body.getReader(); for (; ;) { const { done, value } = await rd.read(); if (done) break; L.push(value); n += value.length; net.got += value.length; net.on?.(net.got, globalThis.WEB?.bytes || 0); } return new Blob(L); } catch (e) { net.got -= n; if (k >= 4) { net.fail?.(e); throw e; } await nap(600 * 2 ** k); } }
}
export const undo = {
  r: a => a,
  h: (a, { w }) => { const n = a.length / 2, o = new Int16Array(n); for (let i = 0; i < n; i++) { const x = i % w, A = x ? o[i - 1] : 0, B = i >= w ? o[i - w] : 0; o[i] = zz(a[i] | a[n + i] << 8) + (x && i >= w ? med(A, B, o[i - w - 1]) : A + B); } return new Uint8Array(o.buffer); },
  m: (a, { w }) => { for (let i = 0; i < a.length; i++) { const x = i % w, A = x ? a[i - 1] : 0, B = i >= w ? a[i - w] : 0; a[i] += x && i >= w ? med(A, B, a[i - w - 1]) : A + B; } return a; },
  n: a => { const o = new Uint8Array(a.length * 2); for (let i = 0; i < a.length; i++) { o[i * 2] = (a[i] >> 4) * 17; o[i * 2 + 1] = (a[i] & 15) * 17; } return o; },
  s: (a, { t }) => { const n = a.length / t, o = new Uint8Array(a.length); for (let k = 0; k < t; k++) for (let i = 0, q = k * n; i < n; i++) o[i * t + k] = a[q + i]; return o; },
  d: (a, { t, u }) => { const o = undo.s(a, { t }), n = o.length / u, m = t / u, v = u === 2 ? new Uint16Array(o.buffer) : new Uint32Array(o.buffer); for (let i = 0; i < n; i++) v[i] = zz(v[i]) + (i >= m ? v[i - m] : 0); return o; },
};
export async function bin(base, f) {
  const W = globalThis.WEB?.pack?.[f]; if (!W) { const r = await fetch(base + f); if (!r.ok) throw new Error(r.status + ' ' + f); return r.arrayBuffer(); }
  const B = await Promise.all(Array.from({ length: W.n }, (_, i) => part(`${base}${f.replace(".", "_")}-${W.m}.${i}.bin`))); const b = await new Response(new Blob(B).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); return undo[W.c](new Uint8Array(b), W).buffer;
}
// Ảnh nạp thẳng. Bản web: mỗi tệp mang mã băm của chính nó trong tên, ảnh mặt đất chung một thư mục có mã băm, nên đổi tệp nào người chơi chỉ tải lại tệp đó
export const anh = (base, f) => { const A = globalThis.WEB?.anh; return base + (!A ? f : f.startsWith('t/') ? A.t + f.slice(1) : A[f]); };
export const json = async (base, f) => JSON.parse(new TextDecoder().decode(await bin(base, f)));
