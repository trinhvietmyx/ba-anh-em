# Quy tắc chung khi làm project

Stack: ReactJS + Vite, Python + FastAPI, PostgreSQL.
Mọi thành viên đọc file này trước khi viết code.

## 1. Nguyên tắc chung

- Tên biến, hàm, file, bảng viết bằng **tiếng Anh**; comment và tài liệu viết bằng tiếng Việt.
- Đặt tên rõ nghĩa, tránh `a`, `data2`, `temp`.
- Mỗi hàm hoặc component chỉ làm một việc.
- Comment giải thích **vì sao**, không lặp lại code đang làm gì.
- Xóa code thừa, `console.log`, `print` trước khi tạo Pull Request.
- Thêm thư viện mới phải báo nhóm.

## 2. Quy trình Git

### Nhánh

| Nhánh | Mục đích |
| --- | --- |
| `main` | Bản ổn định dùng để nộp và demo |
| `dev` | Nhánh tích hợp và kiểm thử của cả nhóm |
| `feature` | Nhánh phát triển chức năng và sửa lỗi |

### Sơ đồ phân nhánh

`feature` → Pull Request / merge vào `dev` → kiểm thử toàn bộ → Pull Request / merge vào `main`.

### Các bước làm việc

1. Cập nhật `dev` và `feature`: `git checkout dev && git pull`, sau đó `git checkout feature && git pull`.
2. Đồng bộ thay đổi mới nhất từ `dev` vào `feature` trước khi code (`git merge dev`).
3. Commit từng phần nhỏ trên `feature`, rồi push lên `origin/feature`.
4. Tạo Pull Request từ `feature` vào `dev`.
5. Ít nhất 1 thành viên khác review rồi mới merge vào `dev`.
6. Sau khi chạy thử toàn bộ trên `dev`, tạo Pull Request từ `dev` vào `main`.

Không push thẳng vào `main` hoặc `dev`. Không `push --force` lên nhánh chung.

### Commit message

Cú pháp: `<loại>(<phạm vi>): <mô tả ngắn>`

| Loại | Ý nghĩa |
| --- | --- |
| `feat` | Thêm chức năng |
| `fix` | Sửa lỗi |
| `docs` | Tài liệu |
| `style` | Định dạng, không đổi logic |
| `refactor` | Tổ chức lại code |
| `test` | Thêm hoặc sửa test |
| `chore` | Cấu hình, thư viện |

Ví dụ: `feat(auth): thêm API đăng nhập`

## 3. Front-end (React)

| Đối tượng | Quy tắc | Ví dụ |
| --- | --- | --- |
| Component, page | PascalCase | `ProductCard.jsx` |
| Hook | camelCase, bắt đầu bằng `use` | `useAuth.js` |
| Biến, hàm | camelCase | `getUserList` |
| Hằng số | UPPER_SNAKE_CASE | `MAX_ITEMS` |

- Chỉ dùng function component.
- Gọi API qua thư mục `src/api/`, không gọi trực tiếp trong component.
- Xử lý đủ trạng thái: đang tải, lỗi, không có dữ liệu.
- Dùng `key` ổn định khi render danh sách, hạn chế dùng index.
- Định dạng bằng ESLint và Prettier.

## 4. Back-end (FastAPI)

- Tuân theo PEP 8, khai báo type hint cho hàm.
- Biến, hàm, file dùng `snake_case`; class dùng `PascalCase`.
- Phân tầng: `routes` → `services` → `repositories` → `models`.
- Route chỉ nhận request và trả response, không chứa nghiệp vụ.
- Dữ liệu vào và ra đều khai báo bằng Pydantic schema.
- Không trả về mật khẩu hoặc dữ liệu nhạy cảm.
- Định dạng và kiểm tra code bằng Ruff.

## 5. Quy ước API

- Tiền tố: `/api/v1`.
- URL dùng danh từ số nhiều, chữ thường, nối bằng `-`: `/api/v1/order-items`.

| Method | Mục đích | Mã thành công |
| --- | --- | --- |
| GET | Lấy dữ liệu | 200 |
| POST | Tạo mới | 201 |
| PUT / PATCH | Cập nhật toàn bộ / một phần | 200 |
| DELETE | Xóa | 204 |

Mã lỗi: `400` yêu cầu sai, `401` chưa đăng nhập, `403` không có quyền, `404` không tìm thấy, `409` trùng dữ liệu, `422` dữ liệu không hợp lệ, `500` lỗi máy chủ.

Định dạng lỗi theo mặc định của FastAPI:

```json
{ "detail": "Email đã tồn tại" }
```

Đổi API (URL, tham số, response) phải báo người làm front-end.

## 6. Database (PostgreSQL)

- Tên bảng: `snake_case`, số nhiều (`users`, `order_items`).
- Tên cột: `snake_case`; khóa chính `id`; khóa ngoại `<bảng số ít>_id`.
- Bảng chính có `created_at` và `updated_at`.
- Khai báo đầy đủ khóa ngoại, `NOT NULL`, `UNIQUE`.
- Tiền tệ dùng `NUMERIC`, không dùng `FLOAT`.
- Thay đổi cấu trúc bảng **chỉ qua Alembic migration**, không sửa tay.
- Không sửa migration đã merge; tạo migration mới.

## 7. Bảo mật

- Không commit file `.env`, mật khẩu, token. Chỉ commit `.env.example`.
- Mật khẩu phải được hash (bcrypt hoặc Argon2).
- Dùng ORM hoặc truy vấn có tham số, không nối chuỗi SQL.
- Kiểm tra quyền ở back-end, không chỉ ẩn nút trên giao diện.
- Lỡ commit khóa bí mật: đổi khóa ngay và báo nhóm.

## 8. Kiểm thử và hoàn thành công việc

Một công việc được coi là xong khi:

- [ ] Chạy đúng trên máy cá nhân
- [ ] Đã thử cả trường hợp dữ liệu sai
- [ ] `npm run lint` không lỗi (front-end)
- [ ] `ruff check .` và `pytest` không lỗi (back-end)
- [ ] Đã cập nhật `.env.example`, migration, tài liệu nếu có thay đổi
- [ ] Pull Request đã được review

## 9. Làm việc nhóm

- Mỗi công việc có một người phụ trách và hạn hoàn thành (GitHub Issues hoặc Trello).
- Cập nhật tiến độ ít nhất 2 lần mỗi tuần.
- Bị vướng quá 1 ngày thì báo nhóm.
- Pull Request nên nhỏ, được review trong vòng 24 giờ.

## 10. Tài liệu và vibe coding

Mọi tài liệu nằm trong `docs/`:

| Thư mục | Nội dung |
| --- | --- |
| `docs/requirements/` | Đề bài, đặc tả yêu cầu |
| `docs/design/` | ERD, kiến trúc, thiết kế API, wireframe |
| `docs/ai/plans/` | Kế hoạch do AI sinh |
| `docs/ai/notes/` | Giải thích, ghi chú, tóm tắt do AI sinh |
| `docs/ai/prompts/` | Prompt dùng lại |
| `docs/reports/` | Báo cáo, slide |
| `docs/references/` | Tài liệu tham khảo |

- Công cụ AI chỉ tạo file tài liệu trong `docs/ai/`, không tạo ở thư mục gốc.
- Mã nguồn vẫn đặt trong `frontend/`, `backend/`, `database/`.
- Tên file viết thường, không dấu, nối bằng `-`. File do AI sinh thêm ngày ở đầu: `2026-11-28-login-plan.md`.
- AI không sửa hoặc xóa tài liệu ngoài `docs/ai/` khi chưa được yêu cầu.
- Đọc lại nội dung AI sinh trước khi commit.
- Không đưa mật khẩu, token vào tài liệu hoặc prompt.
