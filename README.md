# Nhà hàng Ba Anh Em

Đồ án website đặt bàn và đặt món trước cho nhà hàng, tích hợp chatbot AI.

- [`frontend/`](frontend/) chứa mã giao diện React + Vite. `src/` chia theo trang, định tuyến, bố cục, component, tài nguyên, API và trạng thái dùng chung.
- [`backend/`](backend/) dành cho API Python + FastAPI. `app/` chia theo endpoint, cấu hình, kết nối cơ sở dữ liệu, model, schema, repository và service. Migration và kiểm thử nằm ở `alembic/` và `tests/`.
- [`database/`](database/) dành cho dữ liệu mẫu và sơ đồ quan hệ của PostgreSQL.
- [`docs/`](docs/README.md) là mục lục của đề tài, hồ sơ và tài liệu kỹ thuật.
