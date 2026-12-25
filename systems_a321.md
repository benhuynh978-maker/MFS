# systems_a321.md: đặc tả máy bay thứ hai

Đây là đặc tả gốc của máy bay thứ hai. Code trong `src/aircraft/a321/` phải khớp với tệp này và kiểm thử đọc cột "Mã". Tên thật của máy bay và động cơ chỉ xuất hiện trong tài liệu dự án, không xuất hiện trong game.

**Chuẩn tham khảo:** A321-200, biến thể A321-211, động cơ CFM56-5B3/P, đầu cánh kiểu hàng rào (không phải sharklet), một bình nhiên liệu giữa, không có bình phụ trong khoang hàng, APU 131-9[A], bản trọng lượng 011 của EASA.

**Trạng thái lúc này:** xong bước 3, tức là phần logic của các hệ thống (mục 2 tới 11), động cơ, cánh tà, càng, phanh và máy tính cảnh báo, đã chạy qua kiểm thử. Chưa có luật lái, máy tính bay, màn hình và buồng lái. Cột "Đích" là mức cam kết cho đợt 1, cột "Nay" là mức đang có.

## 0. Cách đọc

### Nguồn
| Ký hiệu | Nguồn | Loại |
|---|---|---|
| T | EASA TCDS EASA.A.064, bản 63, 24/11/2026, phần A321 | Chính thức, đúng loại máy bay |
| TE | EASA TCDS E.003, bản 06, CFM56-5B | Chính thức, đúng động cơ |
| M | FAA MMEL A-320, bản 31 (bản nháp công khai), có mục riêng cho A321 | Chính thức. Cho biết thiết bị nào có trên máy bay, không mô tả hết tác dụng |
| C | Airbus A321 Aircraft Characteristics, bản 3/2022 | Tài liệu của nhà sản xuất, đúng loại |
| S | Bài trong tạp chí Airbus Safety First (nhiên liệu, xoay mũi, flare, tốc độ) | Của nhà sản xuất, đăng công khai |
| A1 | AAIB AAR 1/2021, A321-211 G-POWN | Báo cáo điều tra, đúng biến thể |
| A2 | AAIB 7/2016, A321-231 G-EUXF | Báo cáo điều tra, cùng khung, khác động cơ |
| A3 | AAIB 5/2001, A321 D-AIRE | Báo cáo điều tra |
| A4 | AAIB 12/2011, A321-211 G-NIKO, CFM56-5B3/P | Báo cáo điều tra, đúng biến thể và động cơ |
| A5 | AAIB 9/2017, A319-111 G-EZEW | Báo cáo điều tra, logic slats và flaps, số của A319 |
| N | NTSB AAR-10/03, A320 N106US | Báo cáo điều tra, A320 |
| FA | FAA Special Conditions cho A320 (luật điều khiển) | Chính thức, A320 |
| E | EASA SIN 2008-10 (ground spoiler, phanh tự động) | Chính thức, cả họ A318 tới A321 |
| B | Tài liệu công khai của FlyByWire về A320neo mô phỏng | Thứ cấp, **khác biến thể**. Chỉ đọc để lấy dữ kiện, không chép câu chữ |
| K | Kiến thức chung về họ máy bay, chưa tìm được tài liệu công khai hợp lệ | **Chưa đối chiếu** |
| U | Ước lượng để mô phỏng chạy được | **Chưa đối chiếu**, không phải số thật |

### Tin cậy
- **Cao**: nguồn chính thức nói đúng về A321.
- **Khá**: nguồn chính thức nói về cả họ, hoặc về A320 ở phần giống nhau.
- **Vừa**: chỉ có nguồn thứ cấp B, viết cho A320neo.
- **Thấp**: K hoặc U, tức là chưa đối chiếu.

Một con số có chữ (K) hoặc (U) đứng ngay sau thì riêng con số đó chưa đối chiếu, dù cả hàng có độ tin cậy cao hơn.

Hàng có hai mã như "M, B" nghĩa là M xác nhận thiết bị có thật, còn B mô tả tác dụng. Khi đó độ tin cậy lấy theo phần yếu hơn.

### Trạng thái
- **đủ**: mọi nấc, điều kiện, hậu quả ghi trong hàng đều chạy.
- **giản lược**: chạy một phần, phần thiếu ghi trong ngoặc.
- **chưa làm**: nút vẫn vẽ đúng chỗ, rê chuột hiện "chưa mô phỏng".

"Đủ" chỉ có nghĩa là đủ so với hàng đó, không có nghĩa là giống máy bay thật. Lỗi ghi ở cột "Trạng thái lỗi" nào do người chơi gây ra thì có trong đợt 1. Lỗi do hỏng ngẫu nhiên thì đợt 1 chỉ chừa chỗ, trừ các lỗi ở mục 21.

### Mã bước checklist
P1 cấp điện, P2 chuẩn bị buồng lái, P3 trước khi nổ máy, P4 nổ máy, P5 sau nổ máy, P6 lăn, P7 trước cất cánh, P8 cất cánh, P9 lấy độ cao, P10 bay bằng, P11 chuẩn bị xuống, P12 tiếp cận, P13 hạ cánh, P14 sau hạ cánh, P15 đỗ, P16 tắt hẳn, X bất thường.

### Triết lý đèn (dark cockpit)
| Đèn trên nút | Nghĩa | Nguồn |
|---|---|---|
| Không sáng | Vị trí bình thường lúc bay | S |
| OFF trắng | Nút đang ở vị trí tắt, cần tắt đèn này trước chuyến bay | S |
| FAULT hổ phách | Hệ thống có lỗi, hoặc áp suất thấp | B, M |
| ON xanh dương | Hệ thống dùng tạm thời đang bật (chống băng cánh, chống băng động cơ, quạt phanh) | B |
| AVAIL xanh lá | Nguồn sẵn sàng, chưa nối (điện mặt đất, APU) | B |
| MAN hoặc ALTN trắng | Đang ở chế độ tay hoặc nguồn thay thế | S, B |
| Đỏ | Cháy, phải làm ngay | B |

## 1. Số liệu gốc riêng của A321

### Khối lượng và tốc độ giới hạn
| Đại lượng | Giá trị dùng | Nguồn | Ghi chú |
|---|---|---|---|
| Cất cánh tối đa | 93.500 kg | T | Bản trọng lượng 011 |
| Hạ cánh tối đa | 77.800 kg | T | |
| Không nhiên liệu tối đa | 73.800 kg | T | |
| Tối thiểu | 47.500 kg | T | |
| Lăn tối đa | 93.900 kg | C | Hơn cất cánh 400 kg |
| Rỗng khai thác | 48.500 kg | U | C cho ví dụ 46.856 kg. Lấy cao hơn vì có tổ bay, suất ăn |
| VMO, MMO | 350 kt, 0,82 | T | |
| VLE | 280 kt, 0,67 | T | |
| VLO thả, thu | 250 kt, 220 kt | T | |
| Lốp | 195,5 kt so với mặt đất | T | |
| Trần bay | 39.100 ft (39.800 ft khi có mod 30748) | T | Dùng 39.100 |
| Trần khi còn cánh tà | 20.000 ft | B | Vừa |
| Khách tối đa | 220 | T | 4 cặp cửa |

### Cánh tà
| Cần | ECAM | Cánh trước, cánh sau | VFE | Nguồn |
|---|---|---|---|---|
| 0 | trống | 0, 0 | VMO | T |
| 1 trên không | 1 | 18°, 0° | 235 kt | T (bản trọng lượng 011) |
| 1 trên mặt đất | 1+F | 18°, 10° | 225 kt | T (bản trọng lượng 011) |
| 2 | 2 | 22°, 14° | 215 kt | T (khi có FWC D2 và FAC BAM0510, nếu không là 205) |
| 3 | 3 | 22°, 21° | 195 kt | T |
| FULL | FULL | 27°, 25° | 190 kt | T |

### Tốc độ vận hành: các điểm neo có nguồn
| Khối lượng | Cấu hình | Số liệu | Nguồn |
|---|---|---|---|
| 86.527 kg | CONF 2, FLEX 39 °C | V1 155, VR 155, V2 156, green dot 240 | A4 |
| 69.638 kg | CONF 2, FLEX 57 °C | V1 131, VR 134, V2 135, green dot 214 | A4 |
| 74.600 kg | FULL | VLS 140 (tính), 141 (hiện trên PFD), VAPP 145 | A2 |

- Green dot nội suy từ hai điểm A4: 106,8 + 1,54 × khối lượng (tấn), ở độ cao thấp. Cộng 1 kt mỗi 1.000 ft trên 20.000 ft (K).
- VLS lúc tiếp cận = k × VS1g, k từ 1,23 tới 1,28; F ở CONF 2 = 1,38 tới 1,47 × VS1g; F ở CONF 3 = 1,32 tới 1,36; S = 1,21 tới 1,23 × VS1g sạch (S).
- F khi cất cánh = 1,18 tới 1,26 × VS1g của 1+F; S khi cất cánh = 1,21 tới 1,25 × VS1g sạch (S).
- VAPP = VLS + một phần ba gió ngược, ít nhất 5 kt, nhiều nhất 15 kt (S).
- V2 ít nhất 1,13 × VS1g và 1,10 × VMCA (S). VMCA, VMCG, VMCL của biến thể này: chưa đối chiếu.
- VS1g từng cấu hình: tính ngược từ các điểm neo trên (U). Bước 4 phải trả lại đúng 3 điểm neo trong khoảng 2 kt.

### Nhiên liệu
| Bình | Dung tích dùng được | Khối lượng ở 0,785 | Nguồn |
|---|---|---|---|
| Cánh trái, cánh phải | mỗi bình 7.925 lít | 6.221 kg | A1, C |
| Giữa | 8.200 lít | 6.437 kg | A1, C, T |
| Tổng | 24.050 lít | 18.879 kg | A1, C |

Mỗi cánh là **một bình**, không chia trong ngoài như A320 (A1, S). Bình giữa **không có bơm điện**, có hai bơm phản lực lấy áp từ bơm cánh, đóng mở bằng hai van chuyển (A1, S).

### Động cơ CFM56-5B3/P
| Đại lượng | Giá trị | Nguồn |
|---|---|---|
| Lực đẩy cất cánh | 14.234 daN, giữ tới 30 °C | TE |
| Lực đẩy liên tục tối đa | 12.940 daN, giữ tới 25 °C | TE |
| EGT cất cánh, liên tục | 940 °C, 905 °C | TE |
| EGT khởi động mặt đất, trên không | 725 °C, 850 °C | TE |
| N1 tối đa | 5.200 vòng/phút, 104 % | TE |
| N2 tối đa | 15.183 vòng/phút, 105 % | TE |
| Dầu tối thiểu ở ga nhỏ | 13 psi (89,6 kPa) | TE |
| Nhiệt độ dầu | 140 °C liên tục, 155 °C trong 15 phút | TE |
| Thời gian ở lực cất cánh | 5 phút, 10 phút khi hỏng một máy | T (10 phút), B (5 phút) |
| N1, N2, EGT, dòng dầu ở ga nhỏ mặt đất | khoảng 19 %, 60 %, 500 °C, 350 kg/h | U. Số của B là cho động cơ khác nên không lấy |

### Kích thước và mặt đất
| Đại lượng | Giá trị | Nguồn |
|---|---|---|
| Dài, sải cánh, cao | 44,51 m, 34,10 m, khoảng 11,8 tới 12,1 m | C |
| Khoảng cách bánh mũi tới bánh chính | 16,90 m (C), 16,91 m (T). Dùng 16,90 | C, T |
| Mũi tới bánh mũi | 5,07 m | C |
| Vệt bánh chính | 7,59 m | T |
| Hai động cơ cách nhau | 11,51 m | T |
| Dây cung trung bình | 4,1935 m | T |
| Góc lái mũi tối đa | 75° | C |
| Quay 180° cần mặt đường rộng | 27,7 m tới 28,3 m, 40,3 m nếu chừa mép 3 m | C |
| Bán kính đầu cánh, mũi, đuôi khi quay gắt | 22,6 m, 22,6 m, 24,5 m | C |
| Điểm thấp nhất của động cơ | 0,59 tới 0,68 m | C |

### Chạm đuôi
| Đại lượng | Giá trị | Nguồn |
|---|---|---|
| Góc chúi lên chạm đuôi, càng nén hết | 9,7° (A320 là 11,7°) | A2, A3 |
| Góc chạm đuôi, càng duỗi hết, bánh còn chạm đất | 11,4° | A3 |
| Người theo dõi gọi PITCH khi hạ cánh | 7,5° | A2 (quy định của một hãng) |
| Góc thường lúc chạm bánh | 4,5° tới 5,5° | A2 |
| Tốc độ xoay mũi | 3° mỗi giây | S |
| Nhấc bánh | 4 tới 5 giây sau VR, góc khoảng 10° | S |
| Flare | bắt đầu khoảng 40 ft | S |
| Ground spoiler bung làm mũi ngóc lên | có, phải ghìm lại | A2 |
| Giới hạn góc lệnh trên đất sau khi bung spoiler | 7°, hoặc 4° khi ngóc nhanh hơn 3°/s (ELAC đời mới) | A2 |

Góc nhấc bánh gần 10° trong khi giới hạn là 9,7° lúc càng nén: trên A321, xoay sớm hoặc xoay nhanh là chạm đuôi. Mô phỏng tính khe hở đuôi từ hình học và độ nén càng, không dùng một con số cố định.

## 2. Điện
Mạng: AC 1, AC 2, AC ESS (bình thường lấy AC 1), AC ESS SHED, DC 1, DC 2, DC BAT, DC ESS, DC ESS SHED, HOT 1, HOT 2. Máy phát động cơ ưu tiên hơn điện mặt đất, điện mặt đất ưu tiên hơn APU. Không ghép song song hai nguồn AC (B).

| Mã | Tên, vị trí, nấc | Điều kiện | Tác dụng | Trạng thái lỗi | Đèn, thông báo | Bước | Nguồn | Tin cậy | Đích đợt 1 | Nay |
|---|---|---|---|---|---|---|---|---|---|---|
| `bat1` | BAT 1, trần, nút AUTO/OFF | Ắc quy có điện áp | AUTO: tự nối vào DC BAT khi mất nguồn, khi khởi động APU, khi dưới 26,5 V thì nạp. OFF: tách ra | Dòng nạp bất thường | FAULT, OFF; ECAM ELEC | P1, P16 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `bat2` | BAT 2, trần, nút AUTO/OFF | như BAT 1 | như BAT 1 | như BAT 1 | FAULT, OFF | P1, P16 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `batV` | Hai ô số điện áp ắc quy | Luôn có | Hiện điện áp hot bus. Dưới 25,5 V thì phải nạp trước | - | số trắng | P1 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `extPwr` | EXT PWR, trần, nút bấm nhả | Xe điện đã cắm, điện đạt chuẩn | Nối điện mặt đất vào hai bus AC, đẩy APU ra | Điện không đạt thì không có AVAIL | AVAIL xanh lá, ON xanh dương | P1, P3 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `apuGen` | APU GEN, trần, nút ON/OFF | APU đạt tốc độ | Cấp cả mạng khi không có nguồn ưu tiên hơn | Mất kích từ, quá tải | FAULT, OFF | P1, P3 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `gen1` | GEN 1, trần, nút ON/OFF | Động cơ 1 trên ga nhỏ, IDG còn nối | Cấp AC 1 | Tự ngắt khi sai điện áp, tần số | FAULT, OFF | P2, P5 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `gen2` | GEN 2, trần, nút ON/OFF | như GEN 1, động cơ 2 | Cấp AC 2 | như GEN 1 | FAULT, OFF | P2, P5 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `busTie` | BUS TIE, trần, nút AUTO/OFF | - | AUTO: cho một nguồn nuôi hai bên. OFF: tách hai bên | - | OFF | P2 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `acEss` | AC ESS FEED, trần, nút NORMAL/ALTN | - | ALTN: AC ESS lấy từ AC 2. Tự chuyển sau 5 giây khi mất AC 1 | AC ESS mất điện | FAULT, ALTN | P2, X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `idg1` | IDG 1, trần, nút có nắp | Động cơ quay | Ngắt IDG, không nối lại được trong chuyến bay | Dầu trên 185 °C hoặc áp thấp (bỏ qua khi N2 dưới 14 %) | FAULT | X | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `idg2` | IDG 2, trần, nút có nắp | như IDG 1 | như IDG 1 | như IDG 1 | FAULT | X | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `galley` | GALY & CAB, trần, nút AUTO/OFF | AC 1, AC 2 | Cấp bếp. Tự cắt khi chỉ còn một máy phát trên không | Quá tải | FAULT, OFF | P2 | B | Vừa | giản lược (chỉ là tải điện, không mô phỏng từng bếp) | giản lược |
| `commercial` | COMMERCIAL, trần, nút ON/OFF | - | Tắt tải khoang khách, đèn khoang, nước | - | OFF | P2 | B | Vừa | giản lược (chỉ là tải điện và đèn khoang) | giản lược |
| `emerTest` | EMER GEN TEST, trần, có nắp, bấm giữ | AC có điện, hệ xanh dương có áp | Thử máy phát khẩn | - | ECAM ELEC | - | B | Vừa | chưa làm | chưa làm |
| `gen1Line` | GEN 1 LINE, trần, nút ON/OFF | GEN 1 chạy | OFF: tách GEN 1 khỏi AC 1 nhưng vẫn nuôi một bơm mỗi cánh | - | SMOKE hổ phách, OFF | X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `ratEmer` | RAT & EMER GEN MAN ON, trần, có nắp | Trên không | Bung RAT, chạy máy phát khẩn | Mất cả AC 1 và AC 2 trên 100 kt thì tự bung | FAULT đỏ | X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |

## 3. Thuỷ lực
Ba hệ độc lập: xanh lá (bơm động cơ 1), xanh dương (bơm điện, dự phòng RAT), vàng (bơm động cơ 2, bơm điện, bơm tay). PTU nối xanh lá với vàng, không trộn dầu. Áp suất chuẩn 3.000 psi, dưới 1.450 psi báo thấp (B).

| Mã | Tên, vị trí, nấc | Điều kiện | Tác dụng | Trạng thái lỗi | Đèn, thông báo | Bước | Nguồn | Tin cậy | Đích đợt 1 | Nay |
|---|---|---|---|---|---|---|---|---|---|---|
| `engPump1` | ENG 1 PUMP, trần, nút ON/OFF | Động cơ 1 quay | Tăng áp hệ xanh lá | Áp thấp, dầu ít, quá nhiệt | FAULT, OFF; HYD G ENG 1 PUMP LO PR | P2, P5 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `engPump2` | ENG 2 PUMP, trần, nút ON/OFF | Động cơ 2 quay | Tăng áp hệ vàng | như trên | FAULT, OFF | P2, P5 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `bluePump` | BLUE ELEC PUMP, trần, nút AUTO/OFF có nắp | AC; một động cơ chạy hoặc đang bay | Tăng áp hệ xanh dương | Áp thấp, quá nhiệt | FAULT, OFF | P2 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `yellowPump` | YELLOW ELEC PUMP, trần, nút ON/tự động | AC 2 hoặc điện mặt đất | Tăng áp hệ vàng khi động cơ 2 tắt. Tự chạy khi mở cửa hàng | Áp thấp, quá nhiệt | FAULT, ON xanh dương | P3, P15 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `ptu` | PTU, trần, nút AUTO/OFF | Hai hệ lệch hơn 500 psi | Tăng áp hệ yếu hơn. Khoá khi nổ máy thứ nhất, tự thử khi nổ máy thứ hai | Quá nhiệt, dầu ít | FAULT, OFF; tiếng PTU đặc trưng | P2, P4 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `ratHyd` | RAT MAN ON, trần, có nắp | Bất kỳ lúc nào | Bung RAT, tăng áp hệ xanh dương | - | ECAM HYD | X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `blueOvrd` | BLUE PUMP OVRD, trần sau, bảo dưỡng | Trên mặt đất | Chạy bơm xanh dương khi động cơ tắt | - | ON | - | B | Vừa | chưa làm | chưa làm |
| `leakMeas` | LEAK MEASUREMENT VALVES G, B, Y, trần sau | Trên mặt đất | Cách ly dầu tới cánh lái để đo rò | - | OFF | - | B | Vừa | chưa làm | chưa làm |

## 4. Nhiên liệu
**Logic chuyển bình giữa ở AUTO** (S, K): van chuyển đóng khi nạp; mở để giữ bình cánh đầy dần theo lượng đã dùng, đóng khi bình cánh đầy, đóng sau khi bình giữa cạn. Ngưỡng thật (mức bình cánh mở lại van, 5 phút trễ) chỉ thấy ở thẻ học, không có tài liệu chính thức: **chưa đối chiếu**. Mô phỏng dùng 250 kg và 5 phút (U).
Bơm phản lực chạy nhờ áp của bơm cánh. Tắt hết bơm cánh thì bình giữa coi như không dùng được (S).
Tắt cả bốn bơm cánh: động cơ tự hút (gravity feed). Lên cao, bọt khí tách ra và động cơ mất lực. Một sự cố thật xảy ra ở FL380 sau 23 phút (S). Ngay sau cất cánh trần tạm là FL150 hoặc 7.000 ft trên sân (S, số của A320).

| Mã | Tên, vị trí, nấc | Điều kiện | Tác dụng | Trạng thái lỗi | Đèn, thông báo | Bước | Nguồn | Tin cậy | Đích đợt 1 | Nay |
|---|---|---|---|---|---|---|---|---|---|---|
| `lPump1` | L TK PUMPS 1, trần, nút ON/OFF | AC hoặc DC theo bơm | Cấp động cơ 1 từ bình trái và chạy bơm phản lực trái | Áp thấp | FAULT, OFF; FUEL L TK PUMP 1 LO PR | P2, P15 | M, S | Khá | đủ | đủ (phần logic, chưa có hình) |
| `lPump2` | L TK PUMPS 2, trần, nút ON/OFF | như trên | như trên | như trên | FAULT, OFF | P2, P15 | M, S | Khá | đủ | đủ (phần logic, chưa có hình) |
| `rPump1` | R TK PUMPS 1, trần, nút ON/OFF | như trên | Cấp động cơ 2 từ bình phải | như trên | FAULT, OFF | P2, P15 | M, S | Khá | đủ | đủ (phần logic, chưa có hình) |
| `rPump2` | R TK PUMPS 2, trần, nút ON/OFF | như trên | như trên | như trên | FAULT, OFF | P2, P15 | M, S | Khá | đủ | đủ (phần logic, chưa có hình) |
| `ctrXfrL` | CTR TK L XFR, trần, nút ON/OFF. **Không phải bơm như A320** | Bơm cánh trái có áp | ON: van chuyển trái theo MODE SEL. OFF: đóng van | Van không theo lệnh | FAULT, OFF | P2, P15 | M, S | Cao | đủ | đủ (phần logic, chưa có hình) |
| `ctrXfrR` | CTR TK R XFR, trần, nút ON/OFF | Bơm cánh phải có áp | như bên trái | như trên | FAULT, OFF | P2, P15 | M, S | Cao | đủ | đủ (phần logic, chưa có hình) |
| `fuelMode` | MODE SEL, trần, nút AUTO/MAN | - | AUTO: van chuyển tự động. MAN: hai van mở suốt, bình cánh đầy thì dầu tràn qua lỗ thông hơi đầu cánh | Bình giữa còn hơn mức cần khi bình cánh đã vơi | FAULT, MAN trắng | P2, P15 | M, S | Cao | đủ | đủ (phần logic, chưa có hình) |
| `xfeed` | X FEED, trần, nút OFF/ON | DC | Nối hai bên đường cấp | Van lệch lệnh | ON trắng, OPEN xanh lá | P2, X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `fuelLo` | Báo L(R) TK LO LVL | Cảm biến khô 30 giây | Báo khi mỗi cánh còn khoảng 750 kg | - | hổ phách, một tiếng chime | X | S | Khá | đủ | đủ (phần logic, chưa có hình) |
| `refuelPnl` | Bảng nạp dầu ngoài thân | Trên mặt đất | Nạp đúng số đã chọn | MODE SEL ở MAN lúc nạp: tràn dầu | - | P2 | S, C | Khá | giản lược (xe nạp tự làm, có tràn dầu khi MAN) | giản lược |

## 5. APU
| Mã | Tên, vị trí, nấc | Điều kiện | Tác dụng | Trạng thái lỗi | Đèn, thông báo | Bước | Nguồn | Tin cậy | Đích đợt 1 | Nay |
|---|---|---|---|---|---|---|---|---|---|---|
| `apuMaster` | APU MASTER SW, trần, nút ON/OFF | DC BAT, dầu từ bên trái | ON: cấp điện ECB, mở cửa gió, SD tự hiện trang APU. OFF: chạy nguội 60 giây nếu vừa lấy khí nén, sau đó tắt, cửa đóng khi dưới 7 % | Tự tắt khi quá nhiệt, dầu thấp, cháy trên mặt đất | FAULT, ON xanh dương | P1, P3, P5, P15 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `apuStart` | APU START, trần, nút | MASTER ON, cửa gió mở | Đề nổ. Ngắt đề ở 55 %. Sẵn sàng khi trên 99,5 % hoặc 2 giây sau 95 % | Không nổ, treo vòng quay | ON xanh dương, AVAIL xanh lá | P1, P3 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |

## 6. Khí nén, điều hoà, thông gió, tăng áp
**Khác A320:** A321 chưa có mod 157080 dùng nút **ECON FLOW**, không có núm PACK FLOW ba nấc LO, NORM, HI (M). Phần trăm lưu lượng ở ECON trên A321: chưa đối chiếu, dùng 80 % (U).

| Mã | Tên, vị trí, nấc | Điều kiện | Tác dụng | Trạng thái lỗi | Đèn, thông báo | Bước | Nguồn | Tin cậy | Đích đợt 1 | Nay |
|---|---|---|---|---|---|---|---|---|---|---|
| `engBleed1` | ENG 1 BLEED, trần, nút ON/OFF | Áp động cơ 1 trên 8 psi | Mở van lấy khí. Tự đóng khi mở khí APU, kéo cần chữa cháy, rò khí, quá nhiệt, quá áp | như mô tả | FAULT, OFF | P2 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `engBleed2` | ENG 2 BLEED, trần, nút ON/OFF | như trên | như trên | như trên | FAULT, OFF | P2 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `apuBleed` | APU BLEED, trần, nút ON/OFF | APU trên 95 % | Mở van khí APU, mở X BLEED ở AUTO | Rò khí | FAULT, ON xanh dương | P3, P5 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `xBleed` | X BLEED, trần, núm SHUT/AUTO/OPEN | DC | AUTO: mở theo van khí APU | Van lệch lệnh | ECAM BLEED | P2, X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `pack1` | PACK 1, trần, nút ON/OFF | Có khí nén | Cấp khí lạnh. Tự đóng khi nổ máy, kéo cần chữa cháy, bật DITCHING | Van lệch lệnh, quá nhiệt | FAULT, OFF | P2, P7 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `pack2` | PACK 2, trần, nút ON/OFF | như trên | như trên | như trên | FAULT, OFF | P2, P7 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `econFlow` | ECON FLOW, trần, nút ON/OFF. **Riêng A321** | - | ON: giảm lưu lượng khi ít khách. OFF: lưu lượng thường | - | ON trắng (màu chưa đối chiếu) | P2 | M | Khá | đủ | đủ (phần logic, chưa có hình) |
| `hotAir` | HOT AIR, trần, nút ON/OFF | Có khí nén | Cho khí nóng vào van chỉnh từng vùng | Ống trên 88 °C thì khoá, dưới 70 °C mới mở lại | FAULT, OFF | P2 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `tempCkpt` | Núm nhiệt COCKPIT, trần | - | 18 °C, 24 °C, 30 °C | - | ECAM COND | P2 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `tempFwd` | Núm nhiệt FWD CABIN, trần | - | như trên | - | ECAM COND | P2 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `tempAft` | Núm nhiệt AFT CABIN, trần | - | như trên | - | ECAM COND | P2 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `ramAir` | RAM AIR, trần, nút có nắp | Chênh áp dưới 1 psi | Mở cửa lấy gió ngoài | - | ON trắng | X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `blower` | VENTILATION BLOWER, trần, nút AUTO/OVRD | AC 1 | OVRD: dừng quạt thổi, thêm khí điều hoà vào khoang điện tử | Quạt hỏng, luồng gió yếu | FAULT, OVRD | P2, X | M, B | Vừa | giản lược (có nhiệt khoang điện tử, không mô phỏng từng van da) | giản lược |
| `extract` | VENTILATION EXTRACT, trần, nút AUTO/OVRD | AC 2 | OVRD: quạt hút chạy theo lệnh trực tiếp | như trên | FAULT, OVRD | P2, X | M, B | Vừa | giản lược (như trên) | giản lược |
| `cabFans` | CAB FANS, trần, nút ON/OFF | AC | Hai quạt tuần hoàn khoang | - | OFF | P2 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `cargoVent` | CARGO HEAT, AFT ISOL VALVE, HOT AIR khoang hàng (tuỳ chọn) | - | Thông gió, sưởi khoang hàng | - | FAULT, OFF | - | M, B | Vừa | chưa làm | chưa làm |
| `ldgElev` | LDG ELEV, trần, núm AUTO, -2 tới 14 nghìn ft | - | AUTO: độ cao sân đến từ máy tính bay | Không có dữ liệu sân đến | LDG ELEV AUTO hoặc MAN trên ECAM | P2, P11 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `pressMode` | MODE SEL tăng áp, trần, nút AUTO/MAN | - | MAN: tự chỉnh van xả bằng cần | Cả hai bộ điều khiển hỏng | FAULT, MAN | P2, X | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `manVs` | MAN V/S CTL, trần, cần UP/DN | MODE SEL ở MAN | Mở, đóng van xả | - | ECAM PRESS | X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `ditching` | DITCHING, trần, nút có nắp | - | Đóng van xả, RAM AIR, van thông gió, van pack | - | ON trắng | X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `pressAuto` | Tăng áp tự động | Một trong hai bộ điều khiển | Tiền tăng áp 400 ft/phút tới 0,1 psi khi đặt lực cất cánh, xuống tối đa 750 ft/phút, van xả mở 55 giây sau chạm đất, van an toàn 8,6 psi | Trên 9.550 ft cabin: báo động đỏ | CAB PR EXCESS CAB ALT | P8, P13 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |

## 7. Chống băng, mưa
Điều kiện đóng băng: nhiệt độ ngoài trời (mặt đất) hoặc nhiệt độ tổng (trên không) từ 10 °C trở xuống và có hơi ẩm nhìn thấy (B).

| Mã | Tên, vị trí, nấc | Điều kiện | Tác dụng | Trạng thái lỗi | Đèn, thông báo | Bước | Nguồn | Tin cậy | Đích đợt 1 | Nay |
|---|---|---|---|---|---|---|---|---|---|---|
| `wingAi` | WING A.ICE, trần, nút ON/OFF | Khí nén | Sưởi cánh trước. Trên mặt đất chỉ mở 30 giây để thử | Van lệch lệnh, áp thấp | FAULT, ON xanh dương; memo WING A. ICE | P2, P9, P12 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `engAi1` | ENG 1 A.ICE, trần, nút ON/OFF | Khí của chính động cơ | Sưởi miệng hút, tự bật đánh lửa liên tục, nâng ga nhỏ | Van lệch lệnh. Mất điện thì van mở | FAULT, ON; memo ENG A. ICE | P5, P9, P12 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `engAi2` | ENG 2 A.ICE, trần, nút ON/OFF | như trên | như trên | như trên | FAULT, ON | P5, P9, P12 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `probeHeat` | PROBE/WINDOW HEAT, trần, nút AUTO/ON | AC | AUTO: tự sưởi khi một động cơ chạy hoặc đang bay | Ống đo đóng băng khi không sưởi | ON xanh dương | P2 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `wiperL` | WIPER trái, trần, núm OFF/SLOW/FAST | Dưới 230 kt | Gạt kính trái | - | - | P7, P12 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `wiperR` | WIPER phải, trần, núm OFF/SLOW/FAST | như trên | Gạt kính phải | - | - | P7, P12 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `rainRepL` | RAIN RPLNT trái, trần, nút | Mưa vừa trở lên | Phun chất đẩy nước | Phun lên kính khô thì bám mờ | - | P12 | B | Vừa | giản lược (một nút cho mỗi bên, lượng chai không cạn) | giản lược |
| `rainRepR` | RAIN RPLNT phải, trần, nút | Mưa vừa trở lên | Phun chất đẩy nước | Phun lên kính khô thì bám mờ | - | P12 | B | Vừa | giản lược (một nút cho mỗi bên, lượng chai không cạn) | giản lược |

## 8. Chữa cháy
| Mã | Tên, vị trí, nấc | Điều kiện | Tác dụng | Trạng thái lỗi | Đèn, thông báo | Bước | Nguồn | Tin cậy | Đích đợt 1 | Nay |
|---|---|---|---|---|---|---|---|---|---|---|
| `engFire1` | ENG 1 FIRE, trần, nút có nắp | Luôn có | Nhả nút: tắt còi, mở kíp nổ bình, đóng van dầu, van thuỷ lực, van khí, van pack, ngắt máy phát, cắt điện FADEC | - | FIRE đỏ | P2, X | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `agent1a` | AGENT 1 động cơ 1, trần, nút | Đã nhả nút FIRE | Xả bình 1 | Hết áp bình | SQUIB trắng, DISCH hổ phách | X | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `agent1b` | AGENT 2 động cơ 1, trần, nút | như trên | Xả bình 2 | như trên | SQUIB, DISCH | X | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `fireTest1` | TEST động cơ 1, trần, nút giữ | DC | Thử vòng dò, kíp, đèn, còi | Vòng dò hỏng | FIRE, SQUIB, DISCH, MASTER WARN, FIRE trên bảng ENG | P2 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `engFire2` | ENG 2 FIRE, trần, nút có nắp | như động cơ 1 | như động cơ 1 | - | FIRE đỏ | P2, X | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `agent2a` | AGENT 1 động cơ 2 | như trên | như trên | như trên | SQUIB, DISCH | X | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `agent2b` | AGENT 2 động cơ 2 | như trên | như trên | như trên | SQUIB, DISCH | X | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `fireTest2` | TEST động cơ 2 | như trên | như trên | như trên | như trên | P2 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `apuFire` | APU FIRE, trần, nút có nắp | Luôn có | Tắt APU, đóng van dầu và van khí, ngắt máy phát. Trên mặt đất cháy thì tự tắt và tự xả | - | FIRE đỏ | P1, X | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `apuAgent` | AGENT APU | Đã nhả nút | Xả bình APU | - | SQUIB, DISCH | X | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `apuTest` | TEST APU | DC | Thử. Không có AC thì chỉ đèn trên bảng sáng | - | như động cơ | P1 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `cargoFwd` | CARGO SMOKE DISCH FWD, trần, có nắp | - | Xả bình vào khoang trước | - | SMOKE đỏ, DISCH | X | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `cargoAft` | CARGO SMOKE DISCH AFT, trần, có nắp | - | Xả bình vào khoang sau và khoang rời | - | SMOKE đỏ, DISCH | X | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `cargoTest` | CARGO SMOKE TEST, trần, nút giữ | DC | Thử đầu dò và đèn | - | SMOKE, DISCH | P2 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |

## 9. ADIRS, máy tính điều khiển, GPWS, ghi âm
Ba bộ ADIRU, mỗi bộ gồm phần đo khí (ADR) và phần quán tính (IR). Căn chỉnh khoảng 10 phút ở vĩ độ này là số của K. Game có chế độ căn nhanh như máy bay cũ, và ghi rõ là đã rút ngắn.

| Mã | Tên, vị trí, nấc | Điều kiện | Tác dụng | Trạng thái lỗi | Đèn, thông báo | Bước | Nguồn | Tin cậy | Đích đợt 1 | Nay |
|---|---|---|---|---|---|---|---|---|---|---|
| `ir1` | IR 1 MODE, trần, núm OFF/NAV/ATT | AC, DC hoặc ắc quy | NAV: căn chỉnh rồi dẫn đường. ATT: chỉ còn tư thế và hướng nhập tay | Dời máy bay khi đang căn thì phải căn lại | ALIGN, FAULT, OFF; ON BAT hổ phách khi thử ắc quy lúc bật | P2, P16 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `ir2` | IR 2 MODE, trần, núm OFF/NAV/ATT | như IR 1 | như IR 1 | như IR 1 | như IR 1 | P2, P16 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `ir3` | IR 3 MODE, trần, núm OFF/NAV/ATT | như IR 1 | Dự phòng cho hai bên qua núm chuyển | như IR 1 | như IR 1 | P2, P16 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `irPb1` | IR 1 pb, trần | IR 1 ở NAV | Ngắt dữ liệu quán tính 1 | Hỏng: FAULT sáng. Nháy: chỉ còn dùng được ở ATT | FAULT, OFF | X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `irPb2` | IR 2 pb, trần | như trên | như trên cho bộ 2 | như trên | FAULT, OFF | X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `irPb3` | IR 3 pb, trần | như trên | như trên cho bộ 3 | như trên | FAULT, OFF | X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `adr1` | ADR 1 pb, trần | Bộ 1 có điện | Ngắt dữ liệu khí 1 | Hỏng dữ liệu khí | FAULT, OFF | X | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `adr2` | ADR 2 pb, trần | như trên | như trên cho bộ 2 | như trên | FAULT, OFF | X | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `adr3` | ADR 3 pb, trần | như trên | như trên cho bộ 3 | như trên | FAULT, OFF | X | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `adirsKbd` | Màn hình và bàn phím ADIRS, trần (đời CDU cũ) | - | Đọc vị trí, gió, hướng, lỗi; nhập vị trí | - | số trên màn | - | K | Thấp | giản lược (đọc được dữ liệu, nhập vị trí chỉ qua MCDU) | giản lược |
| `elac1` | ELAC 1, trần, nút ON/OFF | DC ESS | Lái cánh liệng và cánh nâng. Tắt rồi bật để đặt lại | Hỏng: ELAC 2 thay | FAULT, OFF | P2, X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `elac2` | ELAC 2, trần, nút ON/OFF | DC 2 | Bình thường giữ phần cánh nâng | Hỏng: ELAC 1 thay | FAULT, OFF | P2, X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `sec1` | SEC 1, trần, nút ON/OFF | DC ESS | Lái spoiler, dự phòng cánh nâng | Mất cặp spoiler tương ứng | FAULT, OFF | P2, X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `sec2` | SEC 2, trần, nút ON/OFF | DC 2 | như SEC 1 | như trên | FAULT, OFF | P2, X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `sec3` | SEC 3, trần, nút ON/OFF | DC 2 | Lái spoiler | như trên. Mất cả ba SEC: Alternate | FAULT, OFF | P2, X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `fac1` | FAC 1, trần, nút ON/OFF | AC ESS, DC ESS | Giảm lắc, phối hợp rẽ, trim bánh lái hướng, tính tốc độ giới hạn, phát hiện alpha floor | Hỏng: FAC 2 thay | FAULT, OFF | P2, X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `fac2` | FAC 2, trần, nút ON/OFF | AC 2, DC 2 | như FAC 1 | như trên | FAULT, OFF | P2, X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `gpwsSys` | GPWS SYS, trần, nút ON/OFF | AC | Bật các chế độ 1 tới 5 | Mất độ cao vô tuyến 1 | FAULT, OFF | P2 | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `gpwsTerr` | GPWS TERR, trần, nút ON/OFF | Vị trí tốt | Cảnh báo địa hình phía trước | Vị trí kém | FAULT, OFF | P2 | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `gpwsGs` | GPWS G/S MODE, trần, nút ON/OFF | - | Tắt cảnh báo dưới glideslope | - | OFF | X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `gpwsFlap` | GPWS FLAP MODE, trần, nút ON/OFF | - | Tắt cảnh báo TOO LOW FLAPS | - | OFF | X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `gpwsLdg3` | LDG FLAP 3, trần, nút ON/OFF | - | Cho hạ cánh CONF 3: không báo flaps, memo đổi thành CONF 3 | Quên bấm khi hạ CONF 3: có tiếng TOO LOW FLAPS | ON trắng | P11, P12 | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `rcdrGnd` | RCDR GND CTL, trần, nút ON/AUTO | Trên mặt đất | ON: bật máy ghi trước khi nổ máy | - | ON xanh dương | P2 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `cvrErase` | CVR ERASE, trần, giữ 2 giây | Mặt đất, phanh đỗ | Xoá băng ghi âm | - | tiếng tút | - | B | Vừa | giản lược (không có băng thật) | giản lược |
| `cvrTest` | CVR TEST, trần, giữ | Mặt đất, phanh đỗ | Thử máy ghi | - | tiếng tút | P2 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `evacCmd` | EVAC COMMAND, trần, nút có nắp | - | Còi sơ tán trong khoang | - | EVAC đỏ, ON | X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `evacHorn` | EVAC HORN SHUT OFF | - | Tắt còi trong buồng lái | - | - | X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `evacSw` | Công tắc CAPT & PURS / CAPT | - | Chọn ai được ra lệnh sơ tán | - | - | P2 | B | Vừa | giản lược (không có tiếp viên trưởng ra lệnh) | giản lược |

## 10. Oxy, tín hiệu khoang, liên lạc, đèn
| Mã | Tên, vị trí, nấc | Điều kiện | Tác dụng | Trạng thái lỗi | Đèn, thông báo | Bước | Nguồn | Tin cậy | Đích đợt 1 | Nay |
|---|---|---|---|---|---|---|---|---|---|---|
| `crewOxy` | CREW SUPPLY, trần, nút ON/OFF | DC | Mở van oxy tổ bay | Áp chai thấp | OFF trắng; OXY LO PR trên trang DOOR | P2, P16 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `maskMan` | MASK MAN ON, trần, nút có nắp | DC | Thả mặt nạ khoang khách. Tự thả khi cabin trên 14.000 ft | - | PASSENGER SYS ON | X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `oxyMask` | Mặt nạ tổ bay (hai hộp cạnh ghế, bấm thử) | Có áp oxy | Thử dòng oxy | Không có áp | cờ vàng | P2 | B | Thấp | giản lược (chỉ có bước thử) | giản lược |
| `seatBelts` | SEAT BELTS, trần, công tắc ON/OFF (hoặc AUTO) | - | Báo thắt dây | - | memo SEAT BELTS xanh lá | P3, P15 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `noSmoking` | NO SMOKING, trần, công tắc ON/AUTO/OFF | - | Báo cấm hút, đèn EXIT | - | memo NO SMOKING | P2, P16 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `emerExitLt` | EMER EXIT LT, trần, công tắc ON/ARM/OFF | - | ARM: tự sáng khi mất điện | Ở OFF: đèn OFF nhắc | OFF hổ phách | P2, P16 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `callMech` | CALLS MECH, trần, nút giữ | DC | Còi gọi thợ máy ngoài thân | - | - | P3 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `callFwd` | CALLS FWD, trần | DC | Gọi tiếp viên trước | - | ATT trên bảng âm thanh | P7 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `callAft` | CALLS AFT, trần | DC | Gọi tiếp viên sau | - | như trên | P7 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `callExit` | CALLS EXIT, trần (A321 có cửa giữa thân, sự tồn tại của nút trên cấu hình này chưa đối chiếu) | DC | Gọi tiếp viên khu cửa 2, 3 | - | như trên | - | K | Thấp | chưa làm | chưa làm |
| `callAll` | CALLS ALL, trần | DC | Gọi mọi trạm | - | như trên | P7 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `callEmer` | CALLS EMER, trần, có nắp | DC | Gọi khẩn | - | ON trắng, CALL hổ phách nháy | X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `strobe` | STROBE, trần, ON/AUTO/OFF | AC | AUTO: tự nháy khi rời đất | - | memo STROBE LT OFF khi tắt trên không | P2, P7 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `beacon` | BEACON, trần, ON/OFF | AC | Đèn đỏ thân trên và dưới. Phải bật trước khi đẩy hoặc nổ máy | - | - | P3, P15 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `navLogo` | NAV & LOGO, trần, 2/1/OFF | AC | Đèn đầu cánh, đuôi. Logo sáng khi càng nén hoặc cánh trước đã thả | - | - | P1, P16 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `wingLt` | WING, trần, ON/OFF | AC | Soi mép trước cánh | - | - | P12 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `rwyTurn` | RWY TURN OFF, trần, ON/OFF | AC, càng thả | Hai đèn chéo ở càng mũi | - | - | P6, P14 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `landLtL` | LAND L, trần, ON/OFF/RETRACT | AC, dưới tốc độ gió cho phép | Thả và bật đèn hạ cánh trái ở gốc cánh | - | memo LDG LT | P7, P9, P14 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `landLtR` | LAND R, trần, ON/OFF/RETRACT | như trên | như trên, bên phải | - | memo LDG LT | P7, P9, P14 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `noseLt` | NOSE, trần, TO/TAXI/OFF | AC, càng thả | Đèn lăn, đèn cất cánh. Tắt khi thu càng | - | - | P6, P7, P14 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `ovhdInteg` | OVHD INTEG LT, trần, núm | AC | Sáng chữ bảng trần | - | - | P2 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `annLt` | ANN LT, trần, TEST/BRT/DIM | DC | TEST: mọi đèn báo sáng | Bóng cháy lộ ra khi thử | mọi đèn | P2 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `domeLt` | DOME, trần, BRT/DIM/OFF | DC | Đèn trần buồng lái | - | - | P1 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `stbyCompass` | STBY COMPASS LT, trần, ON/OFF | DC | Đèn la bàn | - | - | - | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `readingLt` | Đèn đọc trần, hai núm | DC | Đèn đọc | - | - | - | B | Vừa | giản lược (sáng tối, không xoay hướng) | giản lược |

## 11. Động cơ trên trần và trần sau
| Mã | Tên, vị trí, nấc | Điều kiện | Tác dụng | Trạng thái lỗi | Đèn, thông báo | Bước | Nguồn | Tin cậy | Đích đợt 1 | Nay |
|---|---|---|---|---|---|---|---|---|---|---|
| `manStart1` | ENG MAN START 1, trần, nút có nắp | MODE ở IGN hoặc CRANK, có khí nén, N2 dưới 20 % | Mở van đề cho kiểu nổ máy tay | Van đề không mở | ON xanh dương | X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `manStart2` | ENG MAN START 2, trần, nút có nắp | như trên | như trên, động cơ 2 | như trên | ON | X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `n1Mode1` | ENG N1 MODE 1, trần, nút | Mất EPR (chỉ động cơ khác). Trên CFM56 | Không có tác dụng vì CFM56 vốn điều khiển theo N1. Có lắp trên cấu hình CFM hay không: chưa đối chiếu | - | ON | - | K | Thấp | chưa làm | chưa làm |
| `n1Mode2` | ENG N1 MODE 2, trần, nút | như trên | như trên | - | ON | - | K | Thấp | chưa làm | chưa làm |
| `fadecGnd1` | ENG 1 FADEC GND PWR, trần sau, có nắp | Mặt đất | Cấp điện FADEC khi máy tắt | - | ON xanh dương | - | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `fadecGnd2` | ENG 2 FADEC GND PWR, trần sau, có nắp | như trên | như trên | - | ON | - | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `cbPanel` | Bảng cầu dao trần và sau ghế phải | - | Cắt từng mạch | - | C/B TRIPPED trên ECAM | X | M, B | Vừa | chưa làm | chưa làm |
| `elt` | ELT, trần sau, ON/ARM/OFF | - | Máy phát định vị khẩn | - | - | P2 | B | Vừa | giản lược (chỉ đổi đèn) | giản lược |
| `ckptDoorPnl` | Bảng đèn cửa buồng lái, trần | - | Báo khoá, cảm biến áp | - | STRIKE, CHAN | - | M, B | Vừa | chưa làm | chưa làm |
| `apuAutoext` | APU AUTOEXTING TEST và RESET, trần sau | Mặt đất | Thử tự chữa cháy APU | - | OK, ON | P1 | B | Vừa | chưa làm | chưa làm |
| `svceInt` | SVCE INT OVRD, trần sau | Mặt đất | Bật thoại nội bộ | - | ON | - | B | Vừa | chưa làm | chưa làm |
| `hydMaint` | Các nút bảo dưỡng khác ở trần sau (OXYGEN TMR RESET, AVIONICS COMPT LT) | Mặt đất | Bảo dưỡng | - | FAULT, ON | - | B | Vừa | chưa làm | chưa làm |

## 12. Bảng FCU và EFIS (glareshield)
**Nguyên tắc:** kéo núm là giao cho tổ bay (selected, ô số hiện), nhấn núm là giao cho máy tính (managed, ô số gạch và chấm trắng). FMA mới là nơi xác nhận chế độ, không phải nút bấm (B).

| Mã | Tên, vị trí, nấc | Điều kiện | Tác dụng | Trạng thái lỗi | Đèn, thông báo | Bước | Nguồn | Tin cậy | Đích đợt 1 | Nay |
|---|---|---|---|---|---|---|---|---|---|---|
| `fcuSpd` | SPD/MACH, núm xoay, kéo, nhấn | FMGC, FCU | Kéo: selected. Nhấn: managed. Xoay khi managed: chọn trước, 10 giây hết hạn | Kéo SPD khi đang SRS: có cảnh báo ba tiếng click và rời SRS | chấm trắng SPD | P2, P8, P12 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `fcuSpdMach` | SPD/MACH đổi đơn vị, nút | Đang selected | Đổi kt với Mach. Tự đổi khoảng FL305 khi managed | - | MACH trên ô số | P9 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `fcuHdg` | HDG/TRK, núm xoay, kéo, nhấn | như trên | Kéo: HDG. Nhấn: NAV hoặc arm NAV. Chọn trước 45 giây | Không có đường bay phía trước: không arm được NAV | chấm trắng LAT | P2, P8 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `fcuTrkFpa` | HDG-V/S đổi TRK-FPA, nút | - | Đổi cả ngang và đứng, hiện hình con chim (FPV) trên PFD | - | nhãn trên ô số | P12 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `fcuAlt` | ALT, núm xoay, kéo, nhấn, vòng ngoài 100/1000 | - | Kéo: OP CLB hoặc OP DES. Nhấn: CLB hoặc DES theo máy tính | Đặt sai chiều thì không đổi mức | chấm trắng LVL/CH | P2, P9, P11 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `fcuVs` | V/S-FPA, núm xoay, kéo, nhấn | Trên không | Kéo: V/S theo số. Nhấn: giữ mức ngay. Giới hạn ±6000 ft/phút, ±9,9° | Tốc độ không giữ được: tự chuyển chế độ, ba tiếng click | số trên ô | P9, P12 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `fcuAp1` | AP1, nút | 5 giây sau rời đất, trên 100 ft | Nối tự lái 1. Chỉ một AP trừ khi LOC, G/S, ROLL OUT, GO AROUND | Lệch giới hạn: tự ngắt | ba vạch xanh lá, FMA AP1 | P8 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `fcuAp2` | AP2, nút | như trên | như trên | như trên | ba vạch xanh lá, AP2 | P12 | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `fcuAthr` | A/THR, nút | Trên 100 ft hoặc đã đặt cần | Arm hoặc bật, tắt tự động ga. Cần ga **không bao giờ tự chạy** | Ngắt bằng nút này khi đang bay: khoá lực THR LK | vạch xanh lá, FMA | P8, P12 | M, B, S | Khá | đủ | đủ (phần logic, chưa có hình) |
| `fcuExped` | EXPED, nút | Đang CLB hoặc DES | Lên ở green dot, xuống ở 340 kt hoặc 0,80 | - | vạch xanh lá | P9 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `fcuLoc` | LOC, nút | Trên 400 ft, có tín hiệu | Chỉ arm LOC | Đang ILS thì không cần | vạch xanh lá, FMA LOC xanh dương | P12 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `fcuAppr` | APPR, nút | Trên 400 ft, đã chọn đường tiếp cận | Arm LOC và G/S, hoặc FINAL APP | - | vạch xanh lá, FMA | P12 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `fcuMetric` | METRIC ALT, nút | - | Hiện mét trên ECAM và PFD | - | - | P9 | B | Vừa | đủ | chưa làm |
| `fcuLt` | FCU LT, đèn chữ, độ sáng số | AC | Độ sáng | - | - | P2 | B | Vừa | đủ | chưa làm |
| `baroL` | BARO trái, núm xoay, kéo STD, nhấn QNH | FCU | 745 tới 1100 hPa hoặc inHg | Hai bên lệch: CHECK BARO | số hoặc STD | P2, P9, P11 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `baroUnitL` | in Hg/hPa trái, vòng ngoài | - | Đổi đơn vị | - | - | P2 | B | Vừa | đủ | chưa làm |
| `fdL` | FD trái, nút | - | Bật tắt thanh dẫn | - | vạch xanh lá, 1FD | P2 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `lsL` | LS trái, nút | - | Hiện thang LOC và G/S trên PFD | Chưa bật mà đã arm APPR: LS nháy | vạch xanh lá | P2, P12 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `ndModeL` | ND mode trái, núm LS/VOR/NAV/ARC/PLAN | - | Đổi kiểu bản đồ | - | - | P2 | B | Vừa | đủ | chưa làm |
| `ndRangeL` | ND range trái, núm 10 tới 320 NM | - | Đổi tầm | - | - | P2 | B | Vừa | đủ | chưa làm |
| `ndCstrL` | CSTR trái, nút | - | Hiện giới hạn độ cao, tốc độ | Chỉ một nút lọc sáng mỗi lúc | vạch xanh lá | P2 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `ndWptL` | WPT trái, nút | - | Hiện điểm | như trên | như trên | P2 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `ndVordL` | VOR.D trái, nút | - | Hiện đài VOR | như trên | như trên | P2 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `ndNdbL` | NDB trái, nút | - | Hiện đài NDB | như trên | như trên | P2 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `ndArptL` | ARPT trái, nút | - | Hiện sân bay | như trên | như trên | P2 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `ndNav1L` | ADF 1/OFF/VOR 1 trái, công tắc | - | Kim và ô thông tin 1 | - | ND | P2 | B | Vừa | đủ | chưa làm |
| `ndNav2L` | ADF 2/OFF/VOR 2 trái, công tắc | - | Kim và ô thông tin 2 | - | ND | P2 | B | Vừa | đủ | chưa làm |
| `baroR` | BARO phải, núm xoay, kéo STD, nhấn QNH | FCU | 745 tới 1100 hPa hoặc inHg | Hai bên lệch: CHECK BARO | số hoặc STD | P2, P9, P11 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `baroUnitR` | in Hg/hPa phải, vòng ngoài | - | Đổi đơn vị | - | - | P2 | B | Vừa | đủ | chưa làm |
| `fdR` | FD phải, nút | - | Bật tắt thanh dẫn | - | vạch xanh lá, 1FD | P2 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `lsR` | LS phải, nút | - | Hiện thang LOC và G/S trên PFD | Chưa bật mà đã arm APPR: LS nháy | vạch xanh lá | P2, P12 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `ndModeR` | ND mode phải, núm LS/VOR/NAV/ARC/PLAN | - | Đổi kiểu bản đồ | - | - | P2 | B | Vừa | đủ | chưa làm |
| `ndRangeR` | ND range phải, núm 10 tới 320 NM | - | Đổi tầm | - | - | P2 | B | Vừa | đủ | chưa làm |
| `ndCstrR` | CSTR phải, nút | - | Hiện giới hạn độ cao, tốc độ | Chỉ một nút lọc sáng mỗi lúc | vạch xanh lá | P2 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `ndWptR` | WPT phải, nút | - | Hiện điểm | như trên | như trên | P2 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `ndVordR` | VOR.D phải, nút | - | Hiện đài VOR | như trên | như trên | P2 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `ndNdbR` | NDB phải, nút | - | Hiện đài NDB | như trên | như trên | P2 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `ndArptR` | ARPT phải, nút | - | Hiện sân bay | như trên | như trên | P2 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `ndNav1R` | ADF 1/OFF/VOR 1 phải, công tắc | - | Kim và ô thông tin 1 | - | ND | P2 | B | Vừa | đủ | chưa làm |
| `ndNav2R` | ADF 2/OFF/VOR 2 phải, công tắc | - | Kim và ô thông tin 2 | - | ND | P2 | B | Vừa | đủ | chưa làm |
| `mWarnL` | MASTER WARN trái | Có cảnh báo đỏ | Nháy đỏ, chuông liên tục. Bấm để tắt | - | đỏ | X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `mWarnR` | MASTER WARN phải | Có cảnh báo đỏ | Nháy đỏ, chuông liên tục. Bấm để tắt | - | đỏ | X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `mCautL` | MASTER CAUT trái | Có cảnh báo hổ phách | Sáng hổ phách, một tiếng chime. Bấm để tắt | - | hổ phách | X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `mCautR` | MASTER CAUT phải | Có cảnh báo hổ phách | Sáng hổ phách, một tiếng chime. Bấm để tắt | - | hổ phách | X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `autoland` | AUTO LAND trái, phải, đèn và nút | AP nối, dưới 200 ft | Nháy đỏ khi mất LOC, G/S hoặc AP | - | đỏ | X | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `arrows` | Mũi tên SIDE STICK PRIORITY trái, phải | Có bên bấm ưu tiên | Đỏ: mất quyền lái. CAPT/F/O xanh lá: bên kia còn đẩy cần | - | đỏ, xanh lá | X | A3, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `atcMsg` | ATC MSG trái, phải | Có tin CPDLC | Báo tin số từ đài | - | nháy xanh dương | - | B | Vừa | chưa làm | chưa làm |
| `sideLts` | Núm PFD, ND, loa, đèn bảng hai góc trước | AC | Độ sáng màn hình, âm lượng loa. PFD/ND XFR đổi chỗ hai màn | Tắt PFD: ảnh nhảy sang màn ND | - | P2 | B | Vừa | đủ | chưa làm |

## 13. Bảng trước
| Mã | Tên, vị trí, nấc | Điều kiện | Tác dụng | Trạng thái lỗi | Đèn, thông báo | Bước | Nguồn | Tin cậy | Đích đợt 1 | Nay |
|---|---|---|---|---|---|---|---|---|---|---|
| `pfd1` | PFD trái, phải (2 màn) | AC ESS, AC 2 | Hiện tư thế, tốc độ, độ cao, FMA | Mất điện: chéo hoặc tối. Mất dữ liệu: cờ đỏ | xem mục 16 | mọi bước | M, B | Khá | đủ | chưa làm |
| `nd1` | ND trái, phải (2 màn) | AC ESS SHED, AC 2 | Bản đồ | như trên | xem mục 16 | mọi bước | M, B | Khá | đủ | chưa làm |
| `ewdDu` | Màn ECAM trên (E/WD) | AC ESS | Thông số động cơ, checklist, memo | Hỏng: ảnh chuyển xuống màn dưới | xem mục 15 | mọi bước | M, B | Khá | đủ | chưa làm |
| `sdDu` | Màn ECAM dưới (SD) | AC 2 | Trang hệ thống và STATUS | Hỏng: xem trang bằng cách giữ nút trên ECP | xem mục 15 | mọi bước | M, B | Khá | đủ | chưa làm |
| `isisDu` | Đồng hồ dự phòng ISIS (hoặc ba đồng hồ cơ trên máy cũ). Chọn ISIS | DC ESS, sau 5 phút ắc quy | Tư thế, tốc độ, độ cao, STD, RST, LS | Hết căn chỉnh: ATT 10s | - | P1, P2 | M, B | Vừa | đủ | chưa làm |
| `isisBtns` | Các nút ISIS BUGS, LS, +, -, RST, núm BARO | như trên | Vạch tốc độ, thang ILS, độ sáng, đặt lại tư thế | - | - | P2 | B | Vừa | giản lược (BUGS chỉ hai vạch mỗi loại) | giản lược (phần logic, chưa có hình) |
| `dcdu` | DCDU, hai màn | - | Tin nhắn số với đài | - | - | - | B | Vừa | chưa làm | chưa làm |
| `clock` | Đồng hồ CHR, ET, GPS/INT/SET | DC | UTC, bấm giờ, đồng hồ chặng | - | số | P2, P8 | B | Vừa | đủ | chưa làm |
| `gearLever` | L/G lever, UP/DOWN | Xanh lá có áp, dưới 260 kt | Thu, thả càng. Giới hạn thu 220 kt, thả 250 kt; khoá liên động của hệ thống ở 260 kt (K) | Mất áp xanh lá: càng không đi, phải thả bằng trọng lực | UNLK đỏ, tam giác xanh lá; L/G GEAR NOT DOWN đỏ | P8, P12 | T, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `autoBrkLo` | AUTO BRK LO, nút | Xanh lá có áp, anti-skid ON | LO 2 m/s², MED 3 m/s². MAX chỉ cho huỷ cất cánh. Cần ground spoiler bung thì mới phanh | Mất arm khi đạp phanh | ON xanh dương, DECEL xanh lá | P7, P12, P14 | B, E | Khá | đủ | đủ (phần logic, chưa có hình) |
| `autoBrkMed` | AUTO BRK MED, nút | Xanh lá có áp, anti-skid ON | LO 2 m/s², MED 3 m/s². MAX chỉ cho huỷ cất cánh. Cần ground spoiler bung thì mới phanh | Mất arm khi đạp phanh | ON xanh dương, DECEL xanh lá | P7, P12, P14 | B, E | Khá | đủ | đủ (phần logic, chưa có hình) |
| `autoBrkMax` | AUTO BRK MAX, nút | Xanh lá có áp, anti-skid ON | LO 2 m/s², MED 3 m/s². MAX chỉ cho huỷ cất cánh. Cần ground spoiler bung thì mới phanh | Mất arm khi đạp phanh | ON xanh dương, DECEL xanh lá | P7, P12, P14 | B, E | Khá | đủ | đủ (phần logic, chưa có hình) |
| `brkFan` | BRK FAN, nút | Càng thả | Làm mát phanh | - | HOT hổ phách, ON | P14, P15 | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `antiSkid` | A/SKID & N/W STRG, công tắc ON/OFF | Xanh lá hoặc vàng | OFF: phanh hệ vàng không chống trượt, không lái mũi. Áp tối đa 1.000 psi do tổ bay tự giữ (K) | Đạp mạnh: nổ lốp | BRAKES ANTI SKID N/WS OFF | P2, X | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `ldgGrvty` | L/G GRAVITY EXTN, tay quay, sàn bệ giữa | Mất xanh lá hoặc cần hỏng | Quay 3 vòng, càng rơi theo trọng lực | Cửa càng không đóng lại, mất lái mũi | - | X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `brkPress` | Đồng hồ ACCU PRESS và BRAKES | - | Áp tích trữ và hai bên phanh | Áp thấp: phanh đỗ không giữ | kim | P1, P2 | M, B | Khá | đủ | chưa làm |
| `terrNdL` | TERR ON ND trái | GPWS TERR ON | Vẽ địa hình lên ND thay radar | - | ON xanh lá | P2, P12 | M, B | Khá | đủ | chưa làm |
| `terrNdR` | TERR ON ND phải | GPWS TERR ON | Vẽ địa hình lên ND thay radar | - | ON xanh lá | P2, P12 | M, B | Khá | đủ | chưa làm |
| `gpwsGsPb` | GPWS G/S, trái và phải, nút trên bảng trước | - | Tắt tiếng GLIDE SLOPE. Giữ để thử hệ thống | - | GPWS đỏ, G/S hổ phách | P2, X | M, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `swAtt` | SWITCHING ATT HDG, bệ giữa | - | NORM, CAPT 3, F/O 3. Lấy bộ dữ liệu 3 thay cho bên hỏng | Chọn sai bên thì cả hai màn sai | ADR, IR, DMC báo trên ECAM | P2, X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `swAir` | SWITCHING AIR DATA, bệ giữa | - | NORM, CAPT 3, F/O 3. Lấy bộ dữ liệu 3 thay cho bên hỏng | Chọn sai bên thì cả hai màn sai | ADR, IR, DMC báo trên ECAM | P2, X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `swDmc` | SWITCHING EIS DMC, bệ giữa | - | NORM, CAPT 3, F/O 3. Lấy bộ dữ liệu 3 thay cho bên hỏng | Chọn sai bên thì cả hai màn sai | ADR, IR, DMC báo trên ECAM | P2, X | M, B | Khá | đủ | chưa làm |
| `swEcam` | SWITCHING ECAM/ND XFR, bệ giữa | - | NORM, CAPT 3, F/O 3. Lấy bộ dữ liệu 3 thay cho bên hỏng | Chọn sai bên thì cả hai màn sai | ADR, IR, DMC báo trên ECAM | P2, X | M, B | Khá | đủ | chưa làm |
| `pedals` | Bàn đạp hướng, phanh chân, tay quay chỉnh bàn đạp | - | Bánh lái hướng, phanh. Nút PEDALS DISC trên tay lái mũi để kiểm tra bàn đạp mà không quay bánh | - | - | P5, P6 | M, B | Khá | đủ | chưa làm |
| `dayNight` | Núm DAY/NIGHT trên ECAM và CAPT, F/O MISC | - | Độ sáng ECAM | - | - | P2 | B | Vừa | đủ | chưa làm |

## 14. Bệ giữa và ghế
| Mã | Tên, vị trí, nấc | Điều kiện | Tác dụng | Trạng thái lỗi | Đèn, thông báo | Bước | Nguồn | Tin cậy | Đích đợt 1 | Nay |
|---|---|---|---|---|---|---|---|---|---|---|
| `thr1` | Cần ga 1 | FADEC | Đặt giới hạn lực. A/THR hoạt động từ trên 0 tới CL. Trên CL là lực tay | Cần không về 0 lúc chạm đất: không bung spoiler, A/THR vẫn giữ lực | FMA THR CLB, THR MCT, MAN TOGA, LVR CLB; hai vòng tròn trên cung N1 | P7, P8, P9, P13 | M, B, E, S | Khá | đủ | đủ (phần logic, chưa có hình) |
| `thr2` | Cần ga 2 | FADEC | Đặt giới hạn lực. A/THR hoạt động từ trên 0 tới CL. Trên CL là lực tay | Cần không về 0 lúc chạm đất: không bung spoiler, A/THR vẫn giữ lực | FMA THR CLB, THR MCT, MAN TOGA, LVR CLB; hai vòng tròn trên cung N1 | P7, P8, P9, P13 | M, B, E, S | Khá | đủ | đủ (phần logic, chưa có hình) |
| `athrDisc` | Nút ngắt A/THR trên cần ga trái, phải | - | Ngắt có chủ ý. Giữ 15 giây: mất tới hết chuyến | Ngắt mà lực đang cao hơn cần: giảm đột ngột về vị trí cần | ATHR OFF hổ phách | P12, P13 | B | Vừa | đủ | chưa làm |
| `rev1` | Chốt đảo chiều 1 | Trên mặt đất, cần ở 0 | Kéo vào vùng REV. Đã chọn đảo chiều thì phải dừng hẳn, không bay lại (S) | Bật trên không: không mở | REV hổ phách rồi xanh lá trên N1 | P13 | S, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `rev2` | Chốt đảo chiều 2 | Trên mặt đất, cần ở 0 | Kéo vào vùng REV. Đã chọn đảo chiều thì phải dừng hẳn, không bay lại (S) | Bật trên không: không mở | REV hổ phách rồi xanh lá trên N1 | P13 | S, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `engMaster1` | ENG MASTER 1, công tắc nâng khoá ON/OFF | MODE IGN/START hoặc CRANK | ON: FADEC tự nổ máy. OFF: đóng van dầu HP, đặt lại FADEC | Nổ hụt, nóng, treo: FADEC tự cắt và thử lại | FAULT hổ phách, FIRE đỏ | P4, P15 | M, A1, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `engMaster2` | ENG MASTER 2 | như trên | như trên | như trên | như trên | P4, P15 | M, A1, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `engMode` | ENG MODE SEL, CRANK/NORM/IGN START | FADEC | IGN: đánh lửa liên tục hoặc bắt đầu tự nổ. NORM: tắt. CRANK: thổi khô | Để ở IGN khi bay: chỉ đánh lửa thêm | memo IGNITION | P4, P5 | M, A1, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `flapLever` | FLAPS, 0/1/2/3/FULL, có cổng ở 1 và 3 | Xanh lá, xanh dương, vàng | Nấc 1 cho 1+F khi mặt đất, 1 khi trên không và nhanh. 1+F tự thu flaps ở tốc độ của A320 là 210 kt. Tốc độ của A321: chưa đối chiếu. Trên không, trên 100 kt, từ 0 lên 1 chỉ ra slats (A5) | Vượt VFE: OVERSPEED VFE. Hai cánh lệch: khoá wing tip brake. Góc tấn cao hoặc quá chậm: slats không thu từ 1 về 0 (A5: 8,5° hoặc 148 kt trên A319, A321 chưa đối chiếu) | E/WD hiện 1, 1+F, 2, 3, FULL xanh lá, xanh dương khi đang chạy | P7, P9, P12, P14 | T, A5, M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `speedbrake` | SPEED BRAKE, kéo dài và kéo lên để arm | SEC, thuỷ lực | Đẩy spoiler. Kéo lên: arm ground spoiler. Trên A321 bị khoá từ CONF 3 trở lên, A320 chỉ khoá ở FULL (K). Khoá khi alpha prot, alpha floor hoặc cần ga trên MCT (K) | Khi khoá, spoiler tự thu dù cần còn kéo, phải đẩy cần về rồi kéo lại | memo SPEED BRK, GND SPLRS ARMED | P2, P7, P12, P14 | S, E, B, K | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `pitchTrim` | Hai bánh trim nâng mũi và vạch CG | Xanh lá hoặc vàng | Normal law tự trim. Quay tay thắng tự động. Trên đất đặt THS theo CG | Đặt sai: mũi khó nhấc hoặc tự ngóc | vạch xanh lá, TO CONFIG khi ngoài dải | P7, P14 | B, M | Khá | đủ | chưa làm |
| `rudTrim` | RUD TRIM, núm và nút RESET | FAC | Chỉnh trim hướng, số hiện độ. RESET về 0 | Quá lệch: TO CONFIG RUD TRIM | số | P2, P7 | B, M | Khá | đủ | chưa làm |
| `parkBrk` | PARKING BRK, núm xoay ON/OFF | Xanh lá hoặc tích trữ | Khoá phanh | Đang bật khi đẩy ga: TO CONFIG PARK BRK ON đỏ. Bật khi lăn: dừng khẩn | memo PARK BRK xanh lá | P1, P7, P15 | B, M | Khá | đủ | đủ (phần logic, chưa có hình) |
| `nwDisc` | Tay lái mũi trái, phải (±75°), NW STRG DISC ngoài càng | Xanh lá, A/SKID ON | Lái mũi. Bàn đạp chỉ ±6° (K) và giảm theo tốc độ | Cài chốt đẩy lùi: NW STRG DISC memo | memo NW STRG DISC | P3, P6 | C, B | Khá | đủ | chưa làm |
| `sideL` | Sidestick trái, nút AP đỏ, công tắc thoại | ELAC | Lệnh nghiêng và tải trọng | Hai người cùng đẩy: cộng lại, kêu DUAL INPUT | đèn mũi tên | P8, P12, X | A3, M, B | Khá | đủ | chưa làm |
| `sideR` | Sidestick phải | như trái | như trái | như trái | như trái | X | A3, M, B | Khá | giản lược (không có cơ phó thật cầm, chỉ có lỗi do test và người chơi) | chưa làm |
| `mcdu1` | MCDU 1, trái, 2 cột nút dòng | AC ESS | Xem mục 17 | Màn hỏng thì dùng máy kia | FM, IND, RDY | P2, P9, P11 | M, B | Khá | đủ | chưa làm |
| `mcdu2` | MCDU 2, phải | AC 2 | Xem mục 17. Cùng cơ sở dữ liệu với MCDU 1 | như trên | như trên | P2 | M, B | Khá | đủ | chưa làm |
| `rmp1` | RMP 1, núm, nút VHF 1, 2, 3, HF, transfer | DC ESS | Đổi tần số, NAV dự phòng khi nút NAV bật | - | SEL trắng | P2, P6 | M, B | Khá | đủ | chưa làm |
| `rmp2` | RMP 2 | DC 1 | như trên | - | SEL | P2 | M, B | Khá | đủ | chưa làm |
| `rmp3` | RMP 3, trần | DC 1 | như trên | - | SEL | P2 | M, B | Vừa | đủ | chưa làm |
| `acp` | Bảng âm thanh ACP (trái, phải, trần): nút MECH, ATT, CAB, PA, VHF, HF, INT/RAD | DC | Chọn kênh nghe và nói. Đèn MECH, ATT nháy khi có gọi | - | đèn xanh | P2 | M, B | Vừa | giản lược (VHF 1, 2, INT, CAB, PA chạy; HF, SAT chưa) | chưa làm |
| `xpdr` | Transponder: STBY/AUTO/ON, chọn 1/2, mã, IDENT, CLR | AC | Phát mã. AUTO: tự bật khi rời đất | Quên bật: đài không thấy | ATC FAULT | P2, P7, P14 | M, B | Khá | đủ | chưa làm |
| `tcas` | TCAS: STBY/TA/TA-RA, THRT/ALL/ABV/BLW | Máy phát đáp AUTO hoặc ON | Cảnh báo va chạm | - | TCAS STBY memo | P7, P14 | M, B | Khá | đủ | chưa làm |
| `wxr` | Radar thời tiết: 1/OFF/2, mode, GAIN, TILT, PWS AUTO/OFF | AC, không quay về người gần | Hiện mưa trên ND, gió giật | Bật trên bãi đỗ: phạt an toàn | W/S AHEAD | P2, P7 | M, B | Vừa | đủ | chưa làm |
| `ecpEng` | ECP ENG, nút | AC ESS | Gọi trang SD. Bấm lần nữa quay về tự động | - | nút sáng | P1, P2, P7 | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `ecpBleed` | ECP BLEED, nút | AC ESS | Gọi trang SD. Bấm lần nữa quay về tự động | - | nút sáng | P1, P2, P7 | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `ecpPress` | ECP PRESS, nút | AC ESS | Gọi trang SD. Bấm lần nữa quay về tự động | - | nút sáng | P1, P2, P7 | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `ecpElec` | ECP ELEC, nút | AC ESS | Gọi trang SD. Bấm lần nữa quay về tự động | - | nút sáng | P1, P2, P7 | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `ecpHyd` | ECP HYD, nút | AC ESS | Gọi trang SD. Bấm lần nữa quay về tự động | - | nút sáng | P1, P2, P7 | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `ecpFuel` | ECP FUEL, nút | AC ESS | Gọi trang SD. Bấm lần nữa quay về tự động | - | nút sáng | P1, P2, P7 | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `ecpApu` | ECP APU, nút | AC ESS | Gọi trang SD. Bấm lần nữa quay về tự động | - | nút sáng | P1, P2, P7 | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `ecpCond` | ECP COND, nút | AC ESS | Gọi trang SD. Bấm lần nữa quay về tự động | - | nút sáng | P1, P2, P7 | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `ecpDoor` | ECP DOOR, nút | AC ESS | Gọi trang SD. Bấm lần nữa quay về tự động | - | nút sáng | P1, P2, P7 | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `ecpWheel` | ECP WHEEL, nút | AC ESS | Gọi trang SD. Bấm lần nữa quay về tự động | - | nút sáng | P1, P2, P7 | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `ecpFCtl` | ECP F/CTL, nút | AC ESS | Gọi trang SD. Bấm lần nữa quay về tự động | - | nút sáng | P1, P2, P7 | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `ecpAll` | ECP ALL, nút | AC ESS | Gọi trang SD. Bấm lần nữa quay về tự động | - | nút sáng | P1, P2, P7 | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `clrL` | ECP CLR trái | như trên | Xoá dòng lỗi đang hiện, lần lượt tới STATUS | - | CLR sáng khi còn việc | P2, P7, X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `clrR` | ECP CLR phải | như trên | như CLR trái | - | CLR sáng khi còn việc | P2, P7, X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `rcl` | ECP RCL | như trên | Gọi lại lỗi đã xoá. Không có lỗi: NORMAL trong 5 giây (K) | - | CLR sáng khi còn việc | P2, P7, X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `sts` | ECP STS | như trên | Mở trang STATUS | - | CLR sáng khi còn việc | P2, P7, X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `emerCanc` | ECP EMER CANC, có nắp | như trên | Tắt âm và đèn đang kêu. Với lỗi hổ phách: tắt hẳn tới hết chuyến | - | CLR sáng khi còn việc | P2, P7, X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `toCfg` | ECP TO CONFIG | như trên | Thử cấu hình cất cánh như lúc đẩy ga | - | CLR sáng khi còn việc | P2, P7, X | M, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `ecpBrt` | Hai núm sáng UPPER, LOWER | - | Độ sáng ECAM. Tắt màn trên: ảnh nhảy xuống dưới | - | - | P2 | B | Vừa | đủ | chưa làm |
| `dfdrEvent` | DFDR EVENT, bệ giữa | - | Đánh dấu băng ghi | - | - | - | B | Vừa | giản lược (ghi vào nhật ký chấm điểm) | chưa làm |
| `aidsPrint` | AIDS PRINT và máy in | AC | In báo cáo | - | giấy | - | B | Vừa | chưa làm | chưa làm |
| `ckptDoor` | COCKPIT DOOR, UNLOCK/NORM/LOCK và bàn phím cửa | DC | Khoá cửa buồng lái | - | OPEN, FAULT | P2 | M, B | Vừa | giản lược (công tắc chạy, không có bàn phím bên ngoài) | chưa làm |
| `floodLt` | FLOOD LT, MAIN PNL và PED, INTEG LT | AC | Đèn bảng | - | - | P2 | B | Vừa | đủ | chưa làm |
| `consoles` | Hai bàn cạnh ghế: tay lái mũi, đèn, loa, ghế, hộp oxy, điều chỉnh gió sưởi kính và chân | AC | Sưởi, gió, ghế | - | - | P2 | B | Vừa | giản lược (chỉ tay lái mũi, hộp oxy) | chưa làm |
| `winL` | Cửa sổ trượt trái | Mặt đất | Mở, đóng | Mở khi tăng áp: không mở được | - | P2 | K | Thấp | giản lược (mở, đóng, có tiếng gió) | chưa làm |
| `winR` | Cửa sổ trượt phải | Mặt đất | Mở, đóng | Mở khi tăng áp: không mở được | - | P2 | K | Thấp | giản lược (mở, đóng, có tiếng gió) | chưa làm |

## 15. ECAM
Hai màn: trên là E/WD, dưới là SD. Màu: đỏ làm ngay, hổ phách cần biết, xanh lá bình thường, trắng tiêu đề và việc đã xong, xanh dương việc phải làm hoặc giới hạn, tím thông báo riêng (B).

**Thứ tự ưu tiên:** mức 3 (đỏ, chuông liên tục, MASTER WARN), mức 2 (hổ phách, một tiếng, MASTER CAUT), mức 1 (hổ phách, không tiếng), rồi tới memo. Trong một mức, lỗi gốc đứng trước lỗi kéo theo; lỗi kéo theo ghi ở cột phải bằng dấu sao (B).

**Mười pha bay của máy tính cảnh báo:** 1 có điện, 2 nổ máy thứ nhất, 3 đặt lực cất cánh, 4 qua 80 kt, 5 rời đất, 6 trên 1.500 ft, 7 xuống dưới 800 ft, 8 chạm đất, 9 dưới 80 kt, 10 sau khi tắt máy 5 phút. Báo động không khẩn bị giữ lại ở pha 4, 5 (T.O INHIBIT) và 7, 8 (LDG INHIBIT). B chỉ xác nhận T.O INHIBIT, bảng mười pha là K, **chưa đối chiếu**.

| Mã | Tên, vị trí, nấc | Điều kiện | Tác dụng | Trạng thái lỗi | Đèn, thông báo | Bước | Nguồn | Tin cậy | Đích đợt 1 | Nay |
|---|---|---|---|---|---|---|---|---|---|---|
| `ewdEng` | E/WD: N1 (kim, số, vòng vị trí cần, giới hạn, FLX), EGT, N2, FF từng máy | FADEC có điện | Thông số chính. Số đổi hổ phách rồi đỏ khi vượt giới hạn của TE | FADEC mất điện: XX hổ phách | cung, kim | mọi bước | B, TE | Khá | đủ | chưa làm |
| `ewdLim` | E/WD: chế độ lực (TOGA, FLX, MCT, CL, MREV), N1 giới hạn, nhiệt độ FLX | như trên | Theo nấc cần ga cao nhất | - | chữ xanh dương, xanh lá | P7, P8 | B | Vừa | đủ | chưa làm |
| `ewdFob` | E/WD: FOB | FQI | Tổng dầu. Nửa khung hổ phách khi có phần không dùng được | Mất đo: XX | số xanh lá | mọi bước | B | Vừa | đủ | chưa làm |
| `ewdFlap` | E/WD: hình cánh, S, F, nấc | SFCC | Vị trí thật và vị trí đang tới | Kẹt: hổ phách | S, F, số nấc | P7, P12 | B | Vừa | đủ | chưa làm |
| `ewdMemo` | E/WD: MEMO trái và phải | FWC | Việc đang bật: PARK BRK, SEAT BELTS, NO SMOKING, APU AVAIL, ENG A.ICE, WING A.ICE, LDG LT, GND SPLRS ARMED, IGNITION, NW STRG DISC, HYD PTU, SPEED BRK, TCAS STBY, STROBE LT OFF, FOB BELOW 3 T, CTR TK FEEDG, REFUELG, IR IN ALIGN, AUTO BRK, LAND ASAP | - | xanh lá, hổ phách, đỏ | mọi bước | B | Vừa | đủ | chưa làm |
| `memoTo` | MEMO cất cánh: AUTO BRK MAX, SIGNS ON, CABIN READY, SPLRS ARM, FLAPS TO, TO CONFIG NORMAL | 2 phút sau nổ máy thứ hai (K), hoặc bấm TO CONFIG | Dòng còn thiếu màu xanh dương, đã xong màu xanh lá | - | - | P7 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `memoLdg` | MEMO hạ cánh: LDG GEAR DN, SIGNS ON, CABIN READY, SPLRS ARM, FLAPS FULL hoặc CONF 3 | Dưới 2.000 ft (K) | như trên | - | - | P12 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `toConfig` | Kiểm cấu hình cất cánh: flaps, slats, speedbrake, trim, rud trim, phanh đỗ, phanh nóng, cửa, sidestick, và bơm dầu, thuỷ lực, IDG, máy phát ở bản FWC mới | Bấm TO CONFIG hoặc đẩy ga | Sai mục nào báo mục đó, đỏ hoặc hổ phách | - | CONFIG ... đỏ, chuông | P7, P8 | S, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `sdAuto` | Tự chọn trang SD theo pha: DOOR (trên đất), APU (đang khởi động), ENG (nổ máy, lực cất cánh), WHEEL (lăn), CRUISE (trên không), WHEEL (càng thả, dưới 15.000 ft, số này là K) | - | Trang gọi tay thắng trang tự động. Lỗi kéo đúng trang của hệ thống lên | - | - | mọi bước | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `sdElec` | Trang ELEC | - | Ắc quy, TR, ESS TR, IDG, GEN, APU GEN, EXT, bus | - | hổ phách khi ngoài dải | P1, P5 | B | Vừa | đủ | chưa làm |
| `sdHyd` | Trang HYD | - | Áp, dầu, bơm, van chữa cháy, PTU, RAT | áp dưới 1.450 psi | hổ phách | P5 | B | Vừa | đủ | chưa làm |
| `sdFuel` | Trang FUEL kiểu A321: mỗi cánh **một** bình, bình giữa có **hai van chuyển** thay cho hai bơm | - | Lượng, bơm, van chuyển, X FEED, dầu đã dùng, nhiệt độ | LO: bơm mất áp | hổ phách | P2, P5 | S, M | Khá | đủ | chưa làm |
| `sdBleed` | Trang BLEED | - | Áp và nhiệt sau bộ làm mát, pack, van X-BLEED, chống băng | - | hổ phách | P5 | B | Vừa | đủ | chưa làm |
| `sdPress` | Trang PRESS | - | Chênh áp, tốc độ cabin, độ cao cabin, van xả, van an toàn, pack | cabin trên 9.550 ft đỏ | đỏ, hổ phách | P9 | B | Vừa | đủ | chưa làm |
| `sdCond` | Trang COND | - | Nhiệt từng vùng, van hot air | - | hổ phách | P2 | B | Vừa | đủ | chưa làm |
| `sdApu` | Trang APU | APU MASTER ON | N, EGT, khí nén, máy phát, cửa gió FLAP OPEN | - | hổ phách, đỏ | P1 | B | Vừa | đủ | chưa làm |
| `sdEng` | Trang ENG | - | Dầu đã dùng, dầu nhờn (lượng, áp, nhiệt), rung N1 và N2, đánh lửa A hoặc B, van đề, áp khí đề | Rung: báo từ 6 (N1), 4,3 (N2) theo A1 | xanh lá nháy, đỏ | P4 | A1, TE, B | Khá | đủ | chưa làm |
| `sdDoor` | Trang DOOR/OXY kiểu A321: cửa trước, sau (hai bên), **bốn cửa thoát hiểm giữa thân** (2L, 2R, 3L, 3R) thay cho cửa trên cánh, hai cửa hàng, cửa hàng rời (tuỳ chọn), cửa buồng điện tử, SLIDE, áp oxy | - | Cửa mở: hổ phách. Trượt đã gài: SLIDE trắng | Mở khi đang bay: DOOR ... đỏ hoặc hổ phách | hổ phách | P1, P3 | M, C, S | Khá | đủ | chưa làm |
| `sdWheel` | Trang WHEEL | - | Nhiệt phanh, áp lốp (tuỳ chọn), phanh tự động, cửa càng, spoiler, lái mũi, chống trượt | Phanh trên 300 °C | hổ phách, vòng xanh lá phanh nóng nhất | P6, P13 | B | Vừa | đủ | chưa làm |
| `sdFctl` | Trang F/CTL | - | Vị trí cánh liệng, spoiler, cánh nâng, bánh lái, THS, ELAC, SEC | Máy tính hỏng: hổ phách | hổ phách | P5 | B | Vừa | đủ | chưa làm |
| `sdCruise` | Trang CRUISE | Trên không | Dầu, nhớt, rung, độ cao sân đến, cabin, nhiệt cabin | - | hổ phách | P10 | B | Vừa | đủ | chưa làm |
| `sdStatus` | Trang STATUS | Bấm STS hoặc sau khi xoá hết lỗi | Giới hạn, quy trình sau, thiết bị mất (INOP SYS), bảo trì | - | STS dưới E/WD | P2, P11, X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `sdPerm` | Dòng dưới cùng của SD: TAT, SAT, UTC, G load, GW, CG | - | Luôn hiện | GW chưa có: gạch | xanh lá | mọi bước | B | Vừa | đủ | chưa làm |
| `sdVid` | Trang riêng của hãng (camera ngoài, camera cửa) | - | - | - | - | - | K | Thấp | chưa làm | chưa làm |

## 16. PFD, ND và FMA
| Mã | Tên, vị trí, nấc | Điều kiện | Tác dụng | Trạng thái lỗi | Đèn, thông báo | Bước | Nguồn | Tin cậy | Đích đợt 1 | Nay |
|---|---|---|---|---|---|---|---|---|---|---|
| `fma1` | FMA cột 1, tự động ga | A/THR, cần ga | MAN TOGA, MAN FLX xx, MAN MCT, MAN THR, THR MCT, THR CLB, THR IDLE, THR LVR, SPEED, MACH, ALPHA (A.FLOOR), TOGA LK, THR LK; dòng ba LVR CLB, LVR MCT, LVR ASYM | Quên kéo về CL: LVR CLB nháy | xanh lá, trắng, hổ phách | P7, P8, P9 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `fma2` | FMA cột 2, chiều đứng | FMGC | SRS, CLB, OP CLB, EXP CLB, DES, OP DES, EXP DES, ALT, ALT*, ALT CRZ, ALT CST, V/S, FPA, G/S, G/S*, FINAL, FLARE, LAND, ROLL OUT. Dòng dưới là chế độ đang arm | Chế độ tự đổi: ba tiếng click | xanh lá, xanh dương, tím | P8 tới P13 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `fma3` | FMA cột 3, chiều ngang | FMGC | RWY, RWY TRK, NAV, HDG, TRACK, LOC, LOC*, APP NAV, GA TRK | như trên | xanh lá, xanh dương | P8 tới P13 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `fma4` | FMA cột 4, khả năng tiếp cận: CAT 1, CAT 2, CAT 3 SINGLE, CAT 3 DUAL, MDA, DH | LS hoặc APPR | Theo số AP, máy tính và thiết bị còn tốt | Thiết bị hỏng: hạ mức, một tiếng click ba lần | trắng, xanh dương | P11, P12 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `fma5` | FMA cột 5: AP1+2, 1FD2, A/THR | - | A/THR xanh dương khi arm, trắng khi hoạt động | AP ngắt: MASTER WARN và tiếng cavalry charge | trắng, xanh dương | P7, P8 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `fmaMsg` | FMA dòng ba và báo riêng: BRK LO/MED/MAX, SET MANAGED SPEED, MORE DRAG, MAN PITCH TRIM ONLY, USE MAN PITCH TRIM, DECELERATE | - | Như chữ | - | trắng, hổ phách | P7, P11, P12 | B | Vừa | đủ | chưa làm |
| `pfdSpd` | PFD dải tốc độ: VLS, α prot, α max, VMAX, VFE NEXT, S, F, green dot, V1, VR, V2, xu hướng, ECON | FAC, ADR | VFE NEXT chỉ hiện dưới FL200 | Mất FAC: SPD LIM đỏ | hổ phách, đỏ, tím, xanh lá | P7 tới P13 | S, N, B | Khá | đủ | chưa làm |
| `pfdAtt` | PFD tư thế, vạch giới hạn, chim FPV, thanh dẫn, vạch ngang ROLL OUT, sidestick order trên đất | IR | Vạch xanh lá ở 67° nghiêng, +30° và −15° mũi; dấu X hổ phách khi mất bảo vệ | Lệch hai bên: CHECK ATT | xanh lá, hổ phách | P5, P8, P12 | FA, N, B | Khá | đủ | chưa làm |
| `pfdAlt` | PFD độ cao, V/S, QNH, STD, độ cao vô tuyến, DH, đích FCU | ADR, RA | Vạch đất đỏ dưới 570 ft. V/S đổi hổ phách khi xuống quá nhanh gần đất | Lệch hai bên: CHECK ALT | hổ phách, đỏ | P9, P11, P12 | B | Vừa | đủ | chưa làm |
| `pfdPitchLim` | Vạch giới hạn góc chúi khi hạ cánh và tiếng PITCH PITCH (tuỳ chọn). Bật trên cấu hình này | Dưới 400 ft, FULL hoặc CONF 3 | Cho tổ bay biết giới hạn đuôi | Vượt: PITCH PITCH | hổ phách | P12, P13 | S, A2 | Khá | đủ | chưa làm |
| `ndMap` | ND: đường bay xanh lá, điểm, TO WPT, khoảng cách, giờ, GS, TAS, gió, vạch lên/xuống, DECEL, lệch ngang, NAV ACCUR DOWNGRAD | FMGC | Kiểu LS, VOR, NAV, ARC, PLAN | Mất FMGC: MAP NOT AVAIL | đỏ | P2 tới P13 | B | Vừa | đủ | chưa làm |
| `ndWx` | ND: mưa, địa hình, TCAS | WXR, TERR, TCAS | Lớp phủ | - | - | P7 tới P13 | B | Vừa | đủ | chưa làm |

## 17. MCDU và dẫn đường
| Mã | Tên, vị trí, nấc | Điều kiện | Tác dụng | Trạng thái lỗi | Đèn, thông báo | Bước | Nguồn | Tin cậy | Đích đợt 1 | Nay |
|---|---|---|---|---|---|---|---|---|---|---|
| `mcduKeys` | Phím trang, chữ, số, CLR, SP, OVFY, mũi tên, phím dòng, BRT, đèn FAIL, FMGC, FM1, IND, RDY, MCDU MENU | AC | Nhập ở ô nháp rồi bấm phím dòng. Sai định dạng: FORMAT ERROR; ngoài dải: ENTRY OUT OF RANGE; không có trong dữ liệu: NOT IN DATA BASE | - | trắng, hổ phách | P2 | B | Vừa | đủ | chưa làm |
| `mcduMsg` | Hàng chờ tin nhắn, tối đa 5 tin loại 2 | FMGC | Tin loại 1 do vừa bấm, loại 2 do tình hình. CLR xoá | - | trắng, hổ phách | mọi bước | B | Vừa | giản lược (các tin liên quan tới chuyến này, không có tin ACARS) | chưa làm |
| `pgStatus` | A/C STATUS | FMGC | Kiểu động cơ, chu kỳ dữ liệu, IDLE/PERF | Sai chu kỳ: nhắc CHECK DATA BASE CYCLE | - | P2 | B | Vừa | đủ | chưa làm |
| `pgInitA` | INIT A: FROM/TO, ALTN, FLT NBR, LAT/LONG, IRS INIT, CI, CRZ FL/TEMP, TROPO | Mặt đất | Tạo đường bay, căn IRS | Sai vị trí: lỗi căn IRS | ô hổ phách khi thiếu | P2 | B | Vừa | đủ | chưa làm |
| `pgInitB` | INIT B: ZFW/ZFWCG, BLOCK, TAXI, TRIP, RTE RSV, ALTN, FINAL, TOW, LW, FUEL PLANNING | Trước khi nổ máy | Tính trọng lượng, nhiên liệu | Thiếu: không có tốc độ, INITIALIZE WEIGHT/CG | ô hổ phách | P2 | B | Vừa | đủ | chưa làm |
| `pgFplnA` | F-PLN A: điểm, giờ, SPD/ALT, đứt đoạn, T/C, T/D | - | Sửa bằng LAT REV (trái) và VERT REV (phải) | Còn DISCONTINUITY: NAV nhả ra HDG | vàng khi tạm, xanh lá khi thật | P2, P11 | B | Vừa | đủ | chưa làm |
| `pgFplnB` | F-PLN B: dầu và gió dự kiến ở từng điểm | - | Xem và nhập gió | - | - | P2 | B | Vừa | giản lược (gió theo tầng, không theo điểm) | chưa làm |
| `pgLatRev` | LAT REV: DEPARTURE, ARRIVAL, VIA/GO TO, AIRWAYS, HOLD, NEW DEST, LL/WING, FIX INFO | - | Chọn SID, STAR, đường tiếp cận, TRANS | - | - | P2, P11 | B | Vừa | giản lược (không LL WING, NEW DEST; AIRWAYS chỉ trong cơ sở dữ liệu của game) | chưa làm |
| `pgHold` | HOLD: vào, hướng, vòng, thời gian, IMM EXIT | NAV | Bay vòng chờ | - | - | P12 | B | Vừa | đủ | chưa làm |
| `pgVertRev` | VERT REV: SPD LIM, SPD CSTR, ALT CSTR, WIND, STEP ALTS, RTA | - | Đặt giới hạn, sao tím khi máy tính đáp ứng | Không đáp ứng: sao hổ phách | tím, hổ phách | P2, P11 | B | Vừa | giản lược (không RTA) | chưa làm |
| `pgPerfTo` | PERF TAKE OFF: V1, VR, V2, FLX, FLAPS/THS, THR RED/ACC, ENG OUT ACC, TO SHIFT, TRANS ALT | Mặt đất | V2 trống: không có SRS. FLX trống: đặt FLX sẽ không ra FLX | Đổi đường băng: CHECK TAKEOFF DATA | ô hổ phách | P2, P7 | B | Vừa | đủ | chưa làm |
| `pgPerfClb` | PERF CLB, CRZ, DES: ACT MODE, CI, MANAGED, PRESEL, EXPEDITE, PRED TO, DES CABIN RATE | FMGC | Chọn tốc độ trước, xem dự báo | - | - | P9, P10, P11 | B | Vừa | giản lược (dự báo tính bằng công thức gần đúng) | chưa làm |
| `pgPerfAppr` | PERF APPR: QNH, TEMP, MAG WIND, TRANS ALT, VAPP, MDA, DH, LDG CONF, VLS, F, S, O | 250 NM trước sân | Tính VAPP, cho DH lên PFD | Thiếu: ENTER DEST DATA ở 180 NM | ô hổ phách | P11 | B, S | Khá | đủ | chưa làm |
| `pgPerfGa` | PERF GO AROUND: THR RED, ACC, ENG OUT ACC, F, S, O | FMGC | Xem số liệu bay lại | - | - | P11, P12 | B | Vừa | đủ | chưa làm |
| `pgFuelPred` | FUEL PRED: AT, EFOB, RTE RSV, ALTN, FINAL, MIN DEST FOB, EXTRA, ZFW, FOB, GW/CG | Sau nổ máy | Theo dõi dầu tới sân | EFOB dưới mức: hổ phách, DEST EFOB BELOW MIN | hổ phách | P10 | B | Vừa | đủ | chưa làm |
| `pgRadNav` | RAD NAV: VOR 1, 2, ILS/CRS, ADF 1, 2 | RMP không ở NAV | Tự dò. Nhập tay thì chữ to | ILS không khớp đường băng: RWY-LS MISMATCH | - | P2, P11 | B | Vừa | đủ | chưa làm |
| `pgProg` | PROG: CRZ FL, OPT, REC MAX, BRG/DIST, REQUIRED, ACCUR, ESTIMATED, GPS PRIMARY, FMS1 | FMGC | Đổi CRZ FL, đo tới một điểm | - | - | P10 | B | Vừa | giản lược (không REPORT, PREDICTIVE GPS) | chưa làm |
| `pgDir` | DIR TO: tạm, WITH ABEAM, RADIAL IN, RADIAL OUT | Trên không | Bay thẳng tới điểm | Bấm nhầm: bỏ các điểm giữa | vàng, INSERT | P9, P12 | B | Vừa | giản lược (không ABEAM, RADIAL) | chưa làm |
| `pgData` | DATA INDEX: POSITION MONITOR, IRS MONITOR, GPS MONITOR, A/C STATUS, CLOSEST AIRPORTS, WAYPOINTS, NAVAIDS, RUNWAYS, ROUTES | FMGC | Tra cứu | - | - | P2, P10 | B | Vừa | giản lược (POSITION, IRS, GPS, A/C STATUS và đường băng) | chưa làm |
| `pgSec` | SEC F-PLN | FMGC | Đường bay thứ hai, COPY ACTIVE, ACTIVATE SEC | - | - | P11 | B | Vừa | giản lược (COPY và ACTIVATE) | chưa làm |
| `pgAtsu` | ATSU, ACARS, AOC | - | Tin nhắn dữ liệu | - | - | - | B | Vừa | chưa làm | chưa làm |
| `pgCfds` | CFDS: SYSTEM REPORT/TEST | Mặt đất | Thử hệ thống của thợ máy | - | - | - | K | Thấp | chưa làm | chưa làm |
| `fmBackup` | FM dự phòng: MCDU MENU, NAV B/UP | Hỏng cả hai FMGC | Dẫn đường bằng IRS | - | - | X | B | Vừa | chưa làm | chưa làm |

## 18. Luật điều khiển bay
| Mã | Tên, vị trí, nấc | Điều kiện | Tác dụng | Trạng thái lỗi | Đèn, thông báo | Bước | Nguồn | Tin cậy | Đích đợt 1 | Nay |
|---|---|---|---|---|---|---|---|---|---|---|
| `lawGround` | Mặt đất: sidestick nối thẳng tới mặt cánh. Sau rời đất 50 ft vào luật bay | - | Chuyển êm, theo thời gian và góc | - | - | P5, P8 | N, FA, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `lawNormal` | Normal: pitch theo tải trọng, tự trim, roll theo tốc độ nghiêng, tối đa 15°/giây (K) | 2 IR, 2 ADR, đủ máy tính | Thả cần thì giữ nguyên quỹ đạo | - | hai gạch xanh lá | P8 tới P12 | FA, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `protG` | Bảo vệ tải trọng: −1 tới +2,5 g sạch; 0 tới +2 g khi có slats | Normal, Alternate | Giới hạn lệnh | - | - | X | FA, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `protPitch` | Bảo vệ chúi: +30° (giảm còn 25° khi chậm), −15°. FULL: 25° còn 20° | Normal | Giới hạn lệnh. FD mất khi trên 25° hoặc dưới −13° | - | hai gạch xanh lá | X | FA, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `protAoa` | Bảo vệ góc tấn: α prot, α max. Kéo hết cần vẫn không thất tốc | Normal | Từ α prot, cần điều khiển góc tấn, tự trim dừng, spoiler thu. Góc cụ thể của A321: chưa đối chiếu, số của A320 trong mục 21 | - | dải hổ phách, đỏ | X | N, FA, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `protFloor` | α floor: A/THR tự đặt TOGA, thành TOGA LK | Normal, từ rời đất tới 100 ft khi hạ | Phải ngắt A/THR mới ra khỏi TOGA LK | - | A.FLOOR hổ phách, TOGA LK | X | N, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `protBank` | Bảo vệ nghiêng: quá 33° thả cần thì về 33°, tối đa 67°; 45° khi đang bảo vệ góc tấn; 40° khi quá tốc độ | Normal | Giới hạn | FD mất khi trên 45° | hai gạch xanh lá | X | FA, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `protSpeed` | Bảo vệ quá tốc độ: khoảng VMO+6, MMO+0,01 thì tự ngóc nhẹ. AP ngắt khi vượt | Normal | Không giữ cần chúi được | Trên VMO+4 (K): OVERSPEED đỏ | dải đỏ đen | X | FA, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `protLow` | Tiếng SPEED SPEED SPEED khi thiếu năng lượng, 100 tới 2.000 ft, CONF 2 trở lên | Normal | Mỗi 5 giây tới khi thêm lực | - | âm | P12 | N, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `lawFlare` | Flare: ghi góc ở 50 ft, dưới 30 ft giảm dần còn −2° trong 8 giây nên phải kéo | Normal, dưới 50 ft | Buộc tổ bay kéo cần như máy bay thường | - | - | P13 | N, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `lawAltn` | Alternate có bảo vệ rút gọn: chỉ còn tải trọng và giữ ổn định thấp tốc, cao tốc. Vào khi mất 2 ADR, 2 ELAC, một cánh nâng, 3 SEC, 2 IR và các trường hợp trong bảng nguồn | Lỗi | Nghiêng trực tiếp, nhạy hơn; có cảnh báo STALL | - | F/CTL ALTN LAW (PROT LOST) hổ phách, dấu X | X | FA, B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `lawAltnNo` | Alternate không bảo vệ: mất cả ba ADR, hai SFCC slats, hai hệ xanh lá và xanh dương | Lỗi | như trên, mất giữ ổn định | - | như trên | X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `lawDirect` | Direct: cần nối thẳng tới mặt cánh, trim tay | Mất 3 IR, hoặc Alternate mà thả càng, AP tắt | Tổ bay tự trim | - | DIRECT LAW hổ phách, USE MAN PITCH TRIM | X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `lawMech` | Dự phòng cơ khí: pitch bằng bánh trim, hướng bằng bàn đạp | Mất hết máy tính | Giữ máy bay trong lúc đặt lại máy tính | - | MAN PITCH TRIM ONLY đỏ | X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `lawAbn` | Tư thế bất thường: nghiêng quá 125°, chúi trên 50° hoặc dưới −30°, góc tấn, tốc độ ngoài dải | Tư thế lớn | Bỏ bảo vệ trừ tải trọng, sau đó Alternate | - | - | X | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `stick` | Sidestick: lò xo giữ giữa, cộng lệnh hai bên có giới hạn, nút ưu tiên, khoá sau 40 giây | - | Bấm sau cùng thắng | Hai bên cùng đẩy: DUAL INPUT | đèn đỏ, xanh lá | X | A3, B | Khá | đủ | đủ (phần logic, chưa có hình) |
| `apLimits` | Giới hạn AP: sau cất cánh 5 giây và 100 ft; tiếp cận tới 160 ft khi CAT 1, tới roll out khi CAT 3 | - | Ngắt khi vượt tư thế hoặc khi người lái đẩy sidestick | - | AP OFF đỏ, còi | P8, P12 | B | Vừa | đủ | đủ (phần logic, chưa có hình) |
| `atfloorThr` | Tự động ga: cần ở CL. Đẩy quá CL trên không: lực tay. Cả hai cần về 0: A/THR ngắt. RETARD ở 20 ft (E), 10 ft khi autoland (B) | - | Không động cơ nào quay cần | Quên kéo về 0: RETARD lặp lại, không bung spoiler | FMA | P12, P13 | E, B, S | Khá | đủ | đủ (phần logic, chưa có hình) |
| `tailLaw` | Trên A321 khi hạ cánh: ELAC giới hạn góc 7° hoặc 4° sau khi bung spoiler | Mặt đất | Bớt nguy cơ chạm đuôi lúc nảy | - | - | P13 | A2 | Cao | đủ | đủ (phần logic, chưa có hình) |

## 19. Cửa, thân ngoài, khu vực đỗ
| Mã | Tên, vị trí, nấc | Điều kiện | Tác dụng | Trạng thái lỗi | Đèn, thông báo | Bước | Nguồn | Tin cậy | Đích đợt 1 | Nay |
|---|---|---|---|---|---|---|---|---|---|---|
| `doors` | Bốn cặp cửa khách loại C, cửa 1L và 4L dùng cho khách ở bến; cửa 2 và 3 là cửa thoát hiểm | - | Mở bằng tay từ ngoài hoặc trong. Tổ bay chỉ xem trên trang DOOR | Còn gài trượt mà mở: bung trượt | hổ phách, SLIDE | P1, P3, P15 | T, C, M | Cao | giản lược (cửa 1, 4 và cửa hàng chạy; cửa 2, 3 chỉ mở khi sơ tán) | chưa làm |
| `cargo` | Hai cửa hàng bên phải, bơm điện hệ vàng mở; cửa hàng rời tuỳ chọn, không lắp | - | Xe hàng mở. Cửa mở thì bơm điện vàng chạy | - | DOOR AFT CARGO hổ phách | P2, P3 | C, B | Khá | đủ | chưa làm |
| `extPnl` | Bảng điện ngoài, chèn bánh, chốt càng, bọc ống đo, kiểm tra vòng ngoài | Mặt đất | Kiểm tra ngoài như game cũ, đúng vị trí của A321 | Quên bọc ống đo: tốc độ sai | - | P1 | C, K | Vừa | đủ | chưa làm |
| `standFit` | Vừa bến 18 Tân Sơn Nhất và bến 3 Liên Khương | - | Xem mục 20 | - | - | P1, P15 | C | Khá | đủ | chưa làm |
| `pushback` | Xe đẩy: chốt NW STRG DISC, chiều dài xe và bán kính quay theo càng của A321 | Đèn beacon, phanh nhả | Đường đẩy tính lại theo khoảng cách bánh 16,9 m | Đẩy khi phanh đỗ còn cài: gãy chốt | NW STRG DISC | P3 | C | Khá | đủ | chưa làm |

## 20. Sân bay hai đầu
Kích thước máy bay lấy từ C, vị trí bến và đường lăn lấy từ OpenStreetMap trong dữ liệu của game.

| Mục | Kết quả | Trạng thái |
|---|---|---|
| Tân Sơn Nhất, bến 18 | Hai bến bên cạnh cách 64,6 và 88,8 m, đường lăn S5 sau vạch dừng 89,4 m. Đuôi máy bay ở sau vạch 39,4 m | Vừa |
| Liên Khương, bến 3 | Hai bến bên cạnh cách 44,9 và 56,1 m, còn cách nhau khoảng 10,8 m ở đầu cánh nếu bến bên cũng là A321. Đường lăn sau 85,6 m | Vừa |
| Quay đầu 180° trên đường băng Liên Khương | Cần 40,3 m có chừa mép, đường băng rộng 45 m | Vừa, nhưng ít dư |
| Đường băng dài 3.050 m và 3.250 m | Đủ cho cất cánh ở trọng lượng chuyến này theo cỡ thông thường. Chưa có bảng tính năng hạ cánh ở độ cao 962 m | **Chưa đối chiếu**, kiểm bằng bay mô phỏng ở bước 4 |
| Sức chịu tải mặt đường (PCN/PCR) | Không tìm trong AIP bản đang dùng | **Chưa đối chiếu** |
| Bề rộng đường lăn | OpenStreetMap không ghi đủ | **Chưa đối chiếu** |

Chuyến này ngắn, bay gần như đầy khách: rỗng 48,5 tấn, khách và hàng khoảng 20 tấn, dầu khoảng 7 tấn, tức cất cánh khoảng 75 tấn (U). Hạ cánh dưới 77,8 tấn.

## 21. Bảng mức và số liệu cảnh báo
### Các thông báo ECAM có trong đợt 1
Đợt 1 dựng đủ khung (mức, pha giữ lại, việc phải làm, CLR, RCL, STS) và những thông báo mà người chơi có thể tự gây ra: ENG FAIL khi tắt nhầm động cơ, ENG START FAULT, FUEL L(R) TK PUMP LO PR, FUEL L(R) TK LO LVL, HYD G/B/Y LO PR, ELEC GEN OFF, ELEC EMER CONFIG, ELEC BAT OFF, AIR ENG BLEED OFF, AIR PACK OFF, CAB PR EXCESS CAB ALT, CAB PR LDG ELEV, NAV IR/ADR OFF, F/CTL ELAC/SEC/FAC OFF, F/CTL ALTN LAW, F/CTL DIRECT LAW, F/CTL SPD BRK STILL OUT, BRAKES HOT, L/G GEAR NOT DOWN, CONFIG (tất cả), AUTO FLT AP OFF, AUTO FLT A/THR OFF, OVERSPEED, STALL, ANTI ICE, DOOR, ENG FIRE khi thử. Hỏng ngẫu nhiên và các danh sách ECAM dài để đợt sau; dữ liệu mỗi thông báo tách riêng khỏi code nên thêm sau không phải sửa máy tính cảnh báo.

### Góc tấn dùng cho mô phỏng (số của A320, chưa có số của A321)
| Mức | Sạch | CONF 2 | Nguồn |
|---|---|---|---|
| α prot | 8° | 14,5° (15,5° dưới 50 ft) | N |
| α max | 11° | 17,5° | N |
| α floor | 9,5° | 15° (CONF 1 và 2), 14° (CONF 3), 13° (FULL) | B |

## 22. Quy trình theo pha
Thứ tự dựng theo B, đối chiếu với S và M ở những chỗ có. Cột cuối là hậu quả khi bỏ bước hoặc sai thứ tự, tức là phần game phải mô phỏng.

| Bước | Pha | Việc chính | Hậu quả khi bỏ hoặc sai thứ tự |
|---|---|---|---|
| P1 | Cấp điện | Phanh đỗ ON, cần đẩy ở 0, BAT 1 và 2 AUTO, xem điện áp, EXT PWR ON, thử cháy APU, APU MASTER, START, đèn NAV | Ắc quy cạn nếu để lâu. Chưa thử cháy mà nổ APU: ghi lỗi quy trình. Không có phanh đỗ: máy bay trôi |
| P2 | Chuẩn bị buồng lái | ADIRS NAV, crew oxy, đèn trắng trên trần tắt hết, signs, thử cháy động cơ, MCDU (INIT, F-PLN, PERF, RAD NAV), FCU, EFIS, baro, bơm dầu ON, CTR TK XFR ON, transponder STBY | Quên ADIRS: nổ máy xong vẫn không có tư thế. Quên bơm dầu: ECAM báo 30 giây sau khi nổ máy và động cơ rớt ở cao. Quên V2: không có SRS |
| P3 | Trước khi nổ máy | Cửa đóng, SEAT BELTS, beacon, APU BLEED, xin huấn lệnh, NW STRG DISC, đẩy lùi | Đẩy khi beacon tắt: an toàn mặt đất. Cửa mở: ECAM và không cho đẩy |
| P4 | Nổ máy | MODE IGN START, ENG MASTER 2, đợi thông số ổn định ở ga nhỏ, ENG MASTER 1 | Khí nén yếu: N2 treo, FADEC tự cắt. Bật hai máy cùng lúc: thiếu khí, nổ chậm |
| P5 | Sau nổ máy | MODE NORM, APU BLEED OFF, chống băng nếu cần, APU OFF, ground spoiler ARM, rudder trim 0, flaps cất cánh, pitch trim theo CG, F/CTL kiểm tra | Quên MODE NORM: không lỗi nhưng đánh lửa liên tục. Quên flaps: CONFIG đỏ khi đẩy ga |
| P6 | Lăn | Phanh thử, đèn NOSE TAXI, tối đa 30 kt khi thẳng (K), 10 kt khi rẽ gấp (K), bánh mũi vượt tim vì càng xa buồng lái | Trên 76 tấn không rẽ quá 20 kt (B): lốp chịu tải lệch. Rẽ sớm như máy bay ngắn: bánh chính ra khỏi mặt đường |
| P7 | Trước cất cánh | Cabin ready, TCAS TA/RA, AUTO BRK MAX, TO CONFIG, đèn STROBE, LAND, NOSE TO, packs theo tính năng | Bỏ TO CONFIG: báo động lúc đẩy ga |
| P8 | Cất cánh | FLX hoặc TOGA, ONE HUNDRED, V1, ROTATE 3°/giây tới 10° rồi SRS, càng UP, NAV | Xoay quá nhanh hoặc sớm: chạm đuôi. Để cần ở FLX: không về CL, LVR CLB nháy |
| P9 | Lấy độ cao | Cần về CL ở THR RED, flaps 1, 0 theo F và S, spoiler disarm, qua độ cao chuyển tiếp STD, đèn LAND tắt ở FL100 | Thu flaps dưới F: thất tốc bảo vệ. Quên STD: độ cao sai so với đài |
| P10 | Bay bằng | ECAM CRUISE, FUEL PRED, cân dầu hai cánh | Để lệch: máy bay nghiêng dần, luật bay phải bù |
| P11 | Chuẩn bị xuống | Thời tiết, PERF APPR, DH/MDA, LDG ELEV AUTO, AUTO BRK, GPWS LDG FLAP 3 nếu cần, DES trước T/D | Xuống muộn: cao, MORE DRAG |
| P12 | Tiếp cận | ACTIVATE APPR, flaps 1, 2, càng, 3, FULL theo VFE NEXT, APPR và LOC, LDG MEMO, ổn định ở 1.000 ft | Không ổn định: phải bay lại. Kéo spoiler khi CONF 3: bị khoá |
| P13 | Hạ cánh | 40 ft bắt đầu flare, cần về 0, chạm bánh dưới 7,5°, ground spoiler, đảo chiều, DECEL, hạ mũi từ từ | Kéo quá: chạm đuôi. Quên cần về 0: không spoiler, không phanh tự động, dừng dài |
| P14 | Sau hạ cánh | Spoiler DISARM, đèn, flaps 0, TCAS STBY, APU START, WXR OFF, phanh nguội BRK FAN | Quên TCAS STBY, WXR OFF: ghi lỗi an toàn ở bãi đỗ. Quên spoiler, flaps: checklist và ECAM nhắc. Không làm mát: phanh trên 300 °C thì chuyến sau không được cất cánh |
| P15 | Đỗ | Phanh đỗ, APU BLEED, ENG MASTER OFF, đèn beacon OFF sau khi N1 dưới 5 %, SEAT BELTS, bơm dầu OFF | Tắt máy khi chưa có điện APU: mất điện một nhịp. Beacon tắt sớm: người mặt đất vào vùng nguy hiểm |
| P16 | Tắt hẳn | ADIRS OFF, crew oxy OFF, APU OFF, đợi cửa APU đóng, EXT PWR OFF, đèn, EMER EXIT LT, BAT 1 và 2 OFF | Tắt ắc quy trước khi cửa APU đóng: cửa kẹt mở. Quên ắc quy: hết điện |

Quy trình hỏng một động cơ và bay lại có luật trong code nhưng danh sách ECAM chi tiết thuộc đợt sau.

## 23. Chỗ các nguồn lệch nhau
| Mục | Nguồn A | Nguồn B | Chọn | Lý do |
|---|---|---|---|---|
| Góc cánh tà | T: 18/0, 18/10, 22/14, 22/21, 27/25 | B: số của A320neo | T | Đúng loại, chính thức |
| VFE | T, bản trọng lượng 011: 235, 225, 215, 195, 190 | T, các bản khác: 230, 215, 205, 195, 190 | bản 011 | Khớp biến thể đã chọn |
| VFE CONF 2 | 215 kt khi có FWC D2 và FAC BAM0510 | 205 kt khi không có | 215 | Coi như máy bay có bản mới, ghi trong hồ sơ máy bay |
| Dung tích bình cánh | T: 15.500 lít, thêm 350 lít khi không có ngăn khô | A1 và C: 15.850 lít | 15.850 | Hai nguồn trùng, bằng tổng của T |
| Mật độ dầu | A1, C: 0,785 | hay dùng: 0,8 | 0,785 | Theo tài liệu của nhà sản xuất |
| Khoảng cách bánh | T: 16,91 m | C: 16,90 m | 16,90 | Sai khác 1 cm |
| Giới hạn EGT, N1, N2 | TE: 940 °C, 104 %, 105 % | B: số của động cơ khác | TE | Đúng động cơ |
| Độ cao flare | S: khoảng 40 ft | E (2008): 30 ft; A3: 20 ft | 40 | Nguồn mới nhất của nhà sản xuất |
| Góc chạm đuôi, càng nén | A2 và A3: 9,7° | Diễn đàn: 11,2° | 9,7° và 11,4° (càng duỗi) | Báo cáo dẫn số của nhà sản xuất |
| Mức Mach bảo vệ quá tốc độ | B, một chỗ: +0,01 | B, chỗ khác: +0,015 | 0,01 | Bảo thủ hơn |
| Lưu lượng pack | M: A321 dùng nút ECON FLOW | B: núm ba nấc | ECON FLOW | Mục riêng cho A321 trong MMEL |
| Tự thu flaps ở 1+F | B: 210 kt (A320) | Không có số A321 | 210, có ghi chú | Chờ tìm nguồn. VFE 1+F là 225, nên 210 an toàn hơn |
| Thời gian lực cất cánh | T: 10 phút khi hỏng một máy | B: 5 phút | 5 và 10 | Không mâu thuẫn, hai trường hợp khác nhau |
| Bơm bình giữa | M và S: van chuyển | B: bơm điện | Van chuyển | Khác biệt cốt lõi của A321 |

## 24. Danh sách chưa đối chiếu
Không tìm được nguồn công khai hợp lệ, hoặc chỉ tìm được thứ cấp cho biến thể khác. Mỗi mục được ghi trong code là giá trị ước lượng.

1. Tốc độ thu flaps tự động ở 1+F của A321.
2. Góc α prot, α max, α floor của A321. Số của A320 chỉ là thay thế.
3. Ngưỡng khoá alpha, tốc độ của slats trên A321 (A5 chỉ có A319: 8,5° và 148 kt).
4. Khoá speedbrake từ CONF 3 của A321. Có trong kiến thức chung, không thấy trong nguồn đã đọc.
5. VMCA, VMCG, VMCL và chiều dài đường băng cần thiết.
6. Ngưỡng tự chuyển bình giữa.
7. N1, N2, EGT, dòng dầu ở ga nhỏ và các số cho từng nấc lực.
8. Phần trăm lưu lượng của ECON FLOW trên A321, và màu đèn của nút.
9. Tốc độ mở, thời gian chạy của flaps, slats, càng, spoiler.
10. Quy tắc giữ lại báo động theo pha, chi tiết từng thông báo.
11. Các nút tuỳ chọn trên trần sau, CALLS EXIT, N1 MODE.
12. Lực phanh thật, nhiệt độ phanh theo năng lượng.
13. Đặc tính khí động (lực nâng, lực cản, mômen): suy từ các điểm neo, không phải dữ liệu nhà sản xuất.
14. PCN/PCR, bề rộng đường lăn hai sân bay.

## 25. Tỉ lệ theo hệ thống
Bảng này do `node tools/a321_ratio.mjs --ghi` tính từ các bảng ở trên, không sửa tay.

<!-- tỉ lệ -->
| Hệ thống | Số mục | Đích: đủ | Đích: giản lược | Đích: chưa làm | Nay: đủ | Nay: giản lược | Nay: chưa làm | Tin cậy thấp |
|---|---|---|---|---|---|---|---|---|
| 2. Điện | 16 | 13 | 2 | 1 | 13 | 2 | 1 | 0 |
| 3. Thuỷ lực | 8 | 6 | 0 | 2 | 6 | 0 | 2 | 0 |
| 4. Nhiên liệu | 10 | 9 | 1 | 0 | 9 | 1 | 0 | 0 |
| 5. APU | 2 | 2 | 0 | 0 | 2 | 0 | 0 | 0 |
| 6. Khí nén, điều hoà, thông gió, tăng áp | 21 | 18 | 2 | 1 | 18 | 2 | 1 | 0 |
| 7. Chống băng, mưa | 8 | 6 | 2 | 0 | 6 | 2 | 0 | 0 |
| 8. Chữa cháy | 14 | 14 | 0 | 0 | 14 | 0 | 0 | 0 |
| 9. ADIRS, máy tính điều khiển, GPWS, ghi âm | 28 | 25 | 3 | 0 | 25 | 3 | 0 | 1 |
| 10. Oxy, tín hiệu khoang, liên lạc, đèn | 25 | 22 | 2 | 1 | 22 | 2 | 1 | 2 |
| 11. Động cơ trên trần và trần sau | 12 | 4 | 1 | 7 | 4 | 1 | 7 | 2 |
| 12. Bảng FCU và EFIS (glareshield) | 48 | 47 | 0 | 1 | 34 | 0 | 14 | 0 |
| 13. Bảng trước | 25 | 23 | 1 | 1 | 10 | 1 | 14 | 0 |
| 14. Bệ giữa và ghế | 51 | 43 | 7 | 1 | 28 | 0 | 23 | 2 |
| 15. ECAM | 24 | 23 | 0 | 1 | 5 | 0 | 19 | 1 |
| 16. PFD, ND và FMA | 12 | 12 | 0 | 0 | 5 | 0 | 7 | 0 |
| 17. MCDU và dẫn đường | 23 | 11 | 9 | 3 | 0 | 0 | 23 | 1 |
| 18. Luật điều khiển bay | 19 | 19 | 0 | 0 | 19 | 0 | 0 | 0 |
| 19. Cửa, thân ngoài, khu vực đỗ | 5 | 4 | 1 | 0 | 0 | 0 | 5 | 0 |
| **Tổng** | 351 | 301 | 31 | 19 | 220 | 14 | 117 | 9 |
<!-- hết -->
