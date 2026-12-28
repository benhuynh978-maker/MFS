// Bộ điều phối tốc độ khung hình, chỗ duy nhất được đổi độ phân giải dựng hình lúc chạy. Đo thời gian GPU thật của mỗi khung;
// GPU không kịp 30 hình mỗi giây thì hạ độ phân giải dựng một nấc (ảnh ra màn hình vẫn đủ cỡ nhờ bước phóng nét ở gfx.js), dư sức thì nâng lại.
// Mức hình Thấp đặt nham (mili giây cho cả khung, 22 là 45 hình mỗi giây): vượt thì cũng hạ, nhưng nhiều nhất DAY nấc để chữ và cảnh còn rõ.
// Máy đủ mạnh không bao giờ bị hạ. Hai ngưỡng cách nhau xa để không nhấp nhô qua lại.
export const NAC = [1, .92, .84, .77, .70, .64, .58, .53], CAO = 29.5, DICH = 26, THAP = 18, DAY = 3;
export class Nhip {
  constructor(gfx, muc = {}) { this.g = gfx; this.muc = muc; this.nhe = 0; this.i = 0; this.L = []; this.on = true; this.cho = 3; this.du = 0; this.ms = 0; this.thu = null; this.kep = 0; this.nham = 0; this.D = []; }
  // Cảnh vừa đổi hẳn (vào buồng lái, đổi mức hình): bỏ số đo cũ, chờ biên dịch shader xong rồi mới đo
  nghi(s = 3) { this.cho = Math.max(this.cho, s); this.L.length = this.D.length = 0; this.du = 0; }
  dat(i) { this.i = i; this.g.tl = NAC[i]; this.nghi(1); }
  // dt: giây của khung vừa rồi; gpu: mili giây GPU đo được, null khi trình duyệt không cho đo (lúc đó dùng dt)
  update(dt, gpu) {
    if (!this.on) return; if (dt > .25) return this.nghi(2); if (this.cho > 0) { this.cho -= dt; return; } if (this.g.doGpu) { this.D.push(dt * 1000); if (gpu != null) this.L.push(gpu); } else this.L.push(dt * 1000);
    this.t = (this.t || 0) + dt; if (this.t < 1 || this.L.length < 8) return; this.t = 0; const m = this.ms = this.L.sort((a, b) => a - b)[this.L.length >> 1]; this.L.length = 0;
    // Phần khung nằm ngoài GPU (tính toán, trình duyệt) lấy từ số đo rồi trừ vào mục tiêu
    const G = this.nham && this.D.length ? Math.min(8, Math.max(2, this.D.sort((a, b) => a - b)[this.D.length >> 1] - m)) : 0, nh = G && m <= CAO, cao = nh ? this.nham - G : CAO, dich = nh ? cao - 1.2 : DICH, day = nh ? DAY : NAC.length - 1; this.D.length = 0;
    // Khoảng nửa thời gian là phần không phụ thuộc số điểm ảnh (đỉnh, bóng, khí quyển), nửa còn lại tỉ lệ với bình phương độ phân giải
    // Không đo được GPU thì chỉ biết thời gian cả khung, phải thử mới rõ nghẽn ở đâu. Vừa hạ mà khung không nhanh lên là nghẽn CPU: trả lại độ nét cũ.
    // Đã hạ mà vẫn chậm (lần đo trước khi hạ có thể sai vì đúng lúc đổi cảnh): thử nâng lại, không chậm đi thì giữ độ nét. Thử xong nghỉ một phút, các lần sau thưa dần
    if (this.g.doGpu) this.thu = null; else {
      const xong = i => { this.kep = this.kd = Math.min((this.kd || 30) * 2, 600); if (i !== this.i) this.dat(i); }, T = this.thu; this.thu = null;
      if (T) { if (T.len ? m > T.ms * 1.1 : m > T.ms * .9) return xong(T.i); if (T.len) return xong(this.i); }
      if (this.kep > 0) { this.kep--; if (m > CAO) return; } else if (m > CAO && this.i > 0 && (this.i === NAC.length - 1 || T)) { this.thu = { i: this.i, ms: m, len: true }; return this.dat(0); }
    }
    const s = NAC[this.i], se = k => m * (.5 + .5 * (NAC[k] / s) ** 2); if (m > cao) { this.du = 0; let k = this.i; while (k < day && se(k) > dich) k++; if (NAC[k] < .75 && (this.g.doGpu || this.i > 0) && this.muc.xuong?.()) return; /* phải hạ độ phân giải quá sâu thì thà bớt một mức hiệu ứng */ if (k !== this.i) { if (!this.g.doGpu) this.thu = { i: this.i, ms: m }; this.dat(k); } } else if (m < THAP * 1.2 && this.i > 0 && se(this.i - 1) < (nh ? dich - .6 : DICH - 2)) { if (++this.du >= 4) this.dat(this.i - 1); } else this.du = 0;
    if (this.i === 0 && this.g.doGpu && m < 9) { if (++this.nhe >= 12) { this.nhe = 0; this.muc.len?.(); } } else this.nhe = 0;
  }
}
