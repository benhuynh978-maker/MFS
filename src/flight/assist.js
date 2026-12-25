// Lái bằng phím: phím đổi góc chúc ngóc mong muốn theo tốc độ quay cố định, nhả phím là giữ ngay góc đó.
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), to = (v, t, d) => v < t ? Math.min(t, v + d) : Math.max(t, v - d);
export const PITCH_RATE = 3; // độ mỗi giây
// st: {p: góc mong muốn, k: chiều phím khung trước}
export function keyPitch(st, m, f, P, dt, sn = 1) {
  const q = cl(180 / Math.max(f.ias, 90), .5, 1.5) ** 2; if (P) { if (st.k !== P) st.p = f.pitch + P * .7; st.p = cl(st.p + P * PITCH_RATE * sn * dt, f.pitch - 2.6, f.pitch + 2.6); } else if (st.k) st.p = f.pitch + f.w[1] * 57.3 * .2; st.k = P;
  const e = cl(st.p - f.pitch, -3, 3); m.pitch = to(m.pitch, cl(e * .12 * q - (f.w[1] - P * PITCH_RATE * sn / 57.3 * .8) * 2.6 * q, -.8, .8), dt * 6); return m.pitch;
}
