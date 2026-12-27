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

## Máy bay thứ hai (A321-200)
Ký hiệu dưới đây dùng trong `systems_a321.md`, khác với ký hiệu của máy cũ ở trên. Bản tải về nằm trong `data/raw/a321/`, không đưa lên git.

| Ký hiệu | Nguồn | Dùng cho | Tình trạng |
|---|---|---|---|
| T | EASA TCDS EASA.A.064 bản 63 (24/11/2026), https://www.easa.europa.eu/en/downloads/16507/en | Khối lượng, tốc độ, cánh tà, dung tích dầu, trần bay | Đã đọc phần A321 |
| TE | EASA TCDS E.003 bản 06 (9/1/2023), https://www.easa.europa.eu/en/downloads/7797/en | Lực đẩy, EGT, N1, N2, dầu nhờn của CFM56-5B3/P | Đã đọc |
| M | FAA MMEL A-320 bản 31, bản nháp, https://www.faa.gov/aircraft/draft_docs/mmel/MMEL_A-320_Rev_31_Draft.pdf | Thiết bị nào có trên A321 | Đã tra từng mục |
| C | Airbus A321 Aircraft Characteristics (3/2022), https://aviation.hawaii.gov/wp-content/uploads/2025/06/Airbus-techdata-AC_A321_0322-2.pdf | Kích thước, cửa, quay đầu, dịch vụ mặt đất | Đã đọc phần cần |
| S | Airbus Safety First, các bài: [bơm dầu để OFF](https://mms-safetyfirst.s3.eu-west-3.amazonaws.com/pdf/safety+first/fuel-pumps-left-in-off-position.pdf), [tràn dầu](https://mms-safetyfirst.s3.eu-west-3.amazonaws.com/pdf/safety+first/avoiding-fuel-spills-on-a320-family-aircraft.pdf), [xoay mũi](https://mms-safetyfirst.s3.eu-west-3.amazonaws.com/pdf/safety+first/a-focus-on-the-takeoff-rotation.pdf), [flare](https://mms-safetyfirst.s3.eu-west-3.amazonaws.com/pdf/safety+first/a-focus-on-the-landing-flare.pdf), [chạm đuôi khi bay lại](https://mms-safetyfirst.s3.eu-west-3.amazonaws.com/pdf/safety+first/preventing-tailstrike-during-go-around-near-the-ground.pdf), [tốc độ cất cánh](https://mms-safetyfirst.s3.eu-west-3.amazonaws.com/pdf/safety+first/control-your-speed-at-take-off.pdf), [lấy độ cao](https://mms-safetyfirst.s3.eu-west-3.amazonaws.com/pdf/safety+first/control-your-speed-during-climb.pdf), [tiếp cận](https://mms-safetyfirst.s3.eu-west-3.amazonaws.com/pdf/safety+first/control-your-speed-during-descent-approach-and-landing.pdf), [đảo chiều](https://mms-safetyfirst.s3.eu-west-3.amazonaws.com/pdf/safety+first/thrust-reverser-selection-means-full-stop.pdf) | Hệ dầu, tốc độ, chạm đuôi | Đã đọc |
| A1 | AAIB AAR 1/2021, A321-211 G-POWN, https://assets.publishing.service.gov.uk/media/6087c670e90e076ab1e3492c/1-2021_Airbus_A321-211_G-POWN.pdf | Bình dầu, tự nổ máy của FADEC, ngưỡng rung | Đã đọc |
| A2 | AAIB 7/2016, A321-231 G-EUXF, https://assets.publishing.service.gov.uk/media/5768084ced915d622c000052/Airbus_A321-231_G-EUXF_07-16.pdf | Chạm đuôi khi hạ cánh, VLS | Đã đọc |
| A3 | AAIB 5/2001, A321 D-AIRE, https://assets.publishing.service.gov.uk/media/5422f33a40f0b613420003fb/dft_avsafety_pdf_501655.pdf | Góc chạm đuôi, logic hai sidestick | Đã đọc |
| A4 | AAIB 12/2011, A321-211 G-NIKO, https://assets.publishing.service.gov.uk/media/5423010740f0b613420009dd/Airbus_A321-211__G-NIKO_12-11.pdf | V1, VR, V2, green dot ở hai khối lượng | Đã đọc |
| A5 | AAIB 9/2017, A319-111 G-EZEW, https://assets.publishing.service.gov.uk/media/59afe4d540f0b6173e8d2d6f/Airbus_A319-111_G-EZEW_09-17.pdf | Logic cần flaps, khoá slats | Đã đọc. Số là của A319 |
| N | NTSB AAR-10/03, https://www.ntsb.gov/investigations/AccidentReports/Reports/AAR1003.pdf | Góc tấn bảo vệ, flare, cảnh báo tốc độ | Đã đọc phần cần. A320 |
| FA | FAA Special Conditions A320, https://www.faa.gov/sites/faa.gov/files/A320%20Final%20Special%20Condition.pdf | Giới hạn tải, nghiêng | Đã đọc. A320 |
| E | EASA SIN 2008-10, https://ad.easa.europa.eu/blob/SIN%202008-10%20Airbus%20A318_A319_A320_A321%20Standard%20Operating%20Procedures.pdf/SIB_2008-10_1 | Ground spoiler, phanh tự động, cần ga khi hạ cánh | Đã đọc |
| B | Tài liệu FlyByWire, https://docs.flybywiresim.com | Tác dụng từng nút, màn hình, FMA, MCDU, quy trình | Đã đọc. Thứ cấp, viết cho A320neo mô phỏng. Kho không ghi giấy phép nên chỉ lấy dữ kiện, không chép câu chữ hay hình |
| K, U | Kiến thức chung, ước lượng | Mục 24 của `systems_a321.md` | **Chưa đối chiếu** |
| EG | Honeywell MK V và MK VII EGPWS Pilot Guide, bản D (3/2000), https://antena.fe.uni-lj.si/literatura/Razno/Avionika/radar/EGPWS.pdf | Mức báo GLIDE SLOPE: 1,3 chấm dưới 1.000 ft, nới dưới 150 ft | Đã đọc trang 19 và 20. Tài liệu không cho độ dốc của phần nới: **chưa đối chiếu** |

Không dùng: các bản FCOM, FCTM, AMM đăng lậu, kể cả khi hiện trong kết quả tìm kiếm. Chưa lấy được: báo cáo của ATSB (máy chủ không trả lời) và BEA về A321.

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

## Đối chiếu hình buồng lái và thân Hạc 220

Các ảnh dưới đây chỉ để nhìn và so, nằm trong `data/raw/a321` (không lên git), không đưa ảnh hay mô hình 3D của người khác vào game. Số đo lấy từ tài liệu sân bay công khai của hãng (Aircraft Characteristics, bản 03/2022): hình 2-2-0 (đường bao thân, cánh, đuôi, cửa), 2-7-0 (cửa), 4-4-0 (tầm nhìn từ mắt phi công). Bề rộng bảng, cỡ nút, độ cao bảng trong khoang ước theo tỉ lệ trên ảnh: **chưa đối chiếu**. Vỏ và lõi xả động cơ: hình 2-12-0, trang 7 (vỏ dài 3,43 m, lõi 1,2 m ở miệng vỏ, vươn thêm 1,53 m); đường kính cuối lõi 0,66 m đo trên hình. Chiều cao cửa 2 và 3: ảnh HB-IOF và D-AISV cho tỉ lệ khoảng 0,81 so với cửa 1, lấy 1,52 m; hình sơ đồ 2-7-0 lại vẽ gần bằng cửa 1, nên coi là **chưa đối chiếu**. Vị trí ô đầu dò tĩnh áp và chữ kỹ thuật nhỏ ngoài vỏ: đặt theo ảnh.

| Ảnh | Tác giả | Giấy phép |
|---|---|---|
| [A320-cockpit-night](https://commons.wikimedia.org/wiki/File:A320-cockpit-night.jpg) | Fyodor Borisov | CC BY-SA 3.0 |
| [A32S Pedestal (7978377378)](https://commons.wikimedia.org/wiki/File:A32S_Pedestal_(7978377378).jpg) | Pablo Andrés Ortega Chávez | GFDL 1.2 |
| [A32S Pedestal (7978377656)](https://commons.wikimedia.org/wiki/File:A32S_Pedestal_(7978377656).jpg) | Pablo Andrés Ortega Chávez | GFDL 1.2 |
| [Airbus A320-211, Air France AN1428674](https://commons.wikimedia.org/wiki/File:Airbus_A320-211,_Air_France_AN1428674.jpg) | Alex Beltyukov - RuSpotters Team | CC BY-SA 3.0 |
| [Airbus A320-211, Ural Airlines AN2146514](https://commons.wikimedia.org/wiki/File:Airbus_A320-211,_Ural_Airlines_AN2146514.jpg) | Gleb Osokin - Russian AviaPhoto Team | CC BY-SA 3.0 |
| [Airbus A320-211 Vueling EC-FNR cockpit (6503776229)](https://commons.wikimedia.org/wiki/File:Airbus_A320-211_Vueling_EC-FNR_cockpit_(6503776229).jpg) | Curimedia | CC BY 2.0 |
| [Airbus A320-214, S7 - Siberia Airlines AN1651673](https://commons.wikimedia.org/wiki/File:Airbus_A320-214,_S7_-_Siberia_Airlines_AN1651673.jpg) | Gleb Osokin - Russian AviaPhoto Team | CC BY-SA 3.0 |
| [Airbus A320-214, Ural Airlines AN1994467](https://commons.wikimedia.org/wiki/File:Airbus_A320-214,_Ural_Airlines_AN1994467.jpg) | Gleb Osokin - Russian AviaPhoto Team | CC BY-SA 3.0 |
| [Airbus A320-214 Vueling EC-HHA cockpit (5508849819)](https://commons.wikimedia.org/wiki/File:Airbus_A320-214_Vueling_EC-HHA_cockpit_(5508849819).jpg) | Curimedia | CC BY 2.0 |
| [Airbus A320-214 Vueling EC-HHA cockpit detail (5509454124)](https://commons.wikimedia.org/wiki/File:Airbus_A320-214_Vueling_EC-HHA_cockpit_detail_(5509454124).jpg) | Curimedia | CC BY 2.0 |
| [Airbus A320-232, British Airways JP230870](https://commons.wikimedia.org/wiki/File:Airbus_A320-232,_British_Airways_JP230870.jpg) | Dale Coleman | GFDL 1.2 |
| [Airbus A320-232, British Airways JP230872](https://commons.wikimedia.org/wiki/File:Airbus_A320-232,_British_Airways_JP230872.jpg) | Dale Coleman | GFDL 1.2 |
| [Airbus A320-232, Jetstar Airways AN0808337](https://commons.wikimedia.org/wiki/File:Airbus_A320-232,_Jetstar_Airways_AN0808337.jpg) | Grahame Hutchison | GFDL 1.2 |
| [Airbus A320-232, Turkish Airlines AN1308610](https://commons.wikimedia.org/wiki/File:Airbus_A320-232,_Turkish_Airlines_AN1308610.jpg) | Ercan Karakas - SpotTR | GFDL |
| [Airbus A320-232, Turkish Airlines AN1336416](https://commons.wikimedia.org/wiki/File:Airbus_A320-232,_Turkish_Airlines_AN1336416.jpg) | Ercan Karakas - SpotTR | GFDL |
| [Airbus A320-232, Turkish Airlines AN1350250](https://commons.wikimedia.org/wiki/File:Airbus_A320-232,_Turkish_Airlines_AN1350250.jpg) | Ercan Karakas - SpotTR | GFDL |
| [Airbus A320-232, bmi British Midland International JP331283](https://commons.wikimedia.org/wiki/File:Airbus_A320-232,_bmi_British_Midland_International_JP331283.jpg) | Dale Coleman | GFDL 1.2 |
| [Airbus A320-232, bmi British Midland International JP331286](https://commons.wikimedia.org/wiki/File:Airbus_A320-232,_bmi_British_Midland_International_JP331286.jpg) | Dale Coleman | GFDL 1.2 |
| [Airbus A320 EC-KNM Iberia cockpit (6211312673)](https://commons.wikimedia.org/wiki/File:Airbus_A320_EC-KNM_Iberia_cockpit_(6211312673).jpg) | Curimedia | CC BY 2.0 |
| [Airbus A320 Vueling EC-HHA](https://commons.wikimedia.org/wiki/File:Airbus_A320_Vueling_EC-HHA.jpg) | Curimedia | CC BY 2.0 |
| [Airbus A320 pilot in the flight deck (6768127977)](https://commons.wikimedia.org/wiki/File:Airbus_A320_pilot_in_the_flight_deck_(6768127977).jpg) | Jetstar Airways from Melbourne, Australia | CC BY-SA 2.0 |
| [CP MCDU](https://commons.wikimedia.org/wiki/File:CP_MCDU.jpg) | Christoph Paulus | Public domain |
| [Cabina de un Airbus 320, aeropuerto de Arlanda](https://commons.wikimedia.org/wiki/File:Cabina_de_un_Airbus_320,_aeropuerto_de_Arlanda.jpg) | ProtoplasmaKid | CC BY-SA 4.0 |
| [Cockpit View PR-AVP A320-214 msn 4891 (6349154954)](https://commons.wikimedia.org/wiki/File:Cockpit_View_PR-AVP_A320-214_msn_4891_(6349154954).jpg) | Joao Carlos Medau from Campinas, Brazil | CC BY 2.0 |
| [Cockpit detail, ready for start (5669632616)](https://commons.wikimedia.org/wiki/File:Cockpit_detail,_ready_for_start_(5669632616).jpg) | Curimedia | CC BY 2.0 |
| [Cockpit of Airbus A320-211 Air France (F-GFKH)](https://commons.wikimedia.org/wiki/File:Cockpit_of_Airbus_A320-211_Air_France_(F-GFKH).jpg) | Louis from Paris, France | CC BY-SA 2.0 |
| [Cockpit of Kam Air Airbus A320](https://commons.wikimedia.org/wiki/File:Cockpit_of_Kam_Air_Airbus_A320.jpeg) | UR-SDV | GFDL |
| [EZY nose close up](https://commons.wikimedia.org/wiki/File:EZY_nose_close_up.jpg) | PierreSelim | CC BY 3.0 |
| [1549Overhead](https://commons.wikimedia.org/wiki/File:1549Overhead.jpg) | Sadorsch | CC0 |
| [Airbus A319 Overhead Panel (14759350062)](https://commons.wikimedia.org/wiki/File:Airbus_A319_Overhead_Panel_(14759350062).jpg) | Linus Follert | CC BY-SA 2.0 |
| [Overhead panel of A320 aircraft at parking stand](https://commons.wikimedia.org/wiki/File:Overhead_panel_of_A320_aircraft_at_parking_stand.jpg) | Olivier Cleynen | CC BY-SA 3.0 |
| [Overhead panel of an Airbus A320 during cruise](https://commons.wikimedia.org/wiki/File:Overhead_panel_of_an_Airbus_A320_during_cruise.jpg) | Olivier Cleynen | CC BY-SA 3.0 |
| [Cockpit of Virgin America Airbus A319-112 N529VA](https://commons.wikimedia.org/wiki/File:Cockpit_of_Virgin_America_Airbus_A319-112_N529VA_SNA_1.jpg) | Mathieu Marquer | CC BY-SA 2.0 |
| [Airbus 319 cockpit 2 rr](https://commons.wikimedia.org/wiki/File:Airbus_319_cockpit_2_rr.jpg) | Ralf Roletschek | GFDL 1.2 |
| [9H-AVK Airbus A319-115(CJ)](https://commons.wikimedia.org/wiki/File:9H-AVK_Airbus_A319-115(CJ)_(11423400424).jpg) | Robert Frola | GFDL |
| [Final runway 02, Night Procedures (5668883239)](https://commons.wikimedia.org/wiki/File:Final_runway_02,_Night_Procedures_(5668883239).jpg) | Curimedia | CC BY 2.0 |
| [Flight Controls Check (6544305263)](https://commons.wikimedia.org/wiki/File:Flight_Controls_Check_(6544305263).jpg) | Joao Carlos Medau from Campinas, Brazil | CC BY 2.0 |
| [Flight Deck (5669063517)](https://commons.wikimedia.org/wiki/File:Flight_Deck_(5669063517).jpg) | Curimedia | CC BY 2.0 |
| [Flight Deck (5669063983)](https://commons.wikimedia.org/wiki/File:Flight_Deck_(5669063983).jpg) | Curimedia | CC BY 2.0 |
| [HA-LYN kokpit](https://commons.wikimedia.org/wiki/File:HA-LYN_kokpit.jpg) | Kudak | CC BY-SA 4.0 |
| [Main panel taxi with one-engine (5669062307)](https://commons.wikimedia.org/wiki/File:Main_panel_taxi_with_one-engine_(5669062307).jpg) | Curimedia | CC BY 2.0 |
| [Overhead panel detail Airbus A320 (5669634612)](https://commons.wikimedia.org/wiki/File:Overhead_panel_detail_Airbus_A320_(5669634612).jpg) | Curimedia | CC BY 2.0 |
| [Panel detail (5669455384)](https://commons.wikimedia.org/wiki/File:Panel_detail_(5669455384).jpg) | Curimedia | CC BY 2.0 |
| [А319.А320.А321](https://commons.wikimedia.org/wiki/File:%D0%90319.%D0%90320.%D0%90321.jpg) | Palach195 | CC BY-SA 3.0 |
| [Airbus A321-200 Almasria SU-TCP. Moscow 31.07.2025](https://commons.wikimedia.org/wiki/File:Airbus_A321-200_Almasria_SU-TCP._Moscow_31.07.2025.jpg) | SmallSonMarex | CC0 |
| [Airbus A321 Flyone Armenia. Moscow 31.07.2025](https://commons.wikimedia.org/wiki/File:Airbus_A321_Flyone_Armenia._Moscow_31.07.2025.jpg) | SmallSonMarex | CC0 |
| [Close up A321 windows (8144984546)](https://commons.wikimedia.org/wiki/File:Close_up_A321_windows_(8144984546).jpg) | Angelo DeSantis from Berkeley, US | CC BY 2.0 |
| [D-AIRN AIRCRAFT Airbus A321-131 -1a](https://commons.wikimedia.org/wiki/File:D-AIRN_AIRCRAFT_Airbus_A321-131_-1a.jpg) | Sg1959 | CC BY-SA 4.0 |
| [D-AISV AIRCRAFT Airbus A321-231 (1)](https://commons.wikimedia.org/wiki/File:D-AISV_AIRCRAFT_Airbus_A321-231_(1).jpg) | Sg1959 | CC BY-SA 4.0 |
| [IndiGo A321 VT-IMG at Colombo](https://commons.wikimedia.org/wiki/File:IndiGo_A321_VT-IMG_at_Colombo.jpg) | Zarniwoop und Zarquon | CC BY-SA 4.0 |
| [Lufthansa Airbus A321 Retrojet](https://commons.wikimedia.org/wiki/File:Lufthansa_Airbus_A321_Retrojet.jpg) | Lh Boeing 727 | CC BY-SA 4.0 |
| [RP-C4114 MNL (005) (CFM56-5B engine) 2023-08-05](https://commons.wikimedia.org/wiki/File:RP-C4114_MNL_(005)_(CFM56-5B_engine)_2023-08-05.jpg) | LMP 2001 | CC BY-SA 4.0 |
| [SINGAPORE MARCH 2004 VIETNAM AIRLINES AIRBUS A321 VN-A342](https://commons.wikimedia.org/wiki/File:SINGAPORE_MARCH_2004_VIETNAM_AIRLINES_AIRBUS_A321_VN-A342.jpg) | simon butler | CC BY 2.0 |
| [Thai Vietjet HS-VKJ A321-211](https://commons.wikimedia.org/wiki/File:Thai_Vietjet_HS-VKJ_A321-211.jpg) | Alec Wilson | CC BY-SA 2.0 |
| [Wing.slat.600pix](https://commons.wikimedia.org/wiki/File:Wing.slat.600pix.jpg) |  | Public domain |
| [Airbus A321-111 (cn 541, HB-IOF) 2024-09-03 Andre Gerwing Collection ID 021949](https://commons.wikimedia.org/wiki/File:Airbus_A321-111_(cn_541,_HB-IOF)_2024-09-03_Andre_Gerwing_Collection_ID_021949.jpg) | André Gerwing | CC BY-SA 4.0 |
| [Airbus A321 wingtip fence](https://commons.wikimedia.org/wiki/File:Airbus_A321_wingtip_fence.jpg) | 4300streetcar | CC BY 4.0 |
| [D-AIRO 220709D (6726108693)](https://commons.wikimedia.org/wiki/File:D-AIRO_220709D_(6726108693).jpg) | Eric Salard | CC BY-SA 2.0 |
| [Finnair Airbus A321 OH-LZF Oslo Gardermoen 2024 (01)](https://commons.wikimedia.org/wiki/File:Finnair_Airbus_A321_OH-LZF_Oslo_Gardermoen_2024_(01).jpg) | Bahnfrend | CC BY-SA 4.0 |
| [Finnair Airbus A321 OH-LZF Oslo Gardermoen 2024 (02)](https://commons.wikimedia.org/wiki/File:Finnair_Airbus_A321_OH-LZF_Oslo_Gardermoen_2024_(02).jpg) | Bahnfrend | CC BY-SA 4.0 |
| [N102DN - Airbus A321-211 - Delta Air Lines](https://commons.wikimedia.org/wiki/File:N102DN_-_Airbus_A321-211_-_Delta_Air_Lines.jpg) | Colin Brown | CC BY 2.0 |

## Chuyển động cơ khí của Hạc 220
- Thứ tự cửa và càng: chỉ thị EASA EAD 2013-0132 và [bài hỏi đáp về càng A320](https://flyawaysimulation.com/ask/answers/airbus-a320-landing-gear-simulator/). Không tìm thấy số giây thu, thả càng.
- Thời gian cửa càng, tốc độ cánh tà, một hệ thuỷ lực còn nửa tốc độ, cánh liệng rủ khi mất áp: mã nguồn mở FlyByWire A32NX, là **nguồn thứ cấp**, không phải tài liệu nhà sản xuất.
- Chiều quay của quạt: [PPRuNe](https://www.pprune.org/tech-log/630773-starting-engine-fan-rotating-backwards.html).
- Đèn chớp đôi: [Flightradar24](https://www.flightradar24.com/blog/airbus-boeing-visual-differences/), [Airliner Spotter](https://airlinerspotter.com/airbus-airliner-spotting-identification-guide.htm).
- Chưa đối chiếu: độ uốn cánh, chỗ đặt tua bin gió, chỗ đặt và chiều mở cửa hút APU, nhịp gạt mưa, tốc độ quay bánh mũi, thời gian quạt trôi sau khi tắt máy. Chưa xem được video máy thật.

## Ước lượng, không có nguồn
- Hệ số khí động, mô men quán tính, đường cong lực đẩy theo độ cao: tự chỉnh để khớp với tốc độ, góc ngóc và suất tiêu thụ thường thấy của cỡ máy bay này. Không phải số liệu nhà sản xuất.
- Tốc độ V1, VR, V2 và VREF tính theo công thức riêng từ khối lượng, flap, nhiệt độ và độ cao. Không phải bảng tính năng thật.
- Thời tiết là kịch bản tự đặt, không phải METAR thật.
- Khu vực đài kiểm soát tiếp cận bàn giao cho đài đường dài, thời điểm bàn giao: tự đặt cho hợp lý.
- Tần số công ty và câu nói của tổ mặt đất, tổ khách: tự viết.
- Màu sơn, nội thất nhà ga, vị trí xe phục vụ: dựng theo dáng chung, không đo đạc.

## Khoang khách Hạc 220
- Số hàng và chia khoang (thương gia hàng 1 tới 4, phổ thông từ hàng 10): [trang đội bay A321 của Vietnam Airlines](https://www.vietnamairlines.com/en/vietnam-airlines/our-fleets/airbus-a321). Bản trong game có 172 ghế (16 và 156), không chép đúng sơ đồ nào của hãng.
- Bước ghế thương gia 45 in: [trang ghế thương gia của Vietnam Airlines](https://www.vietnamairlines.com/us/en/experience/business-class/seats).
- Bước ghế phổ thông 32 tới 33 in, rộng 18 in: theo bài đánh giá của [Live and Let's Fly](https://liveandletsfly.com/vietnam-airlines-a321-200-economy-class-review/) và [SeatLink](https://www.seatlink.com/airlines/vietnam-airlines/seat-maps/vietnam-airlines-airbus-a321-v3-seat-map/), đọc qua kết quả tìm kiếm.
- Tối đa 220 ghế, thường dùng 170 tới 210: [trang A321ceo của Airbus](https://aircraft.airbus.com/en/aircraft/a320-family/a321ceo).
- Nhịp khách lên 12 người mỗi phút, xuống 20 người mỗi phút: tài liệu Aircraft Characteristics của hãng máy bay, phần thời gian quay đầu.
- **Ước lượng:** cỡ và sức chứa hộc, tỉ lệ khách mang vali (75 %), chiều sâu ghế, cỡ phòng chờ, thời gian cất đồ, chi tiết bếp và nhà vệ sinh, thứ tự gọi nhóm, lời phát thanh, lúc tiếp viên ngồi và đứng dậy (mốc 10.000 ft).
