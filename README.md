<p align="center">
  <img src="docs/design/banner/ba-anh-em.webp" alt="Nhà hàng món Việt Ba Anh Em — đặt bàn, chọn món trước và vận hành nhà hàng" width="1200">
</p>

<h1 align="center">Nhà hàng Ba Anh Em</h1>

<p align="center">Website đặt bàn, chọn món trước và quản lý phục vụ tại nhà hàng món Việt.</p>

<p align="center">
  <strong><a href="https://ba-anh-em-hutech-demo.vercel.app/">Mở demo trên Vercel</a></strong> ·
  <strong><a href="https://ba-anh-em-hutech-demo.vercel.app/van-hanh/dang-nhap">Đăng nhập vận hành</a></strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-167D91?logo=react&amp;logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/Vite-8-6752A3?logo=vite&amp;logoColor=white" alt="Vite 8">
  <img src="https://img.shields.io/badge/FastAPI-Python-367D67?logo=fastapi&amp;logoColor=white" alt="FastAPI với Python">
  <img src="https://img.shields.io/badge/PostgreSQL-Database-41698B?logo=postgresql&amp;logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/Groq-Tr%E1%BB%A3%20l%C3%BD%20AI-A73C27" alt="Trợ lý AI qua Groq">
</p>

<p align="center">
  <a href="#demo">Xem hành trình</a> ·
  <a href="#demo-van-hanh">Demo vận hành</a> ·
  <a href="#demo-doi-vai-tro-va-danh-muc-ban">Đổi vai trò và danh mục bàn</a> ·
  <a href="#demo-nang-cao">Demo nâng cao</a> ·
  <a href="#demo-tai-khoan-va-ban-tiec">Tài khoản và xếp bàn tiệc</a> ·
  <a href="#giao-dien">Bộ ảnh giao diện</a> ·
  <a href="#cai-dat">Chạy trên máy</a> ·
  <a href="#kien-truc">Kiến trúc</a> ·
  <a href="#api">API</a> ·
  <a href="#nghiem-thu-vercel">Nghiệm thu Vercel</a> ·
  <a href="#ho-so">Hồ sơ đồ án</a>
</p>

---

<a name="demo"></a>

## Từ lúc đặt bàn đến khi bếp chuẩn bị

Khách chọn khung giờ còn bàn, đặt món trước và theo dõi cọc theo mã lượt. Nhân viên xem lượt trên sơ đồ bàn, đối chiếu cọc và chuyển thông tin món cho bếp. Quản lý xem số lượt, tình trạng sử dụng bàn, cọc đã xác minh và món được đặt nhiều trong từng kỳ.

<table>
  <tr>
    <th>Chọn khung giờ</th>
    <th>Chọn món trước</th>
    <th>Sơ đồ bàn theo khung giờ</th>
  </tr>
  <tr>
    <td align="center"><a href="docs/design/screenshots/readme/04-chon-khung-gio.jpg"><img src="docs/design/screenshots/readme/04-chon-khung-gio.jpg" alt="Chọn khung giờ" width="265"></a></td>
    <td align="center"><a href="docs/design/screenshots/readme/07-chon-mon-truoc.jpg"><img src="docs/design/screenshots/readme/07-chon-mon-truoc.jpg" alt="Chọn món trước" width="265"></a></td>
    <td align="center"><a href="docs/design/screenshots/readme/12-so-do-ban.jpg"><img src="docs/design/screenshots/readme/12-so-do-ban.jpg" alt="Sơ đồ bàn theo khung giờ" width="265"></a></td>
  </tr>
</table>

**Thử một lượt hoàn chỉnh**

1. Vào **Đặt bàn**, chọn ngày, giờ, số khách và gửi yêu cầu. Bạn cũng có thể mở **Trợ lý AI** để hỏi món rồi đặt bàn trong hội thoại. Lưu mã lượt hoặc mở lại kết quả trong cùng phiên.
2. Mở **Chọn món trước**, thêm món rồi lưu. Trên trang **Đặt cọc VietQR**, chọn **Tạo mã VietQR** để xem mã QR 200.000 ₫, hạn cọc và nội dung chuyển khoản riêng của lượt đặt.
3. Đăng nhập vận hành bằng tài khoản có quyền. Mở **Đặt chỗ** và **Sơ đồ bàn** theo ngày, giờ của lượt vừa tạo. Ở **Đối chiếu cọc**, kiểm tra bằng chứng giao dịch rồi lưu kết quả.
4. Mở **Chuẩn bị bếp** để đổi tiến độ phiếu. Dùng **Báo cáo** để xem lại lượt và tiền cọc trong kỳ.

| Vai trò | Chức năng chính |
| --- | --- |
| Khách hàng | Xem thực đơn, đặt bàn trên web hoặc qua chat, chọn món trước, xem lịch sử đặt bàn và cọc, gửi yêu cầu tiệc và đánh giá sau khi dùng bữa |
| Nhân viên | Theo dõi lượt, phân bàn, cập nhật phục vụ và đối chiếu cọc theo quyền |
| Bếp | Xem phiếu đặt món theo ca và cập nhật tiến độ chuẩn bị |
| Quản lý | Cập nhật thực đơn và danh mục bàn, duyệt yêu cầu và xếp bàn tiệc, kiểm duyệt đánh giá, theo dõi phục vụ và xem báo cáo |
| Quản trị viên | Có các quyền của Quản lý, đồng thời cấp, duyệt và đổi vai trò tài khoản nhân viên |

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
3. Đối chiếu với ca kiểm thử trên Vercel. Khi thêm một lượt hoàn thành gắn với bàn đã ngừng hoạt động, tổng lượt và số lượt hoàn thành tăng 1, còn tỷ lệ sử dụng bàn giữ nguyên. [Ca kiểm thử báo cáo](backend/tests/test_required_workflows.py)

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

<a name="giao-dien"></a>

## Bộ ảnh giao diện

Ảnh chụp ứng dụng chạy với FastAPI, PostgreSQL và dữ liệu minh họa. Ảnh VietQR chứa mã dùng để trình diễn. Nhấp ảnh để mở bản đầy đủ.

[![Trang chủ Nhà hàng Ba Anh Em](docs/design/screenshots/readme/01-trang-chu.jpg)](docs/design/screenshots/readme/01-trang-chu.jpg)

<details>
<summary><strong>Khách hàng · Thực đơn và đặt chỗ</strong></summary>

<table>
  <tr>
    <th>Thực đơn</th>
    <th>Chi tiết món</th>
  </tr>
  <tr>
    <td align="center"><a href="docs/design/screenshots/readme/02-thuc-don.jpg"><img src="docs/design/screenshots/readme/02-thuc-don.jpg" alt="Thực đơn" width="448"></a></td>
    <td align="center"><a href="docs/design/screenshots/readme/03-chi-tiet-mon.jpg"><img src="docs/design/screenshots/readme/03-chi-tiet-mon.jpg" alt="Chi tiết món" width="448"></a></td>
  </tr>
  <tr>
    <th>Chọn khung giờ</th>
    <th>Kiểm tra trước khi gửi</th>
  </tr>
  <tr>
    <td align="center"><a href="docs/design/screenshots/readme/04-chon-khung-gio.jpg"><img src="docs/design/screenshots/readme/04-chon-khung-gio.jpg" alt="Chọn khung giờ" width="448"></a></td>
    <td align="center"><a href="docs/design/screenshots/readme/05-kiem-tra-yeu-cau.jpg"><img src="docs/design/screenshots/readme/05-kiem-tra-yeu-cau.jpg" alt="Kiểm tra trước khi gửi" width="448"></a></td>
  </tr>
  <tr>
    <th>Kết quả đặt bàn</th>
    <th>Chọn món trước</th>
  </tr>
  <tr>
    <td align="center"><a href="docs/design/screenshots/readme/06-ket-qua-dat-ban.jpg"><img src="docs/design/screenshots/readme/06-ket-qua-dat-ban.jpg" alt="Kết quả đặt bàn" width="448"></a></td>
    <td align="center"><a href="docs/design/screenshots/readme/07-chon-mon-truoc.jpg"><img src="docs/design/screenshots/readme/07-chon-mon-truoc.jpg" alt="Chọn món trước" width="448"></a></td>
  </tr>
  <tr>
    <th>VietQR minh họa</th>
    <th>Đặt bàn trong hội thoại</th>
  </tr>
  <tr>
    <td align="center"><a href="docs/design/screenshots/readme/08-dat-coc-minh-hoa.jpg"><img src="docs/design/screenshots/readme/08-dat-coc-minh-hoa.jpg" alt="VietQR minh họa" width="448"></a></td>
    <td align="center"><a href="docs/design/screenshots/readme/09-tro-ly-dat-ban.jpg"><img src="docs/design/screenshots/readme/09-tro-ly-dat-ban.jpg" alt="Đặt bàn trong hội thoại" width="448"></a></td>
  </tr>
</table>

</details>

<details>
<summary><strong>Nhân viên và bếp · Đặt chỗ, phân bàn, đối chiếu cọc</strong></summary>

<table>
  <tr>
    <th>Đăng nhập vận hành</th>
    <th>Danh sách đặt chỗ</th>
  </tr>
  <tr>
    <td align="center"><a href="docs/design/screenshots/readme/10-dang-nhap-van-hanh.jpg"><img src="docs/design/screenshots/readme/10-dang-nhap-van-hanh.jpg" alt="Đăng nhập vận hành" width="448"></a></td>
    <td align="center"><a href="docs/design/screenshots/readme/11-danh-sach-dat-cho.jpg"><img src="docs/design/screenshots/readme/11-danh-sach-dat-cho.jpg" alt="Danh sách đặt chỗ" width="448"></a></td>
  </tr>
  <tr>
    <th>Sơ đồ bàn theo khung giờ</th>
    <th>Chi tiết lượt đặt</th>
  </tr>
  <tr>
    <td align="center"><a href="docs/design/screenshots/readme/12-so-do-ban.jpg"><img src="docs/design/screenshots/readme/12-so-do-ban.jpg" alt="Sơ đồ bàn theo khung giờ" width="448"></a></td>
    <td align="center"><a href="docs/design/screenshots/readme/14-chi-tiet-luot-dat.jpg"><img src="docs/design/screenshots/readme/14-chi-tiet-luot-dat.jpg" alt="Chi tiết lượt đặt" width="448"></a></td>
  </tr>
  <tr>
    <th>Biểu mẫu đối chiếu cọc</th>
    <th>Phiếu chuẩn bị bếp</th>
  </tr>
  <tr>
    <td align="center"><a href="docs/design/screenshots/readme/13-doi-chieu-coc.jpg"><img src="docs/design/screenshots/readme/13-doi-chieu-coc.jpg" alt="Biểu mẫu đối chiếu cọc" width="448"></a></td>
    <td align="center"><a href="docs/design/screenshots/readme/15-chuan-bi-bep.jpg"><img src="docs/design/screenshots/readme/15-chuan-bi-bep.jpg" alt="Phiếu chuẩn bị bếp" width="448"></a></td>
  </tr>
</table>

</details>

<details>
<summary><strong>Quản lý và quản trị · Báo cáo, danh mục và quyền truy cập</strong></summary>

<table>
  <tr>
    <th>Báo cáo theo kỳ</th>
    <th>Quản trị thực đơn</th>
  </tr>
  <tr>
    <td align="center"><a href="docs/design/screenshots/readme/16-bao-cao.jpg"><img src="docs/design/screenshots/readme/16-bao-cao.jpg" alt="Báo cáo theo kỳ" width="448"></a></td>
    <td align="center"><a href="docs/design/screenshots/readme/17-quan-tri-thuc-don.jpg"><img src="docs/design/screenshots/readme/17-quan-tri-thuc-don.jpg" alt="Quản trị thực đơn" width="448"></a></td>
  </tr>
  <tr>
    <th>Duyệt tài khoản nhân sự</th>
    <th>Swagger API</th>
  </tr>
  <tr>
    <td align="center"><a href="docs/design/screenshots/readme/18-tai-khoan-nhan-su.jpg"><img src="docs/design/screenshots/readme/18-tai-khoan-nhan-su.jpg" alt="Duyệt tài khoản nhân sự" width="448"></a></td>
    <td align="center"><a href="docs/design/screenshots/readme/22-swagger-api.jpg"><img src="docs/design/screenshots/readme/22-swagger-api.jpg" alt="Swagger API" width="448"></a></td>
  </tr>
</table>

</details>

<details>
<summary><strong>Điện thoại · Trang chủ, thực đơn và đặt bàn</strong></summary>

<table>
  <tr>
    <th>Trang chủ</th>
    <th>Thực đơn</th>
    <th>Đặt bàn</th>
  </tr>
  <tr>
    <td align="center"><a href="docs/design/screenshots/readme/19-mobile-trang-chu.jpg"><img src="docs/design/screenshots/readme/19-mobile-trang-chu.jpg" alt="Trang chủ" width="220"></a></td>
    <td align="center"><a href="docs/design/screenshots/readme/20-mobile-thuc-don.jpg"><img src="docs/design/screenshots/readme/20-mobile-thuc-don.jpg" alt="Thực đơn" width="220"></a></td>
    <td align="center"><a href="docs/design/screenshots/readme/21-mobile-dat-ban.jpg"><img src="docs/design/screenshots/readme/21-mobile-dat-ban.jpg" alt="Đặt bàn" width="220"></a></td>
  </tr>
</table>

</details>

<a name="cai-dat"></a>

## Cài đặt và khởi chạy

Cần **Node.js 24.16 trở lên trong dòng 24**, **npm 11** và **Docker Compose**. Nếu đã có PostgreSQL, xem cách chạy FastAPI trực tiếp ở phần bên dưới.

### Chạy với Docker Compose

1. Sao chép [`.env.example`](.env.example) thành `.env` ở thư mục gốc và điền `POSTGRES_PASSWORD`. Đặt `DEMO_ACCOUNT_PASSWORD` có ít nhất 12 ký tự nếu cần sinh các tài khoản mẫu.
2. Khởi động PostgreSQL và FastAPI. Backend tự chạy migration Alembic và nạp dữ liệu mẫu.

   ```bash
   docker compose up -d --build
   ```

3. Mở terminal khác và chạy website.

   ```bash
   cd frontend
   npm ci
   npm run dev
   ```

<p align="center">
  <a href="http://127.0.0.1:5173/">Website khách hàng</a> ·
  <a href="http://127.0.0.1:5173/van-hanh/dang-nhap">Đăng nhập vận hành</a> ·
  <a href="http://127.0.0.1:8000/docs">Swagger</a>
</p>

<details>
<summary><strong>Chạy FastAPI trực tiếp với PostgreSQL sẵn có</strong></summary>

Vào `backend/`, tạo và kích hoạt môi trường Python riêng. Cấu hình `DATABASE_URL`, rồi chạy theo thứ tự sau.

```bash
python -m pip install -r requirements.txt
python -m alembic upgrade head
python -m app.db.seed
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

</details>

- Tài khoản mẫu dùng các tên `demo-employee`, `demo-kitchen`, `demo-manager` và `demo-admin`. Mật khẩu lấy từ giá trị đã dùng khi seed.
- Chạy `npm run dev -- --mode demo` trong `frontend/` để mở bản xem thử dùng dữ liệu mẫu.
- [Hướng dẫn cấu hình, tài khoản và cách kiểm thử trên máy](docs/ai/notes/2026-11-28-chay-mvp.md)

### Biến môi trường tích hợp

| Nhóm | Biến sử dụng |
| --- | --- |
| Database | `DATABASE_URL` hoặc nhóm `POSTGRES_*` khi dùng Docker Compose |
| Phiên web | `APP_ORIGIN` là origin của website. Đặt `COOKIE_SECURE=1` khi chạy qua HTTPS. |
| Groq | `GROQ_API_KEY` và `GROQ_MODEL` ở backend |
| VietQR | `VIETQR_BANK`, `VIETQR_ACCOUNT_NUMBER`, `VIETQR_ACCOUNT_NAME` và `VIETQR_DEPOSIT_AMOUNT` nếu thay mức cọc mẫu |
| Frontend | `BAE_API_ORIGIN` trỏ tới FastAPI. Proxy trên máy mặc định dùng cổng 8000. |

<a name="kien-truc"></a>

## Công nghệ và kiến trúc

```mermaid
flowchart LR
    Guest["Khách và nhân sự"] --> Web["React + Vite"]
    Web -->|"/api/v1"| API["FastAPI · Pydantic"]
    API --> DB[("PostgreSQL · Alembic")]
    API -->|"Tư vấn từ thực đơn"| Groq["Groq"]
    API -.->|"Cấp đường dẫn QR"| QR["VietQR"]
    Web -->|"Tải ảnh QR"| QR
```

### Luồng đặt bàn và xác nhận cọc

```mermaid
sequenceDiagram
    actor Khach as Khách
    participant API as FastAPI
    participant DB as PostgreSQL
    actor NV as Nhân viên
    Khach->>API: Kiểm tra khung, gửi yêu cầu đặt bàn
    API->>DB: Kiểm lại sức chứa và giữ bàn trong giao dịch
    DB-->>API: Bàn được giữ hoặc trả xung đột
    API-->>Khach: Mã đặt bàn và trạng thái
    Khach->>API: Lưu món và yêu cầu VietQR
    API-->>Khach: Số tiền, hạn cọc và mã tham chiếu
    NV->>API: Đối chiếu giao dịch
    API->>DB: Ghi kết quả và xác nhận lượt đủ điều kiện
```

- PostgreSQL kiểm soát các khoảng giữ bàn chồng giờ. Khóa idempotency giúp khôi phục kết quả khi khách gửi lại yêu cầu.
- Quyền vận hành được kiểm tra tại API. Yêu cầu ghi từ phiên đang đăng nhập kèm thông tin CSRF.
- Giá món và số tiền cọc lấy từ dữ liệu backend. Báo cáo tách tiền cọc đã xác minh khỏi giá trị món của lượt hoàn thành.

| Thư mục | Nội dung |
| --- | --- |
| [`frontend/`](frontend/) | Trang khách, khu vực vận hành và client API |
| [`backend/`](backend/) | FastAPI, nghiệp vụ, phân quyền, Alembic và pytest |
| [`database/seed/`](database/seed/) | Dữ liệu thực đơn mẫu |
| [`docs/`](docs/README.md) | Đề bài, hồ sơ, thiết kế và kế hoạch |

<a name="api"></a>

## API

Mở [Swagger trên máy](http://127.0.0.1:8000/docs) để xem schema và thử yêu cầu. Các đường dẫn dưới đây dùng tiền tố `/api/v1`.

| Method | Đường dẫn sau tiền tố | Chức năng |
| --- | --- | --- |
| GET | `/health/ready` | Kiểm tra kết nối và dữ liệu nền |
| GET | `/menu-items` | Đọc thực đơn công bố |
| GET | `/availability-slots` | Tra khung giờ theo ngày và số khách |
| POST | `/reservations` | Tạo lượt đặt bàn |
| PUT | `/reservations/{code}/preorders` | Lưu món đặt trước |
| POST | `/reservations/{code}/deposits` | Cấp khoản cọc và đường dẫn VietQR |
| POST | `/event-requests` | Gửi yêu cầu đặt tiệc |
| PATCH | `/ops/event-requests/{event_id}` | Xử lý yêu cầu đặt tiệc |
| POST | `/reservations/{code}/reviews` | Gửi đánh giá cho lượt đã hoàn thành |
| GET | `/reviews` | Xem đánh giá đã công bố |
| PATCH | `/ops/reviews/{review_id}` | Công bố hoặc ẩn đánh giá |
| POST | `/chat/messages` | Tra thực đơn và chuẩn bị nháp đặt bàn qua Groq Tool Calling |
| GET | `/ops/floorplans` | Xem sơ đồ bàn theo khung giờ |
| GET | `/ops/kitchen/preparations` | Đọc phiếu chuẩn bị bếp |
| GET | `/ops/reports` | Tổng hợp báo cáo theo kỳ |

[Đặc tả request, response, quyền và lỗi](docs/design/2026-11-28-thiet-ke-api.md)

<a name="kiem-thu"></a>

## Kiểm thử và triển khai

| Lớp | Lệnh kiểm tra |
| --- | --- |
| Frontend | `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` trong `frontend/` |
| Backend | Cài `requirements-dev.txt` rồi chạy `python -m ruff check .` và `python -m pytest` trong `backend/` |
| PostgreSQL | Đặt `TEST_DATABASE_URL` trỏ tới database kiểm thử. Bộ test tạo schema riêng để chạy migration và dữ liệu mẫu. |

Bộ test bao phủ khung giờ, phân quyền, đối chiếu cọc đúng hoặc đến trễ, ghép bàn khi duyệt tiệc, điều kiện gửi và công bố đánh giá, cùng ngữ cảnh xác nhận đặt qua chat. Các ca kiểm thử tự động của Groq dùng phản hồi giả lập.

Kiểm tra tích hợp trên PostgreSQL riêng xác nhận gửi lại cùng khóa trả cùng mã lượt, phiên khách khác nhận `404` và tổng tiền món được tính từ đơn giá tại backend.

<a name="nghiem-thu-vercel"></a>

### Nghiệm thu cuối trên Vercel

Ngày **30/11/2026**, bản ứng dụng tại commit `1e349c8` đạt các ca nghiệm thu cho chức năng bắt buộc và cả ba chức năng nâng cao. Phần mềm sẵn sàng demo và nộp mã nguồn. [Demo công khai](https://ba-anh-em-hutech-demo.vercel.app/) · [Phiên bản được nghiệm thu](https://github.com/trinhvietmyx/ba-anh-em/commit/1e349c8d9e1776d4c8feabd3d8816cdd30ef0ec4) · [Đề tài gốc](docs/requirements/yeu-cau-de-tai.txt)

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

Khi triển khai, chọn `frontend` làm Root Directory và đặt `BAE_API_ORIGIN` là origin HTTPS của FastAPI. FastAPI cần `APP_ORIGIN` trùng URL website và `COOKIE_SECURE=1`. [Hướng dẫn tích hợp và triển khai](docs/ai/notes/2026-11-28-chay-mvp.md#cấu-hình-tích-hợp)

<a name="ho-so"></a>

## Hồ sơ đồ án

- [Đề bài và mốc nộp](docs/requirements/yeu-cau-de-tai.txt) · [Yêu cầu báo cáo cuối kỳ](docs/reports/yeu-cau-bao-cao-cuoi-ky.txt) · [Hồ sơ nhóm NOOB](docs/reports/ho-so-du-an/)
- [Phân tích đề tài](docs/design/2026-11-28-phan-tich-de-tai.md) · [Thiết kế PostgreSQL và ERD](docs/design/2026-11-28-thiet-ke-co-so-du-lieu.md) · [Thiết kế API](docs/design/2026-11-28-thiet-ke-api.md)
- [Kế hoạch triển khai](docs/ai/plans/2026-11-28-ke-hoach-trien-khai.md) · [README của bản NestJS trong lịch sử Git](https://github.com/trinhvietmyx/ba-anh-em/blob/6434e5945b7cff8e81df6d0148dc070e7fd2d420/README.md)

**Nhóm NOOB** gồm Nguyễn Trường Thi, Phạm Phúc Thiện và Trịnh Viết Mỹ.

Giấy phép phông chữ được lưu tại [Be Vietnam Pro](frontend/licenses/Be-Vietnam-Pro-OFL.txt) và [Lora](frontend/licenses/Lora-OFL.txt).
