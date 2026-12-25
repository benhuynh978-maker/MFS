// Máy ghi chữ thay cho canvas, để kiểm thử đọc được màn hình Hạc 220 mà không cần trình duyệt.
import * as D from '../src/aircraft/a321/cockpit/displays.js'; import * as K from '../src/aircraft/a321/cockpit/ecam.js'; import { COLS } from '../src/aircraft/a321/cockpit/draw.js';
import { Recorder } from '../src/cockpit/recorder.js'; // máy ghi lệnh vẽ thật: lệnh nào nó không có thì trong game màn hình chết đứng
const CO = new Set(Object.getOwnPropertyNames(Recorder.prototype));
const NAME = Object.fromEntries(Object.entries(COLS).map(([k, v]) => [v, k]));
export function canvas() {
  const out = [], bad = [], st = [], s = { fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, font: '', textAlign: 'left', textBaseline: 'top', globalAlpha: 1 }, fix = (n, a) => { for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) bad.push(`${n}(${a.join()})`); };
  const c = new Proxy(s, { get: (o, k) => k in o ? o[k] : k === 'measureText' ? t => ({ width: String(t).length * 12 }) : k === 'save' ? () => { st.push({ ...s }); } : k === 'restore' ? () => { Object.assign(s, st.pop()); } : typeof k === 'string' && !CO.has(k) ? (bad.push('máy ghi không có lệnh ' + k), () => {}) : (...a) => { fix(String(k), a); if (k === 'fillText') { if (/NaN|undefined|Infinity|null/.test(a[0])) bad.push('chữ ' + a[0]); out.push([String(a[0]), NAME[s.fillStyle] || s.fillStyle]); } }, set: (o, k, v) => { o[k] = v; return true; } });
  return { c, out, bad };
}
// Trả { t: các chữ, has(chữ, màu), bad }
export function read(fn) { const { c, out, bad } = canvas(); fn(c); return { t: out.map(o => o[0]), all: out, bad, has: (s, col) => out.some(o => (s instanceof RegExp ? s.test(o[0]) : o[0] === s) && (!col || o[1] === col)), s: out.map(o => o.join(':')).join(' | ') }; }
export const pfd = (s, i = 0) => read(c => D.pfd(c, s, i)), nd = (s, i = 0) => read(c => D.nd(c, s, i)), isis = s => read(c => D.isis(c, s)), ewd = s => read(c => K.ewd(c, s)), sd = (s, p) => { if (p) s.ac.warn.page = p; return read(c => K.sd(c, s)); };
// Trang MCDU thành 14 dòng chữ
export const page = m => { const { rows } = m.render(); return rows.map(r => r.map(x => x ? Array.isArray(x) ? x[0] : x.t ?? x.c ?? x : ' ').join('')); };
export { D, K };
