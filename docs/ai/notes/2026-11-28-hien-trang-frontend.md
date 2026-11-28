# Hiện trạng frontend Nhà hàng Ba Anh Em

Rà soát tĩnh ngày 28/11/2026. Từ “có API” trong tài liệu này chỉ client và hợp đồng kiểu dữ liệu đã xuất hiện trong mã. Trạng thái kết nối thật, kết quả build và URL demo công khai chưa rõ.

## Tệp đã đọc

- Quy ước và nguồn chính: `AGENTS.md`, `RULES.md`, `README.md`, `docs/README.md`, `docs/.gitignore`, `docs/requirements/yeu-cau-de-tai.txt` (toàn bộ thư mục yêu cầu có một tệp).
- Báo cáo: `docs/reports/yeu-cau-bao-cao-cuoi-ky.txt` và bốn tệp trong `docs/reports/ho-so-du-an/`: `phat-bieu-bai-toan-nhom-noob.docx`, `phat-bieu-pham-vi-du-an-nhom-noob.docx`, `ton-chi-du-an-nhom-noob.docx`, `wbs-nhom-noob.xlsx` (cả ba sheet WBS, Từ điển WBS, Mốc và căn cứ).
- Thiết kế và tham khảo: sáu ảnh trong `docs/design/screenshots/`, 62 ảnh trong `docs/references/menu-images/` và ba mẫu Word trong `docs/references/templates/` (tên bắt đầu bằng `phat-bieu-bai-toan`, `phat-bieu-pham-vi` và `ton-chi-du-an`, nội dung về nghỉ phép/tăng ca).
- Bản lưu UI `docs/references/archives/ba-anh-em-giao-dien/`: `README.md`, ba tài liệu trong `docs/design/`, giấy phép font và 14 ảnh màn hình. Bản lưu NestJS `docs/references/archives/ba-anh-em/`: README dự án và gói hợp đồng, BRS, audit, kế hoạch, các nhóm tài liệu `docs/design/`, `docs/qa/`, `docs/runbooks/`, `docs/superpowers/plans/`. Các kết quả chạy của bản cũ chỉ là bằng chứng cho bản cũ.
- Frontend có 134 tệp ngoài `node_modules/`, `dist/`, gồm 64 tệp văn bản (kể cả SVG) và 70 ảnh nhị phân. Kiểm kê mã và tài nguyên theo nhóm.
  - Gốc: `.gitignore`, `.node-version`, `index.html`, `package.json`, `package-lock.json`, `preview.mjs`, `tsconfig.base.json`, `tsconfig.json`, `vite.config.ts`.
  - Hợp đồng và tài nguyên: `types/api-contract.d.ts`, `licenses/*.txt`, `public/favicon.*`, `public/images/**`.
  - `src/main.tsx`, `src/app/{App,public-layout,restaurant-context}.tsx`, `src/routes/{index,route-frame}.tsx`, `src/shared/{access,extensions,model}.ts`, `src/shared/{ui.tsx,styles.css}`.
  - `src/api/{booking-api,chat-api,contracts,deposits-api,http-client,menu-api,mock-restaurant-api,operations-api,staff-accounts-api,staff-auth,staff-cache}.ts`, `src/preview/staff-preview-fetch.ts`, `src/mocks/{extension-fixtures,fixtures,menu}.ts`.
  - Toàn bộ `src/features/` gồm `booking/` (4 tệp), `chat/` (2), `extensions/` (3), `home/` (2), `menu/` (3), `operations/` (9) và `preorder/` (2).
- Tệp không mở: `docs/.local/ghi-chu-cau-hinh.txt` do có thể chứa cấu hình nhạy cảm theo quy ước repo. Bỏ qua tệp môi trường, dữ liệu PostgreSQL cục bộ, log, cache, lịch sử Git và mã ứng dụng cũ nằm trong các bản lưu. Các dòng chứa giá trị xác thực trong nguồn được loại khỏi ghi chú.

## Trang, component và form

| Route | Component và chức năng |
| --- | --- |
| `/`, `/tro-ly` | `Home` có món nổi bật và nút mở `ChatWidget`. Hai route cùng render trang chủ. `PublicLayout` gắn chat và `TemporaryBill` trên các trang khách. Chat có ô nhập, chọn ngày/giờ/số khách, thông tin liên hệ và xác nhận bản nháp. |
| `/thuc-don` | `Catalog` tìm theo tên, lọc nhóm món, mở `DishDetails`, thêm/bớt món vào hóa đơn tạm. |
| `/dat-ban` | `BookingPage` / `BookingForm` có ba bước: ngày/khung giờ/số khách, tên/điện thoại/ghi chú và kiểm tra lại trước khi gửi. Có nhánh khôi phục khi chưa rõ kết quả gửi. |
| `/dat-ban/chon-mon` | `Preorder`, `DemoPreorder`, `LivePreorder`. Chọn món, chỉnh số lượng, hiển thị tạm tính và lưu theo lượt đặt. |
| `/dat-ban/dat-coc`, `/dat-ban/ket-qua` | `DepositPage` / `LiveDeposit` hiển thị QR, hạn, nội dung chuyển và trạng thái. `BookingResult` hiển thị mã, giờ, trạng thái và bước tiếp theo. |
| `/tra-cuu-dat-cho`, `/dat-tiec`, `/danh-gia` | `BookingLookup` mẫu tra mã + điện thoại và có form đổi/hủy (lý do, khung mới nếu đổi). `LiveBookingLookup` tra bằng mã trên phiên hiện có. `EventRequest` nhận ngày/giờ/số khách, dịp, yêu cầu, tên và điện thoại. `ReviewForm` xác minh lượt hoàn thành rồi nhập sao và nhận xét. |
| `/van-hanh`, `/van-hanh/dang-nhap`, `/van-hanh/dang-ky` | `OpsLayout` giữ phiên và điều hướng. `OpsSignIn` hỏi tên đăng nhập, mật khẩu và vai trò. `OpsRegister` dùng `EmployeeAccountForm` với tên hiển thị, tên đăng nhập và hai ô mật khẩu. |
| `/van-hanh/dat-cho`, `/van-hanh/dat-cho/:id`, `/van-hanh/dat-cho/:id/doi-huy` | `OpsList/OpsDetail` và bản `LiveOps*` lọc ngày/giờ/trạng thái/mã, xem chi tiết và ghi nhận xác nhận, đến, hoàn thành hoặc không đến. `ChangeBooking` duyệt đổi/hủy mẫu, có lý do. |
| `/van-hanh/so-do-ban`, `/van-hanh/chuan-bi-bep` | `OpsFloor/LiveOpsFloor` chọn ngày/giờ, xem khu và gán bàn. `OpsKitchen` đọc phiếu món, lọc ca và thay đổi. |
| `/van-hanh/dat-coc`, `/van-hanh/bao-cao` | `OpsDeposits/LiveOpsDeposits` lọc khoản cọc, nhập bằng chứng giao dịch hoặc lý do ngoại lệ. `OpsReports` lọc từ–đến, tổng hợp kênh/trạng thái, lượt, khách dự kiến, no-show và cọc xác minh. |
| `/van-hanh/thuc-don`, `/van-hanh/tai-khoan` | `MenuAdmin` có lọc và form tên, nhóm, giá, còn món, công bố. `StaffAccounts` có danh sách chờ, duyệt/từ chối và cấp tài khoản nhân viên. |
| `/van-hanh/dat-tiec`, `/van-hanh/danh-gia`, `*` | `EventOperations`, `ReviewOperations` lọc hàng chờ và nhập quyết định mẫu. Route dự phòng `Recovery` thông báo không tìm thấy trang. |

`RouteFrame` xử lý chờ/lỗi tải. Component dùng chung gồm `PageHead`, `Status`, `Panel`, `Empty`, `Notice`, `Modal`, `DishImage`, `Loading` và các ô ngày/giờ trong `booking-ui.tsx`, `operations-fields.tsx`.

## Dữ liệu mẫu và lời gọi đã có

- `mocks/` có 64 mục món trong tám nhóm, chín bàn thuộc ba khu, 12 giờ mẫu, bảy lượt đặt web/chat, một yêu cầu tiệc và một đánh giá. Ngày mẫu 21/11/2026, cọc 200.000 đồng, giới hạn 12 phần/món và khoảng chiếm bàn 90 phút là giá trị của giao diện demo. Query `kich-ban` ở chế độ dev có thể mô phỏng tranh chỗ, cọc trễ, mất phản hồi, QR/chat/menu/phiên lỗi.
- `RestaurantProvider` dùng React Query và `createMockRestaurantApi` trong bộ nhớ. `ExtensionsProvider` giữ đổi/hủy, tiệc và đánh giá trong bộ nhớ. Giỏ tạm, khóa phục hồi gửi và vai trò phiên xem thử dùng `sessionStorage`.
- Các đường dẫn dưới đây dùng tiền tố `/api/v1`. `types/api-contract.d.ts` còn khai báo OIDC và health, chưa thấy lời gọi tương ứng trong client đang dùng.

| Client | Method và đường dẫn hiện có |
| --- | --- |
| `menu-api.ts` | GET `/menu`, `/ops/menu`, `/ops/session`; POST `/ops/menu`, `/ops/auth/login`; PUT `/ops/menu/{dishId}`; DELETE `/ops/session`. |
| `booking-api.ts` | GET `/availability`, `/guest/reservation-attempts`, `/reservations/{id}`; POST `/guest/session`, `/reservations`; PUT `/reservations/{id}/preorders`. |
| `deposits-api.ts` | POST `/reservations/{id}/deposits`, `/ops/deposits/{depositId}/reconciliations`; GET `/reservations/{id}/deposits/{depositId}`, `/ops/deposits`, `/ops/deposits/{depositId}`. |
| `operations-api.ts` | GET `/ops/reservations`, `/ops/reservations/{id}`, `/ops/floorplan`, `/ops/kitchen/preparations`, `/ops/reports`; PUT `/ops/reservations/{id}/allocation`; POST `/ops/reservations/{id}/service-events`. |
| `chat-api.ts` | POST `/chat/messages`; bước xác nhận thật trong nhánh API còn dự kiến gọi tạo lượt từ `bookingApi`. |
| `staff-accounts-api.ts` | GET/POST `/ops/staff-accounts`; POST `/ops/auth/register`, `/ops/staff-accounts/requests/{id}/decision`. Đây là nhóm có trình xử lý xem thử. |

## Phần thiếu hoặc lệch

| Nguồn hoặc quy ước | Hiện trạng và phần cần làm |
| --- | --- |
| MVP phải hoạt động trên bản công khai | `vite.config.ts` cố định nguồn menu và đặt bàn là `demo`. `http-client.ts` mặc định dùng `staffPreviewFetch`, chỉ giả lập xác thực/tài khoản. Cần mở cấu hình API thật, dùng fetch thật và kiểm đường dẫn SPA/API trên Vercel. |
| Đặt bàn đúng sức chứa, chống trùng và xử lý no-show | Mô hình demo chọn bàn đầu tiên phù hợp và kiểm chồng lấn trong tab. Sơ đồ đã có ở UI. Thiếu xác minh đồng thời trên PostgreSQL, lịch/ngoại lệ cấu hình được và giao dịch giữ–giải phóng–phân lại bàn. |
| Cọc VietQR bắt buộc | Nhánh demo hiển thị ảnh QR sẵn và giả trạng thái. Client thật có cấp/đọc/đối chiếu cọc, chưa có bằng chứng phát hành QR và đối chiếu thật trên stack mới. |
| AI đặt bàn và tư vấn món bắt buộc | Chat demo dựa vào quy tắc/fixture. UI Tool Calling là mô phỏng. Nhánh API đã có đường gọi chat nhưng chưa chứng minh Groq hoạt động; cần chạy xác nhận rõ ràng và dùng chung nghiệp vụ với web. |
| Quản trị theo hồ sơ nhóm | UI hiện có vai khách, nhân viên, admin. Thiếu tách bếp và quản lý, tài khoản khách, đổi/quên mật khẩu, CRUD bàn, ghi trạng thái bếp và thông báo. Tra cứu qua phiên chưa hỗ trợ lịch sử/đổi/hủy thực qua API. |
| Thực đơn, đặt món và báo cáo | Hợp đồng sửa món hiện thiếu mô tả/ảnh trong body. Lưu món hiện chỉ gửi món + số lượng, chưa có ghi chú như YC05. Báo cáo chưa có tỷ lệ dùng bàn, món phổ biến và giá trị món của lượt hoàn thành theo YC07. |
| Tiệc, đánh giá, hợp đồng và chất lượng | Tiệc/đánh giá chỉ mock. HTTP client đọc lỗi `code/message/fields` còn RULES.md yêu cầu `detail`. Một số URL và mã thành công của hợp đồng cũ cần đổi theo quy ước. `package.json` có `build`, `typecheck` và chưa có `lint` như Definition of Done. |

Nguồn chi tiết và quyết định còn mở nằm trong [phân tích đề tài](2026-11-28-phan-tich-de-tai.md).
