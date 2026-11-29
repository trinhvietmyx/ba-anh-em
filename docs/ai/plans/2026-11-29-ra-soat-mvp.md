# Rà soát và hoàn thiện chức năng bắt buộc

**Mục tiêu** Đối chiếu nhánh `main` tại `228c1dc` với đề gốc và sửa sai lệch trong luồng bếp, sơ đồ bàn và báo cáo.

**Căn cứ** [Đề gốc](../../requirements/yeu-cau-de-tai.txt) và [yêu cầu báo cáo cuối kỳ](../../reports/yeu-cau-bao-cao-cuoi-ky.txt).

## Đối chiếu chức năng

- **Thực đơn.** Có trang công khai, quản lý món và danh mục. Món hoặc danh mục ẩn được lọc khỏi danh sách công khai và không thể đặt trước.
- **Đặt bàn.** Web và chat dùng cùng API tạo lượt. API kiểm ngày, giờ và số khách bằng dữ liệu bàn. PostgreSQL có ràng buộc chống trùng khoảng giữ hoặc đặt cho cùng bàn. Không giới hạn giờ truy cập website theo giờ mở cửa của nhà hàng.
- **Món và cọc.** Khách lưu món theo lượt, xem VietQR, hạn và nội dung chuyển khoản. Nhân viên đối chiếu thủ công. Bộ kiểm thử bao gồm giao dịch đúng, sai và đến trễ.
- **Bếp.** Có phiếu theo ngày và ca, số lượng, ghi chú và trạng thái chuẩn bị. Bản sửa giữ phiếu đã chuyển bếp khi khách bỏ hết món hoặc lượt đặt bị hủy.
- **Sơ đồ bàn.** Có sơ đồ theo ca, trạng thái và xếp bàn. Bản sửa chặn cập nhật bàn làm mất bàn đã giữ hoặc làm thiếu chỗ cho lượt đã xếp.
- **Quản lý đặt chỗ.** Có tìm kiếm, đổi hoặc hủy, xếp bàn và cập nhật phục vụ. No-show có xác nhận riêng và chỉ cho lượt đã xác nhận sau khi kết thúc khung.
- **Báo cáo.** Có kỳ ngày, tuần và tháng, theo dõi lượt, no-show, cọc xác minh, sử dụng bàn và món. Bản sửa dùng cùng danh sách bàn đang hoạt động cho cả hai vế của tỷ lệ sử dụng. Tỷ lệ lịch sử theo cấu hình bàn tại từng ngày và cách xác định doanh thu thực thu cần thêm dữ liệu nghiệp vụ.
- **Chatbot Groq và demo.** Có tư vấn món và đặt bàn qua chat. Ba chức năng nâng cao gồm đặt tiệc, đánh giá và Tool Calling đã được thử trên Vercel trong bản trước.

## Phần mở rộng còn thiếu

- Hồ sơ nhóm có tài khoản khách và lịch sử theo tài khoản. Backend có API đăng ký và đăng nhập khách. Website hiện chủ yếu dùng phiên khách và mã lượt.
- Đặt tiệc đã tự ghép bàn khi duyệt. Luồng gán lại bàn thủ công hiện xử lý một bàn cho mỗi lượt.

## Thứ tự thực hiện

### 1. Giữ thông tin hủy trên phiếu bếp

- [x] Thêm kiểm thử API cho phiếu đã chuyển bếp khi bỏ hết món, khi hủy cả lượt và khi thêm lại món. Kiểm tra bộ lọc phiếu thay đổi và phiếu đã phát sinh trước bản sửa.
- [x] Sửa `backend/app/repositories/reservations.py` và `backend/app/services/reservations.py`. Giữ dấu vết chuyển bếp, trả trạng thái `cancelled` và chỉ trả món cần nấu cho phiếu còn hiệu lực. Nhận diện dữ liệu cũ qua lịch sử thay đổi.

### 2. Chặn cập nhật bàn làm hỏng lượt đang được xếp

- [x] Thêm kiểm thử API cho thao tác ngừng hoạt động hoặc giảm sức chứa xuống dưới số khách. Kiểm tra sơ đồ vẫn thấy bàn và quản lý có thể cập nhật sau khi giải phóng lượt.
- [x] Sửa `backend/app/services/catalog.py` và repository phù hợp. Dùng chung thứ tự khóa của luồng cấp bàn. Trả `409` kèm lý do khi thay đổi có xung đột.

### 3. Đồng nhất phạm vi tính tỷ lệ sử dụng bàn

- [x] Kiểm thử báo cáo khi một lượt hoàn thành dùng bàn đã ngừng hoạt động. Giữ lượt trong số liệu đặt chỗ và loại bàn khỏi cả hai vế của tỷ lệ sử dụng.
- [x] Sửa truy vấn `table_use` và mô tả chỉ số trên màn báo cáo. Dùng số bàn đang hoạt động ở thời điểm xem báo cáo và thời lượng đã xếp trong kỳ.

### 4. Chạy nghiệm thu

- [x] PostgreSQL cô lập chạy đạt 34 ca pytest. Ruff và định dạng các tệp Python đã sửa đều đạt.
- [x] Frontend đạt 6 ca kiểm thử, kiểm kiểu, ESLint và build Vite.
- [x] Demo hiện tại và các đường dẫn API công khai đã kiểm trả HTTP 200. Các ca hồi quy của bản sửa chạy tại máy.

## Bàn giao học phần

- GitHub và URL Vercel đã có. Trong kho còn thiếu bằng chứng cho liên kết Jira, lịch MS Project, slide, video, gói ZIP bàn giao và báo cáo Word/PDF đủ 10 chương. Hồ sơ nhóm có WBS Excel và các bản phát biểu hiện có.
- Danh mục và mẫu D01–D27, mục nộp và ngày trình bày giữa kỳ **chưa rõ**. Đề gốc ghi hạn giữa kỳ 14/12/2026 và cuối kỳ 14/01/2027. Dùng thử tại nhà hàng đang được đề bài tạm hoãn.
