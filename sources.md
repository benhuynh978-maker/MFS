# sources.md: nguồn tham khảo

Quy ước: "đã đọc" là đã mở và trích số liệu. "Qua tóm tắt tìm kiếm" là mới thấy trong kết quả tìm kiếm, chưa mở trang gốc.

## Hệ thống máy bay
| Ký hiệu | Nguồn | Dùng cho | Tình trạng |
|---|---|---|---|
| E | EASA TCDS IM.A.120 bản 30 (28/10/2026), https://www.easa.europa.eu/en/downloads/7297/en | Khối lượng tối đa 79.015 kg cất cánh, 66.360 kg hạ cánh, 62.731 kg không nhiên liệu; trần 41.000 ft; MAC 3,96 m | Đã đọc trang 28-30 |
| M | FAA MMEL 737 bản 63a (27/5/2026), đăng trên boeing.com | Tên và số lượng thiết bị | Đã tải, mới tra từ khoá |
| V | https://arvb.pages.dev (ghi chú hệ thống B737) | Logic điện, APU, nhiên liệu, khí nén, tăng áp, thuỷ lực, cánh lái, càng, động cơ, chống băng, cảnh báo, đèn | Đã đọc. Nguồn thứ cấp |
| F | aviationhunt.com, các trang bảng điều khiển: [đồng hồ điện](https://www.aviationhunt.com/?p=7374), [oxy](https://aviationhunt.com/b737-oxygen-panel), [cánh lái](https://aviationhunt.com/?p=7339), [bộ phát đáp](https://aviationhunt.com/?p=7527), [nhiên liệu](https://www.aviationhunt.com/b737-fuel-control-panel/), [làm mát thiết bị](https://www.aviationhunt.com/b737-equipment-cooling-panel/), [ghi dữ liệu bay](https://www.aviationhunt.com/b737-flight-recorder-panel/), [thử quá tốc](https://www.aviationhunt.com/b737-mach-airspeed-warning-test-switches/), [thử rung cần](https://www.aviationhunt.com/b737-stall-warning-test-switches/), [khóa cửa](https://www.aviationhunt.com/b737-flight-deck-door-lock-and-entry-video-panel/), [cháy hầm hàng](https://www.aviationhunt.com/b737-cargo-fire-control-panel/) | Vị trí núm, điều kiện đèn sáng, khi nào gọi MASTER CAUTION | Đã đọc. Một số trang mô tả đời mới hơn. **Không ghi** bơm nhiên liệu nào lấy điện từ bus nào nên mục đó vẫn là K |
| F | https://www.aviationhunt.com/?p=7380 | Bảng chữa cháy: BELL CUTOUT, tay kéo, EXT TEST | Đã đọc. Trang chỉ ghi đèn EXT TEST màu xanh, không ghi có 3 đèn |
| F | Brainscape, PPRuNe, FlightGear wiki | Tốc độ flap và càng, BLEED TRIP, LOW PRESSURE, nút ngắt A/P | Qua tóm tắt tìm kiếm. Các nguồn lệch nhau vài con số |
| K | Kiến thức chung | Những mục ghi K trong systems.md | **Chưa đối chiếu** |

Không dùng b737.org.uk vì trang này dùng chứng chỉ tự ký, công cụ đọc web từ chối.

## Sân bay và đường bay
Bản dùng: AIP Việt Nam, AIRAC 18/4/2024, đọc tại https://aim.vatm.vn/ (thư mục AIPVietNam/AIP/2024-04-18-AIRAC). Sân bay có thể đã đổi sau ngày đó.

| Dữ liệu | Nguồn | Tình trạng |
|---|---|---|
| VVTS: toạ độ đầu băng, chiều dài, ngưỡng dời 07R 769 m, tần số, ILS 25R 110.5, 25L 108.3, 07R 111.7 | AIP, AD 2 VVTS | Đã đọc |
| VVDL: 09/27 3250x45 m, độ cao 962 m, ILS 09 110.9, Tower 118.4 | AIP, AD 2 VVDL | Đã đọc |
| SID ANTRI 2D và 2B, STAR DILIN 2E, ILS X 09, bay lại về DL501 | AIP, biểu đồ và bảng điểm | Đã đọc, chép toạ độ từng điểm vào `src/avionics/navdata.js` |
| Đường bay ANTRI, DL620, DILIN và ACC 120.1 | AIP, ENR 3.1 và ENR 2.1 | Đã đọc |
| Mặt bằng: đường lăn, sân đỗ, nhà ga, số bến | OpenStreetMap, bản 24/12/2026 | Đã dùng |
| VVDL mở lại 19/8/2026 sau khi làm lại đường băng | VTC News, Báo Lâm Đồng, Routes Online | Qua tóm tắt tìm kiếm |

Chỗ hai nguồn lệch nhau: bến 17 và 18 ở Tân Sơn Nhất cách nhau khoảng 35 m giữa AIP và OpenStreetMap. Cảnh dựng theo OpenStreetMap nên máy bay đỗ theo OpenStreetMap, kể cả vị trí nạp vào IRS.

## Địa hình, thành phố
| Dữ liệu | Nguồn |
|---|---|
| Màu mặt đất | Sentinel-2 L2A, các cảnh từ 21/12/2023 đến 22/3/2024 (mùa khô), 10 m mỗi điểm |
| Độ cao | Terrain Tiles dạng Terrarium trên AWS |
| Nhà | Microsoft Global ML Building Footprints và OpenStreetMap. Chiều cao phần lớn là **ước lượng** theo diện tích nhà, trừ nhà có ghi số tầng trong OpenStreetMap |
| Sông, hồ, rừng | OpenStreetMap |
| Đường phố, đèn đường, 699 cây cầu | OpenStreetMap: tim đường và hạng đường. Bề rộng, xe chạy, màu đèn là **ước lượng** theo hạng đường |
| Công trình dễ nhận ra ở TP.HCM (Landmark 81, Bitexco, Vietcombank Tower, chợ Bến Thành, nhà thờ Đức Bà, Dinh Độc Lập, cầu Phú Mỹ, Ba Son, Bình Lợi) | Vị trí, mặt bằng và chiều cao lấy từ OpenStreetMap. Hình khối, chi tiết mặt đứng, màu, dáng trụ cầu là **dựng lại theo dáng chung**, không đo đạc |
| Rừng thông quanh Đà Lạt | Vùng rừng từ OpenStreetMap, mật độ cây suy ra từ màu ảnh Sentinel-2. Vị trí từng cây là **ước lượng** |

## Giọng nói
Piper (rhasspy/piper). Tiếng Anh thu sẵn: libritts high (luyện từ đầu, CC BY 4.0). Bản trên máy đọc trực tiếp bằng libritts_r, không phát hành lại vì gốc là mô hình lessac (dữ liệu chỉ cho nghiên cứu: https://www.cstr.ed.ac.uk/projects/blizzard/2013/lessac_blizzard2013/license.html). Tiếng Việt: vais1000. Xem `licences.txt`.

## Ước lượng, không có nguồn
- Hệ số khí động, mô men quán tính, đường cong lực đẩy theo độ cao: tự chỉnh để khớp với tốc độ, góc ngóc và suất tiêu thụ thường thấy của cỡ máy bay này. Không phải số liệu nhà sản xuất.
- Tốc độ V1, VR, V2 và VREF tính theo công thức riêng từ khối lượng, flap, nhiệt độ và độ cao. Không phải bảng tính năng thật.
- Thời tiết là kịch bản tự đặt, không phải METAR thật.
- Khu vực đài kiểm soát tiếp cận bàn giao cho đài đường dài, thời điểm bàn giao: tự đặt cho hợp lý.
- Tần số công ty và câu nói của tổ mặt đất, tổ khách: tự viết.
- Màu sơn, nội thất nhà ga, vị trí xe phục vụ: dựng theo dáng chung, không đo đạc.
