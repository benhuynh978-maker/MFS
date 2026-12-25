# CẤT CÁNH, ngôn ngữ giao diện

## Bối cảnh dùng
Người chơi ngồi trước laptop, mắt ở ngoài cửa kính và trên bảng đồng hồ. Giao diện là người ngồi ghế phụ: nói ít, đúng lúc, không che đường chân trời. Buồng lái đêm rất tối nên mọi thứ hiện khi bay phải là nền tối, chữ sáng, không loé.

## Hai chất liệu
1. **Giấy tờ chuyến bay** (trước và sau khi bay): tờ khổ dọc màu kem, mực xanh rừng, đường kẻ mảnh như tờ dispatch thật. Dùng cho briefing, nhật ký, phím điều khiển.
2. **Dải kính tối** (khi bay): nền xanh rừng rất sẫm `#071f1ae6`, chữ kem. Bám mép màn hình, không có khối nổi giữa hình.

## Màu
| Tên | Mã | Dùng |
|---|---|---|
| rừng | #0d4438 | mực trên giấy, nền nút chính |
| rừng sâu | #071f1a | nền dải khi bay |
| vàng đất | #dca046 | việc phải làm ngay, tiêu điểm bàn phím |
| kem | #f3eee2 | giấy, chữ trên nền tối |
| gạch | #a43c28 | sai, cảnh báo. Trên nền tối dùng #ef8a6d |
| lá | #8fd3a4 | đúng, đã xong (chỉ trên nền tối) |

Một màu nhấn mỗi lúc. Không gradient trang trí, không viền phát sáng, không kính mờ làm cảnh.

## Chữ
Be Vietnam Pro cho mọi lời. B612 Mono chỉ cho số đo, tần số, điện văn thời tiết. Thang: 13 / 15 / 18 / 24 / 40 / 104. Tên game nặng 800, tracking -0.03em. Số luôn dùng tabular.

## Bố cục khi bay
- Trái trên: pha đang bay và việc kế tiếp. Ca bay chỉ hiện tên pha, Huấn luyện hiện việc và lý do.
- Dưới giữa: lời thoại vô tuyến và mặt đất, câu tiếng Anh trước, bản dịch dưới. Câu đáp để chọn nằm ngay trên đó, đánh số 1, 2, 3.
- Phải: checklist, trượt vào khi mở, đóng khi xong.
- Cạnh con trỏ: tên nút, vị trí hiện tại, tác dụng.
- H giấu tất cả.

## Chuyển động
Thao tác bằng phím: hiện ngay, không hiệu ứng. Dải thoại và checklist vào 220 ms, ra 140 ms, cubic-bezier(.23,1,.32,1). Khoảnh khắc duy nhất được dàn dựng là tên game hiện lên ở màn mở đầu. Tôn trọng prefers-reduced-motion.

## Câu chữ
Ngắn, tiếng Việt thường ngày, giữ thuật ngữ tiếng Anh in trên buồng lái (FLAPS, CONT). Nút ghi đúng việc sẽ xảy ra. Báo lỗi nói chuyện gì xảy ra và cách sửa.
