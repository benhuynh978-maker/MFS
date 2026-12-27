# progress.md

## Đang ở đâu
Máy bay cũ (tên trong game: Nhạn 180) xong. Đang làm máy bay thứ hai (Hạc 220) trên nhánh `a321`, theo `ke_hoach_a321.md`. Đặc tả ở `systems_a321.md`.

| Bước | Tình trạng |
|---|---|
| 1. Đặc tả, kế hoạch | Đã duyệt |
| 2. Tách code, màn chọn máy bay | Xong. Golden trùng cả 3 ca, 92 kiểm thử đạt, bay trọn chuyến trong Chrome 100 điểm, bản web dựng và nạp được |
| 3. Hệ thống | Xong phần logic. 87 ca kiểm thử riêng, gồm tắt hẳn tới nổ máy rồi về tắt hẳn, và thao tác sai. Đã nối vào game |
| 4. Luật lái, khí động, tự lái | Xong phần logic. 71 ca kiểm thử riêng, gồm 6 chuyến bay trọn không đồ hoạ. Đã nối vào game |
| 5. Buồng lái, màn hình, ngoại hình | Xong. Chọn được Hạc 220 trong tờ kế hoạch. Chuột thật bấm đúng 420/420 nút, máy cũ vẫn 294/294. 285 kiểm thử đạt, golden trùng cả 3 ca, vỏ máy cũ giống hệt bản gốc |
| 6. Quy trình, huấn luyện, chấm điểm | Quy trình, chấm điểm và bay lại xong. Robot bay đủ năm thời tiết, cả 25L và 07R, đều 100 điểm; 6 ca trong `tests/a321_shift.test.js`. Huấn luyện đi bằng chuột và phím thật từ cấp điện tới lúc xin lăn: không kẹt, hai máy đều chạy. Chưa thử bằng chuột: từ lúc lăn trở đi |

### Cách tách
- Mã chung chỉ hỏi máy bay qua `app.P` (hồ sơ logic, `profile.js`), `app.H` (tay lái, `hands.js`), `app.A` (hình và lời, `view.js`). Danh sách ở `src/aircraft/index.js`. `tests/craft.test.js` báo lỗi nếu mã chung nhắc tên nút.
- `src/core/body.js`: thân cứng, càng, gió, tiếp đất dùng chung. Máy bay chỉ đưa hằng số và lực khí động.
- `tools/golden.mjs so`: so băm trạng thái từng giây của máy cũ. Lệch là lỗi, không sửa băm. Muốn thêm trường vào `f`, `ac`, `af`... phải để ở prototype vì mọi thuộc tính riêng đều bị băm.
- Công cụ mới: `tools/doi.mjs` (đổi máy bay, bộ nhớ không phình), `keys.mjs` (phím thật), `joy.mjs` (cần lái giả), `khe.mjs` (khe hở buồng lái), `trees.mjs`, `shadow.mjs` (cây và bóng nháy). Chạy hai Chrome cùng lúc thì đặt `O=1`, `O=2`.

### Rủi ro đang biết
- Mức Rất cao dùng tới khoảng 5,8 GB bộ nhớ (tiến trình GPU 3 tới 4,3 GB). Máy 16 GB đang mở nhiều thứ thì trang có thể sập. Có từ trước, chưa giảm.
- Joystick PXN: mới thử bằng cần giả, chưa thử bằng cần thật.

## Lịch sử máy bay cũ
Xong. Bay được từ lúc nhận ca tới lúc tắt máy. Hai vòng chê sửa đã xong. Ba chuyến trọn vẹn liên tiếp trong Chrome (máy tự lái bấm nút, có tua) đều 100 điểm, không lỗi: trời quang 06:12 25L, mưa 17:24 25L, gió ngang 20:00 25R.

## Cách chạy và cách kiểm tra
- Chơi: bấm đúp `CAT CANH.bat`.
- Kiểm thử lõi: `npm test`. `tests/full_flight.test.js` và `tests/shift.test.js` lâu hơn, nên chạy song song từng tệp.
- `tools/shift.mjs <thời tiết> <đường băng|-> <hỏng hóc|->`: cả ca bay không đồ hoạ, máy tự làm từng bước, in điểm.
- `tools/fly.mjs <thư mục> "<tham số>" [cảnh]`: cả ca trong Chrome, chụp từng chặng.
- `tools/ui.mjs <thư mục> [menu|ck|hoc|train]`: bấm chuột và phím thật qua mọi màn hình.
- `tools/pick.mjs`: trỏ chuột thật vào từng nút trong buồng lái. `tools/hand.mjs <thư mục> to|ldg`: cất cánh, hạ cánh bằng phím thật.
- `tools/play.mjs <thư mục> [a|b]`: checklist đọc sớm, đáp vô tuyến sai rồi đúng, tua J, người đón, nhật ký.
- `tools/see.mjs <thư mục> "<tham số>" "tên|điều kiện|góc|mã"`: máy tự bay tới điều kiện rồi chụp. `tools/fps.mjs`, `tools/prof.mjs`, `tools/cost.mjs`, `tools/mem.mjs`: khung hình, hồ sơ CPU, giá từng nhóm hình, bộ nhớ.
- Dựng lại dữ liệu thế giới (cần `data/work`): `net.py` đường và cầu, `trees.py` mật độ cây, `city_bin.py` nhà.
- `tools/shot.mjs <thư mục> <kịch bản.json>`: chụp góc bất kỳ.

## Việc đã xong
1. Lõi hệ thống: điện, APU, nhiên liệu, động cơ, khí nén, tăng áp, thuỷ lực, cánh tà, càng, phanh, IRS, chống băng, chữa cháy, cảnh báo, autopilot, máy tính bay, radio, transponder. Mọi nút có tác dụng, trừ hai nút OVHT DET (ghi ở systems.md mục 12).
2. Chuyến bay: 16 pha, huấn lệnh có đọc lại, nhật ký chấm điểm.
3. Hình: Tân Sơn Nhất, Liên Khương, buồng lái, máy bay, ảnh vệ tinh toàn tuyến, thành phố, rừng, mây khối, mưa, ngày đêm.
4. Giao diện: màn mở đầu, kế hoạch bay, đi kiểm tra, phần làm quen sáu bước cho lần đầu (`src/app/learn.js`) và nhắc phím lái trong chuyến đầu, huấn luyện, checklist, vô tuyến, bản đồ, chụp ảnh, cài đặt.
5. Âm thanh: tổng hợp bằng WebAudio, giọng đài đọc bằng Piper trên máy, giọng tổ mặt đất và tiếp viên kết xuất sẵn.

## Quyết định
- Chuẩn logic: kiểu 737NG, vì nhiều công tắc riêng nên hậu quả khi sai rõ ràng. Không nêu tên trong game.
- Nút không mô phỏng thì không vẽ (mục 16 của systems.md).
- Liên Khương dựng theo hiện trạng sau khi mở lại 19/8/2026.
- Three.js đóng gói sẵn, không bước build, chạy bằng Node, không cần mạng.
- Chrome trên máy này mặc định dùng card Intel. Tệp .bat mở Chrome với cờ `--force_high_performance_gpu`.
- Máy bay đỗ theo vị trí bến của OpenStreetMap để khớp cảnh (lệch AIP khoảng 35 m ở bến 17, 18).
- Có phím tua nhanh J (tới 16 lần) khi autopilot đang giữ máy bay.
- Khi nhấn F, đầu phi công nghiêng theo bảng để chữ đứng thẳng.

## Còn lại
- [x] Vòng chê sửa 1: điểm người chê hình 6,5 / quy trình 7,5 / cảm giác bay 7 / giao diện 7,5 / nhận ra quê nhà 6. Đã sửa: góc cửa sổ khách, càng và bụng máy bay, PAPI, màu đèn, câu sai trong vô tuyến, tên cỡ dữ liệu FMC, dừng quá vạch bến, đêm (lưới đường phát sáng, xe chạy, trăng, phơi sáng), công trình và cầu Sài Gòn, mặt nạ rừng bị ngược, cụm cây tới 9 km, dải đèn tiếp cận, nhà Đà Lạt, vạch sân đỗ, sương ngày quang, bóng xanh, nhà ga sáng đèn lúc rạng đông
- [x] Đo khung hình ở hai sân, ngày, đêm, mưa, ba mức hình (bảng dưới)
- [x] Vòng chê sửa 2: điểm ngày 7 / hoàng hôn 8 / đêm 7 / mưa 7,5 / quy trình 8 / cảm giác bay 6,5 / giao diện 7,5 / nhận ra nơi chốn 8. Đã sửa 25 điểm: huỷ cất cánh bằng R (nay là Space), khoá liên động ga và đẩy ngược, đồng hồ UTC, tự chuyển điểm FMC khi không ở LNAV, đèn A/P, giọt nước khúc xạ và cần gạt thật, cửa kính khách ướt, số bến sơn trên sân, khe hở trần, đèn buồng lái đêm, nhà phố và cửa sổ đêm, đèn đỏ nhà cao, mây tích, nước sông, sương, máy quay ngoài tránh nhà ga và cây, hạ cánh cứng có hậu quả, góc nhìn mặc định và phím 8, khung vô tuyến gọn
- [x] Ba chuyến trọn vẹn liên tiếp không lỗi. Lần đầu hỏng vì máy tự lái bấm STD ở 10.000 ft lúc leo; đã sửa và làm lại từ đầu
- [x] Đối chiếu các mục ghi K trong systems.md (còn 8 dòng không tìm được nguồn, ghi rõ trong tệp)

## Khung hình (Chrome, 1920x1080, RTX 4050, trung bình / 1% khung chậm nhất)
Cột "bình thường": CPU chạy đủ tốc độ. Mức Cao, 25L, trừ khi ghi khác. Mưa: 16:30, đường băng do gió chọn.

| Chặng | Buồng lái, ngày | Ngoài, ngày | Buồng lái, mưa | Buồng lái, đêm |
|---|---|---|---|---|
| TSN bến | 98 / 70 | 107 / 78 | chỉ đo được lúc CPU hãm | 89 / 46 |
| TSN chạy đà | chỉ đo được lúc CPU hãm | chỉ đo được lúc CPU hãm | 100 / 63 | 93 / 57 |
| LK sát băng | 100 / 63 | 106 / 70 | 98 / 63 | 91 / 61 |
| LK bến | 96 / 66 | 104 / 82 | 96 / 74 | 92 / 77 |

- Mức Thấp, ngày, buồng lái: TSN bến 119 / 75, LK bến 118 / 87. Mức Vừa: 109 / 85 và 111 / 88.
- **CPU tự hãm:** sau nhiều giờ thử, CPU có lúc chậm đi khoảng 2 tới 3 lần (cột CPU của `tools/fps.mjs` trên 300 ms). Khi đó mức Cao trong buồng lái còn 43 tới 44 khung/giây ở mặt đất và 70 tới 82 trên không. Chưa đo mức Thấp của bản cuối trong tình trạng này.
- Đã giảm tải CPU: nội thất buồng lái chỉ đổ bóng ở lớp gần, bóng xa cập nhật thưa hơn khi ngồi buồng lái, ô đất tính độ cao một lần cho cả lưới, bỏ qua nhánh đang ẩn, trả bộ nhớ ảnh màn hình về luồng phụ. Mức Vừa và Thấp giờ giảm cả số ô đất và tần suất vẽ bóng.

## Bản web (Netlify)
- `npm run build` ra `dist/`, `netlify.toml` đã đủ cấu hình. Thử tại chỗ: `node tools/web_serve.mjs`, `tools/web_test.mjs`, `tools/web_prof.mjs`.
- Lần đầu tải 64,5 MB, đi trọn một chuyến ở mức Cao thêm khoảng 95 MB ảnh mặt đất và 1,3 MB tiếng. Tệp lớn nhất 8 MB.
- Giọng đài trên web ghép từ 1.329 cụm thu sẵn (`tools/radio_list.mjs`, `tools/make_radio.py`). Sửa lời trong `src/game/atc.js` thì phải thu lại, `tests/web.test.js` sẽ báo cụm thiếu.
- Không phát hành `voice/` (piper có mã GPL, mô hình gốc Lessac chỉ cho nghiên cứu).
- Vào game lần đầu lâu nhất ở khâu biên dịch shader (khoảng 23 giây khi CPU tự hãm). Đã thử biên dịch trước, chỉ lợi khoảng 10% nên bỏ.

## Có thể xoá
`data/work` (3,9 GB) và `data/raw` (700 MB) chỉ để dựng lại dữ liệu thế giới. Chơi thì không cần. Riêng `data/raw/a321` giữ lại tới khi xong máy bay thứ hai.

## Máy bay thứ hai (PROMPT_A321.md)
Năm điểm của bước 1 đã được duyệt: A321-211 với CFM56-5B3/P, tên trong game "Hạc 220", chuyển tệp máy cũ sang `src/aircraft/ng/`, danh sách chưa làm của đợt 1, dùng FlyByWire làm nguồn thứ cấp chỉ lấy dữ kiện.

### Hệ thống (bước 3), `src/aircraft/a321/systems/`
- `controls.js` bảng 350 nút, `aircraft.js` ghép các hệ. `alerts.js` là dữ liệu thông báo ECAM, `fwc.js` là máy tính cảnh báo. Thêm hỏng hóc: thêm tên vào `ac.fail` và một dòng trong `alerts.js`.
- Kiểm thử `tests/a321_*.test.js` ghi mã nút trong ngoặc vuông ở tên ca. `a321_doc.test.js` báo thiếu nếu một mục "đủ" ở mục 2 tới 11, hoặc bất cứ mục nào cột "Nay" ghi đã làm, mà chưa có ca nào.
- Cột "Nay" trong `systems_a321.md`: 299 đủ, 33 giản lược, 19 chưa làm trên 351 mục. Sửa cột xong thì chạy `node tools/a321_ratio.mjs --ghi`.

### Bay (bước 4), `src/aircraft/a321/flight/` và `avionics/`
- `model.js` khí động, `speeds.js` tốc độ vận hành, `laws.js` luật lái, `afs.js` FCU, tự lái, tự động ga, FMA, `fm.js` phần quản lý chuyến bay, `efis.js` tiếng đọc và GPWS. Cần ga không bao giờ bị mã ghi ngược.
- `tools/a321_crew.mjs [đường băng] [gió kt] [hướng] [mưa mm] [auto|toga]` bay trọn chuyến không đồ hoạ, từ tắt hẳn tới tắt hẳn, khoảng 10 giây.
- `tests/a321_flight.test.js` có 6 chuyến: trời quang, mưa, gió ngang 22 kt, hạ cánh tự động, CONF 3 với TOGA, máy bay nặng trời nóng. Chạm bánh dưới 480 ft/phút, dưới 2 g.
- Số nhìn thấy khi thử, chưa đối chiếu nguồn: hệ số khí động ngoài ba điểm neo tốc độ, quán tính, nhiệt phanh, lực đẩy theo độ cao.
- Hạ cánh tự động với gió ngang 28 kt lệch tâm băng 12 m. Chưa chặn, chỉ ghi lại.

### Hình và tiếng (bước 5), `src/aircraft/a321/cockpit/`, `exterior/`, `view.js`, `hands.js`, `aural.js`
- Khung dựng dùng chung: `src/cockpit/` (bảng, nút, màn hình), `src/exterior/` (thân, cánh, sơn, khoang khách). Máy bay chỉ đưa số đo và bản vẽ.
- `tests/a321_du.js` ghi lại chữ trên màn hình thay cho canvas, `tests/a321_deck.test.js` dùng nó để kiểm PFD, ND, ECAM, MCDU, FCU.
- Công cụ nhận `AC=a321`: `pick.mjs` (chuột), `keys.mjs` (phím). `a321_hand.mjs <thư mục> to|ldg` lái tay bằng phím thật. Trang thử: `?ac=a321`.
- `lean` trong `view.js`: nghiêng đầu khi nhìn sang bệ phải, vì bánh trim che mép bảng RMP 2 và ACP 2.
- Khung hình, mức Cao, 25L ban ngày, CPU đủ tốc độ, trung bình / 1% chậm nhất: bến 74 / 45, lăn 82 / 57, đầu băng 81 / 58, chạy đà 80 / 42 trong buồng lái; bên ngoài 91 / 54, 101 / 75, 95 / 66, 92 / 55.
- Khi CPU tự hãm: tiếp cận 37 / 27, sát băng 37 / 30, bến Liên Khương 39 / 30, dưới mốc 60. Đo hai máy cạnh nhau ở bến lúc đó: Nhạn 180 34 tới 35, Hạc 220 32 tới 34 khung/giây; buồng lái mới tốn thêm khoảng 0,6 ms mỗi khung. Chưa có số các chặng cuối khi CPU đủ tốc độ.
- Chưa nghe thử tiếng bằng tai. Vị trí cửa giữa, cửa hàng, động cơ và cánh đuôi của vỏ ngoài chưa đối chiếu nguồn; trần bay tối ưu trên MCDU là ước lượng.
- Ba ADR đo riêng (`probe` trong `model.js`): quên bao pitot thì chỉ PFD trái sai, ECAM báo IAS DISCREPANCY; tắt thêm một ADR thì ADR DISAGREE và luật Alternate. Chữ và ngưỡng 25 kt của hai thông báo này chưa đối chiếu nguồn.
- Bay lại: `P.redo` cho biết game quay về pha nào và làm lại bước nào. Máy cũ không có `redo`, giữ nguyên như trước. Thử: `node tools/shift.mjs clear 25L - 1 a321 ga`.
- Quên chốt càng thì robot không bay tiếp được tới nơi, nó chỉ biết chuyến bình thường. Người chơi vẫn bay được với càng thả.
- Huấn luyện: khung chỉ nút chỉ đứng ở nút còn thiếu. Bước đặt nhiều nút thì viết `M({ nút: vị trí })`, bước đổi tần số thì `RM(tần số)` trong `procs.js`.
- `node tools/train.mjs <thư mục> a321 TAXI PUSH`: chuột và phím thật đi theo khung chỉ, bắt đầu từ pha bất kỳ (tổ bay máy làm nhanh các pha trước). 30 giây không đổi gì thì báo kẹt và in lý do.
- Nổ máy: bước `m1`, `m2` đọc máy đang chạy ngay lúc đó (`Engine.stable`: có lửa, hết chuỗi nổ, N2 trên 57 %), không dùng `flag.eng1/2`. Đang nổ thì không chỉ vào công tắc. Máy tắt lại dưới đất thì `relight()` đưa về pha PUSH, nhắc bật APU, khí, IGN, MASTER, rồi làm lại NORM, tắt khí, tắt APU. Thứ tự theo nguồn B; nguồn B nổ máy 1 trước và ghi là tuỳ hãng, game giữ máy 2 trước. Mốc 57 % và chữ nhắc là tự đặt, chưa đối chiếu. Máy cũ vẫn dùng `flag.eng1/2` như trước.
- Công tắc hai nấc bấm lần nào cũng đảo. Lần máy 1 hiện XX là do `train.mjs` bấm ENG MASTER 1 hai lần, không phải do game. Giờ mỗi bước nó chỉ bấm một lần, và báo hỏng nếu lúc xin lăn có máy tắt.
- Đừng bọc công cụ Chrome trong `timeout`: hết giờ nó giết cả cây tiến trình, nhìn y như trang sập.
- Vòng chê 1 của phi công khó tính: 25 lỗi, 22 đã sửa, giữ bằng `tests/a321_critic.test.js`. Chính: dầu còn lại khi tới báo giả lúc tiếp cận, màu LAND ASAP, mất G+Y hoặc cả hai AC BUS thì Alternate, SPEED BRK theo N1, bỏ cất cánh thì A/THR ngắt, quá tốc mà ghìm cần thì hết dao động, thả cần ở alpha prot thì giữ alpha prot tới khi đẩy cần, chạy quá cuối băng 60 m là tai nạn.
- Vòng chê 2, người mới, thử hỏng hóc: 24 lỗi, 22 đã sửa, giữ trong cùng tệp kiểm thử. Chính: AP bật mà hỏng một máy thì FAC tự quay RUD TRIM (`rudder()` trong `afs.js`), trước đó máy bay trượt cạnh rồi rơi; nổ lại bằng gió; A/THR nhả do hỏng thì THR LK; SRS, FLX, green dot, EO CLR khi còn một máy; phanh tự động giữ tới dừng, đạp phanh mới nhả; V/S không bỏ tốc độ; ECAM gộp thông báo; radar mưa hết ô bàn cờ.
- `rudder()` chỉ trim khi lực đẩy hai bên lệch quá 12 kN, còn cân thì trả về 0. Bản đầu cộng dồn cả góc trượt do gió giật nên chuyến gió ngang chạm bánh lệch 11 m; ca `gio` trong `a321_shift.test.js` giữ lỗi này.
- Một việc ECAM trong `alerts.js` là `[tên, hành động, đã xong?, điều kiện hiện?]`. Hỏng cả hai máy là `engDual`.
- Vòng 2 không sửa: nhãn bảng trần ở góc toàn cảnh (đã có phím 2 nhiều góc); T/D trên F-PLN khi mực bay cao hơn máy bay với tới (đã có tin CRZ ABOVE MAX FL). Phi công nói không chắc nên để nguyên: APU không nổ được khi chỉ còn điện khẩn cấp.
- Chưa đối chiếu nguồn, làm theo lời phi công: nổ lại bằng gió từ khoảng 240 kt, 300 kt trong ENG DUAL FAILURE, giữ RCL 3 giây, trần REC MAX, chữ LDG DIST PROC và danh sách INOP khi mất thuỷ lực, việc phải làm khi cháy động cơ dưới đất, tốc độ quay RUD TRIM.
- Cánh đuôi đứng dựng lộn mặt trong mã chung. `fin.flip` sửa cho Hạc 220. Nhạn 180 vẫn lộn mặt và vây lưng hở, để nguyên vì máy cũ phải giữ như trước.
- Phím 2 của Hạc 220 có nhiều góc bảng trần, nhấn lại trong 12 giây thì sang cụm kế. Khai trong `LOOKS` của `view.js`: mảng nhiều góc thì `preset` tự xoay vòng.
- Còn để đó: phi công chê răng cưa bóng trên nóc thân và vài hồ nước trắng bệch, viền răng cưa từ FL230. Chụp lại ở ba góc trên FL225 không thấy, chưa sửa.
- Còn để đó: tải chạm bánh ở 157 fpm đọc 1,31 g, do độ cứng càng, chưa có nguồn để chỉnh. Chưa đối chiếu nguồn: màu LAND ASAP theo từng hỏng hóc, mất A/THR khi chỉ còn điện khẩn cấp, 30 giây sau chạm bánh sang DONE, ngưỡng nhả alpha prot (đẩy quá nửa cần, hoặc nửa giây).
- `node tools/ba_chuyen.mjs <thư mục> [a321|ng] [clear,rain,xwind]`: bay liền nhiều chuyến trong cùng một trang Chrome, bắt lỗi trang và chụp báo cáo từng chuyến.
- TCAS mới có chế độ và memo, chưa có máy bay khác trên trời để hiện.

### Git
- Nhánh `a321` ở máy, chưa đẩy lên GitHub. `main` vẫn ở `d2d45ee`, thẻ `truoc-a321` cũng ở đó.
- `PROMPT_A321.md` được loại khỏi git qua `.git/info/exclude`.
- Commit dùng email ẩn danh dạng noreply của GitHub, không dùng email thật.

### Cách làm từ 2026-12-25
- Lỗi logic thử bằng Node. Chrome chỉ cho hình, chuột, phím, âm thanh. Lệnh dài chạy nền. Gom lỗi sửa một lượt.
- Một lỗi thử 3 cách chưa ra thì ghi vào đây rồi làm việc khác.
- Trước mỗi commit: đủ bộ kiểm thử và golden 3 ca.

### Mở session mới
1. Đọc `PROMPT_A321.md`, tệp này, `ke_hoach_a321.md`, `systems_a321.md`, rồi `DESIGN.md` trước khi làm giao diện.
2. `npm test` tự chia phần chạy song song: khoảng 30 giây khi CPU chạy đủ tốc độ, tới 210 giây khi CPU tự hãm.
3. Đụng tới mã chung thì chạy `tools/golden.mjs so` cho đủ ba ca.
4. Nguồn đã tải nằm trong `data/raw/a321/` (git bỏ qua). Đừng xoá `data/raw` khi chưa làm xong máy mới.

## Nâng độ giống thật buồng lái và thân Hạc 220

Vòng chấm 1 (trước khi sửa). Cột 1 mình tự chấm, cột 2 do một agent mới chấm độc lập, lấy điểm thấp hơn.

| Buồng lái | Tự | Độc lập | Lấy | | Thân | Tự | Độc lập | Lấy |
|---|---|---|---|---|---|---|---|---|
| Khối, tỉ lệ | 5 | 5 | 5 | | Mũi, kính lái | 5 | 4 | 4 |
| Khung kính | 5 | 4 | 4 | | Tỉ lệ thân | 6 | 7 | 6 |
| Bảng chính | 6 | 6 | 6 | | Cửa, cửa sổ | 5 | 5 | 5 |
| FCU | 5 | 5 | 5 | | Cánh | 6 | 5 | 5 |
| Bệ giữa | 5 | 5 | 5 | | Đầu cánh | 4 | 5 | 4 |
| Cần ga, bánh trim | 3 | 3 | 3 | | Động cơ | 5 | 5 | 5 |
| Bảng trần | 5 | 5 | 5 | | Càng | 4 | 3 | 3 |
| Ghế | 3 | 3 | 3 | | Đuôi | 6 | 6 | 6 |
| Sidestick | 6 | 5 | 5 | | Vật liệu | 6 | 5 | 5 |
| Màu | 4 | 5 | 4 | | Nước sơn | 7 | 6 | 6 |
| Vật liệu | 5 | 4 | 4 | | | | | |
| Chữ nhãn | 6 | 5 | 5 | | | | | |
| Ánh sáng | 4 | 4 | 4 | | | | | |

Đợt sửa buồng lái: đặt lại mắt, ô kính, đường bao mũi theo bản vẽ hãng (mắt cách mũi 2,41 m); bảng chính hạ thấp nằm dưới mái che, dải FCU nhô về phía phi công và chạy hết bề ngang; trần, vách, khung kính xanh xám; bảng trần có dầm đen, đường sơ đồ xanh lá, nắp đỏ; cần ga, bánh trim, ghế, sidestick, bàn đạp dựng lại; núm xám nhạt; đêm có chữ hổ phách và ánh hắt. Mã nút không đổi, trỏ chuột 420/420 và 294/294.

Đợt sửa thân: vị trí cửa, cửa hàng, cửa sổ, động cơ, cánh đuôi, ngọn cánh theo bản vẽ hãng; kính lái cạnh thẳng có cột trắng, khe giữa hai kính trước khoảng 8 cm; vây lưng liền, chụp ống xả APU, que xả tĩnh điện; động cơ có môi hút, đường ghép, lõi xả, hai vây; càng chính có cửa cong gắn chân, càng mũi khép cửa trước khi đã thả; chữ hãng gom giữa cửa 1 và 2, dải xanh bụng bắt đầu sau mũi. Mã chung `airframe.js` chỉ thêm `gear.split` và móc `legDoor`, mặc định như cũ nên Nhạn 180 không đổi.
- Kính trước gần như quay mặt về phía mũi: thu cạnh theo (ngang, cao), không theo (dọc, cao), nếu không khe giữa phình rộng.

Vòng chấm 2 (sau `945d554` và `03a54c2`). Agent mới khác, không biết gì về dự án. Lấy điểm thấp hơn, tức cột độc lập ở mọi hạng mục.

| Buồng lái | Tự | Độc lập | | Thân | Tự | Độc lập |
|---|---|---|---|---|---|---|
| Khối, tỉ lệ | 8 | 7 | | Mũi, kính lái | 8,5 | 6,5 |
| Khung kính | 8 | 6 | | Tỉ lệ thân | 9 | 8 |
| Bảng chính | 8 | 7 | | Cửa, cửa sổ | 8,5 | 6,5 |
| FCU | 8 | 6,5 | | Cánh | 8 | 7 |
| Bệ giữa | 8 | 6,5 | | Đầu cánh | 8 | 7 |
| Cần ga, bánh trim | 8 | 5 | | Động cơ | 8 | 6,5 |
| Bảng trần | 7 | 6,5 | | Càng | 7 | 5,5 |
| Ghế | 7 | 4,5 | | Đuôi | 8,5 | 7,5 |
| Sidestick | 8 | 5,5 | | Vật liệu | 8 | 6 |
| Màu | 8 | 6,5 | | Nước sơn | 8 | 8 |
| Vật liệu | 7,5 | 5,5 | | | | |
| Chữ nhãn | 7 | 6 | | | | |
| Ánh sáng | 7,5 | 6 | | | | |

Lượt sửa cuối theo vòng 2 (chưa có người chấm lại, vì đã hết hai vòng):
- Buồng lái: hai đầu dải dưới kính chắn từng che dòng FMA trên PFD khi nhìn từ ghế, nay thấp và ít bẻ hơn nên thấy trọn. Tay nắm cần ga thu còn khoảng 0,75, hai cần sát nhau, nhãn nấc và vùng REV ra phía ngoài. Vỏ ghế hình thang xám có nắp, nhãn áo phao, hốc tay cầm. Sidestick cổ thon đầu phình, nút đỏ ở mặt trong. Khung kính phẳng có vít, hết nhăn. Nút trần có viền sáng, nhãn to hơn, bớt rãnh đen. Đồng hồ ba cửa sổ. Bảng vô tuyến không còn bị bánh trim che. Đêm hổ phách, bớt ánh trăng lọt vào bệ.
- Thân: mép kính trước thẳng khi nhìn chính diện, gạt nước thẳng, ô tĩnh áp viền đỏ, cửa 2 và 3 thấp hơn, cửa sổ có viền và rèm, lõi xả theo bản vẽ, giá treo rõ hơn, mép trước cánh kim loại, vỏ ray dẹt hông, hốc bánh chính luôn kín, cửa càng mũi ngắn, ống xả APU to hơn, sơn trắng lạnh. Bớt sọc bóng bằng cách tắt đổ bóng ở các tấm mỏng.
- Mã chung: `mat.js` thêm `uDir` (mặc định 1, Nhạn 180 như cũ).
- Còn thấy: vệt sáng ngang mặt sân ban đêm nhìn từ ghế (cảnh sân bay, có từ trước), chưa sửa.

Kiểm tra cuối trên bản `0ad8007`:
- Kiểm thử 321 đạt, 0 hỏng; golden 3 ca trùng.
- Trỏ chuột từng nút: Hạc 220 420/420, Nhạn 180 294/294. Chạy sau khi sửa buồng lái lượt cuối, trước khi chỉnh lõi xả động cơ (chỉ đụng thân).
- Khung hình, 4 cảnh × 2 lượt xen kẽ, CPU không hãm: buồng lái 102,1 → 100,1 (giảm 2,0 %), nhìn ngoài 116,8 → 117,8.
- Ba chuyến liền cùng một trang Chrome, tổ bay máy lái, đều 100 điểm, 0 lỗi trang: trời quang 183 fpm, 1,37 g, lệch tim 0,2 m; mưa 150, 1,29, 0,1; gió ngang 309, 1,66, 3,9.
- Bản web dựng lại 286,1 MB, bay trọn một chuyến mỗi máy: 100 điểm, 0 lỗi, 0 tệp thiếu.
- Chụp lại phím nhìn 1 tới 8 (phím 2 đủ bảy góc) ban ngày: đúng chỗ, không gì che màn hình.
- Trong ảnh của `ba_chuyen.mjs` màn hình có thể còn SELF TEST lúc đã cất cánh: tự kiểm tra tính theo giờ thật 6 tới 8 giây, còn công cụ tua khoảng 400 lần. Không phải lỗi.

## Hạc 220: chuyển động cơ khí (26-12-2026)

Đã xong: soát bằng chuỗi khung hình, sửa lỗi 47 tới 59 trong `loi_hac220.md`, kèm bảng điểm và 11 ca `tests/a321_motion.test.js`. 348 ca đạt, golden 3 ca trùng.

Mã mới: `systems/move.js` (tăng, giảm tốc), `exterior/motion.js` (uốn cánh, cửa bụng, tua bin gió, cửa APU, đĩa quạt, gạt mưa bám kính). Công cụ chụp chuỗi: `tools/chuoi.mjs`, hàm `mo(thư mục, tham số)` trả về `clip({ten, T, n, views, viec, ghi})`.

Còn lại, theo thứ tự:
1. Âm thanh: chờ tệp trong `D:\CatCanh-amthanh` (danh sách ở `DANH_SACH.md`). Chưa có thì giữ tiếng tổng hợp.
2. Chơi lại trên mã mới: gió ngang, huấn luyện (`tools/choi.mjs`).
3. Vòng 3: một người chấm mới chấm buồng lái, thân, chuyển động bằng chuỗi khung.
4. Kiểm tra cuối: `tools/pick.mjs` cả hai máy, `tools/ba_chuyen.mjs`, `npm run build` rồi `tools/web_test.mjs`, fps so với `9c8dde3` (chưa đo được vì máy bận).

Lệnh:
- Trước mỗi commit: `npm test` (348 ca) và `node tools/golden.mjs so` (3 ca phải trùng), chạy cùng lúc được, khoảng 2 tới 5 phút tuỳ máy.
- Bản đồ mã nguồn: `python -X utf8 tools/bando.py` (Python có cài `graphifyy`), khoảng 12 giây, ghi vào `graphify-out/` ngoài git. Chạy lại sau mỗi nhóm sửa.
- Tra trước khi đọc tệp: `graphify def TÊN`, `callers TÊN`, `outline TỆP`, `importers TỆP`, `section "Tiêu đề"`, `query "..." --budget 1500`. Đặt `PYTHONUTF8=1` cho chữ tiếng Việt. Cạnh ghi INFERRED là đoán theo tên, phải mở mã xem lại.
- Chơi thử: `O=4 node tools/choi.mjs <thư mục ra> <clear|xwind|rain|lowcloud|haze> <dawn|morning|noon|dusk|night> <line|train>`, khoảng 50 phút.

## Hạc 220: vòng 3, kiểm tra cuối và so với mẫu 3D (26-12-2026)

Đã xong: lỗi 60 tới 77 (commit `d935662`), 355 ca đạt, golden 3 ca trùng. Trỏ chuột Hạc 220 448 nút, Nhạn 180 294 nút, sai 0. Ba chuyến máy lái liền (quang, mưa, gió ngang) đều 100 điểm, 0 lỗi trang. Bản web 286,9 MB, bay trọn chuyến mỗi máy 100 điểm, thiếu 0 tệp. Fps so với `9c8dde3`: chưa có số tin được vì CPU máy lúc đo 300 tới 440 ms (cần khoảng 150 ms).

### Mẫu dùng làm thước

- Tệp ở `a320/a320_cockpit_2/`, ngoài git. Giấy phép CC-BY-4.0. Là đời neo, cánh cong đầu, động cơ khác, thân ngắn hơn, nên chỉ lấy số đo; không chép lưới hay ảnh vào game.
- 537.648 tam giác, 135 lưới, 13 vật liệu, 40 MB hình, 3,8 MB ảnh, không có hoạt ảnh. Vỏ Hạc 220 khoảng 81 nghìn tam giác.
- Tỉ lệ 4,123, dời y 0,404 m. Sau khi quy: thân 4,20 × 3,97 m, bản vẽ hãng 4,14 × 3,95.
- Lệch nhau thì tin bản vẽ hãng (Aircraft Characteristics 3/2022, mục 2-2-0 và 2-3-0) rồi ảnh thật, sau cùng mới tới mẫu.

### Số đo, mét

Buồng lái dùng toạ độ khoang game: x sang phải, y lên, z về sau.

| Bộ phận | Mẫu | Hạc 220 | Đối chiếu |
|---|---|---|---|
| Mặt dốc tối dưới dải FCU | y 0,98 (z -0,32) xuống 0,88 (z -0,50) | không có; đáy FCU 0,952, bảng chính bắt đầu ngay 0,885 | ảnh thật có |
| Mặt bảng chính | z -0,61 ở y 0,86, nghiêng ra -0,52 ở y 0,56 | đỉnh y 0,885, z -0,557 | ảnh thật có hốc sâu |
| Gờ dưới hai màn | y 0,70 tới 0,64, z -0,45 tới -0,40 | chưa đo | |
| Bệ giữa, phần trước | rộng 0,53 | rộng 0,496 | |
| Bệ giữa, phần sau từ z 0,10 | thu còn 0,41, hết ở z 0,40 | không thu | ảnh thật có thu |
| Mặt bệ | dốc: 0,504 (z -0,34), 0,485 (-0,20), 0,462 (-0,06), 0,431 (0,08), rồi phẳng 0,434 | phẳng 0,412 | |
| Bánh trim | x ±0,09, dày 0,025 tới 0,03, dây cung 0,24, đỉnh y 0,56, ba mảng trắng lớn | x ±0,0745, dày 0,017, bán kính 0,138 | |
| Cần phanh gió, cần cánh tà | x -0,08 và +0,08 | chưa đo | |
| Cần phanh đỗ | tay chữ T | núm xoay | ảnh thật chữ T |
| Trụ bàn đạp | khối nêm lớn giữa hốc chân | không có khối nêm | ảnh thật có |
| Ghế: gối tựa | rộng gần bằng lưng ghế (0,51), ôm liền qua mép trên | gối rời, hẹp hơn | ảnh thật như mẫu |
| Tay vịn ghế | y 0,654 | chưa đo | |
| Trụ giữa kính | rộng 0,11 | chưa đo | |

Vỏ, cao so với mặt đất, máy đứng yên:

| Bộ phận | Bản vẽ hãng, 93,9 t | Hạc 220 | Mẫu |
|---|---|---|---|
| Tấm chắn đầu cánh, đỉnh | 4,73 tới 4,76 | 4,69 | không có tấm chắn |
| Tấm chắn đầu cánh, đáy | 3,76 tới 3,84 | 3,17 | |
| Tấm chắn cao tổng cộng | 0,97 | 1,52 | |
| Đầu cánh ở x 16,5 | khoảng 4,2 (suy từ hình vẽ) | 3,69 | 4,64, nhưng càng của mẫu đang duỗi |
| Đầu cánh đuôi ngang | 5,34 tới 5,37 | 5,48 | |
| Đáy vỏ động cơ (CFM 5B) | 0,59 tới 0,60 | 0,62 | |
| Đỉnh cánh đuôi đứng | 11,85 tới 11,97 | 11,79 | |
| Vệt bánh chính, mép ngoài | 8,97 | 8,90 | 8,98 |

- Cánh Hạc 220 so với thân thấp hơn mẫu 0,49 m ở x 8, 0,57 ở x 14 và 0,64 ở x 16,5; ở gốc (x 3) thấp hơn 0,13.
- Mũi: Hạc 220 tròn hơn mẫu ở 1 m đầu, đỉnh cao hơn 7 tới 9 cm.
- Gốc cánh đuôi ngang: mẫu và ảnh thật HB-IOF, HS-VKJ có tấm che đa giác quanh gốc; D-AISV, D-AIRO sơn trùng màu thân nên khó thấy. Vòng 3 đã bỏ mảng này theo hai ảnh sau, nên trả lại dạng nổi nhẹ, cùng màu thân.

### Làm tiếp

1. Gửi báo cáo so mẫu, rồi sửa một lượt: cánh và tấm chắn đầu cánh, khoang tối dưới FCU, bệ dốc và thu hẹp, bánh trim, cần phanh đỗ, trụ bàn đạp, ghế, tấm che gốc đuôi.
2. Chụp xem ảnh, đủ kiểm thử và golden, commit, trỏ chuột lại, dựng web, đo fps lúc máy rảnh.
3. Dọn `D:\CatCanh-tam\v3` và worktree `wt`, báo cáo cuối.

Script đo và ghép ảnh: `D:\CatCanh-tam\viec\do_mau` (`ve.py`, `do2.py` tới `do6.py`).

Đường viền cánh nhìn từ trước, cao so với đất (hình 2-2-0 của hãng, đo ở nét vẽ; Hạc 220 đo từ lưới):

| Cách tim, m | Hãng, mép trên / dưới | Hạc 220 trước sửa | Thiếu ở mép trên |
|---|---|---|---|
| 2,6 | 3,29 / 2,57 | 2,93 / 2,09 | 0,36 |
| 7,5 | 3,69 / 3,35 | 3,13 / 2,71 | 0,56 |
| 10 | 3,88 / 3,62 | 3,31 / 2,96 | 0,57 |
| 13 | 4,12 / 3,94 | 3,53 / 3,26 | 0,59 |
| 16 | 4,36 / 4,26 | 3,75 / 3,56 | 0,61 |

Thân thì đúng (đỉnh 5,92, hãng 5,94), nên phải nâng cả cánh, giữ nguyên động cơ và bánh. Đáy vỏ ray cánh tà của hãng: 2,63 (ray 2), 3,06 (ray 3), 3,40 (ray 4).

Đã sửa trong mã (chưa commit): nâng cánh (`LIFT` ở `form.js`, tham số `up` của `wing()` mặc định 0), gốc càng chính lên -0,55, đèn hạ cánh, bầu bụng, tấm chắn `FH`. Đo lại: mép trên cánh lệch hãng 0,02 tới 0,08 m, tấm chắn 3,84 tới 4,81 m. Tiếp: buồng lái (khoang tối dưới FCU, bệ, bánh trim, phanh đỗ, trụ bàn đạp, ghế), tấm che gốc đuôi.

### Đã sửa theo số đo (26-12-2026, chiều)

| Bộ phận | Trước | Nay |
|---|---|---|
| Cánh, mép trên so với hãng | thấp hơn 0,36 tới 0,61 m | lệch 0,02 tới 0,08 m |
| Tấm chắn đầu cánh | cao 1,52 m | 0,97 m |
| Bệ giữa | 496 mm suốt | trước 496, sau 410 mm (tấm `ped` và `pedA`) |
| Hai cần sau bánh trim | cách tim 105 mm | 90 mm, 28 % và 72 % của phần sau |
| Bánh trim | tim 74,5 mm, dày 17 | tim 79 mm, dày 25, mảng trắng 5,5 cm |
| Gối tựa đầu | rộng 0,39 m, rời | 0,51 m, liền lưng ghế |
| Trụ bàn đạp | rộng 0,14 m | 0,18 m |
| Dưới FCU | hốc ngang rồi vách đứng | mặt tối dốc vào đỉnh bảng chính |
| Phanh đỗ | thanh vuông | tay chữ T |
| Gốc cánh đuôi ngang | trơn | tấm che đa giác nổi 12 mm |

Không theo mẫu: mặt bệ dốc (chỉ mẫu có, chưa đối chiếu), mũi tròn hơn 7 tới 9 cm ở 1 m đầu (chưa đối chiếu).

### Kiểm tra cuối trên bản `b6e2e9b` (26-12-2026)

- 357 ca đạt, golden 3 ca trùng. Trỏ chuột Hạc 220: 448 nút, sai 0. Nhạn 180 trỏ trên `d935662`: 294 nút, sai 0 (mã nút của nó không đổi từ đó).
- Ba chuyến máy lái liền (quang, mưa, gió ngang): đều 100 điểm, 0 lỗi trang.
- Bản web 287,0 MB, 6056 tệp; mỗi máy bay trọn một chuyến 100 điểm, thiếu 0 tệp.
- Fps so với `9c8dde3`, đậu ở bến, 6 cặp xen kẽ: buồng lái 38,0 so với 39,0 (-2,6 %), ngoài 43,5 so với 44,2 (-1,6 %). Máy đang tự hãm (CPU 240 tới 464 ms, bình thường 150) nên số tuyệt đối thấp. Lệnh vẽ trong buồng lái 142 so với 140, tam giác bằng nhau. Các chặng khác chưa đo được số tin được.

### Âm thanh Hạc 220 (27-12-2026)

- `src/aircraft/a321/sound.js`: `mix()` là bảng trộn thuần (thử bằng Node), `Sound` là bộ phát. Ưu tiên `assets/rieng/a321` (71 tiếng cắt từ tệp người chơi, **ngoài git, không vào bản web** vì là tiếng trích từ video và phần bổ trợ có bản quyền), rồi `assets/sfx` (18 tiếng tự chế, có trong git), thiếu cả hai thì lớp tổng hợp cũ chạy thay từng phần. Nhạn 180 không dùng.
- Dựng lại: `.venv/Scripts/python -X utf8 tools/am_thanh.py` (cắt, ghi rõ tệp và giây) và `tools/che_tieng.py` (tự chế). Thu tiếng thật trong game: `O=1 node tools/nghe.mjs <thư mục> a321 09,13`.
- Độ to đo trong game (LUFS, chung 80, vô tuyến 85): buồng lái có điện -40, nổ máy -30 tới -38, chạy đà -24, thả càng -28, bay thấp -29. Đài và lời máy -15 tới -20. Khi có đài hoặc cảnh báo, nền nhường 6 dB.
- Tiếng tốn thêm khoảng 0,1 ms mỗi khung. 364 ca đạt, golden 3 ca trùng. Bản web 287,5 MB, Hạc 220 trọn chuyến 100 điểm, thiếu 0 tệp.
- Chưa ai nghe bằng tai: mọi kết luận dựa trên phổ, độ to và máy chép lời. Chờ người chơi duyệt bản nghe thử ở `D:\CatCanh-tam\nghe-thu`.

### Bốn điểm sau khi người chơi nghe duyệt (27-12-2026)

- Nổ máy: bản thu buồng lái cũ (London) lẫn lời tiếp viên và chỉ có tiếng từ 15,5 % N2. Đã lọc lời (`bogiong()` trong `tools/am_thanh.py`, máy chép lời không còn nghe ra chữ nào) và thêm sáu tiếng tự chế `st_*`: van mở, khí thổi, rô to rít theo N2, bén lửa, buồng đốt rền, van đóng ở 50 % N2. Tiếng nghiêng về bên máy đang nổ (chênh khoảng 10 dB trong buồng lái); ngoài trời máy gần hơn thì to hơn. Buồng lái đo trong game: trước -37, sau -26 tới -28 LUFS.
- Cần ga: trần nền cũ -23 LUFS đúng là có ghìm. Giờ lúc im lời trần là -16,5; có đài, cảnh báo hay phát thanh thì `lui()` dìm nền về dưới -25. Cất cánh, mỗi máy: trước -28, sau -20.
- PTU: `Hydraulics.pulse()` mô phỏng van mở ở 500 psi, đóng khi bù xong, áp rò xuống thì mở lại. Nhịp 0,41 giây đo từ bản thu của người chơi; hơi đầu hú liền khoảng 3,6 giây. Bơm động cơ nay tới quanh 30 % N2 mới tự gánh nổi, nên PTU chạy 29 giây (trước 14). Khoá thêm 40 giây sau khi cửa hàng chạy (nguồn phụ, chưa đối chiếu). Ngưỡng đóng van, nhịp khi chỉ có bơm điện vàng là ước.
- Ống lồng: `src/world/dock.js` tính cửa từ vị trí, hướng thật của máy bay; `Ops.ngam()` xét tầm với rồi mới cho vào, quá tầm thì mặt đất báo. Bến 3 Liên Khương: dài 14 tới 28,8 m, lệch chỗ chuẩn tối đa 10 m, xoay tối đa 30 độ (giới hạn là ước). Máy không khai `door` trong `ground.bridge` thì giữ cách cũ.
- 370 ca đạt, golden 3 ca trùng.

### Còn lại

- Người chơi duyệt tiếng. Lời DUAL INPUT, BANK ANGLE, PITCH, thử GPWS vẫn là giọng máy đọc vì nguồn thiếu hoặc bị cắt cụt.
- Sau lỗi 63 tới 85 chưa có ai chấm điểm lại.
- Đã push nhánh `a321` tới `2c8cdac`. Các commit sau đó chưa push.
