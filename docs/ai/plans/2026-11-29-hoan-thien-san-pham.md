# Hoàn thiện luồng khách và xếp bàn tiệc

**Mục tiêu** Nối tài khoản khách với lịch sử đặt bàn và cho phép vận hành xếp lại nhiều bàn cho lượt tiệc.

**Căn cứ** [Đề gốc](../../requirements/yeu-cau-de-tai.txt) và [kết quả rà soát MVP](2026-11-29-ra-soat-mvp.md). Hai luồng bổ sung hoàn thiện trải nghiệm sau khi các chức năng đề gốc đã có bản demo.

## Tài khoản khách và lịch sử

- [x] Viết ca kiểm tra đăng nhập, phân trang lịch sử, quyền theo chủ lượt và đăng nhập trên thiết bị khác.
- [x] Thêm `GET /api/v1/customer/reservations` có phân trang, lấy lượt do tài khoản đặt và lượt đang được phiên cấp quyền. Lượt khách vãng lai tiếp tục theo quyền của phiên hiện tại.
- [x] Nối màn `/tai-khoan` với đăng ký, đăng nhập, đổi mật khẩu, đăng xuất và lịch sử. Đổi mật khẩu dùng phiên khách ngay cả khi trình duyệt cũng có phiên vận hành.

## Xếp lại bàn tiệc

- [x] Viết ca kiểm tra đủ chỗ, trùng bàn, bảng bàn sau thao tác lỗi và giới hạn một bàn của lượt thường.
- [x] Mở rộng API phân bàn hiện có cho lượt tiệc. Kiểm tổng sức chứa và lưu phân bàn trong một giao dịch. Trả cờ lượt tiệc trong dữ liệu sơ đồ.
- [x] Nối chọn nhiều bàn và tổng số chỗ trên sơ đồ. Lượt thường giữ cách chọn một bàn.

## Nghiệm thu

- [x] 37 ca backend trên PostgreSQL và 6 ca frontend đều đạt. Ruff, ESLint, kiểm kiểu và build cũng đạt.
- [x] Trình duyệt xác nhận đăng ký, đăng nhập, mở chi tiết từ lịch sử, đổi mật khẩu và đăng xuất. Sơ đồ chặn phương án thiếu chỗ rồi lưu hai bàn đủ 16 chỗ cho tiệc 12 khách.
