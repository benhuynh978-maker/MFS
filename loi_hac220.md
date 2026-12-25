# Sổ lỗi Hạc 220

Tìm bằng cách chơi thật (chuột, phím, tốc độ thường, không máy lái), xem từng ảnh, đo số và so với ảnh thật A320/A321 đời CFM56. Ảnh trước/sau nằm ngoài git, ở `D:/CatCanh-tam/giu/loi`.

Mức: **nặng** là thấy ngay hoặc làm kẹt chuyến bay; **vừa** là sai so với thật khi nhìn kỹ; **nhẹ** là chi tiết.

## Vòng 1

| # | Mức | Lỗi | Số đo, ảnh | Cách tái hiện | Nguyên nhân | Cách sửa | Kiểm thử giữ lỗi |
|---|---|---|---|---|---|---|---|
| 1 | nặng | Xe đẩy không đưa máy bay ra đúng vạch vàng | Bánh mũi lệch tim S5 khoảng 16 m, hướng 8° (tim 5,4°). Sau sửa: 0 m, 5,42°, cả hai càng trên vạch (`day_lui.jpg`) | Bến 18, đẩy lùi | Quãng thẳng 64 m và góc bẻ cố định, không biết vạch nằm đâu | Tính đường lùi từ vạch bến tới tim đường lăn rồi lái theo sai lệch đo được (`pushLine`) | `a321_shift`, ca `vach` |
| 2 | nặng | Gạt mưa nằm cao, che tầm nhìn; hai bộ cùng hiện | Lúc nghỉ dựng dọc mép trong kính. Sau sửa: nằm dọc mép dưới, khuất khỏi mắt người lái (`gat_mua.jpg`) | Ngồi ghế trái, mưa | Dùng chung chỗ đặt trục của Nhạn 180; vỏ ngoài có thêm một bộ vẽ cứng | Trục, góc nghỉ, vùng quét riêng; bộ ngoài quét theo núm và ẩn khi ngồi trong khoang | Không bắt được, phải xem ảnh |
| 3 | nặng | Bảng trần sai bố trí: đèn EXT LT, INT LT, APU, chống băng, tăng áp, gọi tiếp viên, gạt mưa | So `1549Overhead.jpg` (A320-214) và ảnh A319 của Linus Follert (`tran.jpg`) | Phím 2 | Bố trí cũ dựng theo sơ đồ, không theo ảnh | Xếp lại cả bảng, 147 nút và đèn, ba cột. Đổi luôn bảy góc nhìn của phím 2 | Chỉ kiểm được nút có mặt và không chồng nhau, không kiểm được đúng chỗ |
| 4 | nặng | Hướng dẫn trống suốt lúc lăn khi đường lăn không cắt đường băng | Lượt chơi 1 kẹt ở giây 989, cất cánh 25L | Trời quang, 25L, theo phím I | Bước "xin cắt ngang" không áp dụng nhưng vẫn giữ pha | Bước không áp dụng thì bỏ qua | `a321_shift`, ca `vach` |
| 5 | nặng | FCU sai chỗ LOC, EXPED, APPR; APPR đè lên ô V/S | Ba ảnh: Main_panel_taxi, Kam Air, A320_cockpit_night (`fcu.jpg`) | Nhìn FCU | Dựng theo trí nhớ | LOC dưới HDG, EXPED dưới ALT, APPR dưới V/S, hai vạch dọc kẹp cụm AP | Không bắt được |
| 6 | vừa | Vạch vào bến ở Liên Khương: hai vạch song song lệch 5 m, đường lăn cắt chéo vào bến | `vach.jpg` | Nhìn từ trên xuống bến 3 | Tim đường lăn lấy từ OSM lệch với vạch bến; vạch cũ còn nằm trong ảnh nền | Kéo tim về vạch bến, vẽ lại 28 ô ảnh nền riêng cho Hạc 220 | `a321_shift`, ca `vach`: mũi lệch vạch dưới 1,5 m |
| 7 | vừa | Vạch bến ở Tân Sơn Nhất cụt giữa sân, không nối đường lăn | `vach.jpg` | Nhìn từ trên xuống bến 18 | Dữ liệu OSM thiếu | Thêm vạch thẳng và hai cung chạm tim | như trên |
| 8 | vừa | Xe suất ăn đứng cách thân, lệch cửa; cửa đóng trong khi đang phục vụ | Sàn thùng thấp hơn ngưỡng cửa 0,7 m (`xe.jpg`) | Nhìn ngoài lúc đậu | Dùng chung kích thước xe của Nhạn 180 | Xe riêng nâng tới 3,36 m, ngang cửa sau; cửa mở theo trạng thái cửa của hệ thống | Không bắt được |
| 9 | vừa | Băng chuyền chạy vào dưới bụng, cửa khoang hàng đóng; xe goòng chạm đuôi xe dầu | `xe.jpg` | như trên | như trên | Băng dốc hơn, đầu băng tới ngưỡng 2,04 m; cửa khoang mở lên | Không bắt được |
| 10 | vừa | Trang DOOR báo cửa 1 phải mở dù không có xe nào ở đó | ECAM lúc vào ca | Trang DOOR | Trạng thái ban đầu | Cửa 1 phải đóng | Không cần |
| 11 | vừa | Bệ giữa thiếu tấm FLOOD LT, AIDS PRINT, DFDR EVENT giữa AUDIO 2 và ATC; hai nút nằm lạc ở cuối bệ | Hai ảnh A32S_Pedestal (`be.jpg`) | Phím 4 | Dựng theo sơ đồ | Thêm tấm, thu gọn ATC | Không bắt được |
| 12 | vừa | Núm PFD, ND, XFR xếp một cột; ảnh thật là hai hàng ba núm, nút GPWS G/S nằm trên | Kam Air, Air France | Nhìn góc trái bảng chính | như trên | Xếp lại 2×3. Màn PFD, ND thu 6% để có chỗ | Không bắt được |
| 13 | nhẹ | Cáp điện mặt đất và vòi dầu lơ lửng, không cắm vào đâu | `xe.jpg` | như 8 | Thiếu hình | Thêm cáp, vòi. Chỗ cắm ước theo ảnh, chưa đối chiếu | Không cần |

Nhạn 180 cũng có lỗi 1 (lệch 14 m, hướng 7,7°), 4, 6 và 7. Theo yêu cầu, chỉ ghi lại, không sửa.
