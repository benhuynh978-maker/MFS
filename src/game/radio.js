// Câu vô tuyến cắt thành cụm giữa hai dấu phẩy. Mỗi cụm có sẵn một tệp tiếng trong assets/radio/<đài>, tên tệp là mã băm của cụm.
export const WHO = { DEL: 849, GND: 435, TWR: 327, APP: 93, ACC: 219, LK: 21, me: 399 };
export const parts = spoken => spoken.toLowerCase().replace(/ via /g, ', via ').split(/[,.:?]/).map(t => t.trim().replace(/ +/g, ' ')).filter(Boolean);
export const key = t => { let h = 0x811c9dc5, k = 0x9e3779b9; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); h = Math.imul(h ^ c, 0x01000193); k = Math.imul(k ^ c, 0x85ebca6b) ^ (k >>> 13); } return (h >>> 0).toString(36) + (k >>> 0).toString(36); };
