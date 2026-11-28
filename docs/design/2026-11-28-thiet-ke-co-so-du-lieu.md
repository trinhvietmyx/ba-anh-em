# Thiết kế cơ sở dữ liệu PostgreSQL

Bản chốt thiết kế dữ liệu cho demo một nhà hàng ngày 28/11/2026. Cấu hình lịch, thời lượng, giữ bàn và cọc dùng giả định demo trong [phân tích đề tài](2026-11-28-phan-tich-de-tai.md). Tham chiếu [thiết kế API](2026-11-28-thiet-ke-api.md) để ghép client.

## Quy ước

Mọi bảng có `id uuid PK`. Các bảng có trạng thái thay đổi có `created_at`, `updated_at timestamptz` mặc định thời điểm hiện tại. Bảng nhật ký bất biến có `created_at`. Cột trong danh sách là NOT NULL, trừ cột có dấu `?`. UQ là UNIQUE, FK là khóa ngoại. Tiền dùng `numeric(14,0)` VND. Thời điểm dùng `timestamptz`, lịch phục vụ hiển thị theo `Asia/Ho_Chi_Minh`. Khung chiếm bàn là khoảng nửa mở `[start,end)`. Mọi thay đổi schema đi qua Alembic.

## Bảng và ràng buộc

| Bảng | Cột nghiệp vụ và ràng buộc |
| --- | --- |
| `users` | `username varchar(64)` UQ sau chuẩn hóa, `password_hash text`, `display_name varchar(80)`, `email varchar(254)?` UQ sau chuẩn hóa, `email_verified_at timestamptz?`, `role varchar(24)` IN `customer,employee,kitchen,manager,admin`, `status varchar(12)` IN `pending,active,rejected,inactive`. Tự đăng ký nhân viên chỉ tạo vai employee ở trạng thái pending. |
| `sessions` | `user_id uuid? FK users`, `kind varchar(8)` IN `guest,customer,staff`, `session_hash text` UQ, `expires_at timestamptz`, `revoked_at timestamptz?`. CHECK guest không gắn user, hai loại còn lại có user. Backend kiểm role khớp loại phiên. |
| `password_resets` | `user_id uuid FK users`, `reset_hash text` UQ, `expires_at timestamptz`, `used_at timestamptz?`. Dùng một lần. Chỉ cấp qua kênh đã xác minh được nhóm duyệt. |
| `dining_areas` | `code varchar(24)` UQ, `name varchar(80)`, `sort_order smallint` ≥ 0, `is_active boolean`. |
| `dining_tables` | `dining_area_id uuid FK dining_areas`, `code varchar(24)` UQ, `seats smallint` > 0, `is_active boolean`, `position_x smallint?`, `position_y smallint?`, `version integer` > 0. CHECK tọa độ cùng có hoặc cùng trống, khi có thì ≥ 0. |
| `service_windows` | `weekday smallint?` 0–6 (thứ Hai = 0), `service_date date?`, `opens_at time?`, `closes_at time?`, `is_closed boolean`, `slot_minutes smallint?`, `duration_minutes smallint?`. CHECK đúng một trong weekday/service_date. Dòng mở có giờ tăng dần và số phút > 0; dòng đóng dành cho ngày ngoại lệ. Ngoại lệ theo ngày thay toàn bộ lịch tuần ngày đó; dịch vụ kiểm các khoảng trong cùng ngày không chồng nhau. Quy tắc ca qua nửa đêm chưa rõ. |
| `menu_categories` | `name varchar(80)`, `slug varchar(80)` UQ, `sort_order smallint` ≥ 0, `is_active boolean`. |
| `menu_items` | `menu_category_id uuid FK menu_categories`, `slug varchar(100)` UQ, `name varchar(120)`, `description text?`, `image_url text?`, `price_vnd numeric(14,0)` ≥ 0, `is_published boolean`, `is_available boolean`, `version integer` > 0. Chỉ món công bố thuộc danh mục hoạt động xuất hiện công khai. |
| `reservations` | `code varchar(32)` UQ, `user_id uuid? FK users`, `contact_name varchar(80)`, `contact_phone varchar(24)`, `note varchar(200)?`, `guest_count smallint` > 0, `starts_at, ends_at timestamptz` với end > start, `hold_until timestamptz?`, `source varchar(8)` IN `web,chat,staff`, `status varchar(16)` IN `pending,confirmed,arrived,completed,cancelled,no_show`, `status_reason text?`, `version integer` > 0. Mã công khai sinh khó đoán. |
| `reservation_grants` | `reservation_id uuid FK reservations`, `session_id uuid FK sessions`, `expires_at timestamptz`, UQ cặp reservation/session. Cấp khi tạo hoặc xác minh quyền sở hữu thành công. |
| `reservation_change_requests` | `reservation_id uuid FK reservations`, `session_id uuid FK sessions`, `kind varchar(12)` IN `reschedule,cancel`, `reason text`, `requested_starts_at timestamptz?`, `requested_guest_count smallint?` > 0, `status varchar(12)` IN `pending,accepted,declined`, `decided_by_user_id uuid? FK users`, `decision_note text?`. Khung/số khách mới bắt buộc khi đổi; người duyệt bắt buộc khi đã quyết định. UQ có điều kiện tối đa một yêu cầu pending/lượt. |
| `table_allocations` | `reservation_id uuid FK reservations`, `dining_table_id uuid FK dining_tables`, `occupied_during tstzrange`, `state varchar(12)` IN `held,committed,released`. CHECK khoảng hữu hạn, khác rỗng và dạng `[)`. Exclusion GiST cho cùng bàn và khoảng `&&` khi trạng thái held/committed, dự kiến dùng `btree_gist`. |
| `preorders` | `reservation_id uuid FK reservations` UQ, `note varchar(200)?`, `total_vnd numeric(14,0)` ≥ 0, `kitchen_status varchar(16)` IN `pending,preparing,ready,cancelled`, `released_to_kitchen_at timestamptz?`, `kitchen_updated_at timestamptz?`. Khi thay món, backend tính tổng và xác định trạng thái bếp trong giao dịch. |
| `preorder_items` | `preorder_id uuid FK preorders`, `menu_item_id uuid FK menu_items`, `item_name varchar(120)`, `quantity smallint` > 0, `unit_price_vnd numeric(14,0)` ≥ 0, `note varchar(200)?`. UQ cặp preorder/món; tên và đơn giá lưu tại lúc chốt. |
| `deposit_requests` | `reservation_id uuid FK reservations`, `reference varchar(64)` UQ, `amount_due_vnd numeric(14,0)` > 0, `expires_at timestamptz`, `status varchar(12)` IN `pending,review,verified,exception,expired`, `status_reason text?`, `version integer` > 0. UQ có điều kiện tối đa một khoản chưa hết hiệu lực xử lý trên mỗi lượt (pending/review/verified/exception). |
| `payment_transactions` | `deposit_request_id uuid? FK deposit_requests`, `bank_source varchar(48)`, `transaction_ref varchar(120)`, `transfer_content varchar(140)`, `amount_vnd numeric(14,0)` > 0, `transferred_at timestamptz`. UQ `(bank_source, transaction_ref)`; `bank_source` xác định nguồn/tài khoản nhận đã cấu hình. |
| `deposit_reconciliations` | `deposit_request_id uuid FK deposit_requests`, `payment_transaction_id uuid? FK payment_transactions`, `user_id uuid FK users`, `decision varchar(12)` IN `matched,exception`, `reason text?`. Kiểm matched có giao dịch thuộc đúng khoản, exception có lý do. UQ có điều kiện cho quyết định matched theo từng khoản và giao dịch. Chỉ thêm dòng. |
| `reservation_events` | `reservation_id uuid FK reservations`, `user_id uuid? FK users`, `actor_kind varchar(12)` IN `guest,staff,system`, `event_type varchar(32)`, `from_status varchar(16)?`, `to_status varchar(16)?`, `note text?`, `data jsonb?` (chỉ dữ liệu nghiệp vụ cần truy vết). Chỉ thêm dòng. |
| `notifications` | `reservation_event_id uuid FK reservation_events`, `user_id uuid FK users`, `kind varchar(32)`, `read_at timestamptz?`. UQ theo sự kiện, người nhận, loại. Thông báo trong ứng dụng là phương án đề xuất; kênh ngoài chưa rõ. |
| `idempotency_records` | `session_id uuid FK sessions`, `operation varchar(64)`, `key varchar(128)`, `request_hash text`, `result_type varchar(32)?`, `result_id uuid?`, `result_status smallint?`, `expires_at timestamptz`. UQ `(session_id,operation,key)`. `result_id` là con trỏ đa loại được dịch vụ kiểm; không lưu lại body có liên hệ. |
| `chat_sessions` | `session_id uuid FK sessions`, `state jsonb` chứa nháp ngày/giờ/số khách và ngữ cảnh món, `expires_at timestamptz`, `confirmed_at timestamptz?`, `reservation_id uuid? FK reservations`. Nháp gắn phiên và hết hạn; liên hệ truyền riêng qua tạo lượt. |
| `chat_messages` | `chat_session_id uuid FK chat_sessions`, `intent varchar(24)`, `outcome varchar(24)`, `latency_ms integer` ≥ 0. Lưu siêu dữ liệu phục vụ kiểm thử/truy vết; nội dung phản hồi truyền cho client. Hạn lưu chưa rõ. |

## Toàn vẹn và xử lý đồng thời

- Tạo/đổi/phân bàn chạy trong một giao dịch. Khóa và kiểm lại lượt/bàn liên quan, dọn các giữ chỗ quá hạn, kiểm lịch/sức chứa, rồi ghi phân bàn. Kiểm sức chứa theo bàn còn hiệu lực và quy tắc ghép đã duyệt. Constraint GiST bảo vệ bước ghi cuối cùng. Nếu xung đột, rollback toàn bộ, giữ phân bàn cũ và trả 409 cho lần ghi thất bại. Hai lịch kề nhau tại ranh giới được phép.
- Tạo lượt, sửa món, đối chiếu cọc và đổi trạng thái dùng idempotency cho gửi lại. Nếu dùng khóa với payload khác trả 409. Cập nhật có `expectedVersion`, sai phiên bản trả 409. Đối chiếu đúng chỉ chuyển trạng thái khi vẫn thỏa điều kiện; khoản đến trễ sau khi bàn đã cấp lại đi vào ngoại lệ riêng.
- Khóa phiên bản của lượt khi ghi món, phân bàn, đổi/hủy hoặc cập nhật bếp. Thay đổi hiệu lực và sự kiện lưu cùng giao dịch. Từ chối lượt được lưu dưới `cancelled` với lý do tách biệt. Mốc đủ điều kiện no-show, hủy và hết hạn giữ quyết định lúc giải phóng bàn.
- Bỏ công bố hoặc vô hiệu hóa món/bàn đã dùng để giữ lịch sử. FK mặc định RESTRICT với dữ liệu nghiệp vụ. Gỡ lịch tương lai phải xử lý lượt đang giữ/xác nhận trong cùng quy trình. Hạn giữ bàn cho demo theo phân tích đề tài. Chính sách xóa dữ liệu cá nhân và thời hạn phiên chưa rõ.
- Chỉ mục đề xuất: `reservations(starts_at, status)`, `reservations(user_id, starts_at)`, `reservation_events(reservation_id, created_at)`, `table_allocations(reservation_id, state)`, `deposit_requests(status, expires_at)`, `preorders(kitchen_status, released_to_kitchen_at)`. Báo cáo tổng hợp theo múi giờ nhà hàng từ bảng nguồn, món hoàn thành tính theo đơn giá đã chốt.

## ERD MVP

~~~mermaid
erDiagram
    USERS o|--o{ SESSIONS : "có phiên"
    USERS ||--o{ PASSWORD_RESETS : "phục hồi"
    USERS o|--o{ RESERVATIONS : "sở hữu"
    USERS o|--o{ RESERVATION_EVENTS : "thực hiện"
    USERS ||--o{ DEPOSIT_RECONCILIATIONS : "đối chiếu"
    USERS ||--o{ NOTIFICATIONS : "nhận"
    SESSIONS ||--o{ RESERVATION_GRANTS : "được cấp quyền"
    SESSIONS ||--o{ RESERVATION_CHANGE_REQUESTS : "gửi yêu cầu"
    USERS o|--o{ RESERVATION_CHANGE_REQUESTS : "duyệt yêu cầu"
    SESSIONS ||--o{ IDEMPOTENCY_RECORDS : "chống ghi lặp"
    SESSIONS ||--o{ CHAT_SESSIONS : "mở hội thoại"
    CHAT_SESSIONS ||--o{ CHAT_MESSAGES : "ghi nhận"
    RESERVATIONS o|--o{ CHAT_SESSIONS : "nháp đã chốt"
    DINING_AREAS ||--o{ DINING_TABLES : "gồm"
    DINING_TABLES ||--o{ TABLE_ALLOCATIONS : "được phân"
    RESERVATIONS ||--o{ TABLE_ALLOCATIONS : "giữ bàn"
    RESERVATIONS ||--o{ RESERVATION_GRANTS : "được truy cập"
    RESERVATIONS ||--o{ RESERVATION_CHANGE_REQUESTS : "đổi hoặc hủy"
    RESERVATIONS ||--o{ RESERVATION_EVENTS : "lưu lịch sử"
    RESERVATION_EVENTS ||--o{ NOTIFICATIONS : "phát sinh"
    RESERVATIONS ||--o| PREORDERS : "đặt món"
    PREORDERS ||--o{ PREORDER_ITEMS : "gồm"
    MENU_CATEGORIES ||--o{ MENU_ITEMS : "phân loại"
    MENU_ITEMS ||--o{ PREORDER_ITEMS : "được chọn"
    RESERVATIONS ||--o{ DEPOSIT_REQUESTS : "yêu cầu cọc"
    DEPOSIT_REQUESTS o|--o{ PAYMENT_TRANSACTIONS : "ghi chuyển khoản"
    DEPOSIT_REQUESTS ||--o{ DEPOSIT_RECONCILIATIONS : "ghi quyết định"
    PAYMENT_TRANSACTIONS o|--o{ DEPOSIT_RECONCILIATIONS : "cung cấp bằng chứng"
    SERVICE_WINDOWS {
        uuid id PK
        smallint weekday
        date service_date
    }
~~~

## Khi duyệt mức Tốt

- `event_requests`: `contact_name varchar(80)`, `contact_phone varchar(24)`, `starts_at timestamptz`, `guest_count smallint` > 0, `occasion varchar(80)`, `note text?`, `status varchar(12)` IN `pending,accepted,declined`, `decided_by_user_id uuid? FK users`, `decision_note text?`.
- `reviews`: `reservation_id uuid FK reservations` UQ, `rating smallint` từ 1 đến 5, `comment text?`, `status varchar(12)` IN `pending,published,declined`, `reviewed_by_user_id uuid? FK users`, `moderation_note text?`. Tạo sau lượt hoàn thành và xác minh đúng khách. Tool Calling dùng lại phiên chat, thực đơn, lịch và dịch vụ đặt bàn.

~~~mermaid
erDiagram
    RESERVATIONS ||--o| REVIEWS : "được đánh giá"
    USERS o|--o{ REVIEWS : "kiểm duyệt"
    USERS o|--o{ EVENT_REQUESTS : "xử lý tiệc"
~~~
