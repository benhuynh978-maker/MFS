# CẤT CÁNH

Game bay 3D trên trình duyệt máy tính: một chuyến trọn vẹn từ Tân Sơn Nhất lên Liên Khương (Đà Lạt), từ lúc nhận ca và cấp điện tới lúc tắt máy. Giao diện tiếng Việt. Hãng Sao La Airways là hư cấu.

Cần máy tính có bàn phím, chuột và Chrome hoặc Edge. Nên có GPU rời.

## Hai máy bay

Chọn trong tờ kế hoạch chuyến bay.

- **Nhạn 180**: cần lái ở giữa, cần ga tự chạy theo tự động ga, máy tính bay CDU.
- **Hạc 220**: cần lái cạnh, máy tính giữ máy bay trong giới hạn an toàn, cần ga theo nấc và không tự chạy, ECAM nhắc việc, máy tính bay MCDU.

## Chạy trên máy

Windows: cài Node.js 20 trở lên rồi bấm đúp `CAT CANH.bat`. Hệ khác: `node server.mjs` rồi mở địa chỉ nó in ra. Không cần cài gói nào.

## Phím chính

| Phím | Việc |
|---|---|
| W S A D, Q E | Cần lái, bàn đạp |
| R F | Tăng, giảm ga. Shift+R hết ga, Shift+F về idle. Phím phụ: = - và PgUp PgDn |
| Space | Giữ để đảo chiều lực đẩy khi đã chạm đất |
| B, K | Phanh chân, phanh tay |
| L | Nhìn tới nút cần bấm |
| N | Bỏ qua bước đang chỉ |

Bảng đầy đủ: Esc, mục Phím điều khiển. Joystick: Esc, Cài đặt, "Kiểm tra và gán trục".

## Đưa lên Netlify

Nối repo này với Netlify là đủ, `netlify.toml` đã khai báo lệnh dựng (`npm run build`) và thư mục đăng (`dist`). Muốn xem trước trên máy: `npm run build` rồi `node tools/web_serve.mjs`.

`npm run build` nén dữ liệu địa hình, cắt mỗi khúc dưới 8 MB và gắn mã phiên bản vào đường dẫn, nên người chơi cũ chỉ tải lại khi dữ liệu đổi.

## Kiểm tra

`npm test`

## Tài liệu

- `systems.md`: từng hệ thống máy bay mô phỏng tới đâu, chỗ nào chưa tìm được nguồn
- `systems_a321.md`: như trên, cho Hạc 220
- `sources.md`: nguồn số liệu
- `licences.txt`: giấy phép của dữ liệu, giọng nói, phông chữ, thư viện
- `data/world/LICENCE.txt`: giấy phép của từng tệp dữ liệu

Không dùng số liệu trong game để bay thật.
