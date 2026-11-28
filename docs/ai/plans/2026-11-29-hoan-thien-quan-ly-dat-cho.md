# Hoàn thiện quản lý đặt chỗ

**Mục tiêu** Khách gửi và theo dõi yêu cầu đổi lịch hoặc hủy. Quản lý thấy hàng chờ, duyệt hoặc từ chối, và giữ nguyên lượt cũ nếu giờ mới hết bàn.

**Kiến trúc** Giữ phiên khách, quyền vận hành, phiên bản và giao dịch phân bàn hiện có. Migration mới lưu yêu cầu, quyết định và khóa gửi lại. Frontend dùng React Query qua lớp API.

**Căn cứ** [Đề gốc](../../requirements/yeu-cau-de-tai.txt), [phạm vi demo](../../design/2026-11-28-phan-tich-de-tai.md), [API đã chốt](../../design/2026-11-28-thiet-ke-api.md).

## Thứ tự triển khai

- [x] **1. Lưu và xử lý yêu cầu.** Thêm migration `0005_reservation_changes` và API. Dùng `reservations.write_changes` cho người duyệt. Khóa trên lượt và kiểm cả phiên bản yêu cầu lẫn phiên bản lượt khi duyệt. Ca tích hợp bao phủ quyền chủ lượt, CSRF, gửi lại, xung đột lịch, hủy và từ chối.
- [x] **2. Ghép giao diện khách và vận hành.** Trang kết quả có form đổi/hủy và lịch sử. Danh sách vận hành có bộ lọc yêu cầu chờ. Kiểm bằng trình duyệt với hai vai trò, gồm từ chối một khung kín, duyệt lịch thay thế và hủy giải phóng bàn.
- [x] **3. Quản lý danh mục thực đơn.** Nối màn danh mục với GET/POST/PATCH và quyền quản lý. Kiểm bằng trình duyệt việc thêm, đổi tên, ẩn danh mục và hiển thị món tương ứng ở thực đơn khách và vận hành.
- [x] **4. Nghiệm thu trên máy.** Chạy migration từ PostgreSQL rỗng, Ruff, 24 ca pytest, lint, 6 ca kiểm thử giao diện lớp API, typecheck và build. Ca tích hợp đối chiếu cả phiếu bếp và cọc đã xác minh sau khi đổi lịch.
- [ ] **5. Nghiệm thu công khai.** Đặt cấu hình của môi trường Vercel, URL HTTPS của FastAPI có PostgreSQL, Groq và VietQR đã duyệt. Chạy lại luồng qua URL công khai. Đã kiểm cấu hình rewrite Vercel với origin thử nghiệm trên máy.

Nhánh Git `feature/reservation-changes`. Với lượt chờ, đổi lịch giữ nguyên hạn giữ bàn và hạn cọc ban đầu. Với lượt đã xác minh, cọc đi cùng mã đặt bàn. Hủy giải phóng bàn và đóng phiếu bếp, khoản đã xác minh giữ lịch sử để nhà hàng xử lý theo chính sách. Tra cứu khác thiết bị vẫn theo phiên hoặc tài khoản đã sở hữu lượt theo cơ chế hiện có.
