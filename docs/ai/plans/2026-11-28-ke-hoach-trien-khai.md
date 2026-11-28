# Kế hoạch triển khai Nhà hàng Ba Anh Em

**Mục tiêu** Hoàn thành bản demo Vercel chạy đủ MVP và hồ sơ đúng hạn. Dùng React/Vite hiện có, FastAPI với PostgreSQL và Alembic. Căn cứ [hiện trạng](../notes/2026-11-28-hien-trang-frontend.md) và các bản chốt [phạm vi](../../design/2026-11-28-phan-tich-de-tai.md), [database](../../design/2026-11-28-thiet-ke-co-so-du-lieu.md), [API](../../design/2026-11-28-thiet-ke-api.md).

## Nhân sự và lịch cơ sở

- **TV1 Nguyễn Trường Thi** phụ trách frontend, thiết kế và video. **TV2 Phạm Phúc Thiện** phụ trách QA, yêu cầu và hồ sơ. **TV3 Trịnh Viết Mỹ** phụ trách FastAPI, PostgreSQL và hạ tầng; WBS ghi kiêm PM/SM, tôn chỉ còn chỗ trống PM.
- Nhóm có ba người, 2,5 ngày/người/Sprint, tương đương 20 giờ/người/Sprint và 480 giờ cho tám Sprint. WBS đã phân đủ 480 giờ cho 52 gói cơ sở và chưa bao gồm cọc, sơ đồ ở mức bắt buộc. Bảng dưới là **đề xuất tái ưu tiên và gộp công việc** để nhóm cân đối, không cộng thêm giờ lên WBS cũ. Các giờ chỉ tính cho người chủ trì; cần tính thời gian phối hợp và review khi nhập MS Project. Giờ thực tế đã dùng và ngày ký M1 chưa rõ.
- S1 (17–23/11) và S2 (24–30/11) là khảo sát, đặc tả, thiết kế, WBS và M2. Xác minh đầu ra đã có trước khi lập lại thời lượng; M1 trong WBS là 23/11, tôn chỉ nêu 28/11. S3–S8 theo lịch dưới đây, làm bù 26/12 và nghỉ 01/01 theo tôn chỉ.
- **14/12/2026** là hạn nộp giữa kỳ theo đề gốc. **21/12/2026** giữ làm mốc M4 demo v0.2 nội bộ; lịch trình bày với giảng viên chưa rõ. **11/01/2027** là mốc nội bộ M6/v1.0. **14/01/2027** là hạn nộp chính thức cuối kỳ.
- Bắt đầu bằng [giả định demo trong phân tích đề tài](../../design/2026-11-28-phan-tich-de-tai.md#giả-định-để-làm-demo-môn-học). Tiếp tục các task kỹ thuật theo lịch.
- Mỗi dòng thành một issue Jira có người nhận, hạn, tiêu chí và nhánh. Dùng nhánh `feature/*` hoặc `fix/*` từ `develop`, PR về `develop`, tối thiểu một người khác review. Chạy toàn bộ mới đưa `develop` vào `main`. Thư mục hiện tại chưa nhận diện được Git checkout; tên nhánh là đề xuất cho repo dùng để nộp.

## Thông tin học phần sẽ bổ sung

- **D01–D27.** Danh mục và mẫu chính thức chưa rõ. Khi giảng viên cung cấp, nhóm bổ sung và gắn mã vào hồ sơ tại T32.
- **Giữa kỳ.** Danh mục tệp nộp và ngày trình bày chưa rõ. Nhóm chuẩn bị gói dự kiến ở T02 và T13, cập nhật khi có hướng dẫn. Hạn nộp vẫn theo đề gốc, ngày 14/12/2026.

## Task theo phụ thuộc

Giờ trong ngoặc là ước lượng chủ trì. Dấu “—” chỉ task có thể bắt đầu từ nguồn hiện có. Với task ghép frontend, có thể chuẩn bị trên hợp đồng đã chốt và chỉ đánh dấu xong sau khi kiểm với API thật.

| ID và task | Sau | Chủ trì, hạn | Kết quả cần đạt và cách kiểm | Nhánh Git |
| --- | --- | --- | --- | --- |
| T01 Chốt phạm vi, hợp đồng và dữ liệu demo | — | TV3 · 30/11 | Ghi quy tắc demo về lịch, giữ bàn, cọc và quyền vào biên bản M2. Kiểm API và repo dự kiến dùng để nộp. | `feature/scope-baseline` |
| T02 Lập backlog và gói giữa kỳ | — | TV2 · 30/11 | Truy vết ≥25 story, chuẩn bị WBS/từ điển, Gantt/PERT/đường găng, RACI, DoD, rủi ro, truyền thông và đường cơ sở chi phí. Lập danh sách đầu ra dự kiến theo hồ sơ hiện có. | `feature/project-baseline` |
| **S3 · 01–07/12 · M3 v0.1** | | | | |
| T03 Nền FastAPI, PostgreSQL và seed | T01 | TV3 · 03/12 (6h) | Chạy migration/seed trên DB rỗng, kiểm Swagger và ≥30 bàn, 50 món, 5 nhóm, năm vai trò mẫu theo hồ sơ. Dữ liệu demo không dùng thông tin cá nhân thật. | `feature/api-foundation` |
| T04 Phiên và quyền | T03 | TV3 · 06/12 (7h) | Phiên khách và nhân sự, đăng nhập/đăng xuất, quyền theo vai trò và cấp/duyệt nhân viên. Kiểm tài khoản chờ, session hết hạn, 401/403 và vai trò không lấy từ form. | `feature/auth-sessions` |
| T05 Danh mục món và bàn | T03, T04 | TV3 · 07/12 (7h) | API menu, danh mục, bàn với trạng thái sử dụng. Kiểm món ẩn, dữ liệu sai, trùng mã và sửa trên phiên bản cũ. | `feature/menu-table-api` |
| T06 Nối client FastAPI | T01, T03 | TV1 · 05/12 (7h) | Cấu hình demo/API, fetch thật, DTO và lỗi `detail`. Kiểm Network cho thấy request đến API và UI có chờ/lỗi/thử lại. | `fix/frontend-api-transport` |
| T07 Nối menu và màn tài khoản nhân sự | T04–T06 | TV1 · 07/12 (10h) | Duyệt menu, chỉnh món và cấp tài khoản từ UI; bổ sung mô tả/ảnh và hiển thị theo vai trò. Kiểm dữ liệu giữ sau tải lại và vai trò sai bị từ chối. | `feature/menu-staff-ui` |
| T08 Lập bộ kiểm thử và minh chứng giữa kỳ | T02, T03 | TV2 · 07/12 (14h) | Bảng truy vết ca kiểm thử, chốt phương pháp đo tải, soạn gói chương 2–6 và chụp minh chứng M3. Rà thiếu đầu ra và lỗi chặn MVP. | `feature/qa-and-midterm-baseline` |
| **S4 · 08–14/12 · nộp giữa kỳ** | | | | |
| T09 Lịch, giữ bàn, tạo lượt và lấy lại kết quả | T03–T05 | TV3 · 11/12 (12h) | Tạo lượt web/session và khôi phục bằng khóa lần gửi. Với hai yêu cầu cạnh tranh, chỉ một giữ được bàn; thử khung giao nhau, hai khung kề và gửi lại. | `feature/reservation-locking` |
| T10 Vận hành lượt, sơ đồ và phân bàn | T09 | TV3 · 13/12 (8h) | API danh sách/chi tiết, sơ đồ, gán lại và trạng thái phục vụ. Kiểm bàn thiếu chỗ/bị trùng, thao tác stale, no-show quá sớm và rollback bố trí cũ. | `feature/booking-operations` |
| T11 Nối form đặt bàn và tra cứu theo phiên | T06, T09 | TV1 · 12/12 (9h) | Tạo–kết quả–phục hồi qua API. Kiểm tải lại, xung đột cặp ngày/giờ và không xem được lượt ở phiên khác. | `feature/booking-ui-integration` |
| T12 Nối sơ đồ, CRUD bàn và quản lý lượt | T05, T06, T10 | TV1 · 14/12 (10h) | UI xem theo ca, quản lý bàn và lưu xếp bàn; hai màn hình hiển thị nhất quán. Kiểm trên desktop/mobile và quyền sai. | `feature/floorplan-operations-ui` |
| T13 Chuẩn bị gói nộp giữa kỳ | T02, T08 | TV2 · 13/12 (9h) | Chuẩn bị Word/PDF, WBS/link và minh chứng. Bổ sung theo hướng dẫn khi có, kiểm mở tệp và quyền link trước hạn nộp 14/12. | `feature/midterm-package` |
| T14 QA đặt bàn và phân quyền | T09–T12 | TV2 · 14/12 (9h) | Có bằng chứng chống trùng, hết giữ, quyền truy cập, đổi bố trí và no-show sớm. Ghi lỗi, người sửa và kết quả kiểm lại. | `feature/reservation-qa` |
| **S5 · 15–21/12 · M4 v0.2 nội bộ** | | | | |
| T15 API món trước và phiếu bếp | T05, T10 | TV3 · 17/12 (9h) | Lưu số lượng/ghi chú và giá chốt, chuyển phiếu đủ điều kiện, cập nhật tiến độ. Kiểm món hết, sửa đồng thời, dữ liệu bếp tối thiểu. | `feature/preorder-kitchen-api` |
| T16 API VietQR và đối chiếu cọc | T09, T10 | TV3 · 21/12 (11h) | Cấp khoản cọc và QR, lưu đối chiếu cùng lịch sử. Dùng giao dịch mẫu để thử đúng tiền, thiếu/thừa, sai mã, trễ, lặp và bàn đã cấp lại. | `feature/vietqr-reconciliation` |
| T17 Nối chọn món và màn bếp | T06, T15 | TV1 · 19/12 (8h) | UI đọc lại món/tổng server, ghi chú, nhận và cập nhật phiếu bếp. Kiểm khi món hết, đổi giá, đổi số lượng và phiên hết hạn. | `feature/preorder-kitchen-ui` |
| T18 Nối cọc khách và vận hành | T06, T16 | TV1 · 21/12 (9h) | QR, hạn, tải lại, xác minh/ngoại lệ và xem kết quả lượt. Kiểm sao chép đúng và luồng ảnh QR lỗi vẫn thấy thông tin chuyển. | `feature/deposit-ui` |
| T19 QA v0.2 và soạn bộ câu hỏi chatbot | T15–T18 | TV2 · 21/12 (17h) | Báo cáo web–món–cọc–bếp, bộ 40 câu hỏi và rubric. Xem lại chứng cứ thanh toán trên dữ liệu kiểm, ghi sai lệch với phạm vi. | `feature/mvp-journey-qa` |
| **S6 · 22–28/12 · đủ luồng MVP trên môi trường tích hợp** | | | | |
| T20 Groq tư vấn và đặt bàn qua hội thoại | T05, T09, T19 | TV3 · 25/12 (9h) | Chat tư vấn theo menu, chuẩn bị nháp, tạo lượt sau xác nhận và giữ bàn qua nghiệp vụ chung. Kiểm Groq lỗi, liên hệ không gửi LLM và gửi lặp. | `feature/groq-chat-booking` |
| T21 Báo cáo và thông báo trong ứng dụng | T10, T15, T16 | TV3 · 27/12 (6h) | Tổng hợp theo kỳ từ DB, phát thông báo khi đổi trạng thái. So số tay cho no-show, cọc, bàn, món và kỳ trống. | `feature/reports-notifications-api` |
| T22 Lịch sử và yêu cầu đổi/hủy | T04, T09, T10 | TV3 · 28/12 (5h) | Tra cứu có xác minh, lịch sử và xử lý đổi/hủy có audit. Kiểm sai quyền, đổi trùng, bàn cũ còn nguyên khi thất bại. | `feature/reservation-changes` |
| T23 Nối chatbot và phục hồi lỗi | T06, T20 | TV1 · 26/12 (8h) | Xác nhận rõ, hiển thị lượt và đường sang form. Kiểm chat→kết quả→món/cọc, hết chỗ và Groq gián đoạn. | `feature/chat-ui-integration` |
| T24 Nối báo cáo, thông báo và đổi/hủy | T06, T21, T22 | TV1 · 28/12 (10h) | Màn theo quyền và dữ liệu thực, biểu thị kỳ trống. Đối chiếu trang báo cáo với API và luồng hủy/đổi giữa khách và nhân viên. | `feature/report-and-change-ui` |
| T25 Kiểm trước phát hành và cập nhật hồ sơ | T19–T24 | TV2 · 28/12 (18h) | Đủ ≥50 ca, trong đó ≥20 luồng bàn/món. Chạy bộ 40 câu chatbot, cập nhật truy vết và danh mục hồ sơ. | `feature/qa-release-baseline` |
| **S7 · 29/12–04/01 · M5 v1.0-rc** | | | | |
| T26 Triển khai Vercel và dịch vụ, thử khôi phục | T20–T25 | TV3 · 31/12 (10h) | Vercel URL với FastAPI/DB hoạt động qua HTTPS; cấu hình Groq/VietQR đã duyệt và backup hằng ngày. Kiểm mở sâu route, Swagger, phiên và phục hồi backup. | `feature/public-demo-deployment` |
| T27 Hoàn thiện tài khoản theo YC01 | T04, T22 | TV3 · 04/01 (7h) | Chọn kênh phục hồi khả dụng cho môi trường demo khi bắt đầu task. API tài khoản khách và đổi/quên mật khẩu. Kiểm thu hồi phiên và chứng cứ phục hồi dùng một lần. | `feature/account-recovery-api` |
| T28 Ghép màn tài khoản và kiểm tương thích | T07, T26, T27 | TV1 · 04/01 (14h) | UI đăng ký/đăng nhập khách, đổi/quên mật khẩu; hoàn thiện hiển thị trên trình duyệt được yêu cầu. Kiểm cả đường dẫn Vercel mở ở phiên mới và thông báo lỗi. | `feature/customer-account-ui` |
| T29 Kiểm bản công khai và UAT | T25, T26, T28 | TV2 · 04/01 (18h) | Chạy khách web/chat, cọc, sơ đồ, bếp và báo cáo. Kiểm ≥32/40, trung bình ≤5 giây, 100 người dùng đồng thời, tải trang ≤3 giây, quyền API. Chuẩn bị song song và chốt quyền sau T28. Nếu được duyệt, UAT ≥10 người/5 vai trò/30 lượt, ≥4/5. | `feature/public-demo-acceptance` |
| **S8 · 05–11/01 · M6 v1.0** | | | | |
| T30 Sửa lỗi nghiệm thu và đóng gói phát hành | T27–T29 | TV3 · 11/01 (13h) | Fix ưu tiên, chạy hồi quy với TV2, phát hành v1.0 và mã ZIP. Đối chiếu tag, URL, backup, Swagger và phiên bản trong video. | `fix/release-regressions` |
| T31 Hướng dẫn, slide và video | T26, T29 | TV1 · 10/01 (16h) | Hướng dẫn năm vai trò, slide và video demo 5–7 phút; thành viên khác làm theo, thử phát video và xác nhận đầy đủ luồng bắt buộc. | `feature/demo-materials` |
| T32 Báo cáo cuối kỳ và bàn giao | T02, T29–T31 | TV2 · 11/01 (16h) | Đủ 10 chương Word/PDF, WBS Jira + Excel/MS Project, bảng đóng góp, truyền thông, slide/video, link GitHub/Git, Jira, Figma, Vercel, ZIP và cách gửi tài khoản demo riêng qua kênh được phép. Gắn và rà 27 mã khi có danh mục chính thức. Kiểm tệp và quyền từ tài khoản khác trước hạn 14/01. | `feature/final-handover` |

**Năng lực dự kiến.** Giờ chủ trì TV1/TV2/TV3 theo S3–S8 lần lượt là 17/14/20, 19/18/20, 17/17/20, 18/18/20, 14/18/17, 16/16/13. So với trần 20 giờ/người/Sprint, TV3 đã kín S3–S6; TV1/TV2 dành phần còn lại để review, thử và hỗ trợ tích hợp. TV3 và TV2 cần dời đầu việc ít ảnh hưởng nếu review hoặc sự cố dùng hết phần còn lại. Ngày 12–14/01 giữ cho kiểm gói và nộp. Đường phụ thuộc cần theo sát là T03 → T04/T05 → T09 → T10 → T15/T16 → T20/T21/T22 → T25/T26 → T29 → T30/T32. Tính đường găng chính thức sau khi xác nhận thời lượng và lịch từng người trong MS Project.

## Điều kiện qua mốc và backlog mức Tốt

- Definition of Done gồm chạy luồng đúng/sai, `npm run build`, `npm run typecheck`, `npm run lint` sau khi cấu hình tác vụ lint theo RULES, `ruff check .`, `pytest` và cập nhật OpenAPI/kiểu TS, migration, tài liệu tương ứng. Review trong 24 giờ theo quy ước, cập nhật tiến độ ít nhất hai lần/tuần và báo khi vướng quá một ngày.
- QA đối chiếu cọc và no-show với phiên bản triển khai, kiểm riêng tranh chỗ giữa web/chat, gửi lại khi mất mạng và tài khoản không có quyền. Chuẩn bị minh chứng cho CLO2 (chương 2–6) và CLO3 (chương 7–10 theo hướng dẫn báo cáo), cùng chỉ số tiến độ/chi phí của WBS. Ghi rõ tiêu chí đã kiểm và tiêu chí còn chờ môi trường.
- T33 **Đặt tiệc**, sau T29 nếu còn giờ, TV1 phụ trách cùng TV3. Có luồng gửi/duyệt nếu xác nhận phạm vi; thử thiếu sức chứa, duyệt sai quyền và kiểm trạng thái. Nhánh `feature/event-requests`. Hạn chưa rõ.
- T34 **Đánh giá**, sau T29 nếu còn giờ, TV1 phụ trách cùng TV3. Có đánh giá sau lượt hoàn thành và kiểm duyệt; thử gửi trùng/sai lượt. Nhánh `feature/guest-reviews`. Hạn chưa rõ.
- T35 **Tool Calling**, sau T20 và T29 nếu còn giờ, TV3 phụ trách. Chứng minh Groq chọn công cụ từ hội thoại và chỉ ghi sau xác nhận; thử nháp hết hạn và quyền sai. Nhánh `feature/chat-tool-calling`. Hạn chưa rõ.

Nguồn: [mốc nộp](../../requirements/yeu-cau-de-tai.txt), [hướng dẫn cuối kỳ](../../reports/yeu-cau-bao-cao-cuoi-ky.txt), [WBS và hồ sơ nhóm NOOB](../../reports/ho-so-du-an/).
