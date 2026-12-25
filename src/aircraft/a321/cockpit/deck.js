// Một giao diện cho mọi nút trong buồng lái Hạc 220: đọc, thao tác, tên và lời giải thích, đèn trên nút.
// Núm trên FCU có ba cách: 'turn' xoay, 'push' nhấn, 'pull' kéo. Các nút khác chỉ cần chiều d.
import { CONTROLS } from '../systems/controls.js'; import { lampOn } from './lamps.js'; import { clamp } from '../../../systems/atmos.js';
const FCU = { fcuSpd: 'spd', fcuHdg: 'hdg', fcuAlt: 'alt', fcuVs: 'vs' }, FCUB = { fcuSpdMach: 'mach', fcuTrkFpa: 'trk', fcuAp1: 'ap1', fcuAp2: 'ap2', fcuAthr: 'athr', fcuExped: 'exped', fcuLoc: 'loc', fcuAppr: 'appr' }, ACP = { Vhf1: 'VHF1', Vhf2: 'VHF2', Int: 'INT', Cab: 'CAB', Pa: 'PA' };
const NOS = 'Chưa mô phỏng.', M3 = v => +v.toFixed(3);
const KEYN = { DIR: 'Trang DIRECT TO.', PROG: 'Trang tiến trình.', PERF: 'Trang tính năng theo pha.', INIT: 'Trang khởi tạo.', DATA: 'Trang dữ liệu.', FPLN: 'Kế hoạch bay.', RAD: 'Đài dẫn đường.', FUEL: 'Dự báo dầu.', SEC: 'Kế hoạch bay phụ.', ATC: NOS, MENU: 'Chọn máy tính.', AIR: 'Nhảy tới sân kế tiếp trong kế hoạch bay.', LEFT: 'Trang trước.', RIGHT: 'Trang sau.', UP: 'Cuộn lên.', DOWN: 'Cuộn xuống.', CLR: 'Xoá dòng nhập.', OVFY: 'Đánh dấu điểm phải bay qua.', SP: 'Dấu cách.' };
export class Deck {
  constructor(sim) {
    this.s = sim; this.pressed = new Map(); this.open = {}; this.events = []; this.held = null; this.x = null; this.code = ''; this.codeT = 0;
    this.rmp = [0, 1, 2].map(i => ({ sel: i + 1, sby: [121.8, 128.0, 121.5], nsby: 110.9 })); this.vhf3 = 'DATA';
  }
  has(id) { return id in CONTROLS; }
  list(id) { const c = CONTROLS[id]; return c && (c.type === 'pb' || c.type === 'sel') ? c.pos : null; }
  get(id) {
    const { ac, afs, efis, radios } = this.s, F = afs.fcu, c = CONTROLS[id]; if (!c) return undefined; if (c.type !== 'kn') return ac.sw[id];
    switch (id) { case 'fcuSpd': return F.spd; case 'fcuHdg': return F.hdg; case 'fcuAlt': return F.alt; case 'fcuVs': return F.trk ? F.fpa : F.vs; case 'baroL': return efis.side[0].baro; case 'baroR': return efis.side[1].baro; case 'isisBaro': return efis.isis.baro; } const m = /^rmp(\d)Knob$/.exec(id); if (m) { const r = this.rmp[m[1] - 1]; return this.nav(+m[1]) ? r.nsby : r.sby[r.sel - 1]; } void radios; return 0;
  }
  nav(n) { return this.s.ac.sw[`rmp${n}Nav`] === 'ON'; }
  rmpOn(n) { const e = this.s.ac.elec; return this.s.ac.sw[`rmp${n}Pwr`] === 'ON' && (n === 1 ? e.dcEss : e.dc[0]); }
  info(id) {
    const k = /^cdu2?:(.+)$/.exec(id); if (k) return [/^[LR]\d$/.test(k[1]) ? `Phím ${k[1][0] === 'L' ? 'trái' : 'phải'} ${k[1][1]} cạnh màn hình` : 'Phím ' + ({ FPLN: 'F-PLN', RAD: 'RAD NAV', FUEL: 'FUEL PRED', SEC: 'SEC F-PLN', ATC: 'ATC COMM', MENU: 'MCDU MENU', AIR: 'AIRPORT', SP: 'dấu cách', LEFT: '◀', RIGHT: '▶', UP: '▲', DOWN: '▼' }[k[1]] || k[1]), KEYN[k[1]] || 'Bàn phím MCDU.'];
    const c = CONTROLS[id]; if (!c) return [id, '']; return [c.ten, c.sim === false ? (c.giai ? c.giai + ' ' : '') + NOS : c.giai];
  }
  guarded(id) { const c = CONTROLS[id]; return !!c?.guard; }
  // Nắp đang mở khi người chơi đã lật, hoặc nút đang ở vị trí khác thường
  lid(id) { const c = CONTROLS[id]; return this.open[id] || c.def !== undefined && this.s.ac.sw[id] !== c.def ? 1 : 0; }
  act(id, d = 1, how = 'turn') { const ok = this._act(id, d, how); this.events.push({ id, d, ok }); if (this.events.length > 60) this.events.shift(); this.on?.(id, ok, d); return ok; }
  _act(id, d, how) {
    const { ac, afs, efis, radios, x } = this.s, k = /^cdu(2?):(.+)$/.exec(id); if (k) { this.pressed.set(id, .16); return (k[1] ? this.s.cdu2 : this.s.cdu).key(k[2]); }
    const c = CONTROLS[id]; if (!c || c.type === 'sys') return false; const { sw } = ac; if (c.sim === false) { if (c.type === 'mo') this.pressed.set(id, .2); return false; }
    if (c.type === 'kn') {
      if (how !== 'turn') this.pressed.set(id, .2); if (how === 'pull') this.pulled = id; if (FCU[id]) return afs.act(FCU[id], how, x, d); if (id === 'isisBaro') return efis.baroKnob('isis', how, d); if (/^baro/.test(id)) { const i = id === 'baroR' ? 1 : 0; return efis.baroKnob(i, how, d, sw['baroUnit' + 'LR'[i]] === 'inHg'); }
      const n = +id[3], r = this.rmp[n - 1]; if (how !== 'turn' || !this.rmpOn(n)) return false; const big = Math.abs(d) >= 10, g = Math.sign(d);
      if (this.nav(n)) { r.nsby = M3(clamp(r.nsby + g * (big ? 1 : .05), 108.1, 117.95)); return true; } const s = r.sel - 1, w = Math.floor(r.sby[s] + 1e-6), f = Math.round((r.sby[s] - w) / .025); r.sby[s] = big ? clamp(w + g, 118, 136) + f * .025 : w + ((f + g + 40) % 40) * .025; r.sby[s] = M3(r.sby[s]); return true;
    }
    if (c.type === 'ax') { const st = c.step || (c.max - c.min) / 50; return ac.set(id, clamp(sw[id] + d * st, c.min, c.max)); }
    if (c.type === 'mo') {
      this.pressed.set(id, .2); const ok = ac.set(id, 'IN'); if (ok === false) return false; if (FCUB[id]) return afs.act(FCUB[id], 'push', x); if (/^(fd|ls|nd(Cstr|Wpt|Vord|Ndb|Arpt)|gpwsGsPb|duXfr|isis)/.test(id)) return efis.press(id, x);
      if (/^apDisc/.test(id)) { afs.disc(ac); this.s.man[id === 'apDiscL' ? 'prioL' : 'prioR'] = true; return true; } if (id === 'athrDisc') { afs.atDisc(ac); return true; } const m = /^acp\d(.+)$/.exec(id); if (m) { radios.mic = ACP[m[1]]; return true; } if (/^xpdr/.test(id)) return this.xpdr(id.slice(4));
      const r = /^rmp(\d)(Vhf(\d)|Xfr)$/.exec(id); if (r) { const n = +r[1], q = this.rmp[n - 1]; if (!this.rmpOn(n)) return false; if (r[3]) { q.sel = +r[3]; return true; } if (this.nav(n)) { const f = radios.nav[0].act; this.s.fm.radio.auto = false; for (const v of radios.nav) v.act = q.nsby; this.s.fm.radio.ils = q.nsby; q.nsby = f; return true; } if (q.sel === 3) { const o = this.vhf3; this.vhf3 = q.sby[2]; q.sby[2] = typeof o === 'number' ? o : 121.5; return true; } const v = radios.vhf[q.sel - 1];[v.act, q.sby[q.sel - 1]] = [q.sby[q.sel - 1], v.act]; return true; } return true;
    }
    // Nút hai nấc thì đảo, núm nhiều nấc thì dịch một nấc
    const P = c.pos, i = P.indexOf(sw[id]), n = c.type === 'pb' && P.length === 2 ? 1 - i : clamp(i + Math.sign(d), 0, P.length - 1); if (n === i) return false; const ok = ac.set(id, P[n]) !== false; if (ok && c.type === 'pb') this.pressed.set(id, .16); if (ok && /^rmp\dNav$/.test(id) && P[n] === 'OFF') { this.s.fm.radio.auto = true; this.s.fm.radio.ils = null; } return ok;
  }
  // Mã phát đáp: gõ đủ bốn số thì nhận, bỏ dở 6 giây thì quên
  xpdr(k) { const r = this.s.radios.xpdr; if (!this.s.ac.elec.ac.some(Boolean)) return false; if (k === 'Ident') { if (r.mode === 'STBY') return false; r.ident = 18; return true; } if (k === 'Clr') { this.code = this.code.slice(0, -1); this.codeT = this.code ? 6 : 0; return true; } this.code += k; this.codeT = 6; if (this.code.length === 4) { r.code = this.code; this.code = ''; this.codeT = 0; } return true; }
  set(id, val) { const l = this.list(id); if (!l) { const c = CONTROLS[id]; return c?.type === 'ax' ? this.s.ac.set(id, val) !== false : false; } for (let n = 0; n < 9 && this.get(id) !== val; n++) if (!this.act(id, Math.sign(l.indexOf(val) - l.indexOf(this.get(id))))) return false; return this.get(id) === val; }
  // Giữ tay trên nút: chỉ nhả khi thả chuột
  hold(id) { if (CONTROLS[id]?.type === 'mo' && CONTROLS[id].sim !== false && this.s.ac.spring[id] !== undefined) { this.s.ac.spring[id] = Infinity; this.held = id; } }
  release() { const id = this.held; this.held = null; if (id) this.s.ac.release(id); }
  step(dt) {
    this.x = null; for (const [k, t] of this.pressed) t - dt <= 0 ? this.pressed.delete(k) : this.pressed.set(k, t - dt); const { ac, man, radios: r } = this.s, { sw } = ac; if (this.held) this.pressed.set(this.held, .1); if (man.prioL && sw.apDiscL !== 'IN') man.prioL = false; if (man.prioR && sw.apDiscR !== 'IN') man.prioR = false;
    if (this.codeT > 0 && (this.codeT -= dt) <= 0) this.code = ''; const X = r.xpdr; if (X.ident > 0) X.ident -= dt; const el = ac.elec.ac.some(Boolean); X.mode = !el || ac.fail.has('xpdr' + sw.xpdrSel) || sw.xpdrMode === 'STBY' ? 'STBY' : sw.xpdrAlt === 'OFF' ? 'ALT OFF' : sw.tcasMode === 'STBY' ? 'XPNDR' : sw.tcasMode;
  }
  // Thứ các đèn cần biết
  ctx() { const s = this.s; return this.x ||= { ac: s.ac, s: s.ac.sw, e: s.ac.elec, env: s.env, afs: s.afs, efis: s.efis, laws: s.laws, radios: s.radios, rmp: [1, 2, 3].map(n => this.rmpOn(n) && this.rmp[n - 1]), bl: s.time % .8 < .45 }; }
  lamp(id) { const x = this.ctx(), v = lampOn(id, x); return v && !x.ac.cab.lampTest ? v * (x.ac.cab.ann ?? 1) : v; }
}
