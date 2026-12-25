// Dùng chung cho kiểm thử hệ thống máy thứ hai: chạy nhanh từ tắt hẳn tới nổ máy bằng đúng các nút người chơi bấm.
import { Aircraft, defaultEnv } from '../src/aircraft/a321/systems/aircraft.js';
export const env = o => ({ ...defaultEnv(), gpu: true, ...o }), AIR = o => env({ onGround: false, altFt: 5000, raFt: 5000, iasKt: 250, tasKt: 270, mach: .42, gsKt: 270, oatC: 15, gpu: false, ...o });
export const mk = sw => { const a = new Aircraft(sw); a.adirs.forEach(x => x.alignTime = 60); return a; };
export function go(a, e, s, dt = .1) { for (let t = 0; t < s - 1e-6; t += dt) a.step(e, dt); return a; }
export function until(a, e, f, max = 300, dt = .1) { let t = 0; while (!f(a)) { if ((t += dt) > max) throw new Error('Quá ' + max + ' giây mà chưa đạt: ' + f); a.step(e, dt); } return t; }
export const S = (a, o) => { for (const [k, v] of Object.entries(o)) if (a.set(k, v) === false) throw new Error(`${k} không đặt được ${v}`); };
export const shut = a => { for (const k in a.doors) a.doors[k] = false; };
export function power(a, e) { S(a, { bat1: 'AUTO', bat2: 'AUTO' }); go(a, e, 1); a.press('extPwr'); return go(a, e, 3); }
export function apu(a, e) { a.press('apuTest'); go(a, e, 3); S(a, { apuMaster: 'ON' }); go(a, e, 2); a.press('apuStart'); until(a, e, a => a.apu.avail, 120); return a; }
export function prep(a, e) { S(a, { ir1: 'NAV', ir2: 'NAV', ir3: 'NAV', crewOxy: 'ON', lPump1: 'ON', lPump2: 'ON', rPump1: 'ON', rPump2: 'ON', ctrXfrL: 'ON', ctrXfrR: 'ON', navLogo: '1', emerExitLt: 'ARM', noSmoking: 'AUTO', seatBelts: 'ON' }); a.fm.posInit = true; return go(a, e, 70); }
export function start(a, e) { shut(a); S(a, { beacon: 'ON', apuBleed: 'ON', engMode: 'IGN' }); go(a, e, 5); for (const n of [2, 1]) { S(a, { ['engMaster' + n]: 'ON' }); until(a, e, a => a.engines[n - 1].running && a.engines[n - 1].n1 > 19, 150); } S(a, { engMode: 'NORM', apuBleed: 'OFF' }); return go(a, e, 5); }
// Máy bay đang nổ máy trên mặt đất, xe điện đã rút
export function ready(kg = 7000) { const a = mk(), e = env(); a.fuel.load(kg); power(a, e); apu(a, e); prep(a, e); start(a, e); e.gpu = false; S(a, { apuMaster: 'OFF' }); go(a, e, 90); return [a, e]; }
let snap; // Bản đã sẵn sàng dùng lại cho nhanh, mỗi kiểm thử một bản riêng
export function hot(kg) { if (kg) return ready(kg); snap ||= ready(); const [a, e] = snap, c = x => { if (x instanceof Set) return new Set([...x]); if (x instanceof Map) return new Map([...x].map(([k, v]) => [k, c(v)])); if (Array.isArray(x)) return x.map(c); if (x && typeof x === 'object') { const o = Object.create(Object.getPrototypeOf(x)); for (const k of Object.keys(x)) o[k] = k === 'env' ? null : c(x[k]); return o; } return x; }; return [c(a), { ...e }]; }
export const fly = (a, e, o) => { Object.assign(e, AIR(o)); go(a, e, .1); S(a, { gearLever: 'UP', xpdrMode: 'AUTO', parkBrk: 'OFF' }); a.fm.destElev ??= 3150; return e; };
export const has = (a, id) => a.warn.act.has(id), list = a => a.warn.list.map(x => x.id);
