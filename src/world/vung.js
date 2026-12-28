// Gói vùng: thế giới gồm những sân bay nào, và mỗi sân khác nhau ở đâu. Thêm sân bay thì thêm một mục ở đây, không thêm nhánh theo mã sân trong mã vẽ.
// Dữ liệu đi kèm: apt.json[mã], city_<mã>.bin, AIRPORTS[mã] (navdata.js), STANDS và HDG (sim.js), JET (cabin/plan.js) nếu có ống lồng đi bộ được.
//   ten, pho: chữ hiện lúc nạp       hat: hạt ngẫu nhiên của đồ sân đỗ     minh: bến dành cho máy bay của người chơi
//   vang: phần bến để trống          rong: [từ, tới] bến nhận máy bay thân rộng   doi(n): các hãng đỗ ở bến n
//   ils(L): [đầu p, đầu q] của đường băng dài L có đèn tiếp cận chính xác     mai: nhà mái tôn vùng cao
//   phang: [thứ tự đường băng làm gốc, nửa bề ngang] của vùng nền sân được san phẳng
export const SAN_BAY = {
  VVTS: { ten: 'Sân bay Tân Sơn Nhất', pho: 'Nhà cửa TP.HCM', hat: 11, minh: '18', vang: .24, rong: [9, 16], doi: n => n >= 71 && n < 80 ? ['dongson', 'haiau', 'sen'] : ['saola', 'saola', 'sen', 'haiau'], ils: L => Math.abs(L - 3050) < 60 ? [0, 1] : [1, 1], mai: false, phang: [2, 1300] },
  VVDL: { ten: 'Sân bay Liên Khương', pho: 'Nhà cửa Lâm Đồng', hat: 29, minh: '3', vang: .62, rong: null, doi: () => ['sen', 'haiau', 'saola'], ils: () => [1, 0], mai: true, phang: [0, 420] },
};
export const VUNG = { ten: 'Nam Bộ và Nam Tây Nguyên', san: ['VVTS', 'VVDL'] };
