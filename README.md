# Nhà hàng Ba Anh Em

Website đặt bàn và đặt món trước cho nhà hàng, có cọc VietQR và trợ lý AI qua Groq. Giao diện React/Vite gọi FastAPI qua `/api/v1`, dữ liệu được lưu trong PostgreSQL.

![Trang chủ Nhà hàng Ba Anh Em](docs/design/screenshots/trang-chu-desktop.png)

## Trải nghiệm theo vai trò

- **Khách hàng** xem thực đơn, kiểm tra giờ còn chỗ, đặt bàn qua web hoặc chat, chọn món trước và xem mã đặt bàn.
- **Nhân viên** quản lý lượt đặt, phân bàn trên sơ đồ, cập nhật trạng thái phục vụ và đối chiếu cọc theo quyền được cấp.
- **Bếp** xem phiếu món theo khung giờ và cập nhật tiến độ chuẩn bị.
- **Quản lý** cập nhật thực đơn và xem báo cáo theo kỳ. **Quản trị viên** quản lý tài khoản nhân sự.

Luồng chính đi từ kiểm tra bàn trống đến xác nhận đặt bàn, chọn món và cọc. PostgreSQL kiểm soát các lượt giữ bàn chồng giờ. Nhân viên đối chiếu cọc trước khi xác nhận lượt đủ điều kiện.

[Xem thực đơn](docs/design/screenshots/thuc-don-desktop.png) · [Xem màn đặt bàn](docs/design/screenshots/dat-ban-desktop.png) · [Xem ảnh giao diện di động](docs/design/screenshots/)

## Chạy trên máy

Cần Node.js 24 cùng npm 11 cho frontend và Docker Compose hoặc PostgreSQL sẵn có cho backend.

1. Ở thư mục gốc, sao chép [`.env.example`](.env.example) thành `.env` và điền `POSTGRES_PASSWORD`. Nếu cần tài khoản mẫu, đặt `DEMO_ACCOUNT_PASSWORD` có ít nhất 12 ký tự trước khi seed.
2. Khởi động PostgreSQL và FastAPI. API tự chạy migration Alembic và nạp dữ liệu mẫu.

   ```bash
   docker compose up -d --build
   ```

3. Mở terminal khác để chạy giao diện.

   ```bash
   cd frontend
   npm ci
   npm run dev
   ```

4. Mở [website](http://127.0.0.1:5173/), [màn đăng nhập vận hành](http://127.0.0.1:5173/van-hanh/dang-nhap) hoặc [Swagger](http://127.0.0.1:8000/docs). Tên tài khoản mẫu có trong [hướng dẫn chạy MVP](docs/ai/notes/2026-11-28-chay-mvp.md).

Có thể chạy `npm run dev -- --mode demo` trong `frontend/` để xem giao diện bằng dữ liệu mẫu. Hướng dẫn chạy FastAPI trực tiếp trên máy và kiểm thử với PostgreSQL nằm trong [tài liệu vận hành](docs/ai/notes/2026-11-28-chay-mvp.md).

## Tích hợp và triển khai

- **Groq** dùng `GROQ_API_KEY` và `GROQ_MODEL` ở backend để tư vấn từ thực đơn công bố.
- **VietQR** dùng `VIETQR_BANK`, `VIETQR_ACCOUNT_NUMBER` và `VIETQR_ACCOUNT_NAME`. Nhân viên đối chiếu theo số tiền và nội dung chuyển.
- **Vercel** dùng thư mục gốc `frontend`. Đặt `BAE_API_ORIGIN` thành origin HTTPS của FastAPI. Backend dùng `APP_ORIGIN` của website và `COOKIE_SECURE=1`. URL demo công khai sẽ được bổ sung sau khi triển khai. [Cấu hình chi tiết](docs/ai/notes/2026-11-28-chay-mvp.md#cấu-hình-tích-hợp)

## Cấu trúc và kiểm thử

- [`frontend/`](frontend/) gồm giao diện React/Vite, client API và kiểm thử Node.
- [`backend/`](backend/) gồm FastAPI, migration Alembic và kiểm thử pytest.
- [`database/seed/`](database/seed/) chứa dữ liệu thực đơn mẫu.
- [`docs/`](docs/README.md) chứa đề bài, hồ sơ và tài liệu kỹ thuật.

Trong `frontend/`, chạy `npm run lint`, `npm run typecheck`, `npm test` và `npm run build`. Trong `backend/`, cài `requirements-dev.txt`, cấu hình `TEST_DATABASE_URL` cho cơ sở dữ liệu kiểm thử, rồi chạy `python -m ruff check .` và `python -m pytest`.

## Tài liệu đồ án

- [Đề bài](docs/requirements/yeu-cau-de-tai.txt)
- [Phân tích đề tài](docs/design/2026-11-28-phan-tich-de-tai.md)
- [Thiết kế PostgreSQL và ERD](docs/design/2026-11-28-thiet-ke-co-so-du-lieu.md)
- [Thiết kế API](docs/design/2026-11-28-thiet-ke-api.md)
- [Kế hoạch triển khai](docs/ai/plans/2026-11-28-ke-hoach-trien-khai.md)
- [README bản NestJS trong lịch sử Git](https://github.com/trinhvietmyx/ba-anh-em/blob/6434e5945b7cff8e81df6d0148dc070e7fd2d420/README.md)
