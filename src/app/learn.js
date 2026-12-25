// Làm quen lần đầu: sáu việc nhỏ, làm xong việc nào thì tự sang việc kế. Chuyến đầu còn nhắc phím lái khi tới lúc cần.
import { S, save } from './settings.js';
const K = s => s.replace(/\[(.+?)\]/g, '<kbd>$1</kbd>');
export const STEPS = [
  ['Quay đầu nhìn quanh', 'Giữ chuột phải rồi kéo.', L => L.turn > 25],
  ['Phóng to chỗ cần đọc', 'Đưa chuột lên kính, lăn chuột để lại gần hoặc lùi ra.', L => L.zoom > 5],
  ['Nhìn nhanh từng bảng', 'Nhấn [2] để ngước lên bảng trên đầu, rồi [1] để nhìn về phía trước.', L => L.keys.has('Digit2') && L.last === 'Digit1'],
  ['Tìm nút của bước này', 'Nhấn [F] để nhìn tới nút cần dùng. Nút nằm trong khung vàng.', L => L.keys.has('KeyF')],
  ['Gạt nút trong khung vàng', 'Bấm chuột trái vào nút. Để yên chuột trên nút bất kỳ để đọc tên và tác dụng.', L => L.deck],
  ['Khi cần người nhắc', '[I] việc kế tiếp, [C] checklist, [T] gọi vô tuyến, [M] bản đồ, [Esc] tạm dừng. Đài hỏi thì chọn câu đáp bằng [1] [2] [3].', () => false]
];
export const TIPS = {
  TAXI: ['Lăn bánh', 'Giữ [=] hoặc [PgUp] cho máy bay chuyển bánh rồi kéo ga về. [Q] [E] rẽ mũi, [B] phanh. Dưới 20 kt, vào cua dưới 10 kt.'],
  TAKEOFF: ['Cất cánh', 'Đẩy ga bằng [=] hoặc [PgUp] tới 40% N1, chờ hai máy đều rồi nhấn [X]. [Q] [E] giữ giữa vạch. Nghe "Rotate" thì giữ [S], nâng mũi từ từ tới 15°. [G] thu càng.'],
  CRUISE: ['Bay bằng', 'Nhấn [J] để tua nhanh khi autopilot đang giữ máy bay, [Shift] [J] để về bình thường.'],
  LANDING: ['Hạ cánh', '[Z] ngắt autopilot, [Shift] [Z] ngắt ga tự động. Từ 30 ft giữ nhẹ [S], [Shift] [-] kéo hết ga. Bánh chạm đất thì giữ [R] đảo chiều, [B] phanh.']
};
export class Learn {
  constructor(app, ui) { this.app = app; this.ui = ui; this.i = -1; this.first = false; }
  // Gọi khi vào buồng lái. Bộ thử tự lái (?fly=) không cần làm quen
  begin(force) { if (!force && (S.seen || /[?&]fly=/.test(location.search) && !/[?&]learn/.test(location.search))) return false; this.first = true; this.go(0); return true; }
  go(i) { this.i = i; this.turn = this.zoom = 0; this.keys = new Set(); this.last = ''; this.deck = false; const l = this.app.view.look; this.p = [l.yaw, l.pitch, l.fov]; if (i >= STEPS.length) return this.end(); const [t, w] = STEPS[i], z = i === STEPS.length - 1; this.draw(`<span class="tt">Làm quen ${i + 1}/${STEPS.length}</span><h2>${t}</h2><p>${K(w)}</p><div>${z ? '<button class="nhan" data-a="ok">Bắt đầu</button>' : '<button class="nhan" data-a="tiep">Bỏ qua bước này</button><button data-a="ok">Bỏ qua cả phần làm quen</button>'}</div>`); }
  draw(h) { let e = document.getElementById('hoc'); if (!e) { e = document.createElement('div'); e.id = 'hoc'; document.getElementById('ui').append(e); } e.innerHTML = h; e.onclick = v => { const b = v.target.closest('button'); if (b) { b.blur(); if (b.dataset.a === 'tiep') this.go(this.i + 1); else this.end(); } }; }
  end() { this.i = -1; this.tip = 0; document.getElementById('hoc')?.remove(); if (!S.seen) { S.seen = true; save(); } }
  get pointing() { return this.i === 3 || this.i === 4; }
  key(c) { if (this.i < 0) return; this.keys.add(c); this.last = c; }
  phase(id) { if (!this.first || this.i >= 0 || this.ui.mode === 'train' || this.app.robot || !TIPS[id]) return; const [t, w] = TIPS[id]; this.tip = 40; this.draw(`<h2>${t}</h2><p>${K(w)}</p><div><button data-a="ok">Đã hiểu</button></div>`); }
  update(dt) {
    const e = document.getElementById('hoc'); if (e) e.hidden = !!(this.app.photoOn || this.app.blocked); if (this.tip > 0 && (this.tip -= dt) <= 0) return this.end(); if (this.i < 0 || this.app.blocked) return;
    const v = this.app.view, l = v.look, p = this.p; if (!v.to) { this.turn += Math.abs(l.yaw - p[0]) + Math.abs(l.pitch - p[1]); this.zoom += Math.abs(l.fov - p[2]); } this.p = [l.yaw, l.pitch, l.fov]; if (STEPS[this.i][2](this)) this.go(this.i + 1);
  }
}
