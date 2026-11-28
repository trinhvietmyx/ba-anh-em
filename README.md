<p align="center">
  <img src="docs/design/banner/ba-anh-em.webp" alt="Nhà hàng món Việt Ba Anh Em — đặt bàn, chọn món trước và vận hành nhà hàng" width="1200">
</p>

<h1 align="center">Nhà hàng Ba Anh Em</h1>

<p align="center">Đặt bàn theo khung giờ, chọn món trước và quản lý phục vụ tại nhà hàng.</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-167D91?logo=react&amp;logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/Vite-8-6752A3?logo=vite&amp;logoColor=white" alt="Vite 8">
  <img src="https://img.shields.io/badge/FastAPI-Python-367D67?logo=fastapi&amp;logoColor=white" alt="FastAPI với Python">
  <img src="https://img.shields.io/badge/PostgreSQL-Database-41698B?logo=postgresql&amp;logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/Groq-Tr%E1%BB%A3%20l%C3%BD%20AI-A73C27" alt="Trợ lý AI qua Groq">
</p>

<p align="center">
  <a href="#giao-dien">Xem giao diện</a> ·
  <a href="#kien-truc">Kiến trúc</a> ·
  <a href="#cai-dat">Chạy trên máy</a> ·
  <a href="#api">Khám phá API</a> ·
  <a href="#tai-lieu">Tài liệu đồ án</a>
</p>

---

## Tổng quan

Khách có thể xem thực đơn, kiểm tra giờ còn bàn, gửi yêu cầu đặt chỗ và chọn món trước khi đến. Nhân viên theo dõi lượt đặt, sơ đồ bàn, phiếu bếp và cọc VietQR trên khu vực vận hành. Trợ lý Groq tư vấn món từ thực đơn công bố và hỗ trợ khách đặt bàn qua chat.

| Vai trò | Có thể trải nghiệm |
| --- | --- |
| Khách hàng | Xem món, đặt bàn qua web hoặc chat, lưu món trước và tra lại lượt đã tạo. |
| Nhân viên | Tra cứu lượt, phân bàn, cập nhật kết quả phục vụ và đối chiếu cọc theo quyền. |
| Bếp | Xem món cần chuẩn bị theo giờ phục vụ và cập nhật tiến độ. |
| Quản lý | Cập nhật thực đơn, theo dõi lượt đặt, mức sử dụng bàn và báo cáo theo kỳ. |
| Quản trị viên | Quản lý tài khoản nhân sự và quyền truy cập. |

<a name="giao-dien"></a>

## Bộ ảnh giao diện

### Trang chủ

[![Trang chủ Ba Anh Em trên desktop](docs/design/screenshots/trang-chu-desktop.png)](docs/design/screenshots/trang-chu-desktop.png)

<details>
<summary><strong>Desktop · Thực đơn và đặt bàn</strong></summary>

<table>
  <tr>
    <th>Thực đơn</th>
    <th>Chọn ngày và khung giờ</th>
  </tr>
  <tr>
    <td><a href="docs/design/screenshots/thuc-don-desktop.png"><img src="docs/design/screenshots/thuc-don-desktop.png" alt="Thực đơn trên desktop" width="460"></a></td>
    <td><a href="docs/design/screenshots/dat-ban-desktop.png"><img src="docs/design/screenshots/dat-ban-desktop.png" alt="Màn chọn khung giờ trên desktop" width="460"></a></td>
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
    <td><a href="docs/design/screenshots/trang-chu-mobile.png"><img src="docs/design/screenshots/trang-chu-mobile.png" alt="Trang chủ trên điện thoại" width="210"></a></td>
    <td><a href="docs/design/screenshots/thuc-don-mobile.png"><img src="docs/design/screenshots/thuc-don-mobile.png" alt="Thực đơn trên điện thoại" width="210"></a></td>
    <td><a href="docs/design/screenshots/dat-ban-mobile.png"><img src="docs/design/screenshots/dat-ban-mobile.png" alt="Đặt bàn trên điện thoại" width="210"></a></td>
  </tr>
</table>

</details>

<a name="kien-truc"></a>

## Kiến trúc và luồng đặt bàn

```mermaid
flowchart LR
    Web["React + Vite"] -->|"/api/v1"| API["FastAPI"]
    API --> DB[("PostgreSQL")]
    API -->|"Tư vấn thực đơn"| Groq["Groq"]
    API -.->|"Tạo đường dẫn QR"| VietQR["VietQR"]
    Web -->|"Hiển thị QR"| VietQR
```

1. Khách chọn giờ còn chỗ và xác nhận gửi lượt từ web hoặc chat.
2. FastAPI kiểm tra sức chứa và giữ bàn. PostgreSQL chặn việc giữ cùng bàn cho hai lượt chồng giờ.
3. Khách lưu món đặt trước, nhận mã VietQR và xem trạng thái. Nhân viên đối chiếu theo số tiền và nội dung chuyển khoản.

| Thư mục | Nội dung |
| --- | --- |
| [`frontend/`](frontend/) | Trang khách, màn vận hành và client API |
| [`backend/`](backend/) | FastAPI, phiên, phân quyền, nghiệp vụ, migration Alembic và pytest |
| [`database/seed/`](database/seed/) | Dữ liệu thực đơn mẫu |
| [`docs/`](docs/README.md) | Đề bài, hồ sơ, thiết kế và kế hoạch |

<a name="cai-dat"></a>

## Chạy trên máy

Cần Node.js 24 cùng npm 11 cho frontend và Docker Compose hoặc PostgreSQL sẵn có cho backend.

1. Sao chép [`.env.example`](.env.example) thành `.env` ở thư mục gốc và điền `POSTGRES_PASSWORD`. Đặt `DEMO_ACCOUNT_PASSWORD` có ít nhất 12 ký tự nếu cần nạp tài khoản mẫu.
2. Khởi động PostgreSQL và FastAPI. API tự chạy Alembic và nạp dữ liệu mẫu.

   ```bash
   docker compose up -d --build
   ```

3. Chạy frontend trong terminal khác.

   ```bash
   cd frontend
   npm ci
   npm run dev
   ```

<p align="center">
  <a href="http://127.0.0.1:5173/">Mở website</a> ·
  <a href="http://127.0.0.1:5173/van-hanh/dang-nhap">Đăng nhập vận hành</a> ·
  <a href="http://127.0.0.1:8000/docs">Swagger</a>
</p>

Để xem giao diện dùng dữ liệu mẫu, chạy `npm run dev -- --mode demo` trong `frontend/`. Cách chạy FastAPI trực tiếp và danh sách tài khoản mẫu có trong [hướng dẫn chạy MVP](docs/ai/notes/2026-11-28-chay-mvp.md).

### Tích hợp và triển khai

| Tích hợp | Cấu hình |
| --- | --- |
| **Groq** | `GROQ_API_KEY` và `GROQ_MODEL` ở backend |
| **VietQR** | `VIETQR_BANK`, `VIETQR_ACCOUNT_NUMBER` và `VIETQR_ACCOUNT_NAME` |
| **Vercel** | Root Directory là `frontend`. `BAE_API_ORIGIN` trỏ đến FastAPI qua HTTPS. Backend dùng `APP_ORIGIN` của website và `COOKIE_SECURE=1`. |

URL demo công khai sẽ được bổ sung sau khi triển khai. [Hướng dẫn cấu hình tích hợp](docs/ai/notes/2026-11-28-chay-mvp.md#cấu-hình-tích-hợp)

<a name="api"></a>

## API và kiểm thử

| Method | Đường dẫn | Chức năng |
| --- | --- | --- |
| GET | `/api/v1/menu-items` | Xem thực đơn công bố |
| GET | `/api/v1/availability-slots` | Kiểm tra khung giờ theo ngày và số khách |
| POST | `/api/v1/reservations` | Tạo lượt đặt bàn |
| PUT | `/api/v1/reservations/{code}/preorders` | Lưu món đặt trước |
| POST | `/api/v1/chat/messages` | Tư vấn món hoặc chuẩn bị xác nhận đặt bàn |
| GET | `/api/v1/ops/reports` | Báo cáo theo kỳ cho tài khoản có quyền |

Trong `frontend/`, chạy `npm run lint`, `npm run typecheck`, `npm test` và `npm run build`. Trong `backend/`, cài `requirements-dev.txt`, cấu hình `TEST_DATABASE_URL`, rồi chạy `python -m ruff check .` và `python -m pytest`.

<a name="tai-lieu"></a>

## Tài liệu đồ án

- [Đề bài](docs/requirements/yeu-cau-de-tai.txt)
- [Phân tích đề tài](docs/design/2026-11-28-phan-tich-de-tai.md)
- [Thiết kế PostgreSQL và ERD](docs/design/2026-11-28-thiet-ke-co-so-du-lieu.md)
- [Thiết kế API](docs/design/2026-11-28-thiet-ke-api.md)
- [Kế hoạch triển khai](docs/ai/plans/2026-11-28-ke-hoach-trien-khai.md)
- [README bản NestJS trong lịch sử Git](https://github.com/trinhvietmyx/ba-anh-em/blob/6434e5945b7cff8e81df6d0148dc070e7fd2d420/README.md)
