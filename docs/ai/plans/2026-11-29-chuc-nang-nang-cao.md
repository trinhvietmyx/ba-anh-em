# Triển khai ba chức năng nâng cao

**Mục tiêu** Khách gửi yêu cầu đặt tiệc, đánh giá sau khi dùng bữa và dùng trợ lý Groq tra cứu trực tiếp dữ liệu nhà hàng.

**Thiết kế** Thêm migration cho yêu cầu tiệc và đánh giá. Duyệt tiệc phân đủ ghế bằng giao dịch đặt bàn hiện có. Quyền duyệt thuộc quản lý và quản trị. Chatbot chỉ gọi công cụ đọc hoặc chuẩn bị nháp. Lượt đặt đi qua API xác nhận hiện có.

**Đề bài** [Yêu cầu gốc](../../requirements/yeu-cau-de-tai.txt) và [thiết kế API](../../design/2026-11-28-thiet-ke-api.md#làm-thêm-và-ghép-client).

- [x] Đặt tiệc. Kiểm gửi lại, xem riêng, quyền duyệt, tranh sức chứa và đổi lịch cho cả nhóm. Trình duyệt tạo tiệc 12 khách và xác nhận đã phân hai bàn sau khi duyệt.
- [x] Đánh giá. Kiểm phiên không sở hữu lượt, lượt chưa hoàn thành, gửi trùng và bài chờ duyệt. Trình duyệt xác nhận bài xuất hiện sau khi quản lý công bố.
- [x] Tool Calling. Groq thật chọn `search_menu` và `prepare_booking`. Kiểm thử bảo đảm công cụ tạo nháp cho đúng phiên, API đặt bàn vẫn kiểm xác nhận, và dữ liệu liên hệ được lọc trước khi gửi Groq.
- [x] Kiểm tra migration trên PostgreSQL riêng, Ruff, 28 ca pytest, 6 ca frontend, lint, typecheck và build.

Tiệc nhận từ 10 đến 100 khách trong khung giờ phục vụ 60 ngày tới. Khi quản lý duyệt, hệ thống giữ đủ bàn trong 90 phút. Thanh toán tiệc xử lý riêng. Chủ lượt đã hoàn thành có thể đánh giá. Phiên khách còn dữ liệu trình duyệt được kéo dài đến 14 ngày sau lịch đã đặt để xem phản hồi và gửi đánh giá.

Khi triển khai phiên bản này, chạy `alembic upgrade head` để áp dụng `0006_events_reviews` trước khi cập nhật FastAPI. Groq dùng mô hình có Tool Calling, đã thử với `qwen/qwen3.8-27b`. Trang khách ở `/dat-tiec` và `/danh-gia`, trang quản lý ở `/van-hanh/dat-tiec` và `/van-hanh/danh-gia`.
