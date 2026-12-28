// Vật ở cách máy quay d mét, đỉnh cao hi, có khuất hẳn sau độ cong Trái Đất không. Cùng hằng số độ cong với shader (gfx.js), coi mặt đất ở giữa thấp nhất là mực biển nên không bao giờ giấu nhầm.
const K = 1 / Math.sqrt(7.86e-8);
export const khuat = (d, cao, hi) => d > K * (Math.sqrt(Math.max(cao, 0) + 1) + Math.sqrt(Math.max(hi, 0) + 1));
