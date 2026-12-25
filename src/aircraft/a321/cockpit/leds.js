// Chữ trên các ô số: FCU, QNH, vô tuyến, phát đáp, đồng hồ, ắc quy, trim hướng, ADIRS. Chuỗi trả về cũng là khoá để biết khi nào cần vẽ lại.
import { FT, KT, wrap360 } from '../../../flight/geo.js';
const p = (v, n) => String(Math.round(v)).padStart(n, '0'), AMB = '#ffb347', LCD = '#ffa63c', GRN = '#7dff9a';
const MAN = new Set(['CLB', 'DES', 'ALT CST', 'ALT CST*', 'G/S', 'G/S*', 'LAND', 'FLARE', 'ROLL OUT', 'FINAL']);
const held = {}; // giờ đang giữ khi núm đồng hồ ở SET
export function ledText(a, s, deck, t) {
  const { ac, afs, efis, radios } = s, w = ac.sw, e = ac.elec, F = afs.fcu, tst = ac.cab.lampTest, on = ac.powered.fcu; let m;
  switch (a.id) {
    case 'fcuSpd': if (!on) return ''; if (tst) return 'SPD MACH;888;1'; { const v = F.sel || F.spdT > 0; return `${F.mach ? 'MACH' : 'SPD'};${v ? F.mach ? '.' + p(F.spd * 100, 2) : p(F.spd, 3) : '- - -'};${F.sel ? 0 : 1}`; }
    case 'fcuHdg': if (!on) return ''; if (tst) return 'HDG TRK LAT;888;1'; { const v = F.hsel || F.hdgT > 0; return `${F.trk ? 'TRK' : 'HDG'}   LAT;${v ? p(F.hdg || 360, 3) : '- - -'};${F.hsel && afs.armL !== 'NAV' ? 0 : 1}`; }
    case 'fcuMid': if (!on) return ''; return tst ? 'HDG TRK;V/S FPA' : F.trk ? 'TRK;FPA' : 'HDG;V/S';
    case 'fcuAlt': if (!on) return ''; if (tst) return 'ALT;88888;1'; return `ALT   LVL/CH;${p(F.alt, 5)};${MAN.has(afs.ver) || afs.ver === 'ALT' && afs.lat === 'NAV' ? 1 : 0}`;
    case 'fcuVs': { if (!on) return ''; if (tst) return 'V/S FPA;+8888;0'; const v = ['V/S', 'FPA'].includes(afs.ver) || F.vsT > 0, x = F.trk ? F.fpa : F.vs, g = x < 0 ? '−' : '+'; return `${F.trk ? 'FPA' : 'V/S'};${v ? F.trk ? g + Math.abs(x).toFixed(1) : g + p(Math.abs(x) / 100, 2) + 'oo' : '- - - - -'};0`; }
    case 'baroL': case 'baroR': { if (!on) return ''; const i = a.id === 'baroR' ? 1 : 0, S = efis.side[i]; return S.std ? ';Std;0' : `QNH;${w['baroUnit' + 'LR'[i]] === 'inHg' ? (S.baro * .02953).toFixed(2) : Math.round(S.baro)};0`; }
    case 'batV1': case 'batV2': return e.bat[a.id === 'batV2' ? 1 : 0].v.toFixed(1); case 'rudTrim': if (!e.dcBat && !e.ac.some(Boolean)) return ''; return (w.rudTrim < -.05 ? 'L ' : w.rudTrim > .05 ? 'R ' : '') + Math.abs(w.rudTrim).toFixed(1);
    case 'xpdr': return e.ac.some(Boolean) ? deck.code ? deck.code.padEnd(4, '-') : radios.xpdr.code : ''; case 'clock': { if (!e.batBus) return ''; const u = w.clockUtc === 'SET' ? (held.set ??= s.clock()) : (held.set = undefined, s.clock()), c = ac.cab.chr, q = ac.cab.et; return `${p(Math.floor(u), 2)}:${p(Math.floor(u * 60 % 60), 2)};${c.st || c.t ? 'CHR ' + Math.floor(c.t / 60) + ':' + p(Math.floor(c.t % 60), 2) : q > 0 ? 'ET ' + p(Math.floor(q / 3600), 2) + ':' + p(Math.floor(q / 60 % 60), 2) : w.clockUtc === 'SET' ? 'SET' : 'UTC'}`; }
    case 'adirs': return adirs(s, w, e, t);
  }
  if ((m = /^rmp(\d)([as])$/.exec(a.id))) { const n = +m[1], r = deck.rmp[n - 1]; if (!deck.rmpOn(n)) return ''; if (deck.nav(n)) return m[2] === 'a' ? radios.nav[0].act.toFixed(2) : r.nsby.toFixed(2); if (m[2] === 's') { const v = r.sby[r.sel - 1]; return typeof v === 'number' ? v.toFixed(3) : v; } const v = r.sel === 3 ? deck.vhf3 : radios.vhf[r.sel - 1].act; return typeof v === 'number' ? v.toFixed(3) : v; } return '';
}
function adirs(s, w, e) {
  const n = +w.adirsSys; if (!n || !e.batBus) return ''; const q = s.ac.adirs[n - 1], f = s.f, d = (v, a, b, k) => { const x = Math.abs(v); return (v >= 0 ? a : b) + p(Math.floor(x), k) + '°' + (x % 1 * 60).toFixed(1).padStart(4, '0'); }; if (w.adirsData === 'TEST') return '88888888888'; if (q.state === 'OFF') return ''; const L = s.lla();
  switch (w.adirsData) { case 'PPOS': return q.nav ? d(L.lat, 'N', 'S', 2) + ' ' + d(L.lon, 'E', 'W', 3) : '-----  -----'; case 'TK/GS': return q.nav ? p(wrap360(f.track), 3) + '°   ' + p(f.gs / KT, 3) : '-----  -----'; case 'WIND': { const v = f.wind || [0, 0]; return q.nav && f.tas > 100 ? p(wrap360(Math.atan2(-v[1], -v[0]) * 57.2958), 3) + '°   ' + p(Math.hypot(v[0], v[1]) / KT, 2) : '-----  -----'; } case 'HDG': return q.att ? p(wrap360(f.hdg - s.x.magVar), 3) + '°' + (q.align ? '  TTN ' + q.left : '') : q.align ? 'TTN ' + q.left : ''; case 'STS': return q.align ? q.moved ? 'EXCESS MOTION' : q.needPos ? 'ENTER PPOS' : 'ALIGN  TTN ' + q.left : q.state; } void FT; return '';
}
export function ledDraw(c, a, t, w, h) {
  if (!t) return; const T = (s, x, y, z, al = 'center', col = LCD) => { c.font = `700 ${z}px "B612 Mono"`; c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(s, x, y, w - 4); };
  if (a.f) { const [l, v, d] = t.split(';'); if (a.id === 'fcuMid') { T(l, w * .5, h * .27, h * .44); T(v, w * .5, h * .75, h * .44); return; } if (/^baro/.test(a.id)) { if (l) T(l, w * .34, h * .16, h * .28); T(v, w / 2, h * (l ? .64 : .54), h * .66); return; } T(l, w * .04, h * .15, h * .26, 'left'); T(v, w * .46, h * .65, h * .68); if (+d) { c.fillStyle = LCD; c.beginPath(); c.arc(w * .92, h * .66, h * .13, 0, 7); c.fill(); } return; }
  // Đồng hồ ba cửa sổ: bấm giờ, giờ UTC, giờ trôi qua
  if (a.id === 'clock') { const [v, q] = t.split(';'), g = '#b9f5cf', cell = (y, z) => { c.fillStyle = '#0c1310'; c.fillRect(w * .06, y, w * .88, z); c.strokeStyle = '#4c565c'; c.lineWidth = 2.5; c.strokeRect(w * .06, y, w * .88, z); }; cell(h * .03, h * .27); cell(h * .36, h * .30); cell(h * .72, h * .25); if (/^CHR/.test(q)) T(q.slice(4), w / 2, h * .175, h * .22, 'center', g); T(v, w * .46, h * .52, h * .27, 'center', g); T(q === 'SET' ? 'SET' : 'UTC', w * .82, h * .52, h * .11, 'center', g); if (/^ET/.test(q)) T(q.slice(3), w / 2, h * .855, h * .20, 'center', g); return; }
  const col = a.col === 'a' ? AMB : a.col === 'g' ? GRN : a.id.startsWith('batV') ? AMB : '#e9efe9', l = t.split(';'); l.forEach((q, i) => T(q, a.id.startsWith('batV') ? w * .42 : w / 2, h * (i + .5) / l.length + 1, Math.min(h / l.length * .84, w / Math.max(q.length, 4) * 1.55), 'center', col)); if (a.id.startsWith('batV')) T('V', w - 8, h / 2, h * .5, 'center', col);
}
