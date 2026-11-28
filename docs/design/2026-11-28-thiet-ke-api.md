# Thiết kế API FastAPI

Bản chốt hợp đồng FastAPI cho demo môn học ngày 28/11/2026. URL trong hai bảng chính dùng tiền tố `/api/v1`. Khi triển khai, công bố schema Pydantic qua Swagger và đối chiếu kiểu TypeScript trước khi ghép màn. Tham chiếu [phạm vi demo](2026-11-28-phan-tich-de-tai.md), [thiết kế dữ liệu](2026-11-28-thiet-ke-co-so-du-lieu.md) và [hiện trạng client](../ai/notes/2026-11-28-hien-trang-frontend.md).

## Quy ước chung

- Request/response JSON dùng camelCase. Ngày phục vụ `YYYY-MM-DD`, giờ địa phương `HH:mm`, timestamp ISO 8601 có múi giờ. Tiền VND là số nguyên và tính ở server. Trạng thái JSON dùng `no-show`, ánh xạ sang `no_show` ở DB.
- Cookie phiên HttpOnly, Secure trên HTTPS. Đề xuất cùng origin qua Vercel. Các thao tác ghi trong phiên kiểm CSRF; các lần ghi có thể gửi lại dùng `Idempotency-Key`. Ghi trên đối tượng đang tồn tại kiểm `expectedVersion` khi có trong body.
- Chuẩn thành công GET/PUT/PATCH 200, POST tạo mới 201, DELETE 204. Với các POST cấp lại phiên/cọc hoặc tra cứu đã có quyền, 200 trả trạng thái hiện có. POST yêu cầu reset trả 202 chung để tránh lộ tài khoản.
- Lỗi dạng FastAPI `{"detail":"Khung giờ đã hết chỗ"}`, lỗi validation 422 dùng danh sách `detail` mặc định. Các mã theo hàng bên dưới áp dụng cùng 422 cho tham số/body không hợp lệ và 500 cho lỗi ngoài dự kiến. 400 là yêu cầu nghiệp vụ sai, 401 thiếu/hết phiên, 403 thiếu quyền hoặc CSRF sai, 404 đối tượng không tồn tại hoặc khách không được xem, 409 trùng/chồng lịch/xung đột phiên bản hoặc trạng thái, 429 quá hạn mức, 503 phụ thuộc tạm gián đoạn.
- Ký hiệu quyền: **Công khai**, **Chủ lượt** (phiên được cấp quyền hoặc tài khoản sở hữu), **NV** (nhân viên), **Bếp**, **QL** (quản lý), **QT** (quản trị), **ĐC** (người được giao quyền đối chiếu). Kiểm quyền trên backend. Phân trang cursor trả `{items,nextCursor}` khi có `cursor,limit`.

## Đối tượng trả về

- **Lượt khách:** `{id, date, time, startsAt, endsAt, guests, source, status, statusReason, version, items, preorderTotal, deposit, nextActions}`. `id` là mã công khai trên đường dẫn khách. Dòng món có `dishId,name,quantity,unitPrice,note`. Cọc rút gọn có `id,status,amountDue,expiresAt`.
- **Lượt vận hành:** mã lượt `code`, UUID nội bộ `id`, thời gian, số khách, nguồn, trạng thái, phiên bản, bàn và quyền thao tác. Chi tiết thêm món, cọc và lịch sử. Trường liên hệ/hành động chỉ trả theo quyền.
- **Món:** `{id,name,categoryId,category,description,image,price,available,published,version}`, trong đó version chỉ cần với vận hành. `MenuInput` gồm `name,categoryId,description?,image?,price,available,published`.
- **Cọc đầy đủ:** `{id,status,statusReason,amountDue,expiresAt,reference,payTo,qrImage,version}`. `payTo` có mã ngân hàng, chủ và số tài khoản nhận được duyệt. Bản vận hành thêm số đã nhận, cờ trễ, bằng chứng và lịch sử đối chiếu.
- **Phiên:** `{expiresAt,csrfToken}`, với phiên đăng nhập thêm `user:{id,displayName,role},permissions`. Danh tính và role lấy từ tài khoản trong DB.

## API khách và tài khoản

| Method và URL | Request | Response | Quyền và lỗi riêng | Trang dùng |
| --- | --- | --- | --- | --- |
| GET `/menu-items` | `q?,categoryId?` | 200 `{items}` món công bố | Công khai | `/`, `/thuc-don`, `/dat-ban/chon-mon` |
| GET `/availability-slots` | `date,guests,time?` | 200 `{date,guests,timeZone,slots:[{time,startsAt,available,reason}]}` | Công khai; 400/429 | `/dat-ban`, chat |
| POST `/guest/sessions` | Không body | 201/200 Phiên khách, Set-Cookie | Công khai; 403/429 | Mở đặt bàn/chat/tra cứu |
| POST `/reservations` | `date,time,guests,contact:{name,phone},note?,chatContext?` và khóa gửi | 201 Lượt khách | Khách có phiên; 401/403/409 | `/dat-ban`, xác nhận trong chat |
| GET `/guest/reservation-attempts` | Header `Idempotency-Key` của lần tạo | 200 Lượt khách | Chủ lượt theo phiên đã gửi; 401/404 | `/dat-ban`, chat khi mất phản hồi |
| GET `/reservations/{code}` | Mã lượt | 200 Lượt khách | Chủ lượt; 401/404 | Kết quả, chọn món, cọc, tra cứu |
| POST `/reservation-lookups` | `code,phone`; cơ chế xác minh bổ sung chưa rõ | 201/200 Lượt khách và quyền tra trên phiên | Khách có phiên; 401/403/404/429 | `/tra-cuu-dat-cho` |
| GET `/reservations` | `cursor?,limit?` | 200 Danh sách lượt của tài khoản | Khách đăng nhập; 401 | Lịch sử trong trang tra cứu, cần bổ sung UI |
| PUT `/reservations/{code}/preorders` | `expectedVersion,note?,items:[{dishId,quantity,expectedUnitPrice,note?}]` | 200 `{reservation,rejectedItems:[]}` | Chủ lượt; 401/403/404/409. Giá khách thấy dùng để phát hiện thay đổi. Món đổi giá/hết được báo và giữ bản lưu cũ | `/dat-ban/chon-mon` |
| POST `/reservations/{code}/deposits` | Không body, khóa gửi | 201 cấp mới hoặc 200 đọc khoản hiện tại, trả Cọc | Chủ lượt; 401/403/404/409/503 | `/dat-ban/dat-coc` |
| GET `/reservations/{code}/deposits/{depositId}` | Mã lượt và ID cọc | 200 Cọc | Chủ lượt; 401/404 | `/dat-ban/dat-coc` |
| POST `/reservations/{code}/change-requests` | `kind:reschedule/cancel,reason,expectedVersion,date?,time?,guests?`; cần khung mới nếu đổi | 201 `{id,status,kind}` | Chủ lượt; 401/403/404/409 | `/tra-cuu-dat-cho` |
| POST `/chat/messages` | `message,chatSessionId?,draft?,menuContext?`; nháp chỉ có ngày/giờ/số khách | 201 `{id,chatSessionId,text,draft,dishes,nextField,chatContext}`; có ngữ cảnh xác nhận khi đủ điều kiện | Khách có phiên; 401/403/409/429/503 | `ChatWidget` trong trang khách |
| POST `/customers` | `username,displayName,password,email?` | 201 `{id,displayName,status}` | Công khai; 409/429 | Đăng ký khách, UI mới nếu duyệt |
| POST `/customer/sessions`, POST `/ops/sessions` | `username,password,returnTo?` với đường dẫn nội bộ | 201 Phiên và Set-Cookie | Công khai; 401/403/429 | Đăng nhập khách (UI mới), `/van-hanh/dang-nhap` |
| GET, DELETE `/customer/sessions/current`, `/ops/sessions/current` | Cookie phiên, CSRF khi DELETE | 200 Phiên hoặc 204 đăng xuất | Đúng loại phiên; 401/403 | Layout tương ứng |
| PATCH `/accounts/me/passwords` | `currentPassword,newPassword` | 200 `{updated:true}` | Tài khoản đăng nhập; 400/401/403/429 | Cài đặt tài khoản, UI mới |
| POST `/password-resets`, PATCH `/password-resets/current` | POST `identifier`; PATCH bằng chứng phục hồi một lần và `newPassword` | 202 tiếp nhận hoặc 200 `{updated:true}` | Công khai; 400/429; kênh xác minh chưa rõ | Quên/đặt lại mật khẩu, UI mới |

## API vận hành

| Method và URL | Request | Response | Quyền và lỗi riêng | Trang dùng |
| --- | --- | --- | --- | --- |
| GET, POST `/ops/menu-items`; PATCH `/ops/menu-items/{dishId}` | GET `q?,categoryId?,published?`; ghi `MenuInput`, PATCH kèm version và trường sửa | 200 danh sách/món hoặc 201 món mới | QL; 401/403/404/409 | `/van-hanh/thuc-don` |
| GET, POST `/ops/menu-categories`; PATCH `/ops/menu-categories/{id}` | `name,slug,sortOrder,isActive` khi ghi | 200 danh sách/danh mục hoặc 201 danh mục mới | QL; 401/403/404/409 | Quản trị thực đơn |
| GET, POST `/ops/dining-tables`; PATCH `/ops/dining-tables/{id}` | GET `q?,areaId?,active?`; ghi `code,areaId,seats,isActive,positionX?,positionY?`, PATCH kèm version | 200 danh sách/bàn hoặc 201 bàn mới | QL; 401/403/404/409 | Quản trị bàn, mở rộng từ sơ đồ |
| GET `/ops/floorplans` | `date,time,area?` | 200 `{areas,tables,reservations,timeZone}`, mỗi bàn có mã/khu/sức chứa/trạng thái | NV, QL; 401/403 | `/van-hanh/so-do-ban` |
| GET `/ops/reservations`, GET `/ops/reservations/{id}` | Danh sách: `date?,time?,status?,q?,cursor?,limit?` | 200 Danh sách/Chi tiết lượt vận hành | NV, QL; 401/403/404 | Danh sách và chi tiết đặt chỗ |
| PUT `/ops/reservations/{id}/allocations` | `tableCodes,expectedVersion` | 200 Lượt vận hành | NV, QL; 401/403/404/409 | Sơ đồ và chi tiết lượt |
| POST `/ops/reservations/{id}/service-events` | `action,expectedVersion,note?,confirmNoShow?`; action gồm confirm, reject, mark_arrived, complete, mark_no_show, cancel | 201 Lượt vận hành và sự kiện | NV/QL theo hành động; 401/403/404/409 | Chi tiết lượt |
| GET `/ops/reservations/{id}/change-requests`; PATCH `/ops/reservations/{id}/change-requests/{requestId}` | GET theo lượt; PATCH `status,reason,expectedVersion` | 200 `{items}` hoặc `{request,reservation}` | QL; 401/403/404/409 | `/van-hanh/dat-cho/:id/doi-huy` |
| GET `/ops/deposits`, GET `/ops/deposits/{depositId}` | Danh sách: `status?,reservationId?,cursor?,limit?` | 200 Danh sách hoặc Cọc vận hành | ĐC, QL được cấp quyền; 401/403/404 | `/van-hanh/dat-coc` |
| POST `/ops/deposits/{depositId}/reconciliations` | `decision,expectedVersion,note?,evidence?`. Match cần `transactionId,transferContent,amountReceived,transferredAt`; ngoại lệ cần lý do | 201 Cọc vận hành đã cập nhật | ĐC; 401/403/404/409 | Chi tiết khoản cọc |
| GET `/ops/kitchen/preparations`; PATCH `/ops/kitchen/preparations/{reservationId}` | GET `date,time?,changesOnly?`; PATCH `status,expectedVersion` | 200 `{tickets,timeZone}` hoặc phiếu đã cập nhật. Phiếu có giờ, món, thay đổi, ghi chú món và tiến độ | Bếp; QL xem; 401/403/404/409 | `/van-hanh/chuan-bi-bep` |
| GET `/ops/reports` | `from,to,granularity?` (day/week/month) | 200 `{from,to,timeZone,asOf,metrics,byStatus,buckets,topDishes}` gồm lượt, no-show, hủy, cọc xác minh, tỷ lệ dùng bàn và giá trị món hoàn thành | QL; 401/403 | `/van-hanh/bao-cao` |
| POST `/ops/staff-account-requests`; GET `/ops/staff-accounts` | POST `username,displayName,password,email?`; GET có `cursor?,limit?,status?` | 201 `{id,status}` hoặc 200 danh sách | POST công khai; GET QT; 401/403/409/429 | Đăng ký vận hành, quản lý tài khoản |
| POST `/ops/staff-accounts`; PATCH `/ops/staff-accounts/{id}` | Tạo bằng thông tin tài khoản và role nhân sự; PATCH `status?,role?` để duyệt, từ chối, cấp lại quyền, vô hiệu hóa | 201/200 `{id,displayName,username,role,status}` | QT; 401/403/404/409 | `/van-hanh/tai-khoan` |
| GET `/notifications`; PATCH `/notifications/{id}` | GET `unread?,cursor?,limit?`; PATCH `{read:true}` | 200 danh sách/thông báo đã đọc | Tài khoản nhận; 401/404 | Layout khách/vận hành, UI mới |

## Làm thêm và ghép client

- **Tiệc:** POST `/event-requests` nhận `date,time,guests,occasion,name,phone,note?`, trả 201 `{id,status}` cho khách có phiên. GET `/ops/event-requests?status=` và PATCH `/ops/event-requests/{id}` nhận `{status,note}`, trả 200 cho QL. Lỗi 401/403/404/409/429. Trang `/dat-tiec`, `/van-hanh/dat-tiec`.
- **Đánh giá:** POST `/reservations/{code}/reviews` nhận `rating,comment?`, trả 201 `{id,status}` cho chủ lượt hoàn thành. GET `/reviews` chỉ đọc bài công bố; GET `/ops/reviews?status=` và PATCH `/ops/reviews/{id}` nhận `{status,note?}`, trả 200 cho QL. Lỗi 401/403/404/409/429. Trang `/danh-gia`, `/van-hanh/danh-gia`.
- **Tool Calling:** giữ `POST /chat/messages`; chọn công cụ trong backend, nháp có hạn và ràng buộc với đúng phiên/khung đã xác nhận. Gọi tạo lượt chỉ sau thao tác xác nhận rõ của khách. OIDC và webhook ngân hàng đều chưa rõ.
- Đổi đồng bộ client: `/menu` → `/menu-items`, `/availability` → `/availability-slots`, `/guest/session` → `/guest/sessions`, `/ops/floorplan` → `/ops/floorplans`, `/ops/reservations/{id}/allocation` → `/ops/reservations/{id}/allocations`, `/ops/menu*` → `/ops/menu-items*`, `/ops/auth/login` và `/ops/session` → `/ops/sessions*`. Đổi luồng đăng ký/duyệt tài khoản theo bảng trên, thay trình xử lý lỗi để đọc `detail`, dùng fetch thật và cập nhật kiểu phản hồi các endpoint thay mã. Không bật mock cho các kịch bản nghiệm thu trên Vercel.
