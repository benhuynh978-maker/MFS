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

### Chuyển động cơ khí (soát bằng chuỗi khung hình)

Mỗi chuyển động chụp chuỗi 8 tới 25 khung cách đều, kèm góc và vị trí theo thời gian, nhìn từ ngoài và từ cửa sổ khách. Công cụ: `tools/chuoi.mjs`. Ảnh ghép: `cd_cang.jpg`, `cd_canh.jpg`, `cd_dongco.jpg`, `cd_moi.jpg`.

| # | Mức | Lỗi | Số đo, ảnh | Nguyên nhân | Cách sửa | Kiểm thử giữ lỗi |
|---|---|---|---|---|---|---|
| 47 | nặng | Cánh trái động ngược: cánh tà vểnh lên, tấm cản cụp xuống, cánh tà trước và cánh liệng sai chiều | `cd_canh.jpg` | Nhân dấu bên trái hai lần | Bỏ một lần nhân, chỉ ở Hạc 220 | `a321_motion` |
| 48 | nặng | Càng mũi gập ra sau; càng chính chọc thủng bụng vì không có cửa | `cd_cang.jpg` | Dựng theo Nhạn 180 | Càng mũi gập ra trước, khoét hốc, thêm hai cửa bụng | `a321_motion` |
| 49 | vừa | Càng và cửa chạy cùng lúc, đều đều rồi dừng khựng | Cửa mở 37% thì càng đã rời khoá | Chạy tuyến tính, không chờ nhau | Cửa mở hết, càng chạy, càng khoá, cửa mới đóng. Mất áp thì dừng giữa chừng, thả trọng lực thì cửa để mở | `a321_motion` |
| 50 | vừa | Quạt quay ngược chiều xoắn lá, nhảy tốc độ hình ở 25% N1, dừng khựng sau khi tắt máy | `cd_dongco.jpg` | Dấu quay; hai công thức ghép nhau; giảm tuyến tính | Quay thuận kim đồng hồ nhìn từ sau, đĩa mờ dần, quạt và lõi trôi chậm dần | `a321_motion` |
| 51 | vừa | Cánh cứng đờ, không uốn theo tải | Đầu cánh lệch 0 m giữa đỗ và bay | Chưa làm | Uốn theo tải, có dao động tắt dần; động cơ, đèn đầu cánh đi theo. Đầu cánh nâng 0,82 m lúc bay bằng là số ước | `a321_motion` |
| 52 | vừa | Giảm xóc nhảy 16 cm khi bánh cách đất 0,3 m | Đo `comp` và chỗ bánh | Hai công thức không nối nhau | Duỗi liên tục theo độ hở bánh | Xem chuỗi khung |
| 53 | vừa | Cánh tà, tấm cản, cửa đảo chiều chạy và dừng đột ngột | Tốc độ nhảy từ 0 lên hết ngay một bước | Chạy tuyến tính | Có tăng và giảm tốc; còn một hệ thuỷ lực thì chậm một nửa | `a321_motion` |
| 54 | vừa | Cửa khách, cửa hàng, cửa hút APU, tua bin gió (RAT) không động hoặc không có | `cd_moi.jpg` | Chưa làm | Làm đủ, theo trạng thái hệ thống | Xem chuỗi khung |
| 55 | vừa | Ống lồng rời khi cửa khách còn mở, áp lệch cửa; ở Liên Khương đứng chờ đè lên cánh | `cd_moi.jpg` | Vị trí lấy theo Nhạn 180 | Vị trí riêng; cửa đóng kín mới rời | `a321_motion` |
| 56 | nhẹ | Bàn đạp không động khi đạp lái hay đạp phanh | `cd_moi.jpg` | Chưa làm | Động theo lái, trim, phanh | Xem chuỗi khung |
| 57 | vừa | Bánh mũi lắc răng cưa 5° mỗi 0,7 giây khi máy lái lăn; phím bẻ lái cũng khởi động và dừng đột ngột | Đo góc bánh mũi 12 giây | Lệnh lái nhảy bậc, bánh quay với tốc độ không đổi | Làm mềm lệnh tay lái (trễ 0,2 giây) và lệnh của máy lái | Xem số đo |
| 58 | nhẹ | Đèn đáp dưới gốc cánh luôn thò ra dù đang RETRACT | `cd_moi.jpg` | Không nối với trạng thái đèn | Gập, thả trong 4 giây | `a321_motion` |
| 59 | vừa | Nhìn từ ngoài, cần gạt mưa chìm vào kính nửa vòng quét | Hở tính theo mặt kính cong | Quét trên mặt phẳng, kính thì cong | Cần ngả và nhấc theo mặt kính, hở dưới 3 cm | `a321_motion` |
| 60 | nặng | Dựng máy ở 50 % N1 trên băng mà chạm Q/E thì mũi vọt sang bên 10 tới 13°, máy bay trôi khỏi tim | Lượt gió ngang: lệch 10,7 m, mũi từ 248° tới 261°; mô phỏng 32 ca: đứng lệch 6 m thì trôi tới 24 m, trời lặng cũng bị | Phím còn quay tay lái mũi tới 75° cho tới khi ga lên nấc cất cánh | Ga quá mức lăn (9 tới 11) thì tay lái mũi thu dần còn vài độ, phần còn lại là bàn đạp; sau sửa không ca nào lệch quá chỗ đứng | `a321_critic` |
| 61 | nhẹ | Khoá đai trên ghế trông như quả cầu mạ bóng to bằng nắm tay | Ảnh lượt gió ngang, bảng ghế phải | Đĩa khoá làm trơn cả cạnh nên bóng như cầu | Đĩa dẹt 5 cm, mặt nhôm có gờ xoay, đầu dây sẫm | Xem ảnh |
| 62 | vừa | Hạ cánh bình thường bị báo GLIDE SLOPE ngay trước khi chạm bánh, trừ 6 điểm | Cả hai lượt vòng 3, kêu ở 30 tới 60 ft | Ngưỡng 1,3 chấm giữ nguyên tới 30 ft, trong khi gần sân thì lệch vài mét đã quá ngưỡng | Dưới 150 ft nới dần ngưỡng, theo hướng dẫn EGPWS của Honeywell; độ dốc chưa đối chiếu | `a321_critic` |

Lượt gió ngang (vòng 3): đi đủ từ menu tới tắt máy, 95 ảnh, không lỗi trang. Chạm bánh lệch tim 0,2 m, chạy chậm lại lệch tối đa 7,8 m với gió ngang giật 26 kt. Một lần lăn núm tần số không tới số cần, lần sau được; chưa rõ nguyên nhân, chưa gặp lại.

Lượt huấn luyện (vòng 3, sau khi sửa lỗi 60 và 61): đi đủ từ menu tới tắt máy, 0 lỗi, 92 điểm. Chạy đà lệch tim 1,9 m; chạm bánh 165 ft/phút, lệch 0,8 m; chạy chậm lại lệch 0,9 m. Hai mục trừ điểm: đổi tần số trước khi đài bàn giao (người chơi giả lập vội, lời dặn đúng) và GLIDE SLOPE (lỗi 62).

Bảng điểm. Điểm do người làm tự chấm theo chuỗi khung hình; người chấm mới sẽ chấm lại ở vòng 3. Không xem được video máy thật, nên cột "ngoài đời" chỉ dựa trên tài liệu và ảnh.

| Chuyển động | Ngoài đời | Trước | Sau | Còn lại |
|---|---|---|---|---|
| Cánh tà trước, sau | Hai bên cùng xuống; một hệ thuỷ lực thì nửa tốc độ | 2 | 8 | Số giây mỗi nấc lấy từ nguồn thứ cấp |
| Cánh liệng | Hai bên ngược nhau; mất thuỷ lực thì rủ | 3 | 8 | Thời gian rủ lấy từ nguồn thứ cấp |
| Tấm cản | Phanh gió, phụ lăn, bung khi chạm bánh | 2 | 8,5 | |
| Cánh lái độ cao, bánh lái hướng, cánh đuôi ngang | Theo cần, theo trim | 7 | 8 | |
| Cánh uốn | Cong lên khi mang tải, rung khi xóc | 0 | 7,5 | Độ uốn là số ước, chưa đối chiếu |
| Thu, thả càng | Cửa mở, càng chạy, khoá, cửa đóng | 3 | 8 | Số giây chưa có tài liệu công khai |
| Giảm xóc, chạm bánh | Bánh sau chạm trước, nhún rồi dịu | 5 | 8 | |
| Bánh mũi bẻ lái | Quay êm tới 75° | 5 | 8 | Tốc độ quay chưa đối chiếu |
| Quạt | Quay thuận kim đồng hồ nhìn từ sau, trôi lâu sau khi tắt | 4 | 8 | Số phút trôi chưa đối chiếu |
| Cửa đảo chiều | Bốn cửa bật ra quanh mỗi động cơ | 7 | 8 | |
| Cửa khách, cửa hàng | Cửa khách đẩy ra rồi trượt về trước; cửa hàng mở lên | 1 | 8 | |
| Cửa hút APU | Mở trước khi nổ, đóng sau khi tắt | 0 | 7,5 | Chỗ đặt và chiều mở chưa đối chiếu |
| Tua bin gió | Thò dưới bụng, quay theo gió | 0 | 7,5 | Chỗ đặt ước theo ảnh |
| Đèn chớp, đèn đáp | Chớp đôi; đèn đáp gập dưới cánh | 6 | 8 | |
| Gạt mưa | Quét bám kính, về nghỉ ở mép dưới | 5 | 8 | Nhịp SLOW, FAST chưa đối chiếu |
| Thân chúi, ngóc | Chúi khi phanh, ngóc khi nhấc mũi | 7 | 8 | |
| Xe đẩy, ống lồng | Cửa đóng rồi ống lồng mới rời | 4 | 8 | |
| Cần và bàn đạp buồng lái | Động theo tay người lái | 6 | 8 | |

Ba mục dưới 8 (cánh uốn, cửa hút APU, tua bin gió) vì chưa tìm được số đo hay ảnh đủ rõ, nên không chỉnh thêm theo đoán.

Kiểm thử không bắt được: hình có đẹp không, vật có xuyên nhau ở góc lạ không. Khung hình (fps) của nhóm này **chưa đo được**, vì lúc đo máy đang chạy việc nặng khác (cột CPU 490 tới 700 ms, bình thường khoảng 150). Đo thay bằng số lệnh vẽ: tăng 2,3% trong buồng lái, 2,7% nhìn ngoài; số tam giác lệch dưới 0,1%. Sẽ đo lại fps ở lần kiểm tra cuối.

Khi chụp, trang thử sập hai lần. Cùng kịch bản chạy lại trên bản cũ và bản mới đều sống, bộ nhớ không tăng; các tệp báo sập cùng một địa chỉ trong Chrome và có cả lần từ trước nhóm này. Nhiều khả năng do máy cạn bộ nhớ, chưa chứng minh trực tiếp.

Nhạn 180 cũng có lỗi 47, 48 (càng mũi), 50 (quạt), 52. Chỉ ghi lại, không sửa.

Người soi nêu nhưng không phải lỗi: leo ở 155 tới 160 kt (mũi chạm giới hạn 18° của SRS vì máy nhẹ); LDG MEMO muộn (chỉ trong bộ thử không có địa hình, nơi độ cao radio đo từ mực biển, nên **kiểm thử không bắt được lỗi độ cao radio khi tiếp cận**); FMA "LAND LOC" (tên biến nội bộ, màn hình gộp đúng); BAT 1, 2 (có bước, nhật ký bắt đầu sau bước đó); đèn đáp và lệch tim lúc chạy đà (do người chơi máy).

Để lại: Đài Liên Khương nhận máy bay ở FL229, tốc độ F và S, lời thoại vô tuyến và bảng cộng dầu trên tờ kế hoạch (dùng chung với Nhạn 180, chưa có tài liệu đối chiếu).

Không coi là lỗi: đèn cảnh báo tắt không đọc được ban đêm; nắp FIRE che một phần nút AGENT (ảnh thật cũng vậy). Để lại vì nhẹ: mép đường lăn gãy khúc theo dữ liệu OSM, người và xe còn thô, chấm lặp trên bê tông.

Nhạn 180 cũng có lỗi 1 (lệch 14 m, hướng 7,7°), 4, 6, 7, 14, 15, 25, 47, 48 (càng mũi), 50 (quạt), 52 và 62. Theo yêu cầu, chỉ ghi lại, không sửa.

### Vòng 3: người chấm mới, chưa biết gì về dự án

Người chấm xem 26 ảnh ngày, 10 ảnh đêm buồng lái, 44 chuỗi khung và 50 ảnh thật. Trung bình buồng lái 6,8, thân 6,9, chuyển động 7,15. Điểm chấm **trước** khi sửa các lỗi 63 tới 77; sau khi sửa chưa có ai chấm lại.

| Mục | Vòng 1 | Vòng 2 | Vòng 3 | | Mục | Vòng 1 | Vòng 2 | Vòng 3 |
|---|---|---|---|---|---|---|---|---|
| Khối, tỉ lệ khoang | 5 | 7 | 7 | | Mũi, kính lái | 4 | 6,5 | 7,5 |
| Khung kính | 4 | 6 | 6 | | Tỉ lệ thân | 6 | 8 | 8,5 |
| Bảng chính | 6 | 7 | 7 | | Cửa, cửa sổ | 5 | 6,5 | 7 |
| FCU | 5 | 6,5 | 7,5 | | Cánh | 5 | 7 | 7 |
| Bệ giữa | 5 | 6,5 | 6 | | Đầu cánh | 4 | 7 | 6 |
| Cần ga | 3 | 5 | 6 | | Động cơ | 5 | 6,5 | 7 |
| Bảng trần | 5 | 6,5 | 8 | | Càng | 3 | 5,5 | 6 |
| Ghế | 3 | 4,5 | 6 | | Đuôi | 6 | 7,5 | 6,5 |
| Cần lái cạnh | 5 | 5,5 | 7,5 | | Vật liệu thân | 5 | 6 | 6 |
| Màu | 4 | 6,5 | 7,5 | | Nước sơn | 6 | 8 | 7,5 |
| Vật liệu khoang | 4 | 5,5 | 6 | | | | | |
| Chữ | 5 | 6 | 7,5 | | | | | |
| Ánh sáng | 4 | 6 | 7 | | | | | |

Chuyển động (chỉ vòng 3): cánh tà 7,5; tấm cản 8; thu thả càng 8; chạm bánh và uốn cánh 7; bẻ lái mũi 8; quạt và đảo chiều 7,5; cửa và ống lồng 7; cửa APU và tua bin gió 7; đèn đáp 6,5; gạt mưa 5. Cánh liệng, cần và bàn đạp: ảnh đưa không đủ để chấm.

| # | Mức | Lỗi | Đo hoặc ảnh | Nguyên nhân | Đã sửa | Kiểm thử |
|---|---|---|---|---|---|---|
| 63 | nặng | Bánh càng chính lơ lửng trên mặt đất | Hở 11 cm lúc đậu | Mô hình lực chạm đất ở 3,56 m, chân vẽ chỉ dài 3,42 m | Chân duỗi thêm 13 cm, lốp bẹp 3 cm như bánh mũi | `a321_motion` |
| 64 | nặng | Gạt mưa vượt mép trên kính và lấn trụ giữa | Đầu cần ra ngoài ô kính 8,3 cm | Góc quét và lưỡi dài quá ô kính | Dừng ở 103° (trước là 80°), lưỡi ngắn lại; còn cách mép 4 cm trở lên | `a321_motion` |
| 65 | nặng | Cần phanh gió và cần cánh tà nằm sát hai mép bệ | 10 % và 90 % bề ngang; ảnh thật khoảng 30 % và 67 % | Xếp tấm sai | Đưa về 28 % và 72 %, xếp lại cửa buồng lái, máy in, phanh đỗ, tay quay thả càng theo ảnh | `a321_motion` |
| 66 | vừa | Bánh trim mỏng, chìm | Dày 14 mm, nhô 7,8 cm | | Dày 17 mm, nhô 9,4 cm, vạch trắng rộng hơn. Dày nữa thì che nút của hai tấm nghe | Xem ảnh |
| 67 | vừa | Khung kính dày như cửa tàu, đinh to | Vành sáng 39 mm | | Vành 28 mm, gioăng đen rộng hơn, góc bớt tròn, đinh nhỏ và thưa | Xem ảnh |
| 68 | nặng | Lưng ghế gãy khúc, tấm nắp chiếm nửa lưng, hai dải xanh không có thật | Ảnh Air France, Arlanda | | Vỏ cong liền, nắp nhỏ lại, bỏ hai dải | Xem ảnh |
| 69 | nặng | Tấm chắn đầu cánh hai nhánh đối xứng | Ảnh `Airbus_A321_wingtip_fence` | Mép sau dùng chung công thức | Nhánh dưới ngắn hơn, mép sau gần thẳng đứng | Xem ảnh |
| 70 | vừa | Mảng xám nhọn ở gốc cánh đuôi ngang; chân cánh lái hướng hở dần | Ảnh D-AISV, D-AIRO | | Sơn liền màu thân, chân cánh lái ôm lưng thân, chừa 4 cm | Xem ảnh |
| 71 | vừa | Thả cánh tà: khe quá rộng, vỏ ray và que xả tĩnh điện chọc qua mặt cánh | Ray nhô 10 cm | Vỏ ray quay cả khối; que gắn vào cánh cố định | Nửa trước vỏ ray đứng yên, que dời ra cánh liệng, cánh tà lùi ít hơn | `a321_motion` |
| 72 | vừa | Cửa đảo chiều rách mép, răng cưa trắng | Chuỗi `cham_cang` | Hai má cửa không khép | Khép kín thành khối | Xem ảnh |
| 73 | vừa | Cửa càng mũi bóng như inox, có vân sọc | `cangm` | Dùng chung vật liệu bóng của thân, bóng đổ tự cắt | Sơn mờ, không nhận bóng đổ | Xem ảnh |
| 74 | vừa | Đèn đáp: đốm sáng lệch, mặt đèn vẫn tối | Lệch 4 cm | Điểm sáng không trùng tâm đèn | Đặt đúng tâm, cả mặt đèn sáng | Xem ảnh |
| 75 | vừa | Tua bin gió lòi qua vỏ trước khi cửa mở; cửa trắng trên nền xanh | Chuỗi `rat` 1,17 s | | Cất sâu hơn 34 cm, cửa khép áp vỏ và cùng màu | Xem ảnh |
| 76 | vừa | Ống lồng áp vào khi quạt còn quay 10 tới 14 % | Chuỗi `tatdat_ong` | Chỉ chờ tắt cần nhiên liệu | Hạc 220 chờ cả hai N1 dưới 5 %. Nhạn 180 giữ như cũ | `a321_motion` |
| 77 | nhẹ | Gờ bàn kéo dưới màn hình sáng và nhô ra; hốc trên trần hình tam giác | Ảnh thật | | Gờ sẫm, lùi 18 mm; hốc hình chữ D | Xem ảnh |
| 78 | nặng | Cả cánh thấp hơn thật 0,36 m ở gốc, 0,6 m ở ngoài; kiểm thử và người chấm không bắt được | Đo lưới so với hình 2-2-0 của hãng, bảng số ở `progress.md` | Dựng cánh theo đường thẳng 5,1° từ mốc gốc cánh quá thấp | Nâng theo đường cong `LIFT`, nâng gốc càng, bầu bụng, đèn hạ cánh; động cơ và bánh giữ nguyên | Đo lại lệch 0,02 tới 0,08 m; `a321_motion` |
| 79 | vừa | Tấm chắn đầu cánh cao 1,52 m, hãng 0,97 m | Hình 2-3-0: đỉnh 4,78, đáy 3,80 m so với đất | Ước theo ảnh | Nhánh trên 0,50, nhánh dưới 0,47 m | Đo lại 3,84 tới 4,81 m; `a321_motion` |
| 80 | vừa | Bệ giữa một bề ngang từ đầu tới cuối; hai cụm đài hẹp hơn thân bệ | Mẫu 3D: trước 0,53 m, sau 0,41 m; ảnh thật có thu | Một tấm phẳng 476 mm | Phần trước 496 mm, phần sau 410 mm là tấm riêng; hai cần ở 28 % và 72 % của phần sau | `a321_motion` |
| 81 | vừa | Bánh trim mỏng, vạch trắng nhỏ | Dày 17 mm; mẫu 25 tới 30 mm, ba mảng trắng lớn | Hết chỗ giữa hai cụm đài | Hai cụm đài dời ra 10 mm, bánh dày 25 mm, mảng trắng 5,5 cm | `a321_motion`, xem ảnh |
| 82 | nhẹ | Dưới dải FCU là hốc ngang rồi vách đứng | Mẫu và ảnh thật: mặt tối dốc vào bảng chính | | Mặt dốc từ đáy FCU vào đỉnh bảng, núm gió nằm trên mặt dốc | Xem ảnh |
| 83 | vừa | Gối tựa đầu hẹp, rời khỏi lưng ghế | Rộng 0,39 m; mẫu 0,51 m, ôm liền | | Rộng 0,51 m, có vỏ sau, liền lưng ghế | Xem ảnh |
| 84 | nhẹ | Cần phanh đỗ là thanh vuông; trụ giữa hai bàn đạp mảnh và chìm | Ảnh thật: tay chữ T, trụ hình nêm lớn | | Tay chữ T bo tròn; trụ rộng 0,18 m, sáng hơn | Xem ảnh |
| 85 | nhẹ | Gốc cánh đuôi ngang không có tấm che | Ảnh HB-IOF, HS-VKJ | Vòng 3 bỏ hẳn theo ảnh D-AISV, nơi sơn trùng màu | Tấm đa giác nổi 12 mm, cùng màu sơn, viền khe tối | Xem ảnh |

Người chấm nêu nhưng đo lại thì không sai:
- Tấm cản bên trái mở khi nghiêng phải: chỉ là tên cột trong chuỗi khung. Ca `Nghiêng phải` đo trên mô hình thấy đúng bên.
- Cần ga ở mức không tải nằm quá sau: do góc nhìn. Nhìn từ sau như ảnh mẫu thì đầu cần ở nửa trước.
- Mũi ngóc 5°/s rồi tụt: do máy lái thử nghiệm kéo cần cố định, không phải do máy bay.

Để lại, có lý do:
- Mặt bệ giữa dốc: mẫu dốc từ y 0,504 xuống 0,434, game phẳng 0,412. Chỉ có mẫu nói vậy, chưa đối chiếu được với ảnh hay bản vẽ, nên để phẳng.
- Vây gốc đuôi còn nếp gãy, vật liệu quá sạch, thân phản chiếu yếu, hàng cửa sổ đều tăm tắp: mức nhẹ và vừa, để đợt sau.

## Âm thanh (27-12-2026)

86. (nặng, đã sửa) APU to gấp khoảng 10.000 lần trong mã, đè cả đài và cảnh báo: vòng quay APU của Hạc 220 tính theo phần trăm, mã tiếng chung hiểu là 0 tới 1. Có ca kiểm thử.
87. (vừa, đã sửa) Đài mỗi người nói một mức, lệch tới 10 dB: đưa về cùng độ to.
88. (vừa, đã sửa) Vạch quạt động cơ tính theo 24 cánh, máy này 36 cánh: lớp tổng hợp dự phòng kêu sai cao độ.
89. (nặng, đã sửa) Ống lồng áp theo vạch bến chứ không theo máy bay, đỗ lệch là trật cửa. Có ca kiểm thử lệch trái, phải, trước, sau, xoay mũi.
90. (vừa, đã sửa) Bản thu nổ máy trong buồng lái lẫn lời tiếp viên đọc an toàn.
91. (vừa, đã sửa) PTU sủa quá ngắn, nhịp không theo áp suất.
92. (vừa, đã sửa) Trần âm lượng nền ghìm tiếng động cơ lúc cất cánh; lời phát thanh trong khoang không làm nền lùi.
