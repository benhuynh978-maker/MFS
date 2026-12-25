# systems.md: đặc tả hệ thống buồng lái CẤT CÁNH

Đây là đặc tả gốc. Code trong `src/systems/` phải khớp với file này, và kiểm thử đọc các mã trong cột "Mã" để bắt lỗi thiếu nút.
Chuẩn tham khảo là một dòng phản lực thân hẹp hai động cơ phổ biến, đời "NG". Tên của nó không xuất hiện trong game.

## 0. Quy ước

**Nguồn** (chi tiết trong `sources.md`)

| Ký hiệu | Nguồn | Mức tin cậy |
|---|---|---|
| E | EASA TCDS IM.A.120, bản 30 | Chính thức |
| M | FAA MMEL 737, bản 63a | Chính thức |
| V | Bộ ghi chú hệ thống arvb.pages.dev | Thứ cấp, do phi công ghi lại |
| F | Flashcard, diễn đàn, tài liệu huấn luyện đăng lại | Thứ cấp, dùng để đối chiếu |
| K | Kiến thức chung về dòng máy bay, **chưa đối chiếu được tài liệu** | Phải kiểm lại |
| U | Ước lượng để mô phỏng chạy được | Không phải số thật |

**Nguyên tắc**
1. Không có nút trang trí. Nút không mô phỏng thì không vẽ, và được liệt kê ở mục 16.
2. Trạng thái vật lý (áp suất, vòng quay, nhiệt độ, điện áp) thay đổi theo thời gian. Công tắc chỉ thay đổi lệnh.
3. Đèn báo được tính từ trạng thái vật lý, không tính từ vị trí công tắc, trừ đèn có logic thật đúng như vậy (ví dụ DUAL BLEED).
4. Đèn cần điện mới sáng. Mất hết điện thì mọi đèn và màn hình đều tắt.
5. Checklist đọc trạng thái, không đếm số lần bấm.
6. Mô phỏng không tự sửa lỗi của người chơi.

## 1. Điện

### Nguồn và bus
| Phần tử | Điều kiện có điện | Nguồn |
|---|---|---|
| Hot battery bus | Ắc quy còn điện, luôn nối | V |
| Battery bus | BAT ON, hoặc TR3 có điện | V |
| DC standby bus | STANDBY POWER AUTO/BAT và có ắc quy hoặc DC bus 1 | V |
| AC standby bus | Bình thường từ AC transfer bus 1. Mất bus đó thì từ inverter chạy ắc quy | V |
| AC transfer bus 1, 2 | GEN cùng bên; nếu không thì qua bus tie từ GPU, APU hoặc GEN bên kia, khi BUS TRANS AUTO | V |
| TR1, TR2, TR3 | TR1 từ transfer bus 1, TR2 từ bus 2 (dự phòng bus 1), TR3 từ bus 2 | V |
| DC bus 1, 2 | TR1, TR2, nối chéo qua cross bus tie | V |
| Main bus và galley bus | Transfer bus cùng bên, CAB/UTIL ON, không bị sa thải tải | V |

Quy tắc: không ghép song song hai nguồn AC. Nguồn nối sau đẩy nguồn trước ra (V). GPU và APU không cấp cho hai bus riêng cùng lúc (V).

- Ắc quy: 48 Ah (U), điện áp giảm theo tải, dưới 18 V thì coi như hết. Chỉ chạy ắc quy được khoảng 30 phút (K).
- Sa thải tải khi chỉ còn một máy phát: bus 2 trước, bus 1 sau, IFE cuối cùng (V).
- Trên không, APU đang cấp điện mà mất thì máy phát động cơ tự nối vào, một lần mỗi chuyến (V).

### Nút
| Mã | Nhãn, vị trí | Điều kiện | Tác dụng | Đèn báo | Checklist | Nguồn |
|---|---|---|---|---|---|---|
| bat | BAT OFF/ON (có nắp) | Ắc quy > 18 V | Cấp battery bus. OFF khi APU chạy thì APU tắt | BAT DISCHARGE | Cấp điện, Secure | V |
| stbyPwr | STANDBY POWER BAT/OFF/AUTO (có nắp) | Có DC | AUTO tự chuyển standby bus sang ắc quy khi mất AC | STANDBY PWR OFF | Cấp điện | V |
| cabUtil | CAB/UTIL OFF/ON | Transfer bus | Cấp galley và main bus | - | Cấp điện | V |
| ifeSeat | IFE/PASS SEAT OFF/ON | Transfer bus | Tải giải trí hành khách | - | Cấp điện | F |
| grdPwr | GRD PWR OFF/ON (nhả về giữa) | GPU đã cắm, trên mặt đất, BAT ON | Nối GPU vào hai transfer bus, ngắt nguồn cũ | GRD POWER AVAILABLE | Cấp điện | V, K |
| busTrans | BUS TRANS OFF/AUTO (có nắp) | - | AUTO cho phép bus tie tự chuyển; OFF mở cross bus tie | - | Cấp điện | V |
| gen1, gen2 | GEN 1, 2 OFF/ON (nhả về giữa) | Động cơ đủ vòng quay, IDG chưa ngắt | Nối máy phát vào transfer bus cùng bên | GEN OFF BUS, SOURCE OFF, TRANSFER BUS OFF | After start | V |
| apuGenL, apuGenR | APU GEN OFF/ON (nhả về giữa) | APU đạt 95% trở lên | Trên mặt đất, chưa có GEN: nối cả hai bus, ngắt GPU. Khi GEN đang cấp: chỉ bên đó | APU GEN OFF BUS | Before start, Shutdown | V |
| drive1, drive2 | DISCONNECT NORMAL/DISCONNECT (có nắp) | Có điện, start lever IDLE | Ngắt IDG, không nối lại được trên không | DRIVE | Bất thường | V |
| dcMeter | DC: STBY/BAT BUS/BAT/TR1/TR2/TR3/TEST | Battery bus | Chọn thông số hiện trên đồng hồ điện | - | - | F (có núm và nấc TEST), K (các nấc còn lại) |
| acMeter | AC: STBY/GRD/GEN1/APU/GEN2/INV/TEST | Battery bus | Như trên, V và Hz | - | - | F (có núm và nấc TEST), K (các nấc còn lại) |

| Đèn | Bật khi | Nguồn |
|---|---|---|
| BAT DISCHARGE (hổ phách) | Ắc quy xả mạnh. Bình thường khi khởi động APU bằng ắc quy | V |
| TR UNIT | Mặt đất: bất kỳ TR nào hỏng. Trên không: TR1 hỏng, hoặc TR2 và TR3 cùng hỏng | V |
| ELEC | Lỗi hệ DC hoặc standby, chỉ trên mặt đất | V |
| STANDBY PWR OFF | AC standby, DC standby hoặc battery bus mất điện | V |
| DRIVE | Áp suất dầu IDG thấp, gồm cả khi động cơ tắt hoặc IDG đã ngắt | V |
| GRD POWER AVAILABLE (xanh dương) | GPU cắm và đạt chất lượng | V |
| TRANSFER BUS OFF | Transfer bus đó không có điện | V |
| SOURCE OFF | Chưa chọn nguồn cho bên đó, hoặc nguồn chọn sau cùng đã ngắt. Không có nghĩa là bus mất điện | V, F |
| GEN OFF BUS (xanh dương) | Máy phát không nối vào bus | V (APU), K (máy phát động cơ) |
| APU GEN OFF BUS (xanh dương) | APU sẵn sàng nhưng chưa cấp bus nào | V |

## 2. APU
| Mã | Nhãn, vị trí | Điều kiện | Tác dụng | Đèn báo | Checklist | Nguồn |
|---|---|---|---|---|---|---|
| apu | APU OFF/ON/START (START nhả về ON) | BAT ON; nhiên liệu từ manifold trái hoặc hút từ bình 1 | Mở cửa gió, sau đó đề. Sẵn sàng khi đèn APU GEN OFF BUS sáng | LOW OIL PRESSURE, FAULT, OVERSPEED, MAINT | Before start, Shutdown | V |

- Chuỗi: cửa gió mở 20 s (U), quay tới 100% trong khoảng 60 s (U). EGT vọt khi mồi lửa, sau đó giảm về ổn định.
- LOW OIL PRESSURE sáng trong lúc khởi động là bình thường (V).
- Chờ 1 phút sau khi APU sẵn sàng mới lấy khí nén (V). Lấy sớm bị ghi vào nhật ký, không bị chặn.
- OFF: van khí đóng, máy phát ngắt, chạy nguội 60 s rồi tắt (V). Kéo cần chữa cháy thì tắt ngay (V).
- BAT OFF làm APU tắt ngay vì ECU mất điện (V). Muốn BAT OFF đúng cách phải chờ 2 phút 15 giây sau khi đèn APU GEN OFF BUS tắt (V).
- Độ cao: điện tới FL410, khí nén tới 17.000 ft, cả hai cùng lúc tới 10.000 ft (V).
- Hết nhiên liệu ở nguồn cấp thì APU tắt, đèn FAULT.

## 3. Nhiên liệu
Sức chứa: hai bình cánh mỗi bình 8.630 lb (3.915 kg), bình giữa 28.803 lb (13.066 kg) (V).

| Mã | Nhãn, vị trí | Điều kiện | Tác dụng | Đèn báo | Checklist | Nguồn |
|---|---|---|---|---|---|---|
| fuelL1Aft, fuelL1Fwd | Bơm bình 1 AFT, FWD OFF/ON | Bus 1 (FWD), bus 2 (AFT) (K) | Tạo áp manifold trái | LOW PRESSURE | Before start | V, K |
| fuelR2Aft, fuelR2Fwd | Bơm bình 2 AFT, FWD OFF/ON | Bus 1 (AFT), bus 2 (FWD) (K) | Tạo áp manifold phải | LOW PRESSURE | Before start | V, K |
| fuelCtrL, fuelCtrR | Bơm bình giữa OFF/ON | Bus 2 (L), bus 1 (R) (K) | Áp cao hơn bơm bình cánh nên bình giữa dùng trước | LOW PRESSURE (chỉ khi công tắc ON) | Before start | V, K |
| crossfeed | CROSSFEED đóng/mở | Battery bus | Nối hai manifold | VALVE OPEN | Before start | V |

- Một bơm bất kỳ đủ cho một động cơ. Một bơm bình giữa đủ cho cả hai (V).
- Hết bơm: động cơ hút được từ bình cánh cùng bên, có thể tắt trên FL300 (V). Bình giữa không hút được.
- Báo trên màn hình động cơ: LOW dưới 2.000 lb, tắt trên 2.500 lb. IMBAL lệch trên 1.000 lb, tắt dưới 200 lb, không báo trên mặt đất. CONFIG khi bình giữa trên 1.600 lb mà bơm không có áp và có động cơ chạy (V).
- ENG VALVE CLOSED, SPAR VALVE CLOSED: xanh dương sáng khi van đang chạy, mờ khi đóng, tắt khi mở (K).
- FILTER BYPASS: chỉ do lỗi giả lập. Nhiệt độ nhiên liệu giảm dần theo TAT.

## 4. Khí nén, điều hoà, tăng áp

### Khí nén
| Mã | Nhãn, vị trí | Điều kiện | Tác dụng | Đèn báo | Checklist | Nguồn |
|---|---|---|---|---|---|---|
| bleed1, bleed2 | Engine BLEED OFF/ON | DC để điều khiển, áp suất động cơ để mở | Cấp ống cùng bên | BLEED TRIP OFF | After start | V |
| apuBleed | APU BLEED OFF/ON | APU chạy, có điện | Cấp ống trái | DUAL BLEED | Before start | V |
| isoValve | ISOLATION VALVE CLOSE/AUTO/OPEN | AC bus 1 | Nối hai ống. AUTO mở khi có pack hoặc engine bleed nào OFF | - | Before start | V |
| packL, packR | PACK OFF/AUTO/HIGH | Áp suất ống, điện | Điều hoà và tăng áp. AUTO tự lên lưu lượng cao khi chỉ còn một pack (trên không, đã thu flap) hoặc khi chỉ dùng khí của APU | PACK | Before start, After start | V |
| tripReset | TRIP RESET (nhấn) | Đã hết nguyên nhân | Đặt lại BLEED TRIP, PACK, ZONE TEMP | - | - | V |
| ovhtTest | OVHT TEST (nhấn giữ) | Điện | Thử mạch WING-BODY OVERHEAT | WING-BODY OVERHEAT | Preflight | F |
| recircL, recircR | RECIRC FAN OFF/AUTO | Transfer bus | Quạt tuần hoàn. OFF thì pack phải lấy thêm khí (áp suất ống thấp hơn), nhiệt độ khoang đổi chậm hơn, bớt tiếng quạt. Một pack HIGH thì quạt trái tự dừng, hai pack HIGH thì cả hai dừng; dưới đất quạt phải luôn chạy | - | Preflight | V |
| trimAir | TRIM AIR OFF/ON | Có khí nén | Cho phép chỉnh nhiệt từng khoang. OFF, đủ hai pack: pack trái theo buồng lái, pack phải theo trung bình hai khoang khách. OFF, một pack: trung bình cả ba | ZONE TEMP | Preflight | V |
| tempCont, tempFwd, tempAft | CONT CAB, FWD CAB, AFT CAB (núm OFF-C-AUTO-W) | Pack chạy | Đặt nhiệt độ khoang | ZONE TEMP | Preflight | V |
| airTemp | AIR TEMP (núm chọn) | Điện | Chọn điểm đo nhiệt độ | - | - | V |

- Áp suất ống: APU khoảng 40 psi, không pack; giảm khi có pack hoặc đang đề (U). Đề động cơ cần từ 25 psi (U), thực tế thường thấy 30 trở lên (F).
- DUAL BLEED chỉ xét vị trí: van APU mở và BLEED 1 ON, hoặc BLEED 2 ON cùng isolation mở (V). Khi đèn sáng, đẩy lực đẩy khỏi idle là lỗi quy trình.
- BLEED TRIP: 254 °C hoặc 220 psi (F).
- PACK phải OFF khi đề máy. Để pack mở thì áp suất ống không đủ, N2 dừng dưới mức mồi.
- WING-BODY OVERHEAT không đặt lại bằng TRIP RESET (V).

### Tăng áp
| Mã | Nhãn, vị trí | Tác dụng | Đèn báo | Checklist | Nguồn |
|---|---|---|---|---|---|
| fltAlt | FLT ALT (núm) | Độ cao bay bằng dự kiến | OFF SCHED DESCENT | Preflight | V |
| landAlt | LAND ALT (núm) | Độ cao sân đến. Liên Khương khoảng 3.150 ft | - | Preflight, Descent | V |
| pressMode | AUTO/ALTN/MAN | Chọn bộ điều khiển hoặc tự tay | AUTO FAIL, ALTN, MANUAL | Preflight | V |
| outflow | CLOSE/giữa/OPEN (nhả về giữa) | Chỉ có tác dụng ở MAN, DC standby. Hết hành trình khoảng 20 s | - | - | V |
| altHornCut | ALT HORN CUTOUT (nhấn) | Tắt còi độ cao cabin | - | - | V |

- Chênh áp mục tiêu 8,35 psi, van an toàn 8,95 psi (V). Độ cao cabin tối đa 8.000 ft (V).
- Còi và đèn CABIN ALTITUDE khi cabin trên 10.000 ft (V). Van xả tự đóng ở 14.500 ft (V, phần hỏi đáp; phần chính cùng trang ghi 14.000).
- Mặt nạ hành khách tự bung ở 14.000 ft (K).
- AUTO FAIL: lỗi bộ điều khiển, trên 8,75 psi, cabin thay đổi trên 2.000 ft/phút, mất DC, hoặc cabin trên 15.800 ft (V).
- Quên bật pack hoặc bleed sau khởi động: cabin lên theo máy bay và có còi ở 10.000 ft. Đây là hậu quả thật cần giữ.

## 5. Thuỷ lực
| Mã | Nhãn, vị trí | Điều kiện | Tác dụng | Đèn báo | Checklist | Nguồn |
|---|---|---|---|---|---|---|
| hydEng1 | ENG 1 HYD OFF/ON | N2 động cơ 1 | Bơm hệ A. OFF chỉ chặn dòng, bơm vẫn quay | LOW PRESSURE | Before start | V |
| hydElec2 | ELEC 2 HYD OFF/ON | **AC transfer bus 2** | Bơm điện hệ **A** | LOW PRESSURE, OVERHEAT | Before start | V |
| hydElec1 | ELEC 1 HYD OFF/ON | **AC transfer bus 1** | Bơm điện hệ **B** | LOW PRESSURE, OVERHEAT | Before start | V |
| hydEng2 | ENG 2 HYD OFF/ON | N2 động cơ 2 | Bơm hệ B | LOW PRESSURE | Before start | V |

- 3.000 psi bình thường, tối đa 3.500 (V). LOW PRESSURE dưới khoảng 1.300 psi (F).
- Lưu lượng bơm động cơ gấp khoảng 6 lần bơm điện (V), nên cánh tà và càng chạy chậm khi chỉ có bơm điện.
- Bơm điện cần ít nhất 1.675 lb nhiên liệu trong bình cánh liên quan để làm mát (V). Chạy khô lâu thì OVERHEAT.

| Hệ | Bộ phận dùng (V) |
|---|---|
| A | Lái bánh mũi, càng, ailerons, rudder, elevator, 2 spoiler mỗi cánh, spoiler mặt đất, phanh dự phòng, reverser 1, autopilot A, PTU |
| B | Càng qua transfer unit, lái mũi dự phòng, slat và flap, ailerons, rudder, elevator, 2 spoiler mỗi cánh, phanh chính, reverser 2, autopilot B, yaw damper |
| Standby | Rudder, duỗi slat/LE, reverser dự phòng, standby yaw damper |

- Standby pump chạy khi FLT CONTROL ở STBY RUD, ALT FLAPS ARM, hoặc tự động: mất A hoặc B, flap đang duỗi, trên không hoặc bánh trên 60 kt, công tắc FLT CONTROL ON (V).
- PTU: bơm động cơ hệ B mất áp, trên không, flap chưa thu hết (V, đời sau).
- Landing gear transfer unit: trên không, N2 động cơ 1 dưới 50%, cần càng UP, càng chính chưa khoá (V).

## 6. Cánh lái và cánh tà
| Mã | Nhãn, vị trí | Tác dụng | Đèn báo | Checklist | Nguồn |
|---|---|---|---|---|---|
| fltCtlA, fltCtlB | FLT CONTROL STBY RUD/OFF/ON (có nắp) | Cấp hệ A, B cho cánh lái | FLT CONTROL LOW PRESSURE | Preflight | V, F |
| spoilerA, spoilerB | SPOILER OFF/ON (có nắp) | Cấp spoiler bay | - | Preflight | F |
| yawDamper | YAW DAMPER OFF/ON | Giữ được khi FLT CONTROL B ở ON; gạt B khỏi ON thì tự về OFF. Có áp suất hệ B mới tác động và đèn mới tắt | YAW DAMPER | Preflight | V |
| altFlapsArm | ALTERNATE FLAPS OFF/ARM (có nắp) | Chạy standby pump, khoá đường thuỷ lực flap | - | Bất thường | V |
| altFlapsPos | UP/OFF/DOWN | Motor điện kéo flap. DOWN làm LE duỗi hết và không thu lại được bằng cách này | - | Bất thường | V |
| flapLever | FLAP UP/1/2/5/10/15/25/30/40 | Hệ B kéo flap và LE theo cần | LE FLAPS TRANSIT, LE FLAPS EXT | Nhiều | V |
| speedbrake | DOWN/ARMED/FLIGHT DETENT/UP | Spoiler | SPEED BRAKE ARMED, SPEED BRAKE DO NOT ARM, SPEEDBRAKES EXTENDED | Landing | V, K |
| stabTrim | Núm trim trên cần lái, bánh trim | Đổi góc stabilizer, 0,20 lùi tới 16,9 đơn vị | - | Before takeoff | V |
| stabTrimMain, stabTrimAp | STAB TRIM MAIN ELEC, AUTO PILOT NORMAL/CUTOUT | Ngắt motor trim tương ứng | - | Preflight | V (AP), K (MAIN) |
| ailTrim | AILERON trim (hai công tắc bấm cùng lúc) | Đổi điểm giữa cánh liệng | - | Preflight | V |
| rudTrim | RUDDER trim (núm) | Đổi điểm giữa rudder | - | Preflight | V |

- Tốc độ giới hạn flap: 1/2/5: 250, 10: 210, 15: 200, 25: 190, 30: 175, 40: 162 kt (F; các nguồn lệch nhau vài nút).
- Flap load relief ở 10, 15, 25, 30, 40. Ở 30, vượt 176 kt thì về 25 (V).
- Không dùng flap trên FL200 (V).
- LE: flap 1 tới 25, LE flaps duỗi hết, slats ở EXTEND; trên 25 slats duỗi hết (V, đời short field).
- Autoslat: gần thất tốc ở flap 1, 2, 5 (V).
- Mất cả A và B: ailerons và elevator lái tay nặng và chậm, spoiler mất, rudder dùng standby (V).
- Speedbrake tự duỗi khi hạ cánh: ARMED, RA dưới 10 ft, cần ga idle, bánh trên 60 kt (V). Cũng duỗi khi kéo reverse lúc bánh trên 60 kt (V). Đẩy ga lại thì tự thu (V).

**Lái bằng phím (trợ giúp, không có trên máy bay thật).** Giữ W hoặc S đổi góc chúc ngóc 3 độ mỗi giây, nhả phím thì giữ góc đó và tự trim. Tắt được trong Cài đặt. Chuột và tay cầm lái thẳng theo cần. Khi đã ngắt A/P mà không tắt trợ giúp thì máy bay dễ giữ hơn thật.

## 7. Càng, phanh, lái mũi
| Mã | Nhãn, vị trí | Điều kiện | Tác dụng | Đèn báo | Checklist | Nguồn |
|---|---|---|---|---|---|---|
| gearLever | UP/OFF/DN | Hệ A. Khoá trên mặt đất nhờ air/ground | Thu, thả càng. OFF ngắt áp | 3 đèn xanh, 3 đèn đỏ | After takeoff, Landing | V |
| manualGear | Nắp MANUAL EXTENSION và 3 tay kéo | Cơ khí, không cần điện hay thuỷ lực | Mở khoá, càng rơi tự do. Nắp mở thì không thu được | - | Bất thường | V |
| autobrake | RTO/OFF/1/2/3/MAX | Hệ B, antiskid | Tự phanh | AUTO BRAKE DISARM | Before takeoff, Landing | V |
| parkBrake | PARKING BRAKE | Áp A, B hoặc accumulator, giữ phanh rồi kéo | Giữ máy bay | PARKING BRAKE (đỏ) | Nhiều | V |
| nwSteer | NOSE WHEEL STEERING ALT/NORM | Mặt đất | NORM: hệ A, ALT: hệ B | - | Preflight | V |
| tiller | Tiller trái | Thuỷ lực | Tới 78°. Bàn đạp chỉ 7° | - | Taxi | V |

- Accumulator: nạp sẵn 1.000 psi, bình thường 3.000 (V). Đủ vài lần đạp phanh khi mất cả hai hệ.
- RTO: bánh dưới 60 kt để arm; kéo ga về idle từ 90 kt thì phanh tối đa (V).
- Autobrake tự ngắt: đạp phanh, đẩy ga, thu speedbrake, chuyển OFF, hoặc hạ cánh khi đang RTO (V).
- Tốc độ càng: thả 270 kt/.82, thu 235 kt (F). Giới hạn khi càng đã khoá: 320 kt/.82 (F).

## 8. Động cơ
| Mã | Nhãn, vị trí | Điều kiện | Tác dụng | Đèn báo | Checklist | Nguồn |
|---|---|---|---|---|---|---|
| start1, start2 | ENGINE START GRD/OFF/CONT/FLT | GRD cần điện và áp suất ống | GRD mở van đề, tự nhả về OFF ở khoảng 56% N2. CONT: igniter chọn sẵn. FLT: cả hai igniter | START VALVE OPEN | Start, Before takeoff | V |
| ignSel | IGN L/BOTH/R | Trái: transfer bus. Phải: AC standby | Chọn igniter | - | Before start | V |
| startLever1, startLever2 | ENGINE START LEVER CUTOFF/IDLE | - | Mở hoặc đóng van spar và van động cơ, bật đánh lửa | ENG VALVE CLOSED, SPAR VALVE CLOSED | Start, Shutdown | V |
| throttle1, throttle2 | Cần ga | - | Lệnh N1 | - | Nhiều | V |
| reverse1, reverse2 | Cần reverse | Ga idle, RA dưới 10 ft hoặc mặt đất, hệ A/B hoặc standby | Mở reverser. Ga ngược bị chặn tới khi mở quá 60% | REVERSER, REV trên màn hình | Landing | V |
| eec1, eec2 | EEC ON/ALTN (có nắp) | - | ALTN: lực đẩy bằng hoặc lớn hơn, có thể vượt giới hạn | ALTN | Preflight | V |
| toga | Nút TO/GA | A/T ARM | Chế độ cất cánh hoặc bay lại | - | Takeoff | V |
| atDisc | Nút ngắt A/T trên cần ga | - | Ngắt auto-throttle | A/T P/RST | Landing | V |

**Chuỗi đề đúng:** ống ≥ 25 psi → GRD → N2 tăng, dầu tăng → N2 đạt 25% (hoặc mức quay tối đa) và N1 quay → start lever IDLE → fuel flow, EGT trong 15 s → tự ngắt đề ở 56% → idle N2 khoảng 59%, N1 khoảng 20%.

**Hậu quả khi sai**
| Lỗi | Hậu quả |
|---|---|
| Đề khi ống thấp | N2 kẹt dưới 20%, không mồi được |
| Mở nhiên liệu trước 25% N2 | EGT vọt cao. Rất sớm thì hot start, vượt 725 °C (K), khung đỏ, lỗi ghi vào nhật ký |
| Không mở nhiên liệu | N2 dừng ở mức quay tối đa. Quá 2 phút thì quá giới hạn đề (K) |
| Mở nhiên liệu mà không có igniter | Fuel flow có, EGT không tăng sau 15 s, wet start |
| Kéo CUTOFF khi đang chạy | Động cơ tắt, mất bơm thuỷ lực, máy phát và bleed bên đó |

- EGT tối đa khi đề 725 °C, cất cánh 950 °C, liên tục 925 °C (K).
- EEC tự có điện khi N2 trên 15% (V). Approach idle khi flap hạ cánh hoặc bật anti-ice (V).
- Chạy ít nhất 2 phút trước khi cất cánh. Sau hạ cánh, nên nguội 3 phút trước khi tắt (V).
- Lực đẩy tối đa 26.300 lbf mỗi bên (K). Đường cong theo độ cao và Mach là U.

## 9. Chống băng, kính, đầu dò
| Mã | Nhãn, vị trí | Điều kiện | Tác dụng | Đèn báo | Checklist | Nguồn |
|---|---|---|---|---|---|---|
| wHeatLS, wHeatLF, wHeatRF, wHeatRS | WINDOW HEAT OFF/ON | Transfer bus | Sưởi kính, làm tan mờ sương | ON (xanh lá), OVERHEAT | Preflight | V |
| wHeatTest | OVHT / PWR TEST | Công tắc kính ON | Thử mạch | OVERHEAT | - | V |
| probeA, probeB | PROBE HEAT AUTO/ON | Bus AC; AUTO có điện khi động cơ đầu tiên chạy | Sưởi pitot, alpha vane, TAT | 8 đèn đầu dò | Before start | V |
| wingAI | WING ANTI-ICE OFF/ON | Khí nén | Sưởi 3 slat trong mỗi cánh. Tự tắt khi rời đất | L/R VALVE OPEN | Before takeoff | V |
| engAI1, engAI2 | ENG ANTI-ICE OFF/ON | Áp suất động cơ | Sưởi cửa hút, chuyển approach idle, đổi logic stick shaker | COWL VALVE OPEN, COWL ANTI-ICE | Taxi, Climb, Descent | V |
| wiperL, wiperR | PARK/INT/LOW/HIGH | Điện | Cần gạt quét kính trước, giọt nước bám lại dần theo mưa; INT gạt một lượt mỗi 6 giây (ước lượng) | - | - | V (có gạt mưa), K (nấc) |

- Đầu dò không sưởi trong điều kiện băng: chỉ số tốc độ đóng băng và sai dần. Alpha vane đóng băng gây rung cần giả.
- Kính không sưởi: sương và băng tích lại, che tầm nhìn.
- Băng ở cửa hút: N1 rung, mất lực đẩy.

## 10. Đèn ngoài và tín hiệu cabin
| Mã | Nhãn, vị trí | Tác dụng | Checklist | Nguồn |
|---|---|---|---|---|
| ldgRetL, ldgRetR | RETRACTABLE LANDING RETRACT/EXTEND/ON | Đèn hạ cánh gập, có thời gian duỗi | Before takeoff | V |
| ldgFixL, ldgFixR | FIXED LANDING OFF/ON | Đèn gốc cánh | Before takeoff | V |
| rwyTurnL, rwyTurnR | RUNWAY TURNOFF OFF/ON | Chiếu hai bên | Taxi | V |
| taxiLt | TAXI OFF/ON | Đèn trên càng mũi, quay theo bánh mũi | Taxi | V |
| logoLt | LOGO OFF/ON | Chiếu đuôi | - | V |
| posLt | POSITION STROBE & STEADY/OFF/STEADY | Đèn vị trí và strobe | Before takeoff | V |
| antiCol | ANTI COLLISION OFF/ON | Đèn đỏ nháy. Phải bật trước khi đẩy lùi hoặc đề máy | Before start | V |
| wingLt | WING OFF/ON | Soi cánh và động cơ | - | V |
| wheelWell | WHEEL WELL OFF/ON | Đèn hốc càng | - | V |
| emerLights | EMER EXIT LIGHTS OFF/ARMED/ON (có nắp) | ARMED: tự sáng khi mất DC bus 1. Đèn NOT ARMED | Preflight | V |
| noSmoking | NO SMOKING OFF/AUTO/ON | Biển báo, có tiếng chuông | Preflight | K |
| seatBelts | FASTEN BELTS OFF/AUTO/ON | AUTO sáng khi flap hoặc càng duỗi | Before start | V |
| attend, grdCall | ATTEND, GRD CALL (nhấn) | Gọi tiếp viên, gọi mặt đất | Before start | V |
| domeLt | DOME DIM/OFF/BRIGHT | Đèn trần buồng lái | - | V |
| panelLt, floodLt, ovhdLt | Các núm độ sáng | Độ sáng bảng, đèn sàn, bảng trên | - | V |
| lightsTest | LIGHTS TEST/BRT/DIM | TEST: mọi đèn sáng, để kiểm bóng | Preflight | V |

## 11. IRS, dữ liệu bay, làm mát, bảng sau
| Mã | Nhãn, vị trí | Tác dụng | Đèn báo | Checklist | Nguồn |
|---|---|---|---|---|---|
| irsL, irsR | IRS OFF/ALIGN/NAV/ATT | Căn chuẩn 10 phút. Nguồn V ghi 5 đến 17 phút tuỳ vị trí, con số 10 phút ở vĩ độ này là ước lượng (U). Phải nhập vị trí vào máy tính bay. Lăn khi chưa xong thì phải căn lại | ALIGN, ON DC, FAULT, DC FAIL | Preflight | V, U |
| irsDisp, irsSys | DSPL SEL, SYS DSPL | Xem vị trí, gió, thời gian căn còn lại | - | - | K |
| eqSupply, eqExhaust | EQUIP COOLING NORM/ALTN | Quạt làm mát điện tử. Mất lâu thì màn hình quá nhiệt | OFF | Preflight | V, F |
| passOxy | PASS OXYGEN NORMAL/ON (có nắp) | Thả mặt nạ. NORMAL thì tự thả khi cabin lên 14.000 ft | PASS OXY ON | Preflight | F |
| fltRec | FLIGHT RECORDER TEST/NORMAL | Tự chạy khi có động cơ | OFF | Preflight | F |
| machTest1, machTest2, stallTest1, stallTest2 | Nút thử còi quá tốc và rung cần | Chỉ trên mặt đất, thử rung cần phải có điện AC | - | Preflight | V, F |
| cvrTest | VOICE RECORDER TEST | Đồng hồ chỉ vùng xanh | - | Preflight | V (có nút), K (vùng xanh) |

Lưu ý: chế độ Ca bay có tuỳ chọn căn IRS nhanh 60 giây. Tắt tuỳ chọn thì chạy đủ thời gian.

## 12. Chữa cháy
| Mã | Nhãn, vị trí | Tác dụng | Đèn báo | Checklist | Nguồn |
|---|---|---|---|---|---|
| fireTest | FAULT/INOP - OVHT/FIRE | Thử mạch dò cháy, có chuông | FIRE WARN, WHEEL WELL, ENG OVERHEAT, FAULT, APU DET INOP | Preflight | V |
| extTest | EXT TEST 1/2 | Thử mạch bình chữa cháy | 3 đèn xanh | Preflight | F |
| ovhtDet1, ovhtDet2 | OVHT DET A/NORMAL/B | Chọn vòng dò. **Chưa mô phỏng**: bản này không có hỏng vòng dò nên gạt nút không đổi gì, huấn luyện có ghi rõ | - | Preflight | V |
| fireHandle1, fireHandle2, fireHandleApu | Tay kéo, xoay L/R để xả bình | Đóng nhiên liệu, thuỷ lực, bleed, ngắt máy phát, reverser | BOTTLE DISCHARGE | Bất thường | V, F |
| bellCut | BELL CUTOUT | Tắt chuông | - | - | F |
| cargoArmF, cargoArmA, cargoDisch, cargoTest | Cháy hầm hàng | Arm và xả | FWD, AFT, DISCH | Preflight | F |

## 13. Tự động bay, màn hình, máy tính bay
**Điều kiện chung**
- Autopilot A cần hệ A, B cần hệ B, IRS ở NAV và điện. Mất hệ nào thì autopilot đó ngắt, có còi.
- Lái mạnh tay hoặc bấm trim thì autopilot ngắt (V).
- Cần FD, MCP và đường bay hợp lệ để LNAV/VNAV gài được. Nút không gài được thì không sáng.

| Mã | Nhãn | Tác dụng | Checklist | Nguồn |
|---|---|---|---|---|
| fdL, fdR | F/D OFF/ON | Thanh chỉ hướng | Preflight | K |
| atArm | A/T ARM OFF/ARM | Cho phép auto-throttle | Before takeoff | V |
| mcpN1, mcpSpeed, mcpLvlChg, mcpVnav, mcpLnav, mcpHdg, mcpVorLoc, mcpApp, mcpAltHold, mcpVs | Các nút chế độ MCP | Gài đúng chế độ, hiện trên FMA | Nhiều | V |
| mcpCrsL, mcpCrsR, mcpSpdSel, mcpHdgSel, mcpAltSel, mcpVsWheel, mcpBank, mcpCo | Các núm MCP | Đặt giá trị | Preflight | K |
| cmdA, cmdB, cwsA, cwsB, apBar | Gài A/P, thanh DISENGAGE | Tối thiểu sau cất cánh 400 ft (U, tuỳ hãng) | Takeoff, Landing | V (điều kiện gài), U (400 ft) |
| apDisc | Nút ngắt trên cần lái | Ngắt A/P, bấm lần hai tắt còi | Landing | F |
| efisMins, efisMinsRef, efisBaro, efisBaroRef, efisStd, efisFpv, efisMtrs | EFIS trái: mins, khí áp, STD, FPV, mét | Thay đổi PFD | Preflight, Transition | K |
| efisMode, efisRange, efisCtr, efisTfc, efisWxr, efisSta, efisWpt, efisArpt, efisData, efisPos, efisTerr | EFIS trái: ND | Thay đổi ND | Preflight | K |
| n1Set, spdRef, mfdEng, mfdSys, fuelFlowSw | Bảng giữa | Bug N1, bug tốc độ, trang ENG/SYS, reset nhiên liệu đã dùng | Preflight | V, K |
| masterCaution, fireWarn, sixPack | Nút đèn trên glareshield | Đặt lại, nhấn six-pack để recall | Trước mọi checklist | V |
| apRst, atRst, fmcRst | A/P, A/T, FMC P/RST | Xoá cảnh báo | - | K |
| gpwsFlap, gpwsGear, gpwsTerr, gpwsTest, belowGs | EGPWS | Chặn từng loại cảnh báo, thử | Preflight | V |
| hornCut | HORN CUTOUT | Tắt còi càng, trừ khi flap > 10 hoặc dưới 200 ft | - | V |
| clockEt, clockChr | Đồng hồ | Bấm giờ | - | M |
| isfd | Đồng hồ dự phòng (BARO, APP, HP/IN) | Chạy bằng DC standby | Preflight | M (có thiết bị), K |

**Máy tính bay (CDU).** Trang có thật: IDENT, POS INIT, RTE, LEGS, DEP/ARR, PERF INIT, N1 LIMIT, TAKEOFF REF, CLB, CRZ, DES, PROG, HOLD, FIX, APPROACH REF, INIT/REF INDEX. Đủ bàn phím, scratchpad và báo lỗi như INVALID ENTRY, NOT IN DATABASE. Mã các phím: `cdu_*`.
Thứ tự đúng: POS INIT → RTE → DEP/ARR → ACTIVATE, EXEC → PERF INIT → N1 LIMIT → TAKEOFF REF. Thiếu PERF INIT thì không có tốc độ V và không gài được VNAV.
Trang IDENT ghi chu kỳ dữ liệu của mùa bay trong game, nhưng số liệu bên dưới lấy từ AIP có hiệu lực **18/4/2024**. Đây là chỗ máy hiển thị khác với dữ liệu thật.

## 14. Radio, transponder
| Mã | Nhãn | Tác dụng | Checklist | Nguồn |
|---|---|---|---|---|
| vhf1, vhf2 | Núm tần số và nút chuyển | Chỉ nghe và nói được với đài đúng tần số | Nhiều | V |
| nav1, nav2 | Núm tần số và nút chuyển | VOR, ILS | Preflight, Approach | K |
| acpMic, acpVol | ACP: chọn mic, âm lượng | Chọn kênh phát, nghe | Preflight | V |
| xpdrCode, xpdrMode, xpdrIdent | Mã, STBY/ALT OFF/XPNDR/TA/TA-RA, IDENT | Radar không lưu thấy máy bay. TCAS chỉ có ở TA trở lên | Taxi, Before takeoff | F |
| ptt | Bộ đàm (phím T) | Mở danh sách câu trả lời | Nhiều | - |
| doorLock | FLT DK DOOR UNLKD/AUTO/DENY | Khoá cửa buồng lái | Before start | F |

Cất cánh 25R hoặc 07L từ bến 18 thì đường lăn cắt ngang đường băng 07R/25L: Ground dặn giữ trước đường băng, rồi cho cắt ngang, phải đọc lại. Ground nói thay cho Tower ở đoạn này là **đơn giản hoá của game**. Mặc định game chọn 25L hoặc 07R theo gió, không phải cắt ngang.

Không trả lời hoặc sai tần số: không lưu gọi lại, sau đó gọi trên 121.5. Đọc lại sai thì được sửa và phải đọc lại.

## 15. Cảnh báo
**Master Caution và six-pack.** Cánh trái: FLT CONT, IRS, FUEL, ELEC, APU, OVHT/DET. Cánh phải: ANTI-ICE, HYD, DOORS, ENG, OVERHEAD, AIR COND (K).
Đèn hổ phách mới bật thì MASTER CAUTION và nhóm liên quan sáng. Bấm để tắt đèn nhóm, đèn gốc vẫn sáng. Nhấn six-pack để xem lại (V).
Đèn sáng nhưng chưa gọi MASTER CAUTION (F): LOW PRESSURE của một bơm bình cánh khi bơm kia cùng bình vẫn có áp, chỉ hiện nhóm FUEL khi nhấn six-pack. LOW PRESSURE của bơm bình giữa phải sáng liên tục 10 giây.

| Cảnh báo | Điều kiện | Nguồn |
|---|---|---|
| TAKEOFF CONFIG, còi ngắt quãng | Mặt đất, đẩy ga, và một trong: trim ngoài dải xanh, speedbrake không DOWN, phanh tay kéo, LE sai, flap ngoài 1 tới 25 | V |
| CABIN ALTITUDE, cùng còi ngắt quãng | Cabin trên 10.000 ft | V |
| Còi càng liên tục | Càng chưa khoá, ga idle, dưới 800 ft RA; hoặc flap hạ cánh | V, K (800 ft) |
| Clacker quá tốc | Trên 340 kt/M .82. Chỉ hết khi giảm tốc | V, F |
| Rung cần (stick shaker) | Góc tấn gần thất tốc, sớm hơn khi bật chống băng | V |
| GPWS | SINK RATE, PULL UP, TERRAIN, DON'T SINK, TOO LOW GEAR/FLAPS/TERRAIN, GLIDESLOPE, BANK ANGLE | V |
| Độ cao gọi | 2500, 1000, 500, 400, 300, 200, 100, 50, 40, 30, 20, 10, APPROACHING MINIMUMS, MINIMUMS | V, K |
| Altitude alert | Cách 750 ft, lệch quá 200 ft. Không kêu khi đã bắt glideslope hoặc flap từ 25 | V |
| A/P, A/T ngắt | Còi và đèn đỏ | V |
| Cháy | Chuông và FIRE WARN | V |

Còi TAKEOFF CONFIG và CABIN ALTITUDE kêu giống nhau. Giữ đúng điều này vì đó là cái bẫy có thật.

## 16. Không mô phỏng, nên không vẽ
Bảng chuyển nguồn màn hình và IRS/FMC, ADF, HF, SELCAL, ACARS và máy in, service interphone, airstair, CVR ERASE, trạm EFIS phía cơ phó (màn hình cơ phó soi theo bên trái), HUD, autoland hai kênh (chỉ có CAT I một kênh), nitrogen generation.
Cửa khoang là trạng thái do nhân viên mặt đất điều khiển, có đèn trên bảng trên.

## 17. Kiểm thử bắt buộc
Đúng: cấp điện bằng GPU; APU bằng ắc quy; APU thay GPU; đề hai máy; GEN lên bus; tăng áp lên FL cao; thu thả càng, flap; phanh tự động; tắt máy theo thứ tự.
Sai: đề khi pack mở; đề khi không có bleed; mở nhiên liệu sớm; không có igniter; quên GEN rồi tắt APU; BAT OFF khi APU chạy; bơm nhiên liệu OFF; quên bleed và pack rồi leo cao; tắt hai bơm hệ B rồi thả flap; mất A và B; probe heat OFF trong mây lạnh; cất cánh sai cấu hình; gài A/P khi IRS chưa xong; lăn khi IRS đang căn; tắt máy khi chưa có APU hay GPU.
