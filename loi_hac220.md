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

### Người soi đồ hoạ (chưa biết gì về dự án) và phần sửa theo

| # | Mức | Lỗi | Số đo, ảnh | Nguyên nhân | Cách sửa | Kiểm thử giữ lỗi |
|---|---|---|---|---|---|---|
| 14 | nặng | Đêm có dải sáng chạy ngang sân đỗ, ngày là dải sẫm như đường nhựa | 105 đoạn đường (`san_dem.jpg`) | Đường công vụ trong OSM được vẽ đè lên sân, kèm đèn đường | Ẩn các đoạn nằm trên mặt sân, chỉ khi chọn Hạc 220 (`tools/apt_lead.py`) | Không bắt được |
| 15 | nặng | 13 biển và 2 đèn gác đứng giữa đường lăn, đường băng ở Tân Sơn Nhất | So toạ độ với mặt đường | Chỗ đặt tính theo nút, không tránh nhánh rẽ | 5 biển dời ra mép; 8 biển và 2 đèn cách mép hơn 30 m thì bỏ | Không bắt được |
| 16 | nặng | Vạch vàng chạy qua cỏ | 14 bến | Lỗi do chính lần sửa 7: nối cả các bến quay ra cỏ | Bỏ nối ở 14 bến đó | Không bắt được |
| 17 | nặng | Chữ SAO LA và AIRWAYS bên trái thân đè nhau | Ảnh sườn trái | Khoảng cách tính cho bên phải | Tách ra 1,4 m | Không bắt được |
| 18 | nặng | Đèn soi cánh đốt cháy trắng cửa số 2 | `san_dem.jpg` | Đèn đặt sát thân, chùm quá rộng | Đặt ra ngoài thân, chùm hẹp, chiếu dọc mép trước cánh | Không bắt được |
| 19 | nặng | Thả cánh tà thì hở toang tới tận bên kia cánh | `canh_ta.jpg` | Lưng cánh cắt ở 70% dây cung, cánh tà lùi 0,8 m | Thêm mép cố định tới 80%, bớt quãng lùi | Không bắt được |
| 20 | vừa | Khe trời ở mép phải bảng trần; mảnh trắng giữa bảng giữa và MCDU | `tran_khe.jpg` | Tấm trần dừng đúng mép dầm; sau khe không có gì | Luồn tấm trần vào trong dầm, thêm tấm tối sau khe | Không bắt được |
| 21 | vừa | Phím ADIRS trống nhãn | `tran_khe.jpg` | Nhãn ghi vào ô không được vẽ | Ghi đúng ô | Không bắt được |
| 22 | vừa | Cáp điện chìm xuống sân; băng xuyên buồng lái và sàn xe băng chuyền; chân kéo xe suất ăn thò qua sàn | `bang_chuyen.jpg` | Kích thước xe chung không hợp với khoang cao | Dựng lại xe băng, thêm ray cho chân kéo, nâng cáp | Không bắt được |
| 23 | vừa | ND: số ở hai đầu vòng la bàn bị cắt; đường bay chạy qua tên điểm | Cung rộng ±61° | Cung quá rộng so với màn | Cung ±51° (thật là khoảng 90°), tên điểm có viền đen | Không bắt được |
| 24 | vừa | MCDU: chữ dính nhau ("CLEANFLAPS/THS", "ANTRI2DTRK159°") | Trang PERF, F-PLN | Lệch một cột | Dời một cột | Không bắt được |

### Lượt chơi ngày

| # | Mức | Lỗi | Số đo, ảnh | Nguyên nhân | Cách sửa | Kiểm thử giữ lỗi |
|---|---|---|---|---|---|---|
| 25 | nặng | Kẹt hẳn ở pha hạ độ cao khi làm theo gợi ý | Đứng ở bước "Chuyển Liên Khương 118.4" từ giây 1593, chờ hơn 5 phút không qua | Gợi ý bảo đổi tần số ngay, nhưng đài cũ chỉ bàn giao dưới 17.500 ft; đổi sớm thì không nghe được lời bàn giao, kịch bản đứng luôn. Bốn lần chuyển đài đều có bẫy này | Chờ bàn giao xong gợi ý mới sáng nút; lỡ đổi sớm thì đài mới vẫn nhận, trừ 2 điểm | `a321_misc`, ca đổi tần số |
| 26 | nặng | Hai màn ND đứng hình, trang báo lỗi liên tục | Lượt chơi lại, giây 79 | Do chính lần sửa 23: viền chữ dùng lệnh vẽ mà luồng vẽ phụ không ghi được. Kiểm thử cũ không thấy vì canvas giả nhận mọi lệnh | Thêm lệnh vào máy ghi | Canvas giả trong `a321_du.js` giờ chỉ nhận lệnh mà máy ghi thật có |

### Phi công khó tính (chỉ xem ảnh và nhật ký bay)

| # | Mức | Lỗi | Số đo, ảnh | Nguyên nhân | Cách sửa | Kiểm thử giữ lỗi |
|---|---|---|---|---|---|---|
| 27 | nặng | Rời đất là đích tốc độ nhảy lên 250 dù FMA còn SRS | Đích hồng 250 ở 240 ft và 590 ft | PFD lấy đích của pha sau khi hết chạm đất | Còn SRS thì hiện V2, bay lại thì tốc độ lúc bay lại | `a321_critic` |
| 28 | nặng | 10 cần gạt chỉ ngược nhãn: ba công tắc RADIO, A/SKID, ALT RPTG, ATC SYS, bốn cần ADF/VOR | A/SKID đang ON mà cần nằm ở OFF (`efis_phai.jpg`, `radio_audio.jpg`) | Thứ tự nấc luôn bị đảo dù nhãn in chiều nào; cần gạt ngang không có trục xoay nên đứng im | Thứ tự nấc theo nhãn, thêm trục xoay ngang | `a321_critic` soát mọi cần |
| 29 | vừa | Lời dặn FMA sai cột: LOC, G/S chờ ở "cột ba, bốn"; chạy đà đòi NAV xanh lá | So với chính PFD trong game | Viết theo trí nhớ | G/S cột hai, LOC cột ba; chạy đà là RWY | `a321_critic` |
| 30 | vừa | Checklist AFTER LANDING đọc sau khi đã kéo phanh đỗ | Nhật ký bay | Bước vào bến nằm trước checklist | Dời bước vào bến sang đầu pha tắt máy | `a321_critic` |
| 31 | vừa | Bảng EFIS phải chép nguyên bảng trái | Ảnh PR-AVP (`efis_phai.jpg`) | Chỉ đối xứng một nửa | ARPT tới CSTR, kim 1 rồi 2, LS rồi FD | `a321_critic` |
| 32 | vừa | Sơ đồ ELEC mũi tên ngược; AIR COND thiếu PACK, START, GND HP, vòng X BLEED; LDG ELEV chỉ có hai chữ; số vôn ắc quy xanh lá | Ba ảnh bảng trần (`so_do_tran.jpg`) | Dựng theo sơ đồ | Vẽ lại theo ảnh; số vôn màu hổ phách | Không bắt được |
| 33 | vừa | Có nút ENG N1 MODE, máy CFM56 không có | Ảnh chuyến 1549 và ảnh A320 đang bay đều chỉ có MAN START | Ảnh mẫu là máy A319 đời khác | Bỏ hai nút | Tài liệu và danh sách nút khớp nhau |
| 34 | vừa | RADIO thiếu HF2, AM, hàng STBY NAV; AUDIO thiếu VHF3, HF2, INT, CAB, VOICE, RESET | Ảnh G-EUUA và bmi (`radio_audio.jpg`) | Dựng gọn | Xếp lại đủ phím. Phím mới có tên và ghi rõ chưa mô phỏng | Không bắt được cách xếp |
| 35 | vừa | Dầu dự báo tới sân đến lệch 0,8 tấn: MCDU ghi 2,7, thực còn 3,4 | Ghi mỗi phút suốt một chuyến | Ba công thức khác nhau cho ba chỗ | Một công thức cho kế hoạch, MCDU và cảnh báo; giờ lệch dưới 0,1 tấn | `a321_critic` |
| 36 | vừa | Số la bàn ở đỉnh ND cụt nửa; đứng yên vẫn hiện gió | `23_vao_vi_tri` | Khung cắt thấp quá; không xét tốc độ thật | Nâng khung cắt; gió chỉ hiện khi TAS trên 100 kt | `a321_critic` (phần gió) |
| 37 | nhẹ | ISIS kẹt "ATT 1S"; HUD ghi IAS 3 tới 6 kt lúc đứng yên; T.O INHIBIT hiện muộn; BRK MAX đè khung MAN FLX; dải xanh bánh trim phủ hết hành trình | Ảnh lượt chơi 1 | Lặt vặt | ISIS đếm lùi 90 giây; dưới 30 kt hiện "--"; T.O INHIBIT từ ga cất cánh; dải xanh từ 2,5 UP tới 2,5 DN kèm thang CG (mốc CG suy ra, chưa đối chiếu) | `a321_critic` |
| 38 | nhẹ | Câu chữ: VLO XUỐNG/LÊN, "Máy bay ngủ", "bơm chạy không", "Nút này đã ở hết nấc"; dặn đặt QNH ở 11.000 ft dù mực chuyển tiếp là 13.000 | Đọc lại toàn bộ lời dặn | | Viết lại | Không cần |
| 39 | nhẹ | Địa chỉ trang ghi tên thời tiết lạ thì trang chết | `?wx=lowvis` | Gán lại hằng số | Về trời quang | Không cần |

### Vòng 2: chơi lại

| # | Mức | Lỗi | Số đo, ảnh | Nguyên nhân | Cách sửa | Kiểm thử giữ lỗi |
|---|---|---|---|---|---|---|
| 40 | vừa | Chạy đà bằng phím Q/E: máy bay lắc càng lúc càng rộng | Hai lượt chơi lệch tim 13,6 m và 10,3 m; mô phỏng người bấm trễ 0,35 giây lệch 7 tới 17 m | Phím quay cả tay lái mũi (tới 75°) lúc đang đặt ga cất cánh, trong khi bàn đạp thật chỉ bẻ bánh mũi 6° | Từ ga FLX trở lên phím chỉ còn đạp bàn đạp; lăn vẫn như cũ | `a321_critic` (mã cũ 6,2 m, mã mới 4,1 m) |
| 41 | vừa | Hạ cánh bằng phím: giữ S là mũi vọt lên 8°, máy bay bồng rồi rơi | Mô phỏng người bấm trễ 0,35 giây: bồng lên 20,5 ft, còn 123 kt; sáu ca thử chạm trung bình 678 ft/phút | Phím kéo 72% cần khi bằng, quá mạnh so với nhịp bấm của người | Còn 50%: bồng 7,5 ft, sáu ca chạm trung bình 479 ft/phút. Chưa đối chiếu với sidestick thật vì đây là chỉnh cho bàn phím; joystick giữ như cũ | `a321_critic` |
| 42 | vừa | Cả đội xe phục vụ đứng lệch về trước: bệ suất ăn ngoài cửa sau, băng chuyền ngoài cửa hầm hàng, cáp điện hở đầu | Đo trong game: 18 vật đều lệch đúng 1,35 m (`xe_phuc_vu.jpg`). Nhạn 180 lệch 0 | Hạc 220 đậu lùi 1,35 m cho bánh mũi đúng vạch, chỗ đặt xe không lùi theo | Xe và người lùi theo | `a321_critic` |
| 43 | nhẹ | Mép trước cánh trong có vệt răng cưa, một mấu trắng chọc thủng lưng cánh | Ảnh nóc thân; dò tia: đầu thanh giằng càng nhô trên lưng cánh tại x 2,97 | Khe cánh tà trùng mặt với cánh; đầu thanh giằng đặt cao quá | Nâng khe 7 mm, hạ đầu thanh 14 cm | Không bắt được, xem bằng ảnh |
| 44 | nhẹ | Bánh trim kêu lách cách; không có tiếng bơm PTU | Đọc mã phần âm thanh | Dùng chung âm thanh với Nhạn 180 | Tắt tiếng lách cách; thêm tiếng PTU cho khoang khách, buồng lái, ngoài trời. Nhịp và cao độ ước lượng, chưa đối chiếu; chưa nghe bằng tai | `a321_critic` |
| 45 | vừa | Bước qua 10.000 ft: vòng chỉ nút đứng mãi ở đèn đáp trái đã gập, không chỉ sang nút kế | Hai lượt chơi làm theo chỉ dẫn đều mất 8 tới 10 phút ở bước này | Bước không khai báo nấc cần đặt; lời dặn cũng không nói máy bay đang chờ ở 9.000 ft vì ràng buộc của đường bay (ALT CST) | Khai báo nấc, thêm lời dặn về ALT CST | `a321_critic` soát mọi bước |
| 46 | nặng | Sau khi chạm bánh, giữ hướng bằng phím Q/E thì máy bay lắc rộng dần, suýt ra khỏi băng | Lượt đêm mưa: lệch 21,5 m, mũi quay tới 42°; mô phỏng sáu ca lệch 14,5 tới 37 m | Phím là đạp hết cỡ; thả ra mũi còn văng thêm 13° vì không có chân ghìm lại | Trên 40 kt, phím đặt tốc độ quay mũi, thả ra tự ghìm. Sáu ca còn 3 tới 6 m, bằng độ lệch lúc bắt đầu. Joystick đạp thẳng như cũ. Đây là trợ giúp cho bàn phím, máy thật không có | `a321_critic` (mã cũ 27,8 m) |

Người soi nêu nhưng không phải lỗi: leo ở 155 tới 160 kt (mũi chạm giới hạn 18° của SRS vì máy nhẹ); LDG MEMO muộn (chỉ trong bộ thử không có địa hình, nơi độ cao radio đo từ mực biển, nên **kiểm thử không bắt được lỗi độ cao radio khi tiếp cận**); FMA "LAND LOC" (tên biến nội bộ, màn hình gộp đúng); BAT 1, 2 (có bước, nhật ký bắt đầu sau bước đó); đèn đáp và lệch tim lúc chạy đà (do người chơi máy).

Để lại: Đài Liên Khương nhận máy bay ở FL229, tốc độ F và S, lời thoại vô tuyến và bảng cộng dầu trên tờ kế hoạch (dùng chung với Nhạn 180, chưa có tài liệu đối chiếu).

Không coi là lỗi: đèn cảnh báo tắt không đọc được ban đêm; nắp FIRE che một phần nút AGENT (ảnh thật cũng vậy). Để lại vì nhẹ: mép đường lăn gãy khúc theo dữ liệu OSM, người và xe còn thô, chấm lặp trên bê tông.

Nhạn 180 cũng có lỗi 1 (lệch 14 m, hướng 7,7°), 4, 6, 7, 14, 15 và 25. Theo yêu cầu, chỉ ghi lại, không sửa.
