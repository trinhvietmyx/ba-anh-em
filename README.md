<p align="center">
  <img src="docs/design/banner/ba-anh-em.webp" alt="Nhà hàng món Việt Ba Anh Em — đặt bàn, chọn món trước và vận hành nhà hàng" width="1200">
</p>

<h1 align="center">Nhà hàng Ba Anh Em</h1>

<p align="center">Đặt bàn, chọn món trước và vận hành nhà hàng món Việt.</p>

<p align="center">
  <a href="https://ba-anh-em-hutech-demo.vercel.app/"><strong>Mở demo Vercel</strong></a> ·
  <a href="https://ba-anh-em-hutech-demo.vercel.app/van-hanh/dang-nhap"><strong>Đăng nhập vận hành</strong></a> ·
  <a href="#giao-dien">Giao diện</a> ·
  <a href="#kien-truc">Kiến trúc</a> ·
  <a href="#cai-dat">Chạy trên máy</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-167D91?logo=react&amp;logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/Vite-8-6752A3?logo=vite&amp;logoColor=white" alt="Vite 8">
  <img src="https://img.shields.io/badge/FastAPI-Python-367D67?logo=fastapi&amp;logoColor=white" alt="FastAPI với Python">
  <img src="https://img.shields.io/badge/PostgreSQL-Database-41698B?logo=postgresql&amp;logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/Groq-Tr%E1%BB%A3%20l%C3%BD%20AI-A73C27" alt="Trợ lý AI qua Groq">
</p>

<a name="giao-dien"></a>
<a name="demo"></a>

## Trải nghiệm trên Vercel

Khách đặt bàn trên web hoặc qua chat mà không cần tài khoản. Nhân viên theo dõi lượt đặt, cọc và phiếu bếp.

<table>
  <tr>
    <td align="center"><a href="docs/design/screenshots/vercel/thuc-don.jpg"><img src="docs/design/screenshots/vercel/thuc-don.jpg" alt="Thực đơn" width="448"></a><br><strong>Thực đơn</strong></td>
    <td align="center"><a href="docs/design/screenshots/vercel/chon-khung-gio.jpg"><img src="docs/design/screenshots/vercel/chon-khung-gio.jpg" alt="Đặt bàn theo khung giờ" width="448"></a><br><strong>Đặt bàn theo khung giờ</strong></td>
  </tr>
  <tr>
    <td align="center"><a href="docs/design/screenshots/vercel/tro-ly-dat-ban.jpg"><img src="docs/design/screenshots/vercel/tro-ly-dat-ban.jpg" alt="Đặt bàn qua chat" width="448"></a><br><strong>Đặt bàn qua chat</strong></td>
    <td align="center"><a href="docs/design/screenshots/vercel/vietqr-minh-hoa.jpg"><img src="docs/design/screenshots/vercel/vietqr-minh-hoa.jpg" alt="VietQR minh họa" width="448"></a><br><strong>VietQR minh họa</strong></td>
  </tr>
  <tr>
    <td align="center"><a href="docs/design/screenshots/vercel/so-do-ban.jpg"><img src="docs/design/screenshots/vercel/so-do-ban.jpg" alt="Sơ đồ bàn" width="448"></a><br><strong>Sơ đồ bàn</strong></td>
    <td align="center"><a href="docs/design/screenshots/vercel/bao-cao.jpg"><img src="docs/design/screenshots/vercel/bao-cao.jpg" alt="Báo cáo vận hành" width="448"></a><br><strong>Báo cáo vận hành</strong></td>
  </tr>
</table>

Ảnh chụp từ bản Vercel `1e349c8`. Một số màn hình dùng dữ liệu minh họa.

<details>
<summary><strong>Xem thêm giao diện khách hàng</strong></summary>

<table>
  <tr>
    <td align="center"><a href="docs/design/screenshots/vercel/trang-chu.jpg"><img src="docs/design/screenshots/vercel/trang-chu.jpg" alt="Trang chủ" width="448"></a><br><strong>Trang chủ</strong></td>
    <td align="center"><a href="docs/design/screenshots/vercel/chi-tiet-mon.jpg"><img src="docs/design/screenshots/vercel/chi-tiet-mon.jpg" alt="Chi tiết món" width="448"></a><br><strong>Chi tiết món</strong></td>
  </tr>
  <tr>
    <td align="center"><a href="docs/design/screenshots/vercel/kiem-tra-yeu-cau.jpg"><img src="docs/design/screenshots/vercel/kiem-tra-yeu-cau.jpg" alt="Kiểm tra trước khi gửi" width="448"></a><br><strong>Kiểm tra trước khi gửi</strong></td>
    <td align="center"><a href="docs/design/screenshots/vercel/ket-qua-dat-ban.jpg"><img src="docs/design/screenshots/vercel/ket-qua-dat-ban.jpg" alt="Kết quả đặt bàn" width="448"></a><br><strong>Kết quả đặt bàn</strong></td>
  </tr>
  <tr>
    <td align="center"><a href="docs/design/screenshots/vercel/chon-mon-truoc.jpg"><img src="docs/design/screenshots/vercel/chon-mon-truoc.jpg" alt="Đặt món trước" width="448"></a><br><strong>Đặt món trước</strong></td>
    <td align="center"><a href="docs/design/screenshots/vercel/tra-cuu-dat-cho.jpg"><img src="docs/design/screenshots/vercel/tra-cuu-dat-cho.jpg" alt="Tra cứu đặt chỗ" width="448"></a><br><strong>Tra cứu đặt chỗ</strong></td>
  </tr>
  <tr>
    <td align="center"><a href="docs/design/screenshots/vercel/dat-tiec.jpg"><img src="docs/design/screenshots/vercel/dat-tiec.jpg" alt="Đặt tiệc" width="448"></a><br><strong>Đặt tiệc</strong></td>
    <td align="center"><a href="docs/design/screenshots/vercel/danh-gia.jpg"><img src="docs/design/screenshots/vercel/danh-gia.jpg" alt="Đánh giá nhà hàng" width="448"></a><br><strong>Đánh giá nhà hàng</strong></td>
  </tr>
</table>

</details>

<a name="demo-van-hanh"></a>
<a name="demo-doi-vai-tro-va-danh-muc-ban"></a>

<details>
<summary><strong>Xem thêm giao diện vận hành</strong></summary>

<table>
  <tr>
    <td align="center"><a href="docs/design/screenshots/vercel/dang-nhap-van-hanh.jpg"><img src="docs/design/screenshots/vercel/dang-nhap-van-hanh.jpg" alt="Đăng nhập" width="448"></a><br><strong>Đăng nhập</strong></td>
    <td align="center"><a href="docs/design/screenshots/vercel/van-hanh-dat-cho.jpg"><img src="docs/design/screenshots/vercel/van-hanh-dat-cho.jpg" alt="Quản lý đặt chỗ" width="448"></a><br><strong>Quản lý đặt chỗ</strong></td>
  </tr>
  <tr>
    <td align="center"><a href="docs/design/screenshots/vercel/chuan-bi-bep.jpg"><img src="docs/design/screenshots/vercel/chuan-bi-bep.jpg" alt="Chuẩn bị bếp" width="448"></a><br><strong>Chuẩn bị bếp</strong></td>
    <td align="center"><a href="docs/design/screenshots/vercel/doi-chieu-coc.jpg"><img src="docs/design/screenshots/vercel/doi-chieu-coc.jpg" alt="Đối chiếu cọc" width="448"></a><br><strong>Đối chiếu cọc</strong></td>
  </tr>
  <tr>
    <td align="center"><a href="docs/design/screenshots/vercel/quan-tri-thuc-don.jpg"><img src="docs/design/screenshots/vercel/quan-tri-thuc-don.jpg" alt="Quản trị thực đơn" width="448"></a><br><strong>Quản trị thực đơn</strong></td>
    <td align="center"><a href="docs/design/screenshots/vercel/tai-khoan-van-hanh.jpg"><img src="docs/design/screenshots/vercel/tai-khoan-van-hanh.jpg" alt="Tài khoản nhân viên" width="448"></a><br><strong>Tài khoản nhân viên</strong></td>
  </tr>
  <tr>
    <td align="center"><a href="docs/design/screenshots/vercel/doi-vai-tro.jpg"><img src="docs/design/screenshots/vercel/doi-vai-tro.jpg" alt="Đổi vai trò" width="448"></a><br><strong>Đổi vai trò</strong></td>
    <td align="center"><a href="docs/design/screenshots/vercel/danh-muc-ban.jpg"><img src="docs/design/screenshots/vercel/danh-muc-ban.jpg" alt="Danh mục bàn" width="448"></a><br><strong>Danh mục bàn</strong></td>
  </tr>
  <tr>
    <td align="center" colspan="2"><a href="docs/design/screenshots/vercel/sua-ban.jpg"><img src="docs/design/screenshots/vercel/sua-ban.jpg" alt="Sửa bàn" width="448"></a><br><strong>Sửa bàn</strong></td>
  </tr>
</table>

</details>

<details>
<summary><strong>Xem giao diện trên điện thoại</strong></summary>

<table>
  <tr>
    <td align="center"><a href="docs/design/screenshots/vercel/mobile-trang-chu.jpg"><img src="docs/design/screenshots/vercel/mobile-trang-chu.jpg" alt="Trang chủ" width="220"></a><br><strong>Trang chủ</strong></td>
    <td align="center"><a href="docs/design/screenshots/vercel/mobile-thuc-don.jpg"><img src="docs/design/screenshots/vercel/mobile-thuc-don.jpg" alt="Thực đơn" width="220"></a><br><strong>Thực đơn</strong></td>
    <td align="center"><a href="docs/design/screenshots/vercel/mobile-dat-ban.jpg"><img src="docs/design/screenshots/vercel/mobile-dat-ban.jpg" alt="Đặt bàn" width="220"></a><br><strong>Đặt bàn</strong></td>
  </tr>
</table>

</details>

<a name="demo-nang-cao"></a>
<a name="demo-tai-khoan-va-ban-tiec"></a>

[Kịch bản demo và nghiệm thu](docs/ai/notes/2026-11-30-huong-dan-demo-vercel.md) · [Mở trang đặt bàn](https://ba-anh-em-hutech-demo.vercel.app/dat-ban)

## Chức năng theo vai trò

| Người dùng | Có thể thực hiện |
| --- | --- |
| **Khách** | Xem thực đơn, đặt bàn, chọn món, tra cứu, đặt tiệc và đánh giá sau bữa ăn. |
| **Nhân viên và Bếp** | Nhân viên xử lý lượt đặt, xếp bàn và đối chiếu cọc. Bếp cập nhật phiếu món. |
| **Quản lý và Admin** | Quản lý thực đơn, bàn, đổi/hủy, tiệc, đánh giá và báo cáo. Admin cấp tài khoản và đổi vai trò. |

<a name="kien-truc"></a>

## Kiến trúc

```mermaid
flowchart LR
    Visitor["Khách và nhân sự"] --> Web["React + Vite"]
    Web -->|"/api/v1"| API["FastAPI"]
    API --> DB[("PostgreSQL · Neon")]
    API -->|"Tool Calling"| Groq["Groq"]
    API -.->|"Tạo URL ảnh QR"| QR["VietQR"]
    Web -->|"Tải ảnh QR"| QR
    classDef visitor fill:#f9efe4,stroke:#b99b83,color:#36251b
    classDef app fill:#efdbc7,stroke:#a35f39,color:#36251b
    classDef service fill:#fff5e9,stroke:#a35f39,color:#36251b
    class Visitor visitor
    class Web,API app
    class DB,Groq,QR service
```

PostgreSQL chặn trùng bàn. Chatbot chờ khách xác nhận trước khi tạo lượt. Nhân viên đối chiếu cọc VietQR thủ công.

<a name="kiem-thu"></a>
<a name="nghiem-thu-vercel"></a>

## Kết quả nghiệm thu

Bản `1e349c8` đạt các ca nghiệm thu MVP và ba chức năng nâng cao trên Vercel ngày **30/11/2026**.

| Lớp | Kết quả |
| --- | --- |
| **Frontend** | 6 bài kiểm thử đạt, cùng lint, kiểm tra kiểu và build Vite. |
| **Backend** | 39 bài kiểm thử với PostgreSQL đạt. Groq đã tạo lượt đặt qua chat trên demo. |
| **PostgreSQL** | Migration `0006_events_reviews`, 30 bàn hoạt động và 64 món công khai. Hai yêu cầu tranh bàn cuối nhận một `201` và một `409`. |

[Chi tiết nghiệm thu](docs/ai/notes/2026-11-30-huong-dan-demo-vercel.md#nghiem-thu-vercel) · [Kiểm tra API](https://ba-anh-em-hutech-demo.vercel.app/api/v1/health/ready)

<a name="cai-dat"></a>

## Chạy trên máy

Cần **Node.js 24.16+ trong dòng 24**, **npm 11** và **Docker Compose**. Sao chép [`.env.example`](.env.example) thành `.env`, rồi điền `POSTGRES_PASSWORD`.

```bash
docker compose up -d --build
cd frontend
npm ci
npm run dev
```

[Mở ứng dụng cục bộ](http://127.0.0.1:5173/) · [Swagger](http://127.0.0.1:8000/docs) · [Tài khoản mẫu và cấu hình tích hợp](docs/ai/notes/2026-11-28-chay-mvp.md)

<a name="api"></a>
<a name="ho-so"></a>

## Mã nguồn và tài liệu

[Frontend](frontend/) · [Backend](backend/) · [Dữ liệu mẫu](database/seed/) · [Thiết kế API](docs/design/2026-11-28-thiet-ke-api.md) · [ERD](docs/design/2026-11-28-thiet-ke-co-so-du-lieu.md) · [Đề tài gốc](docs/requirements/yeu-cau-de-tai.txt) · [Hồ sơ](docs/README.md)

**Nhóm NOOB** gồm Nguyễn Trường Thi (Frontend), Phạm Phúc Thiện (Tester) và Trịnh Viết Mỹ (Backend).
