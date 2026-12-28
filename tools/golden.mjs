// Chuẩn việc bay của Hạc 220: băm toàn bộ trạng thái mỗi giây mô phỏng. Lõi không dùng số ngẫu nhiên hay giờ máy nên chạy lại phải trùng từng bit.
// node tools/golden.mjs ghi|so [ca...]   Băm lệch là lỗi trong code, không ghi lại chuẩn cho khớp.
import { createHash } from 'node:crypto'; import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { spawn } from 'node:child_process';
const DIR = new URL('../tests/golden/', import.meta.url); export const CA = { clear: { wx: 'clear', rwy: '25L' }, rain: { wx: 'rain', rwy: '07R' }, wind: { wx: 'xwind', rwy: '25R', hour: 20 }, auto: { wx: 'lowcloud', auto: true } };
// Tham chiếu chéo và bộ nhớ đệm không phải trạng thái
const BO = new Set(['ac', 's', 'g', 'ground', 'raw', 'P']), cha = [];
const di = v => {
  if (typeof v === 'number') return Object.is(v, -0) ? 0 : Number.isFinite(v) ? v : String(v); if (v === null || typeof v === 'boolean' || typeof v === 'string') return v; if (typeof v !== 'object' || cha.includes(v) || cha.length > 9) return undefined;
  cha.push(v); let o; if (v instanceof Set || v instanceof Map) o = [...v].map(x => di(x) ?? null); else if (Array.isArray(v) || ArrayBuffer.isView(v)) o = Array.from(v, x => di(x) ?? null); else { o = {}; for (const k of Object.keys(v).sort()) if (!BO.has(k)) { const x = di(v[k]); if (x !== undefined) o[k] = x; } } cha.pop(); return o;
};
const PHAN = ['f', 'env', 'fm', 'fmc', 'afs', 'efis', 'radios', 'laws', 'cdu', 'cdu2', 'man', 'ctl', 'time'];
export const state = ({ sim, ph, flag, checks, latched, missed, atc }) => di({ may: { ...sim.ac, env: 0 }, ...Object.fromEntries(PHAN.map(k => [k, sim[k]])), ca: { ph, flag, checks, latched, missed, done: atc.done, st: atc.st } });
const bam = o => createHash('sha1').update(JSON.stringify(o)).digest('hex').slice(0, 10);
export function recorder() { const H = []; let n = 0; return { H, tick(g) { if (n++ % 60 === 0) H.push(bam(state(g))); }, end(g) { const r = g.log.report(); return { H, log: bam(di({ score: r.score, td: r.td, used: r.used, time: r.time, faults: r.faults, errs: r.errs })), score: r.score }; } }; }
export const load = k => { const [log, ...L] = readFileSync(new URL(k + '.txt', DIR), 'utf8').trim().split('\n'); return { log: log.split(' ')[1], H: L.join(' ').split(' ') }; };
// Trả null nếu trùng, hoặc câu nói lệch ở giây nào
export const compare = (k, r) => { const c = load(k), i = c.H.findIndex((h, n) => h !== r.H[n]); return i >= 0 ? `ca ${k} lệch từ giây ${i} trên ${c.H.length}` : c.H.length !== r.H.length ? `ca ${k} dài ${r.H.length} giây, chuẩn ${c.H.length}` : c.log !== r.log ? `ca ${k} nhật ký chấm điểm lệch` : null; };
if (process.argv[1]?.endsWith('golden.mjs')) {
  const [viec, ...ca] = process.argv.slice(2), one = process.env.MOT; if (!['ghi', 'so'].includes(viec)) throw new Error('ghi hoặc so');
  if (one) { const { shift } = await import('./shift.mjs'), R = recorder(), r = shift({ ac: 'a321', ...CA[one], onTick: g => R.tick(g) }), G = R.end(r.g); if (!r.ok) throw new Error(one + ' không trọn chuyến'); if (viec === 'ghi') { mkdirSync(DIR, { recursive: true }); const L = []; for (let i = 0; i < G.H.length; i += 12) L.push(G.H.slice(i, i + 12).join(' ')); writeFileSync(new URL(one + '.txt', DIR), `log ${G.log}\n${L.join('\n')}\n`); console.log('đã ghi', one, G.H.length, 'giây, điểm', G.score, r.ms, 'ms'); } else { const d = compare(one, G); console.log(d ? 'LỆCH ' + d : 'trùng ' + one, r.ms, 'ms'); process.exitCode = d ? 1 : 0; } }
  else { const rc = await Promise.all((ca.length ? ca : Object.keys(CA)).map(k => new Promise(r => spawn(process.execPath, [process.argv[1], viec], { env: { ...process.env, MOT: k }, stdio: 'inherit' }).on('close', r)))); process.exitCode = rc.some(Boolean) ? 1 : 0; }
}
