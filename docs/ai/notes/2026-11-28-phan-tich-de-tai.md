# Phân tích đề tài Nhà hàng Ba Anh Em

Bản chốt phạm vi demo môn học ngày 28/11/2026. Thông tin nộp bài chưa được cung cấp được ghi ở cuối tài liệu.

## Mục tiêu và căn cứ

- Website tiếp nhận đặt bàn 24/7 theo giờ phục vụ, giúp khách xem và đặt món trước, giảm no-show bằng đặt cọc và giúp nhân viên tránh trùng bàn. Quản lý có dữ liệu tập trung, bếp nhận món cần chuẩn bị.
- Đề gốc quyết định phạm vi và tích hợp. Hồ sơ NOOB bổ sung vai trò, tiêu chí và kế hoạch. Bản lưu NestJS và UI dùng để tham khảo nghiệp vụ và hợp đồng; stack đích vẫn là React + Vite, FastAPI, PostgreSQL.
- Các con số 30–50 bàn, 50–100 lượt/tuần và xác nhận 5–15 phút là giả định của hồ sơ bài toán. Kết quả khảo sát thực tế và số đo giảm no-show chưa rõ.

## Người dùng và quyền dự kiến

| Vai trò theo hồ sơ nhóm | Quyền đề xuất cho bản này |
| --- | --- |
| Khách hàng | Xem menu, hỏi chat, kiểm giờ trống, tạo lượt, đặt món và xem cọc của lượt mình có quyền. Tài khoản khách, lịch sử và xác minh khi đổi thiết bị cần chốt. |
| Nhân viên nhà hàng | Xem và xử lý lượt, gán bàn, ghi đến/hoàn thành/no-show. Xem liên hệ khi cần; đối chiếu cọc nếu được cấp quyền. |
| Nhân viên bếp | Xem phiếu món đã đủ điều kiện, giờ phục vụ và thay đổi; cập nhật tiến độ bếp. Phiếu giới hạn dữ liệu phục vụ. |
| Quản lý | Quản trị thực đơn, danh mục bàn và bố trí, quyết định đổi/hủy, xem báo cáo và xử lý ngoại lệ cọc theo phân công. |
| Quản trị hệ thống | Quản lý tài khoản, vai trò và cấu hình chatbot. Quyền nghiệp vụ cụ thể cấp theo nhu cầu đã duyệt. |

Backend xác thực người gửi và kiểm quyền theo từng thao tác và từng lượt đặt. Chatbot chỉ dùng nghiệp vụ được cấp, yêu cầu khách xác nhận trước khi tạo lượt. Việc phân vai nhân viên đối chiếu và quản lý cọc chưa rõ.

## Chức năng và điểm cần đối chiếu

**Bắt buộc theo đề gốc**

- Thực đơn công khai và quản trị món; đặt bàn theo khung giờ và số khách.
- Lưu món đặt trước; phát sinh cọc, hiển thị VietQR và đối chiếu. Trạng thái cọc, lượt đặt và bố trí bàn được theo dõi riêng.
- Sơ đồ bàn, phân bàn, quản lý lượt đặt, trạng thái phục vụ/no-show và báo cáo. Phiếu bếp hỗ trợ chuẩn bị món trước.
- Chatbot AI qua Groq API gói miễn phí, tư vấn món và đặt bàn trong hội thoại. Có thể dùng quy trình hội thoại thu thập dữ liệu, xác nhận và gọi dịch vụ đặt bàn; mức Tốt yêu cầu mô hình chọn công cụ nghiệp vụ.
- Demo URL Vercel công khai đủ luồng, GitHub/Jira/MS Project và bộ bàn giao D01–D27. Dùng thử tại đơn vị được đề gốc tạm hoãn đến khi đồ án hoàn thiện.

**Bổ sung từ phạm vi NOOB**

- YC01–YC08 bổ sung tài khoản năm vai trò, lịch sử và đổi/hủy, tiến độ bếp và thông báo, báo cáo theo kỳ và chỉ tiêu định lượng. Giữ các mục này trong backlog cơ sở, theo lịch ưu tiên của [kế hoạch](../plans/2026-11-28-ke-hoach-trien-khai.md).
- Tiêu chí hồ sơ: ≥25 user story, ≥30 bàn/50 món/5 danh mục mẫu, năm vai trò, ≥50 ca kiểm thử (≥20 luồng bàn/món), ≥32/40 câu chatbot đúng và trung bình ≤5 giây. Kiểm tải 100 người dùng đồng thời, tải trang chính ≤3 giây theo điều kiện đo nhóm chốt. Mục tiêu gửi lượt ≤3 phút là tiêu chí kiểm thử của hồ sơ.

**Làm thêm để đạt mức Tốt**

- Đặt tiệc/sự kiện; đánh giá của khách sau lượt hoàn thành; Groq Tool Calling để mô hình chọn công cụ kiểm bàn, tìm món hoặc chuẩn bị yêu cầu đặt bàn. Thao tác ghi vẫn đi qua xác nhận của khách và kiểm tra backend.
- Phạm vi NOOB đánh dấu sơ đồ bàn YC09 là Should và loại trừ cọc trực tuyến. Đề gốc có cả hai trong MVP, nên kế hoạch xếp sơ đồ và cọc VietQR là bắt buộc. Hoàn tiền tự động chưa rõ.
- Hồ sơ NOOB dự kiến VPS và ngân sách LLM. Đề gốc yêu cầu URL Vercel và Groq gói miễn phí. Phương án đề xuất là Vercel phục vụ web, FastAPI/PostgreSQL đặt ở môi trường do nhóm duyệt, có thể dùng VPS của hồ sơ. Khoản ngân sách LLM cần đối chiếu khi chốt.
- Phạm vi NOOB mô tả Tool Calling trong luồng tích hợp YC08. Theo đề gốc, đặt bàn qua chat là MVP; mô hình tự chọn công cụ mới là phần mức Tốt.

## Luồng chính

1. **Đặt bàn.** Khách chọn ngày, giờ và số khách, nhập liên hệ rồi xác nhận. Backend kiểm lịch và sức chứa, giữ bàn theo giao dịch, sinh mã và trả bước tiếp theo. Khách mất phản hồi có thể tra kết quả lần gửi; nếu chỗ vừa hết, hiển thị các khung khác.
2. **Món và cọc.** Khách lưu danh sách món kèm số lượng/ghi chú. Backend xác minh món, chốt giá và tổng tiền. Khi cần cọc, cấp VietQR kèm hạn và mã đối chiếu. Sau khi giao dịch khớp và bàn vẫn khả dụng theo chính sách, cập nhật cọc và có thể xác nhận lượt. Cọc sai, trễ hoặc lặp được ghi nhận để xử lý.
3. **Chat.** Cung cấp dữ liệu menu và lịch đã duyệt cho luồng tư vấn; thu ngày/giờ/số khách, cho khách xem lại và xác nhận. Gọi cùng dịch vụ đặt bàn như web. Khi dữ liệu thiếu hoặc Groq lỗi, hiển thị trạng thái và chuyển sang form.
4. **Vận hành.** Nhân viên xem lượt theo ca, gán/thay bàn có kiểm tra trùng, xác nhận và ghi khách đến/hoàn thành/no-show. Bếp thấy phiếu đủ điều kiện và cập nhật chuẩn bị. Hủy, đổi lịch, hết hạn giữ và no-show phải có lý do hoặc sự kiện thích hợp. Nhân viên kiểm chứng kết quả trước khi cam kết lại bàn.
5. **Báo cáo.** Quản lý xem lượt, kênh, hủy/no-show, cọc xác minh, mức sử dụng bàn, món phổ biến và giá trị món hoàn thành theo kỳ. Cách xác định doanh thu thực thu và mẫu số sử dụng bàn cần chốt.

## Giả định để làm demo môn học

- **Đặt bàn.** Dùng 12 khung giờ bắt đầu mẫu của frontend (11:00–12:30 và 17:00–20:30), thời lượng 90 phút và một bàn đủ sức chứa cho mỗi lượt. Hạn giữ bàn là thời điểm sớm hơn giữa giờ hẹn và 15 phút kể từ khi đặt. Nhân viên chỉ đánh dấu no-show sau khi hết khung của lượt đã xác nhận. Lịch, sức chứa và chính sách thực tế chưa rõ. [Giờ và bàn mẫu](../../../frontend/src/mocks/fixtures.ts) · [Kiểm chồng lấn mẫu](../../../frontend/src/shared/model.ts) · [Quy tắc thử trong bản lưu](../../references/archives/ba-anh-em/docs/qa/mvp-acceptance-matrix.md)
- **Cọc.** Dùng mức mẫu 200.000 đồng cho lượt demo có cọc, hạn theo thời gian giữ bàn. Trình diễn cấp VietQR và đối chiếu thủ công bằng giao dịch mẫu, gồm cả tiền sai/trễ. Điều kiện áp dụng cọc và hoàn tiền thực tế chưa rõ. [Mức cọc mẫu](../../../frontend/src/mocks/fixtures.ts)
- **Khách và dữ liệu.** Demo đặt bàn và tra lại trong cùng phiên với liên hệ giả lập. Điều này cho phép kiểm quyền của chủ lượt và của phiên khác ngay từ đầu. Tra cứu khác thiết bị và kênh phục hồi tài khoản để nhóm quyết ở task liên quan.
- **Triển khai và nghiệm thu.** Vercel là yêu cầu của đề. Nơi chạy FastAPI/PostgreSQL do nhóm chọn khi làm task triển khai. Kiểm thử nội bộ trước; việc dùng thử tại đơn vị thực tế tạm hoãn theo đề. Tiệc, đánh giá và Tool Calling để sau MVP.

## Thông tin học phần sẽ bổ sung

- **D01–D27.** Danh mục và mẫu chính thức chưa rõ. Nhóm sẽ bổ sung khi giảng viên cung cấp.
- **Giữa kỳ.** Danh mục tệp nộp và ngày trình bày chưa rõ. Nhóm sẽ bổ sung sau. Hạn nộp theo đề gốc là **14/12/2026**. Hạn cuối kỳ là **14/01/2027**.

Nguồn: [đề gốc](../../requirements/yeu-cau-de-tai.txt), [hồ sơ NOOB](../../reports/ho-so-du-an/), [yêu cầu báo cáo](../../reports/yeu-cau-bao-cao-cuoi-ky.txt), [BRS bản lưu](../../references/archives/ba-anh-em/docs/BRS-Nha-hang-Ba-Anh-Em.md).
