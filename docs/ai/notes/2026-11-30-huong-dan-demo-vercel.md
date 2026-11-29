# Hướng dẫn demo và nghiệm thu trên Vercel

<a name="demo-van-hanh"></a>

## Demo bếp, sơ đồ bàn và báo cáo trên Vercel

Dùng dữ liệu thử và tài khoản quản lý do nhóm cấp. Tạo một yêu cầu tiệc ở khung giờ tương lai, duyệt yêu cầu rồi lưu mã, ngày và giờ của lượt đặt. Giữ phiên trình duyệt của khách để sửa món trên đúng lượt. Luồng duyệt tiệc tạo lượt đã xác nhận để thử ngay phần bếp. [Các bước đặt tiệc](#demo-nang-cao) · [Đăng nhập vận hành](https://ba-anh-em-hutech-demo.vercel.app/van-hanh/dang-nhap)

### Chuẩn bị bếp

1. Từ kết quả đặt bàn, chọn **Chọn món trước**, thêm 2 phần của một món rồi bấm **Lưu món**. Trên màn hình bếp, chọn đúng ngày và giờ. Phiếu theo mã lượt sẽ hiện **Chờ chuẩn bị**. [Chuẩn bị bếp](https://ba-anh-em-hutech-demo.vercel.app/van-hanh/chuan-bi-bep)
2. Từ kết quả đặt bàn, mở **Sửa món đặt trước**, bấm nút **−** đến khi số lượng về 0 rồi bấm **Lưu món**. Tải lại trang bếp và bật **Chỉ xem món đổi sau khi chốt**. Phiếu vẫn hiện **Đã hủy** và ghi **Bỏ 2 phần**.
3. Thêm lại món và lưu để phiếu về **Chờ chuẩn bị**. Giữ lượt đã xác nhận để thử sơ đồ bàn. Sau khi thử sơ đồ, hủy lượt thử và tải lại trang bếp để kiểm tra phiếu vẫn hiện **Đã hủy**.

### Sơ đồ bàn

1. Chọn ngày và giờ của lượt thử. Tìm bàn có mã lượt tương ứng và kiểm tra trạng thái **Đã đặt**. [Sơ đồ bàn](https://ba-anh-em-hutech-demo.vercel.app/van-hanh/so-do-ban)
2. Dùng tài khoản Quản lý, mở **Danh mục bàn** và bấm **Sửa** ở bàn dành riêng cho lượt thử. Bỏ chọn **Đang hoạt động** rồi bấm **Lưu bàn**. Hệ thống yêu cầu chuyển lượt sang bàn khác trước khi tắt bàn. Tải lại sơ đồ và kiểm tra bàn vẫn hiện **Đã đặt**. [Danh mục bàn](https://ba-anh-em-hutech-demo.vercel.app/van-hanh/so-do-ban/danh-muc)
3. Tìm đúng mã lượt thử, chọn **Hủy lượt đặt** và nhập lý do. Quay lại sơ đồ ở cùng khung giờ để kiểm tra bàn đã được giải phóng khỏi lượt đó. [Danh sách đặt chỗ](https://ba-anh-em-hutech-demo.vercel.app/van-hanh/dat-cho)

### Báo cáo

1. Đặt **Từ ngày** và **Đến ngày** bằng ngày phục vụ của lượt thử, rồi chọn **Nhóm theo → Ngày**. Đối chiếu các thẻ **Lượt đặt**, **Sử dụng bàn** và dòng **Đã hủy** trong bảng trạng thái. [Báo cáo](https://ba-anh-em-hutech-demo.vercel.app/van-hanh/bao-cao)
2. Chọn **Tuần** hoặc **Tháng** để xem cách gộp số liệu. Chỉ số **Sử dụng bàn** tính thời lượng đã xếp trong kỳ trên các bàn đang hoạt động.
3. Đối chiếu với ca kiểm thử trên Vercel. Khi thêm một lượt hoàn thành gắn với bàn đã ngừng hoạt động, tổng lượt và số lượt hoàn thành tăng 1, còn tỷ lệ sử dụng bàn giữ nguyên. [Ca kiểm thử báo cáo](../../../backend/tests/test_required_workflows.py)

<a name="demo-doi-vai-tro-va-danh-muc-ban"></a>

## Demo đổi vai trò và quản lý danh mục bàn trên Vercel

### Đổi vai trò của tài khoản đã cấp

1. Đăng nhập bằng tài khoản **Quản trị viên** do nhóm cấp. Trong **Tài khoản → Tài khoản nhân viên**, tìm tài khoản thử đang có vai trò **Nhân viên**, rồi bấm **Đổi vai trò**. Hệ thống ẩn nút đổi vai trò trên tài khoản đang dùng để đăng nhập. [Trang Tài khoản](https://ba-anh-em-hutech-demo.vercel.app/van-hanh/tai-khoan)
2. Chọn **Quản lý**, bấm **Lưu vai trò** và kiểm tra vai trò mới trong danh sách.
3. Dùng cửa sổ riêng tư để đăng nhập bằng tài khoản vừa đổi. Kiểm tra tài khoản mở được **Sơ đồ bàn → Danh mục bàn** và không có quyền vào **Tài khoản**. Sau khi thử, dùng phiên Quản trị viên để trả tài khoản thử về vai trò ban đầu. [Đăng nhập vận hành](https://ba-anh-em-hutech-demo.vercel.app/van-hanh/dang-nhap)

### Thêm và sửa bàn

1. Dùng tài khoản **Quản lý** hoặc **Quản trị viên**, mở **Sơ đồ bàn → Danh mục bàn** và bấm **Thêm bàn**. [Danh mục bàn](https://ba-anh-em-hutech-demo.vercel.app/van-hanh/so-do-ban/danh-muc)
2. Nhập mã thử chưa dùng, ví dụ `DEMO-01`, chọn một khu vực và nhập sức chứa **4**. Bỏ chọn **Đang hoạt động** để bàn thử không được dùng để nhận đặt chỗ, rồi bấm **Lưu bàn**.
3. Tìm đúng mã bàn, bấm **Sửa**, đổi sức chứa thành **6** và bấm **Lưu bàn**. Tải lại trang để kiểm tra bàn vẫn hiển thị **6 chỗ** và **Ngừng hoạt động**.

<a name="demo-nang-cao"></a>

## Demo ba chức năng nâng cao

Cả ba luồng đã được kiểm tra trên Vercel. Dùng dữ liệu thử và giữ nguyên phiên trình duyệt của khách để mở lại lượt vừa tạo. Các bước duyệt cần tài khoản quản lý hoặc quản trị viên do nhóm cấp riêng. [Đăng nhập vận hành](https://ba-anh-em-hutech-demo.vercel.app/van-hanh/dang-nhap)

### 1. Đặt tiệc và sự kiện

1. Chọn ngày và giờ phục vụ, nhập 12 khách, dịp tổ chức và thông tin liên hệ thử. Bấm **Gửi yêu cầu đặt tiệc**. Yêu cầu hiện **Chờ xử lý**. [Trang đặt tiệc](https://ba-anh-em-hutech-demo.vercel.app/dat-tiec)
2. Trong khu vực vận hành, mở đúng yêu cầu vừa gửi và bấm **Duyệt tiệc**. Khi đủ chỗ, hệ thống tạo lượt đặt đã xác nhận và tự ghép bàn. Lượt thử 12 khách trên Vercel được ghép 2 bàn. [Quản lý yêu cầu đặt tiệc](https://ba-anh-em-hutech-demo.vercel.app/van-hanh/dat-tiec)
3. Về trang khách, tải lại và mở liên kết **Xem lượt** trên yêu cầu **Đã duyệt** để lấy mã lượt cho bước đánh giá.

### 2. Đánh giá nhà hàng

1. Tìm lượt vừa duyệt theo mã. Mở chi tiết rồi lần lượt chọn **Ghi nhận khách đã đến** và **Hoàn tất phục vụ**. [Danh sách đặt chỗ](https://ba-anh-em-hutech-demo.vercel.app/van-hanh/dat-cho)
2. Trong phiên khách, mở lại kết quả đặt bàn, chọn **Đánh giá nhà hàng**, chấm 5 sao, nhập nhận xét thử và bấm **Gửi đánh giá**. Bài ở trạng thái **Chờ kiểm duyệt**.
3. Quản lý chọn **Công bố**. Tải lại trang công khai để thấy bài. Khi thử xong, chọn bộ lọc **Đã công bố**, nhập lý do rồi bấm **Ẩn đánh giá**. [Quản lý đánh giá](https://ba-anh-em-hutech-demo.vercel.app/van-hanh/danh-gia) · [Đánh giá công khai](https://ba-anh-em-hutech-demo.vercel.app/danh-gia)

### 3. Groq Tool Calling

1. Bấm **Mở trợ lý AI** và gửi “Gợi ý 2 món gà có trong thực đơn dưới 400.000 đồng.” Groq gọi `search_menu`. Câu trả lời hiển thị món và giá từ thực đơn. [Trang chủ demo](https://ba-anh-em-hutech-demo.vercel.app/)
2. Gõ **Đặt bàn**, chọn ngày, số khách và giờ còn trống. Nhập liên hệ thử rồi bấm **Xem lại yêu cầu** để xem nháp. Khi khách bấm **Xác nhận gửi yêu cầu**, hệ thống kiểm tra lại nháp qua Groq rồi gửi yêu cầu đặt bàn.

<a name="demo-tai-khoan-va-ban-tiec"></a>

## Demo tài khoản khách, lịch sử đặt bàn và xếp lại bàn tiệc

### Tài khoản khách

1. Mở trang **Tài khoản khách**. Bấm **Đăng ký**, điền tên, tên đăng nhập, mật khẩu thử và ô **Nhập lại mật khẩu** rồi bấm **Tạo tài khoản**. Sau thông báo thành công, đăng nhập với tài khoản vừa tạo. [Trang tài khoản](https://ba-anh-em-hutech-demo.vercel.app/tai-khoan)
2. Thử **Đổi mật khẩu** bằng cách nhập mật khẩu hiện tại và mật khẩu mới, rồi bấm **Lưu mật khẩu**. Chọn **Đăng xuất** và đăng nhập lại bằng mật khẩu mới.

### Lịch sử đặt bàn

1. Khi đang đăng nhập, chọn ngày, giờ còn bàn và số khách. Điền liên hệ thử, bấm **Gửi yêu cầu đặt bàn** và lưu mã lượt trên trang kết quả. [Đặt bàn](https://ba-anh-em-hutech-demo.vercel.app/dat-ban)
2. Về **Tài khoản → Lịch sử đặt bàn**, tìm mã vừa tạo và bấm **Xem lượt** để mở chi tiết.
3. Mở trang tài khoản trong cửa sổ riêng tư và đăng nhập cùng tài khoản. Kiểm tra lượt đặt vẫn xuất hiện trong lịch sử và mở được chi tiết. [Trang tài khoản](https://ba-anh-em-hutech-demo.vercel.app/tai-khoan)

### Xếp lại nhiều bàn cho tiệc

1. Gửi và duyệt một yêu cầu tiệc thử cho 12 khách ở khung giờ tương lai. Dùng tài khoản quản lý, tìm mã lượt trong **Đặt chỗ**, mở chi tiết rồi bấm **Mở sơ đồ phân bàn**. [Cách tạo và duyệt tiệc](#demo-nang-cao) · [Danh sách đặt chỗ](https://ba-anh-em-hutech-demo.vercel.app/van-hanh/dat-cho)
2. Bấm lại bàn đang chọn để bỏ chọn, rồi chọn các bàn trống muốn ghép. Xem mục **Sức chứa phương án**. Khi thiếu chỗ, hệ thống hướng dẫn chọn thêm bàn và khóa nút lưu.
3. Bấm **Lưu phương án** khi đủ chỗ, rồi tải lại để kiểm tra các bàn đã lưu. Ca kiểm thử trên Vercel đã lưu 2 bàn đủ 16 chỗ cho tiệc 12 khách. Sau khi thử, dùng **Hủy lượt đặt** trong chi tiết lượt thử để giải phóng bàn. [Sơ đồ bàn](https://ba-anh-em-hutech-demo.vercel.app/van-hanh/so-do-ban)

<a name="nghiem-thu-vercel"></a>

### Nghiệm thu cuối trên Vercel

Ngày **30/11/2026**, bản ứng dụng tại commit `1e349c8` đạt các ca nghiệm thu cho chức năng bắt buộc và cả ba chức năng nâng cao. Phần mềm sẵn sàng demo và nộp mã nguồn. [Demo công khai](https://ba-anh-em-hutech-demo.vercel.app/) · [Phiên bản được nghiệm thu](https://github.com/trinhvietmyx/ba-anh-em/commit/1e349c8d9e1776d4c8feabd3d8816cdd30ef0ec4) · [Đề tài gốc](../../requirements/yeu-cau-de-tai.txt)

#### Frontend

- **6 bài kiểm thử cục bộ** đạt. ESLint, kiểm tra kiểu TypeScript và build Vite đều đạt.
- Trên demo, khách đặt bàn theo giờ và số người mà không cần tài khoản, đặt món trước, xem mã VietQR và tra cứu lượt đặt. Trang vận hành hiển thị đúng bàn đã xếp, tiến độ bếp và báo cáo. [Demo vận hành](#demo-van-hanh)
- Admin đổi tài khoản thử từ Nhân viên sang Quản lý. Tài khoản đó thêm được bàn 4 chỗ và sửa thành 6 chỗ. Lịch sử đặt bàn còn truy cập được trong phiên mới và phương án xếp lại 2 bàn cho tiệc 12 khách lưu đúng. [Đổi vai trò và danh mục bàn](#demo-doi-vai-tro-va-danh-muc-ban) · [Tài khoản và xếp bàn tiệc](#demo-tai-khoan-va-ban-tiec)

#### Backend

- **39 bài kiểm thử FastAPI** với PostgreSQL cục bộ đạt. API trên Vercel đã xác nhận tạo, sửa, công bố và ẩn món, duyệt đổi giờ, duyệt hủy và cập nhật báo cáo.
- Groq đã gọi `search_menu` để gợi ý hai món và `check_availability` khi đặt bàn. Lượt tạo qua chat được ghi nhận với nguồn `chat`. Luồng nâng cao còn xác nhận duyệt tiệc và ghép bàn, công bố rồi ẩn đánh giá. [Demo ba chức năng nâng cao](#demo-nang-cao)
- VietQR hiển thị đúng số tiền và nội dung chuyển khoản. Khi đối chiếu thủ công bằng giao dịch mô phỏng, API trả `409` với số tiền sai và xác nhận lượt khi số tiền khớp.

#### Cơ sở dữ liệu

- PostgreSQL trên Neon đã áp dụng migration `0006_events_reviews`, có **30 bàn hoạt động** và **64 món công khai**. [Kiểm tra kết nối API](https://ba-anh-em-hutech-demo.vercel.app/api/v1/health/ready)
- Ràng buộc chống trùng bàn hoạt động trên môi trường demo. Hai yêu cầu đồng thời tranh bàn cuối trả một `201` và một `409`. Ca no-show yêu cầu xác nhận, giải phóng bàn và tăng đúng một lượt trong báo cáo. Dữ liệu nghiệp vụ thử đã được dọn sau khi kiểm tra.

Loại gói tài khoản Groq chưa được đối chiếu. Việc dùng thử tại nhà hàng vẫn được hoãn theo đề gốc.
