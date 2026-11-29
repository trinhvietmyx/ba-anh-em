// Kiểu hợp đồng phía client, đồng bộ với các route của FastAPI.

export interface paths {
    "/api/v1/availability-slots": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Tra khung giờ cho ngày và số khách */
        get: operations["getAvailability"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/chat/messages": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Tư vấn món hoặc kiểm tra khung giờ trong chat */
        post: operations["replyToChatMessage"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/guest/reservation-attempts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Phục hồi kết quả đã ghi từ khóa lần gửi */
        get: operations["getReservationAttempt"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/guest/sessions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Thiết lập hoặc phục hồi phiên khách */
        post: operations["establishGuestSession"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/health/live": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Kiểm tra tiến trình API */
        get: operations["getLiveness"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/health/ready": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Kiểm tra PostgreSQL 17 hoặc 18 và migration nền */
        get: operations["getReadiness"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/menu-items": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Đọc thực đơn đã công bố */
        get: operations["listPublishedMenu"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ops/auth/callback": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Hoàn thành đăng nhập OIDC */
        get: operations["finishStaffLogin"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ops/sessions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Đăng nhập bằng tài khoản nhân sự */
        post: operations["loginStaffWithPassword"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ops/staff-account-requests": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Gửi yêu cầu cấp tài khoản nhân viên */
        post: operations["registerEmployee"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ops/deposits": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Đọc hàng đợi đối chiếu cọc */
        get: operations["listOpsDeposits"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ops/deposits/{depositId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Đọc khoản cọc và kết quả đối chiếu theo quyền */
        get: operations["getOpsDeposit"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ops/deposits/{depositId}/reconciliations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Ghi nhận đối chiếu sao kê mẫu trên local */
        post: operations["recordDepositReconciliation"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ops/floorplans": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Đọc sơ đồ bàn theo giờ và khu */
        get: operations["getFloorplan"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ops/kitchen/preparations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Đọc danh sách cần chuẩn bị theo ngày và giờ
         * @description Quyền kitchen.read. Phiếu lượt đã xác nhận hoặc đã đến. Thay đổi so với lúc xác nhận bàn, gồm cả món đã bỏ.
         */
        get: operations["getKitchenPreparations"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ops/menu-items": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Đọc danh mục quản lý thực đơn */
        get: operations["listOpsMenu"];
        put?: never;
        /** Tạo món */
        post: operations["createOpsMenuItem"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ops/menu-items/{dishId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Lưu thông tin và trạng thái món */
        patch: operations["updateOpsMenuItem"];
        trace?: never;
    };
    "/api/v1/ops/reports": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Đọc báo cáo theo ngày dùng bữa
         * @description Quyền reports.read. Kỳ gồm cả hai ngày theo giờ nhà hàng. Tỷ lệ không đến trả null khi chưa có lượt hoàn tất hoặc không đến. Chỉ cộng giao dịch khớp của khoản cọc đã xác minh.
         */
        get: operations["getOpsReports"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ops/reservations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Đọc danh sách lượt đặt */
        get: operations["listOpsReservations"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ops/reservations/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Đọc chi tiết lượt đặt theo quyền */
        get: operations["getOpsReservation"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ops/reservations/{id}/allocations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Thay bàn của lượt đặt */
        put: operations["replaceAllocation"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ops/reservations/{id}/service-events": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Ghi nhận kết quả phục vụ
         * @description Chế độ thử local hỗ trợ ghi khách đến, hoàn tất và không đến. Không đến yêu cầu confirmNoShow bằng true. Xác nhận lượt phụ thuộc đối chiếu cọc.
         */
        post: operations["recordServiceEvent"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ops/sessions/current": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Đọc phiên nhân sự hiện tại */
        get: operations["getStaffSession"];
        put?: never;
        post?: never;
        /** Đăng xuất khỏi khu vận hành */
        delete: operations["endStaffSession"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ops/staff-accounts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Xem tài khoản nhân viên và yêu cầu chờ duyệt */
        get: operations["listStaffAccounts"];
        put?: never;
        /** Cấp tài khoản nhân viên */
        post: operations["issueStaffAccount"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/ops/staff-accounts/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Duyệt hoặc từ chối yêu cầu cấp tài khoản */
        patch: operations["decideStaffAccountRequest"];
        trace?: never;
    };
    "/api/v1/reservations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Tạo lượt đặt thử */
        post: operations["createReservation"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/reservations/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Đọc lượt thuộc phiên khách */
        get: operations["getGuestReservation"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/reservations/{id}/deposits": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Cấp hoặc đọc lại VietQR đặt cọc */
        post: operations["createOrGetDeposit"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/reservations/{id}/deposits/{depositId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Đọc trạng thái và mã VietQR của phiên khách */
        get: operations["getGuestDeposit"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/reservations/{id}/preorders": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Lưu danh sách món đặt trước */
        put: operations["replacePreorder"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        AccountDecisionDto: {
            /** @enum {string} */
            status: "active" | "rejected";
        };
        EmployeeAccountDto: {
            active: boolean;
            displayName: string;
            /** Format: uuid */
            id: string;
            role: components["schemas"]["StaffRole"];
            status: "active" | "inactive" | "pending" | "rejected";
            username: string;
        };
        PendingStaffAccountDto: {
            displayName: string;
            /** Format: uuid */
            id: string;
            /** Format: date-time */
            requestedAt: string;
            username: string;
        };
        StaffAccountInputDto: {
            displayName: string;
            /** Format: password */
            password: string;
            username: string;
        };
        StaffRole: "employee" | "kitchen" | "manager" | "admin";
        IssueStaffAccountInputDto: components["schemas"]["StaffAccountInputDto"] & {
            role?: components["schemas"]["StaffRole"];
        };
        StaffAccountsDto: {
            employees: components["schemas"]["EmployeeAccountDto"][];
            pending: components["schemas"]["PendingStaffAccountDto"][];
        };
        StaffPasswordLoginDto: {
            /** Format: password */
            password: string;
            returnTo?: string;
            username: string;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    getAvailability: {
        parameters: {
            query: {
                date: string;
                guests: number;
                time?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Tình trạng từng khung theo lịch local. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: date */
                        date: string;
                        guests: number;
                        slots: {
                            available: boolean;
                            reason: null | ("CAPACITY_UNAVAILABLE" | "SLOT_CLOSED" | "BOOKING_WINDOW_CLOSED");
                            /** Format: date-time */
                            startsAt: string;
                            time: string;
                        }[];
                        timeZone: string;
                    };
                };
            };
            /** @description Dữ liệu hoặc khung giờ không hợp lệ. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Chế độ thử đặt bàn chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    replyToChatMessage: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    draft?: {
                        /** Format: date */
                        date?: string;
                        guests?: number;
                        time?: string;
                    };
                    menuContext?: {
                        dishIds: string[];
                        maxPrice?: number;
                        party?: {
                            max: number;
                            min: number;
                        };
                        terms: ("ga" | "bo" | "ca" | "tom" | "muc" | "heo" | "hai san" | "lau" | "nuong" | "goi" | "rau" | "com" | "mi" | "do uong" | "trang mieng")[];
                    };
                    message: string;
                };
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        chatContext: string | null;
                        dishes: {
                            available: boolean;
                            category: string;
                            description: string;
                            id: string;
                            image: string | null;
                            name: string;
                            price: number;
                            published: boolean;
                        }[];
                        dishIds: string[];
                        draft: {
                            /** Format: date */
                            date?: string;
                            guests?: number;
                            time?: string;
                        } | null;
                        menuContext?: {
                            dishIds: string[];
                            maxPrice?: number;
                            party?: {
                                max: number;
                                min: number;
                            };
                            terms: ("ga" | "bo" | "ca" | "tom" | "muc" | "heo" | "hai san" | "lau" | "nuong" | "goi" | "rau" | "com" | "mi" | "do uong" | "trang mieng")[];
                        };
                        nextField: ("date" | "time" | "guests" | "contact") | null;
                        text: string;
                    };
                };
            };
            /** @description Thiếu phiên khách hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Origin hoặc CSRF không hợp lệ. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Xung đột sức chứa hoặc khóa gửi lại. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Dữ liệu hoặc khung giờ không hợp lệ. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Chế độ thử đặt bàn chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    getReservationAttempt: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Kết quả đã ghi của cùng lượt đặt. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: date */
                        date: string;
                        deposit: {
                            amountDue: number;
                            /** Format: date-time */
                            expiresAt: string;
                            /** Format: uuid */
                            id: string;
                            /** @enum {string} */
                            status: "pending" | "review" | "verified" | "exception" | "expired";
                            statusReason: string | null;
                        } | null;
                        /** Format: date-time */
                        endsAt: string;
                        guests: number;
                        id: string;
                        items: {
                            dishId: string;
                            name: string;
                            quantity: number;
                            unitPrice: number;
                        }[];
                        nextActions: ("edit_preorder" | "request_deposit")[];
                        preorderTotal: number;
                        /** @enum {string} */
                        source: "web" | "chat";
                        /** Format: date-time */
                        startsAt: string;
                        /** @enum {string} */
                        status: "pending" | "confirmed" | "arrived" | "completed" | "no-show" | "cancelled";
                        statusReason: string | null;
                        tables: unknown[];
                        time: string;
                        version: number;
                    };
                };
            };
            /** @description Mã lượt hoặc khóa gửi lại không hợp lệ. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Thiếu phiên khách hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Không tìm thấy kết quả trong phiên. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Chế độ thử đặt bàn chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    establishGuestSession: {
        parameters: {
            query?: never;
            header: {
                /** @description Origin của ứng dụng. */
                Origin: string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Phiên còn hiệu lực. */
            200: {
                headers: {
                    "Cache-Control"?: "no-store";
                    /** @description Cookie HttpOnly, Secure, SameSite=Lax. */
                    "Set-Cookie"?: string;
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        csrfToken: string;
                        /** Format: date-time */
                        expiresAt: string;
                    };
                };
            };
            /** @description Yêu cầu bị từ chối. */
            403: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất của endpoint. */
            429: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "Retry-After"?: number;
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Cấu hình phiên hoặc dịch vụ phụ thuộc chưa sẵn sàng. */
            503: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    getLiveness: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @enum {string} */
                        status: "ok";
                    };
                };
            };
        };
    };
    getReadiness: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @enum {string} */
                        status: "ok";
                    };
                };
            };
            /** @description Phiên bản PostgreSQL không được hỗ trợ hoặc schema chưa sẵn sàng. */
            503: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @enum {string} */
                        code: "NOT_READY";
                        message: string;
                        /** @enum {boolean} */
                        retryable: true;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    listPublishedMenu: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Danh mục công bố. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: {
                            available: boolean;
                            category: string;
                            description: string;
                            id: string;
                            image: string | null;
                            name: string;
                            price: number;
                            /** @enum {boolean} */
                            published: true;
                        }[];
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất của endpoint. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Nguồn thực đơn chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    finishStaffLogin: {
        parameters: {
            query?: {
                code?: string;
                error?: string;
                state?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Đăng nhập thành công. */
            303: {
                headers: {
                    "Cache-Control"?: "no-store";
                    Location?: string;
                    /** @description Cookie HttpOnly, Secure, SameSite=Lax. */
                    "Set-Cookie"?: string;
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Tham số không hợp lệ. */
            400: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Yêu cầu bị từ chối. */
            403: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất của endpoint. */
            429: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "Retry-After"?: number;
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Cấu hình phiên hoặc dịch vụ phụ thuộc chưa sẵn sàng. */
            503: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    beginStaffLogin: {
        parameters: {
            query?: {
                returnTo?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Chuyển sang IdP. */
            302: {
                headers: {
                    "Cache-Control"?: "no-store";
                    Location?: string;
                    /** @description Cookie HttpOnly, Secure, SameSite=Lax. */
                    "Set-Cookie"?: string;
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Tham số không hợp lệ. */
            400: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất của endpoint. */
            429: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "Retry-After"?: number;
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Cấu hình phiên hoặc dịch vụ phụ thuộc chưa sẵn sàng. */
            503: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    loginStaffWithPassword: {
        parameters: {
            query?: never;
            header: {
                /** @description Origin của ứng dụng. */
                Origin: string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["StaffPasswordLoginDto"];
            };
        };
        responses: {
            /** @description Đã tạo phiên nhân sự. */
            200: {
                headers: {
                    "Cache-Control"?: "no-store";
                    /** @description Cookie HttpOnly, Secure, SameSite=Lax. */
                    "Set-Cookie"?: string;
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uri-reference */
                        location: string;
                    };
                };
            };
            /** @description Tham số không hợp lệ. */
            400: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Thiếu phiên hoặc phiên đã hết hạn. */
            401: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Yêu cầu bị từ chối. */
            403: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Dữ liệu đăng nhập không hợp lệ. */
            422: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất của endpoint. */
            429: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "Retry-After"?: number;
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Cấu hình phiên hoặc dịch vụ phụ thuộc chưa sẵn sàng. */
            503: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    registerEmployee: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["StaffAccountInputDto"];
            };
        };
        responses: {
            /** @description Đã tiếp nhận yêu cầu. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Origin của yêu cầu không hợp lệ. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Dữ liệu nhập không hợp lệ. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Gửi yêu cầu quá thường xuyên. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Dịch vụ đăng ký chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listOpsDeposits: {
        parameters: {
            query?: {
                cursor?: string;
                limit?: number;
                reservationId?: string;
                status?: "open" | "all" | "pending" | "review" | "verified" | "exception" | "expired";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: {
                            amountDue: number;
                            amountReceived: number | null;
                            /** Format: date */
                            date: string;
                            /** Format: uuid */
                            id: string;
                            late: boolean;
                            reservationId: string;
                            /** @enum {string} */
                            status: "pending" | "review" | "verified" | "exception" | "expired";
                            statusReason: string | null;
                            time: string;
                            version: number;
                        }[];
                        nextCursor: string | null;
                    };
                };
            };
            /** @description Mã lượt hoặc khóa gửi lại không hợp lệ. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Thiếu phiên khách hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Origin hoặc CSRF không hợp lệ. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Dữ liệu hoặc khung giờ không hợp lệ. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Chế độ thử đặt bàn chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    getOpsDeposit: {
        parameters: {
            query?: never;
            header?: {
                "Idempotency-Key"?: string;
            };
            path: {
                depositId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        allowedDecisions: ("match" | "flag_exception")[];
                        amountDue: number;
                        amountReceived: number | null;
                        /** Format: date */
                        date: string;
                        /** Format: date-time */
                        expiresAt: string;
                        history: {
                            actorLabel: string;
                            /** @enum {string} */
                            decision: "matched" | "exception";
                            note: string | null;
                            /** Format: date-time */
                            occurredAt: string;
                            reasonCode: string | null;
                            /** @enum {string} */
                            source: "staff";
                        }[];
                        /** Format: uuid */
                        id: string;
                        late: boolean;
                        latestEvidence: {
                            sourceLabel: string;
                            transactionId: string;
                            transferContent: string;
                            /** Format: date-time */
                            transferredAt: string;
                        } | null;
                        latestObservation: {
                            reportedAmount?: number;
                            transactionId?: string;
                            transferContent?: string;
                        } | null;
                        reference: string;
                        reservationContext: {
                            reassignedTableCodes: string[];
                            /** @enum {string} */
                            status: "pending" | "confirmed" | "arrived" | "completed" | "no-show" | "cancelled";
                            tableCodes: string[];
                        } | null;
                        reservationId: string;
                        /** @enum {string} */
                        status: "pending" | "review" | "verified" | "exception" | "expired";
                        statusReason: string | null;
                        time: string;
                        version: number;
                    };
                };
            };
            /** @description Mã lượt hoặc khóa gửi lại không hợp lệ. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Thiếu phiên khách hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Origin hoặc CSRF không hợp lệ. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Không tìm thấy kết quả trong phiên. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Chế độ thử đặt bàn chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    recordDepositReconciliation: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
                Origin: string;
            };
            path: {
                depositId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @enum {string} */
                    decision: "match";
                    evidence: {
                        amountReceived: number;
                        transactionId: string;
                        transferContent: string;
                        /** Format: date-time */
                        transferredAt: string;
                    };
                    expectedVersion: number;
                    note?: string;
                } | {
                    /** @enum {string} */
                    decision: "flag_exception";
                    expectedVersion: number;
                    note: string;
                    observation?: {
                        reportedAmount?: number;
                        transactionId?: string;
                        transferContent?: string;
                    };
                };
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        allowedDecisions: ("match" | "flag_exception")[];
                        amountDue: number;
                        amountReceived: number | null;
                        /** Format: date */
                        date: string;
                        /** Format: date-time */
                        expiresAt: string;
                        history: {
                            actorLabel: string;
                            /** @enum {string} */
                            decision: "matched" | "exception";
                            note: string | null;
                            /** Format: date-time */
                            occurredAt: string;
                            reasonCode: string | null;
                            /** @enum {string} */
                            source: "staff";
                        }[];
                        /** Format: uuid */
                        id: string;
                        late: boolean;
                        latestEvidence: {
                            sourceLabel: string;
                            transactionId: string;
                            transferContent: string;
                            /** Format: date-time */
                            transferredAt: string;
                        } | null;
                        latestObservation: {
                            reportedAmount?: number;
                            transactionId?: string;
                            transferContent?: string;
                        } | null;
                        reference: string;
                        reservationContext: {
                            reassignedTableCodes: string[];
                            /** @enum {string} */
                            status: "pending" | "confirmed" | "arrived" | "completed" | "no-show" | "cancelled";
                            tableCodes: string[];
                        } | null;
                        reservationId: string;
                        /** @enum {string} */
                        status: "pending" | "review" | "verified" | "exception" | "expired";
                        statusReason: string | null;
                        time: string;
                        version: number;
                    };
                };
            };
            /** @description Mã lượt hoặc khóa gửi lại không hợp lệ. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Thiếu phiên khách hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Origin hoặc CSRF không hợp lệ. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Không tìm thấy kết quả trong phiên. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Xung đột sức chứa hoặc khóa gửi lại. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Dữ liệu hoặc khung giờ không hợp lệ. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Chế độ thử đặt bàn chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    getFloorplan: {
        parameters: {
            query: {
                area?: string;
                date: string;
                time: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        areas: {
                            code: string;
                            name: string;
                        }[];
                        /** Format: date */
                        date: string;
                        reservations: {
                            /** Format: date */
                            date: string;
                            /** Format: date-time */
                            endsAt: string;
                            guests: number;
                            id: string;
                            /** @enum {string} */
                            source: "web" | "chat";
                            /** Format: date-time */
                            startsAt: string;
                            /** @enum {string} */
                            status: "pending" | "confirmed" | "arrived" | "completed" | "no-show" | "cancelled";
                            statusReason: string | null;
                            tables: {
                                area: string;
                                code: string;
                                /** @enum {string} */
                                state: "held" | "committed";
                            }[];
                            time: string;
                            version: number;
                        }[];
                        tables: {
                            areaCode: string;
                            code: string;
                            reservationId: string | null;
                            seats: number;
                            /** @enum {string} */
                            state: "available" | "held" | "booked" | "occupied";
                        }[];
                        time: string;
                        timeZone: string;
                    };
                };
            };
            /** @description Mã lượt hoặc khóa gửi lại không hợp lệ. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Thiếu phiên khách hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Origin hoặc CSRF không hợp lệ. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Dữ liệu hoặc khung giờ không hợp lệ. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Chế độ thử đặt bàn chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    getKitchenPreparations: {
        parameters: {
            query: {
                changesOnly?: boolean;
                date: string;
                time?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: date */
                        date: string;
                        tickets: {
                            changedAfterCutoff: boolean;
                            deltas: {
                                after: number;
                                before: number;
                                dishId: string;
                                name: string;
                            }[];
                            items: {
                                dishId: string;
                                name: string;
                                quantity: number;
                            }[];
                            reservationId: string;
                            time: string;
                        }[];
                        timeZone: string;
                    };
                };
            };
            /** @description Thiếu phiên khách hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Origin hoặc CSRF không hợp lệ. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Dữ liệu hoặc khung giờ không hợp lệ. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Chế độ thử đặt bàn chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    listOpsMenu: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Danh mục vận hành. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: {
                            dish: {
                                available: boolean;
                                category: string;
                                description: string;
                                id: string;
                                image: string | null;
                                name: string;
                                price: number;
                                published: boolean;
                            };
                            version: number;
                        }[];
                    };
                };
            };
            /** @description Thiếu phiên nhân sự hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Yêu cầu bị từ chối. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất của endpoint. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Nguồn thực đơn chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    createOpsMenuItem: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
                /** @description Origin của ứng dụng. */
                Origin: string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    available: boolean;
                    category: string;
                    description: string;
                    name: string;
                    price: number;
                    published: boolean;
                };
            };
        };
        responses: {
            /** @description Món đã tạo hoặc kết quả gửi lại. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        dish: {
                            available: boolean;
                            category: string;
                            description: string;
                            id: string;
                            image: string | null;
                            name: string;
                            price: number;
                            published: boolean;
                        };
                        version: number;
                    };
                };
            };
            /** @description Mã món hoặc khóa gửi lại không hợp lệ. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Thiếu phiên nhân sự hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Yêu cầu bị từ chối. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Xung đột phiên bản hoặc khóa gửi lại. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Dữ liệu món không hợp lệ. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất của endpoint. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Nguồn thực đơn chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    updateOpsMenuItem: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
                /** @description Origin của ứng dụng. */
                Origin: string;
            };
            path: {
                dishId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    expectedVersion: number;
                    item: {
                        available: boolean;
                        category: string;
                        description: string;
                        name: string;
                        price: number;
                        published: boolean;
                    };
                };
            };
        };
        responses: {
            /** @description Món và phiên bản hiện tại. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        dish: {
                            available: boolean;
                            category: string;
                            description: string;
                            id: string;
                            image: string | null;
                            name: string;
                            price: number;
                            published: boolean;
                        };
                        version: number;
                    };
                };
            };
            /** @description Mã món hoặc khóa gửi lại không hợp lệ. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Thiếu phiên nhân sự hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Yêu cầu bị từ chối. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Không tìm thấy món trong nhà hàng. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Xung đột phiên bản hoặc khóa gửi lại. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Dữ liệu món không hợp lệ. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /**
             * @description Đã vượt giới hạn tần suất của endpoint.
             *
             *     Đã vượt giới hạn tần suất của endpoint.
             */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /**
             * @description Lỗi xử lý nội bộ.
             *
             *     Lỗi xử lý nội bộ.
             */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /**
             * @description Nguồn thực đơn chưa sẵn sàng.
             *
             *     Nguồn thực đơn chưa sẵn sàng.
             */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    getOpsReports: {
        parameters: {
            query: {
                from: string;
                to: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: date-time */
                        asOf: string;
                        byStatus: {
                            chat: number;
                            /** @enum {string} */
                            status: "pending" | "confirmed" | "arrived" | "completed" | "no-show" | "cancelled";
                            total: number;
                            web: number;
                        }[];
                        /** Format: date */
                        from: string;
                        metrics: ({
                            /** @enum {string} */
                            key: "reservations" | "expected_guests" | "no_show_count" | "verified_deposit_count";
                            /** @enum {string} */
                            unit: "count";
                            value: number;
                        } | {
                            /** @enum {string} */
                            key: "verified_deposit_vnd";
                            /** @enum {string} */
                            unit: "vnd";
                            value: number;
                        } | {
                            /** @enum {string} */
                            key: "no_show_rate";
                            /** @enum {string} */
                            unit: "ratio";
                            value: number | null;
                        })[];
                        timeZone: string;
                        /** Format: date */
                        to: string;
                    };
                };
            };
            /** @description Thiếu phiên khách hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Origin hoặc CSRF không hợp lệ. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Dữ liệu hoặc khung giờ không hợp lệ. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Chế độ thử đặt bàn chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    listOpsReservations: {
        parameters: {
            query?: {
                cursor?: string;
                /** @description Mặc định theo ngày nhà hàng. Bỏ qua khi tìm theo mã. */
                date?: string;
                limit?: number;
                q?: string;
                status?: "pending" | "confirmed" | "arrived" | "completed" | "no-show" | "cancelled";
                time?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: {
                            /** Format: date */
                            date: string;
                            /** Format: date-time */
                            endsAt: string;
                            guests: number;
                            id: string;
                            /** @enum {string} */
                            source: "web" | "chat";
                            /** Format: date-time */
                            startsAt: string;
                            /** @enum {string} */
                            status: "pending" | "confirmed" | "arrived" | "completed" | "no-show" | "cancelled";
                            statusReason: string | null;
                            tables: {
                                area: string;
                                code: string;
                                /** @enum {string} */
                                state: "held" | "committed";
                            }[];
                            time: string;
                            version: number;
                        }[];
                        nextCursor: string | null;
                    };
                };
            };
            /** @description Mã lượt hoặc khóa gửi lại không hợp lệ. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Thiếu phiên khách hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Origin hoặc CSRF không hợp lệ. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Dữ liệu hoặc khung giờ không hợp lệ. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Chế độ thử đặt bàn chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    getOpsReservation: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        allowedServiceActions: ("confirm" | "reject" | "mark_arrived" | "complete" | "mark_no_show" | "cancel")[];
                        contact: {
                            name: string;
                            note: string | null;
                            phone: string;
                        } | null;
                        /** Format: date */
                        date: string;
                        deposit: {
                            amountDue: number;
                            /** Format: date-time */
                            expiresAt: string;
                            /** Format: uuid */
                            id: string;
                            /** @enum {string} */
                            status: "pending" | "review" | "verified" | "exception" | "expired";
                            statusReason: string | null;
                        } | null;
                        /** Format: date-time */
                        endsAt: string;
                        guests: number;
                        history: {
                            actorLabel: string | null;
                            note: string | null;
                            /** Format: date-time */
                            occurredAt: string;
                            reasonCode: string | null;
                            /** @enum {string} */
                            source: "web" | "chat" | "staff" | "provider" | "system";
                            type: string;
                        }[];
                        id: string;
                        items: {
                            dishId: string;
                            name: string;
                            quantity: number;
                            unitPrice: number;
                        }[];
                        kitchenChanged: boolean;
                        /** @enum {string} */
                        source: "web" | "chat";
                        /** Format: date-time */
                        startsAt: string;
                        /** @enum {string} */
                        status: "pending" | "confirmed" | "arrived" | "completed" | "no-show" | "cancelled";
                        statusReason: string | null;
                        tables: {
                            area: string;
                            code: string;
                            /** @enum {string} */
                            state: "held" | "committed";
                        }[];
                        time: string;
                        version: number;
                    };
                };
            };
            /** @description Mã lượt hoặc khóa gửi lại không hợp lệ. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Thiếu phiên khách hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Origin hoặc CSRF không hợp lệ. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Không tìm thấy kết quả trong phiên. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Chế độ thử đặt bàn chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    replaceAllocation: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
                Origin: string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    expectedVersion: number;
                    tableCodes: string[];
                };
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: date */
                        date: string;
                        /** Format: date-time */
                        endsAt: string;
                        guests: number;
                        id: string;
                        /** @enum {string} */
                        source: "web" | "chat";
                        /** Format: date-time */
                        startsAt: string;
                        /** @enum {string} */
                        status: "pending" | "confirmed" | "arrived" | "completed" | "no-show" | "cancelled";
                        statusReason: string | null;
                        tables: {
                            area: string;
                            code: string;
                            /** @enum {string} */
                            state: "held" | "committed";
                        }[];
                        time: string;
                        version: number;
                    };
                };
            };
            /** @description Mã lượt hoặc khóa gửi lại không hợp lệ. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Thiếu phiên khách hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Origin hoặc CSRF không hợp lệ. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Không tìm thấy kết quả trong phiên. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Xung đột sức chứa hoặc khóa gửi lại. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Dữ liệu hoặc khung giờ không hợp lệ. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Chế độ thử đặt bàn chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    recordServiceEvent: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
                Origin: string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @enum {string} */
                    action: "confirm" | "reject" | "mark_arrived" | "complete" | "mark_no_show" | "cancel";
                    confirmNoShow?: boolean;
                    expectedVersion: number;
                    note?: string;
                };
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        allowedServiceActions: ("confirm" | "reject" | "mark_arrived" | "complete" | "mark_no_show" | "cancel")[];
                        contact: {
                            name: string;
                            note: string | null;
                            phone: string;
                        } | null;
                        /** Format: date */
                        date: string;
                        deposit: {
                            amountDue: number;
                            /** Format: date-time */
                            expiresAt: string;
                            /** Format: uuid */
                            id: string;
                            /** @enum {string} */
                            status: "pending" | "review" | "verified" | "exception" | "expired";
                            statusReason: string | null;
                        } | null;
                        /** Format: date-time */
                        endsAt: string;
                        guests: number;
                        history: {
                            actorLabel: string | null;
                            note: string | null;
                            /** Format: date-time */
                            occurredAt: string;
                            reasonCode: string | null;
                            /** @enum {string} */
                            source: "web" | "chat" | "staff" | "provider" | "system";
                            type: string;
                        }[];
                        id: string;
                        items: {
                            dishId: string;
                            name: string;
                            quantity: number;
                            unitPrice: number;
                        }[];
                        kitchenChanged: boolean;
                        /** @enum {string} */
                        source: "web" | "chat";
                        /** Format: date-time */
                        startsAt: string;
                        /** @enum {string} */
                        status: "pending" | "confirmed" | "arrived" | "completed" | "no-show" | "cancelled";
                        statusReason: string | null;
                        tables: {
                            area: string;
                            code: string;
                            /** @enum {string} */
                            state: "held" | "committed";
                        }[];
                        time: string;
                        version: number;
                    };
                };
            };
            /** @description Mã lượt hoặc khóa gửi lại không hợp lệ. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Thiếu phiên khách hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Origin hoặc CSRF không hợp lệ. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Không tìm thấy kết quả trong phiên. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Xung đột sức chứa hoặc khóa gửi lại. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Dữ liệu hoặc khung giờ không hợp lệ. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Chế độ thử đặt bàn chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    getStaffSession: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Phiên còn hiệu lực. */
            200: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        csrfToken: string;
                        displayName: string;
                        /** @enum {string} */
                        displayRole: "employee" | "admin";
                        /** Format: date-time */
                        expiresAt: string;
                        permissions: ("menu.read" | "menu.write" | "reservations.read" | "reservations.read_contact" | "reservations.read_audit" | "reservations.write_events" | "floorplan.read" | "floorplan.allocate" | "kitchen.read" | "deposits.read" | "deposits.reconcile" | "reports.read")[];
                    };
                };
            };
            /** @description Thiếu phiên hoặc phiên đã hết hạn. */
            401: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Yêu cầu bị từ chối. */
            403: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất của endpoint. */
            429: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "Retry-After"?: number;
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Cấu hình phiên hoặc dịch vụ phụ thuộc chưa sẵn sàng. */
            503: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    endStaffSession: {
        parameters: {
            query?: never;
            header: {
                /** @description Origin của ứng dụng. */
                Origin: string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Đã thu hồi phiên. */
            204: {
                headers: {
                    "Cache-Control"?: "no-store";
                    /** @description Cookie HttpOnly, Secure, SameSite=Lax. */
                    "Set-Cookie"?: string;
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Thiếu phiên hoặc phiên đã hết hạn. */
            401: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Yêu cầu bị từ chối. */
            403: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất của endpoint. */
            429: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "Retry-After"?: number;
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Cấu hình phiên hoặc dịch vụ phụ thuộc chưa sẵn sàng. */
            503: {
                headers: {
                    "Cache-Control"?: "no-store";
                    "X-Trace-Id"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    listStaffAccounts: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StaffAccountsDto"];
                };
            };
            /** @description Cần phiên nhân sự hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Cần quyền Quản trị viên. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Dịch vụ tài khoản chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    issueStaffAccount: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["IssueStaffAccountInputDto"];
            };
        };
        responses: {
            /** @description Đã cấp tài khoản. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EmployeeAccountDto"];
                };
            };
            /** @description Cần phiên nhân sự hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Cần quyền Quản trị viên và thông tin bảo vệ yêu cầu hợp lệ. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Tên tài khoản đã dùng hoặc đang chờ duyệt. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Dữ liệu nhập không hợp lệ. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Dịch vụ tài khoản chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    decideStaffAccountRequest: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AccountDecisionDto"];
            };
        };
        responses: {
            /** @description Đã xử lý yêu cầu. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Cần phiên nhân sự hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Cần quyền Quản trị viên và thông tin bảo vệ yêu cầu hợp lệ. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Yêu cầu đã được xử lý hoặc tên tài khoản đã dùng. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Dịch vụ tài khoản chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    createReservation: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
                /** @description Origin của ứng dụng. */
                Origin: string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    chatContext?: string;
                    contact: {
                        name: string;
                        phone: string;
                    };
                    /** Format: date */
                    date: string;
                    guests: number;
                    note?: string;
                    time: string;
                };
            };
        };
        responses: {
            /** @description Lượt đã ghi hoặc kết quả gửi lại của phiên. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: date */
                        date: string;
                        deposit: {
                            amountDue: number;
                            /** Format: date-time */
                            expiresAt: string;
                            /** Format: uuid */
                            id: string;
                            /** @enum {string} */
                            status: "pending" | "review" | "verified" | "exception" | "expired";
                            statusReason: string | null;
                        } | null;
                        /** Format: date-time */
                        endsAt: string;
                        guests: number;
                        id: string;
                        items: {
                            dishId: string;
                            name: string;
                            quantity: number;
                            unitPrice: number;
                        }[];
                        nextActions: ("edit_preorder" | "request_deposit")[];
                        preorderTotal: number;
                        /** @enum {string} */
                        source: "web" | "chat";
                        /** Format: date-time */
                        startsAt: string;
                        /** @enum {string} */
                        status: "pending" | "confirmed" | "arrived" | "completed" | "no-show" | "cancelled";
                        statusReason: string | null;
                        tables: unknown[];
                        time: string;
                        version: number;
                    };
                };
            };
            /** @description Mã lượt hoặc khóa gửi lại không hợp lệ. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Thiếu phiên khách hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Origin hoặc CSRF không hợp lệ. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Không tìm thấy kết quả trong phiên. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Xung đột sức chứa hoặc khóa gửi lại. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Dữ liệu hoặc khung giờ không hợp lệ. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Chế độ thử đặt bàn chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    getGuestReservation: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Kết quả của lượt đặt. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: date */
                        date: string;
                        deposit: {
                            amountDue: number;
                            /** Format: date-time */
                            expiresAt: string;
                            /** Format: uuid */
                            id: string;
                            /** @enum {string} */
                            status: "pending" | "review" | "verified" | "exception" | "expired";
                            statusReason: string | null;
                        } | null;
                        /** Format: date-time */
                        endsAt: string;
                        guests: number;
                        id: string;
                        items: {
                            dishId: string;
                            name: string;
                            quantity: number;
                            unitPrice: number;
                        }[];
                        nextActions: ("edit_preorder" | "request_deposit")[];
                        preorderTotal: number;
                        /** @enum {string} */
                        source: "web" | "chat";
                        /** Format: date-time */
                        startsAt: string;
                        /** @enum {string} */
                        status: "pending" | "confirmed" | "arrived" | "completed" | "no-show" | "cancelled";
                        statusReason: string | null;
                        tables: unknown[];
                        time: string;
                        version: number;
                    };
                };
            };
            /** @description Mã lượt hoặc khóa gửi lại không hợp lệ. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Thiếu phiên khách hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Không tìm thấy kết quả trong phiên. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Chế độ thử đặt bàn chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    createOrGetDeposit: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
                Origin: string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        amountDue: number;
                        /** @enum {boolean} */
                        canReportTransfer: false;
                        /** Format: date-time */
                        expiresAt: string;
                        /** Format: uuid */
                        id: string;
                        payTo: {
                            accountName: string;
                            accountNumber: string;
                            bankCode: string;
                        } | null;
                        qrImage: string | null;
                        reference: string;
                        reportedAt: null;
                        /** @enum {string} */
                        status: "pending" | "review" | "verified" | "exception" | "expired";
                        statusReason: string | null;
                    };
                };
            };
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        amountDue: number;
                        /** @enum {boolean} */
                        canReportTransfer: false;
                        /** Format: date-time */
                        expiresAt: string;
                        /** Format: uuid */
                        id: string;
                        payTo: {
                            accountName: string;
                            accountNumber: string;
                            bankCode: string;
                        } | null;
                        qrImage: string | null;
                        reference: string;
                        reportedAt: null;
                        /** @enum {string} */
                        status: "pending" | "review" | "verified" | "exception" | "expired";
                        statusReason: string | null;
                    };
                };
            };
            /** @description Mã lượt hoặc khóa gửi lại không hợp lệ. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Thiếu phiên khách hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Origin hoặc CSRF không hợp lệ. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Không tìm thấy kết quả trong phiên. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Xung đột sức chứa hoặc khóa gửi lại. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Dữ liệu hoặc khung giờ không hợp lệ. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Chế độ thử đặt bàn chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    getGuestDeposit: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                depositId: string;
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        amountDue: number;
                        /** @enum {boolean} */
                        canReportTransfer: false;
                        /** Format: date-time */
                        expiresAt: string;
                        /** Format: uuid */
                        id: string;
                        payTo: {
                            accountName: string;
                            accountNumber: string;
                            bankCode: string;
                        } | null;
                        qrImage: string | null;
                        reference: string;
                        reportedAt: null;
                        /** @enum {string} */
                        status: "pending" | "review" | "verified" | "exception" | "expired";
                        statusReason: string | null;
                    };
                };
            };
            /** @description Mã lượt hoặc khóa gửi lại không hợp lệ. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Thiếu phiên khách hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Không tìm thấy kết quả trong phiên. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Chế độ thử đặt bàn chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
    replacePreorder: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
                Origin: string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    expectedVersion: number;
                    items: {
                        dishId: string;
                        expectedUnitPrice?: number;
                        quantity: number;
                    }[];
                };
            };
        };
        responses: {
            /** @description Lượt và các món đã lưu. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        rejectedItems: unknown[];
                        reservation: {
                            /** Format: date */
                            date: string;
                            deposit: {
                                amountDue: number;
                                /** Format: date-time */
                                expiresAt: string;
                                /** Format: uuid */
                                id: string;
                                /** @enum {string} */
                                status: "pending" | "review" | "verified" | "exception" | "expired";
                                statusReason: string | null;
                            } | null;
                            /** Format: date-time */
                            endsAt: string;
                            guests: number;
                            id: string;
                            items: {
                                dishId: string;
                                name: string;
                                quantity: number;
                                unitPrice: number;
                            }[];
                            nextActions: ("edit_preorder" | "request_deposit")[];
                            preorderTotal: number;
                            /** @enum {string} */
                            source: "web" | "chat";
                            /** Format: date-time */
                            startsAt: string;
                            /** @enum {string} */
                            status: "pending" | "confirmed" | "arrived" | "completed" | "no-show" | "cancelled";
                            statusReason: string | null;
                            tables: unknown[];
                            time: string;
                            version: number;
                        };
                    };
                };
            };
            /** @description Mã lượt hoặc khóa gửi lại không hợp lệ. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Thiếu phiên khách hợp lệ. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Origin hoặc CSRF không hợp lệ. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Không tìm thấy kết quả trong phiên. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Xung đột sức chứa hoặc khóa gửi lại. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Dữ liệu hoặc khung giờ không hợp lệ. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Đã vượt giới hạn tần suất. */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Lỗi xử lý nội bộ. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
            /** @description Chế độ thử đặt bàn chưa sẵn sàng. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                        fields?: {
                            [key: string]: string[];
                        };
                        message: string;
                        retryable: boolean;
                        /** Format: uuid */
                        traceId: string;
                    };
                };
            };
        };
    };
}
