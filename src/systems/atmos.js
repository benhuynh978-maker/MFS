// Khí quyển chuẩn ISA. Áp suất psi, độ cao ft.
export const psiAt = ft => 14.696 * Math.pow(Math.max(0.01, 1 - 6.8756e-6 * ft), 5.2559);
export const altAt = psi => (1 - Math.pow(psi / 14.696, 1 / 5.2559)) / 6.8756e-6;
export const toward = (x, target, rate) => x < target ? Math.min(target, x + rate) : Math.max(target, x - rate);
export const lag = (x, target, tau, dt) => x + (target - x) * (1 - Math.exp(-dt / tau));
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const LB = 0.45359237;
