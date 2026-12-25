# ke_hoach_a321.md: tách code để chạy nhiều máy bay

Đọc cùng `systems_a321.md`. Tài liệu này chờ duyệt, chưa dòng code nào của game bị sửa.

## 1. Cái gì chung, cái gì riêng
| Phần | Hiện ở đâu | Sau khi tách |
|---|---|---|
| Thế giới, thời tiết, đèn sân bay, cây, đường, nhà | `src/world/*` trừ ba tệp dưới | Chung, giữ nguyên chỗ |
| Đài, vô tuyến, đường lăn, khung chuyến bay | `src/game/{atc,radio,taxi,game}.js` | Chung. Chỗ đang gọi thẳng tên nút đổi sang hỏi qua hồ sơ máy bay |
| Giao diện, camera, âm thanh, phím, xe mặt đất | `src/app/*` | Chung, như trên |
| Dữ liệu dẫn đường, toạ độ, khí quyển | `navdata.js`, `radios.js`, `geo.js`, `atmos.js` | Chung |
| Hệ thống, nút, cảnh báo | `src/systems/*` trừ `atmos.js` | Riêng máy cũ |
| Khí động, càng, khối lượng, tốc độ | `src/flight/model.js` | Phần thân cứng, tiếp đất, gió tách thành lõi chung. Hệ số và luật lái là riêng |
| Tự lái, FMC, CDU, EFIS | `src/avionics/{autoflight,fmc,cdu,efis}.js` | Riêng máy cũ. Máy mới viết FMGC, FCU, MCDU, FMA từ đầu |
| Buồng lái | `src/cockpit/{layout,deck,build,displays,paint}.js` | Riêng. `mat.js`, `raster.js`, `recorder.js` là đồ nghề chung |
| Ngoại hình, sơn, khoang khách | `src/world/{plane,livery,cabin}.js` | Riêng |
| Quy trình, checklist | `src/game/procs.js` | Riêng |
| Luật chấm điểm | `src/game/log.js` | Khung chung, giới hạn tốc độ, flaps, càng và tên lỗi là riêng |
| Người máy bay thử | `src/dev/robot.js`, `tools/autopilot_crew.mjs` | Riêng từng máy bay |

## 2. Cấu trúc đích
```
src/aircraft/index.js        danh sách máy bay, tên hiện trong game, hàm nạp
src/aircraft/ng/             máy bay cũ, chuyển nguyên tệp sang
src/aircraft/a321/           máy bay mới
  profile.js                 hồ sơ (mục 3)
  systems/  flight/  avionics/  cockpit/  exterior/  procs/  dev/
src/core/body.js             thân cứng, càng, gió, tiếp đất (tách từ model.js)
```
Chỉ nạp máy bay được chọn, bằng `import()` động. Màn hình chọn máy bay hiện trước khi bước vào ca. Bản web phải nhìn thấy cả hai nhánh nạp động, nên `tools/build_web.mjs` được sửa để đi theo `import()` có đường dẫn cố định.

## 3. Hồ sơ máy bay
Code chung chỉ được chạm vào máy bay qua hồ sơ này. Một kiểm thử sẽ quét code chung và báo lỗi nếu thấy tên nút của riêng một máy bay.

| Nhóm | Nội dung | Thay cho chỗ đang viết cứng |
|---|---|---|
| Tạo mới | `makeSystems`, `makeModel`, `makeAvionics`, `Cockpit`, `Deck`, `Plane` | Các lệnh `new` trong `sim.js` và `main.js` |
| Hình học | bánh mũi tới gốc, khoảng cách bánh, vệt bánh, mắt phi công, cửa, chỗ cắm xe, chiều cao sàn | 14,2 m và 15,55 m trong `sim.js`, `game.js`, `ops.js`, `airport.js`, `taxi.js` |
| Khối lượng | rỗng, tối đa, chia dầu, dầu cho chuyến | 41.900 kg trong `brief.js`, 7.800 kg trong `game.js` |
| Ý định lái | pitch, roll, yaw, ga, đảo chiều, TOGA, ngắt AP, ngắt ga tự động, flaps lên và xuống, càng, spoiler, phanh đỗ, lái mũi, ưu tiên sidestick | Tên nút trong `input.js`, `ui.js`, `audio.js` |
| Câu hỏi trạng thái | đèn ngoài nào đang sáng, cửa nào mở, phát đáp bật chưa, động cơ quay chưa, phanh đỗ, chống băng, gạt nước, khoảng cách tới sân | Tên nút trong `fx.js`, `ops.js`, `atc.js`, `game.js` |
| Quy trình | pha, checklist, bài tập, điểm nhảy | `PHASES`, `CHECK` |
| Chấm điểm | giới hạn, lỗi, câu giải thích | Số trong `log.js` |
| Âm thanh | câu gọi độ cao, còi, tiếng động cơ, tiếng PTU | `audio.js` |

Ví dụ khác nhau thật sự, không chỉ đổi tên: trên máy mới phím trim không có việc gì ở Normal law, ga tự động không kéo cần, và nhả sidestick là giữ nguyên quỹ đạo. Vì vậy phím bấm gọi "ý định", còn máy bay tự quyết định ý định đó làm gì.

## 4. Kiến trúc máy mới
- **Nút**: một danh sách dữ liệu, mỗi nút có mã trùng `systems_a321.md`. Nút chưa làm vẫn có trong danh sách với cờ `sim: false`, buồng lái vẫn vẽ, rê chuột hiện "chưa mô phỏng". Kiểm thử so hai chiều: mã trong tài liệu, trong danh sách và trên bảng 3D phải khớp nhau.
- **Máy tính bay**: ELAC, SEC, FAC là các khối riêng có nguồn điện, thuỷ lực riêng. Luật bay (Normal, Alternate, Direct) là **kết quả** suy từ khối nào còn sống, không phải công tắc.
- **Tự động ga**: tính lực cần, FADEC nhận lực. Cần ga là đầu vào, không code nào được ghi vào vị trí cần, có kiểm thử giữ điều này.
- **FMGC**: máy trạng thái chế độ ngang, dọc, ga. FMA chỉ đọc máy trạng thái này nên không thể lệch với thực tế.
- **ECAM**: mỗi thông báo là một dòng dữ liệu gồm mã, mức, pha giữ lại, điều kiện, việc phải làm, dòng STATUS, trang SD. Đợt sau thêm lỗi chỉ cần thêm dữ liệu.
- **Lỗi**: mỗi hệ có danh sách điểm hỏng đặt sẵn (tắt hết ở đợt 1), để kiểm thử bật lên và để đợt sau dùng.
- **Màn hình**: vẽ bằng cùng đồ nghề texture như máy cũ, chỉ vẽ lại khi số đổi.

## 5. Chứng minh máy cũ không đổi
1. Trước khi chuyển tệp: `tools/golden.mjs` bay ba chuyến bằng người máy (trời quang, mưa, gió ngang), ghi băm trạng thái mỗi giây và nhật ký chấm điểm. Lõi mô phỏng không dùng số ngẫu nhiên hay giờ máy nên chạy lại phải ra đúng từng bit.
2. Chuyển tệp bằng `git mv` trong một commit riêng, chỉ sửa đường dẫn import. Chạy lại, băm phải trùng.
3. Mỗi bước đưa code chung sang hồ sơ là một commit nhỏ, băm phải trùng sau từng commit.
4. Ảnh chụp cùng góc, cùng giờ trước và sau, so từng điểm ảnh ở buồng lái, ngoài trời, menu.
5. `npm test` qua hết, không sửa phép kiểm cũ ngoài đường dẫn import.
6. Đo lại khung hình theo bảng trong `progress.md`.

Nếu băm lệch, coi là lỗi và sửa cho tới khi trùng, không cập nhật băm cho khớp.

## 6. Thứ tự làm sau khi duyệt
| Bước | Việc | Xong khi |
|---|---|---|
| 2 | Ghi chuẩn, chuyển tệp, làm hồ sơ, màn hình chọn máy bay | Băm trùng, kiểm thử qua, máy cũ bay trọn một chuyến trong trình duyệt |
| 3 | Hệ thống máy mới và kiểm thử, gồm thao tác sai | Cold and dark tới nổ máy và ngược lại chạy bằng kiểm thử, mỗi mục "đủ" trong mục 2 tới 11 có ít nhất một kiểm thử |
| 4 | Luật điều khiển, khí động, tự lái, tự động ga, FMGC | Trả lại ba điểm neo tốc độ trong khoảng 2 kt, chạm đuôi đúng góc, bay trọn chuyến không đồ hoạ |
| 5 | Buồng lái, màn hình, MCDU, ngoại hình | Mọi mã đều bấm được, chữ đọc được khi phóng, 60 khung/giây ở 1920x1080 |
| 6 | Checklist, huấn luyện, chấm điểm | Người chơi đi từ tắt hẳn tới tắt hẳn chỉ với hướng dẫn trong game |
| Kiểm tra | Bấm từng nút bằng chuột, ba chuyến liên tiếp, phi công khó tính chê hai vòng | Báo cáo tỉ lệ và những chỗ chưa có nguồn, chưa thử |

## 7. Rủi ro
- **Khí động là phần yếu nguồn nhất.** Chỉ có vài điểm neo thật, còn lại là suy ra. Cảm giác bay sẽ hợp lý, nhưng không thể gọi là đúng máy bay thật.
- **Tác dụng của nhiều nút lấy từ nguồn thứ cấp viết cho A320neo.** Những hàng này ghi "Vừa". Logic hệ thống của A321 đời cũ có thể khác ở chi tiết.
- **Một buồng lái mới nhiều nút hơn** có thể tốn khung hình. Đo ngay từ lúc dựng bảng trần, không đợi tới cuối.
- **Chuyển tệp** dễ làm hỏng bản web. Chạy `npm run build` và `tools/web_test.mjs` sau bước 2.

## 8. Cần duyệt
1. **Biến thể**: A321-211, CFM56-5B3/P, cất cánh tối đa 93,5 tấn, không bình phụ, đầu cánh kiểu hàng rào.
2. **Tên trong game**: đề xuất "Hạc 220", vẫn là hãng Sao La Airways. Con số lấy từ sức chứa tối đa, không gợi tên thật.
3. **Chuyển tệp máy cũ** sang `src/aircraft/ng/`. Không đổi nội dung, nhưng lịch sử git của các tệp này sẽ có một lần đổi chỗ.
4. **Danh sách chưa làm và giản lược** ở đợt 1. Nổi bật nhất trong phần chưa làm: tin nhắn số với đài (DCDU, ATC MSG, ATSU), cầu dao, máy in, thử hệ thống của thợ máy (CFDS), dẫn đường dự phòng khi hỏng cả hai FMGC, thông gió khoang hàng.
5. **Dùng tài liệu công khai của FlyByWire** làm nguồn thứ cấp: chỉ lấy dữ kiện, không chép câu chữ hay hình.
