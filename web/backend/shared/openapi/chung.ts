import "server-only";

// Phần CHUNG của tài liệu OpenAPI 3 (Swagger): thông tin, schema dùng chung, lỗi chung, /api/health.
// Mỗi module mô tả API của mình trong backend/moduleX/openapi.ts, rồi tong-hop.ts gộp lại.
// Schema ở đây phải khớp "Mẫu dữ liệu dùng chung" (docs/design.md) và web/shared/kieu-du-lieu.ts.

/** Mô tả 1 nhóm đường dẫn: { "/api/...": { get: {...}, post: {...} } }. */
export type PhuongThuc = "get" | "post" | "put" | "patch" | "delete";
export type MoTaDuongDan = Record<string, Partial<Record<PhuongThuc, Record<string, unknown>>>>;

export const TAG_CHUNG = "Chung";

/** Trỏ tới 1 schema trong components, vd. schema("Profile"). */
export function schema(ten: string) {
  return { $ref: `#/components/schemas/${ten}` };
}

/** Trỏ tới 1 lỗi dùng chung trong components.responses, vd. loi(401) → Loi401. */
export function loi(maHttp: 400 | 401 | 403 | 404 | 409 | 429 | 500 | 502) {
  return { $ref: `#/components/responses/Loi${maHttp}` };
}

/** Schema của phản hồi thành công { data: <schemaRef> }. */
export function taoDuLieu(schemaRef: object) {
  return {
    type: "object",
    required: ["data"],
    properties: { data: schemaRef },
  };
}

/** Schema của danh sách có phân trang { data: [<schemaRef>], meta: PhanTrangMeta }. */
export function taoDanhSach(schemaRef: object) {
  return {
    type: "object",
    required: ["data", "meta"],
    properties: {
      data: { type: "array", items: schemaRef },
      meta: schema("PhanTrangMeta"),
    },
  };
}

const ngayGio = { type: "string", format: "date-time", example: "2026-12-03T07:50:27Z" };
const ngayGioCoTheRong = { ...ngayGio, nullable: true };
const maSo = { type: "integer", format: "int64", example: 1 };
const maNguoiDung = { type: "string", format: "uuid" };
const linkCoTheRong = { type: "string", format: "uri", nullable: true, example: "https://example.com/anh.jpg" };

const MA_LOI = [
  "VALIDATION_ERROR",
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "ACCOUNT_LOCKED",
  "NOT_FOUND",
  "DUPLICATE",
  "INVALID_STATE",
  "LIMIT_REACHED",
  "INTERNAL_ERROR",
  "UPSTREAM_ERROR",
];

/**
 * Tạo 1 response lỗi kèm 1 ví dụ câu tiếng Việt. Dùng khi lỗi chung loi(...) không đúng ví dụ,
 * vd. 403 ACCOUNT_LOCKED: moTaLoi("Tài khoản bị khóa", "ACCOUNT_LOCKED", "Tài khoản đã bị khóa").
 */
export function moTaLoi(moTa: string, code: string, message: string) {
  return {
    description: moTa,
    content: {
      "application/json": {
        schema: schema("Loi"),
        example: { error: { code, message } },
      },
    },
  };
}

export const thongTinChung = {
  openapi: "3.0.3",
  info: {
    title: "TechNews 2 API",
    version: "0.1.0",
    description: [
      "API của TechNews 2 — dùng chung cho Website Admin và App Android.",
      "",
      "- Thành công: `{ data }`; danh sách có phân trang: `{ data, meta: { page, limit, total } }`.",
      "- Lỗi: `{ error: { code, message } }`, `message` là câu tiếng Việt hiển thị được cho người dùng.",
      "- Ngày giờ: chuỗi ISO 8601 UTC, ví dụ `2026-12-03T07:50:27Z`.",
      "- Đăng nhập: header `Authorization: Bearer <access_token>` (nút **Authorize**).",
      "- Máy chủ chạy ở cổng 8000: `http://localhost:8000`; App Android trên máy ảo gọi `http://10.0.2.2:8000`.",
    ].join("\n"),
  },
  servers: [{ url: "/" }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        description: "Dán access_token lấy từ POST /api/auth/login (không gõ chữ Bearer).",
      },
    },
    schemas: {
      ArticleCard: {
        type: "object",
        description: "Bài trong danh sách công khai.",
        required: ["id", "title", "image_url", "summary", "category_id", "category_code", "category_name", "categories", "published_at"],
        properties: {
          id: maSo,
          title: { type: "string" },
          image_url: linkCoTheRong,
          summary: { type: "string" },
          category_id: maSo,
          category_code: { type: "string", example: "ai" },
          category_name: { type: "string", example: "Trí tuệ nhân tạo" },
          categories: {
            type: "array",
            description: "Mọi danh mục đang hiển thị của bài, danh mục chính (category_id) đứng đầu.",
            items: {
              type: "object",
              required: ["id", "code", "name"],
              properties: { id: maSo, code: { type: "string", example: "ai" }, name: { type: "string", example: "Trí tuệ nhân tạo" } },
            },
          },
          published_at: ngayGio,
        },
      },
      ArticleDetail: {
        description: "Chi tiết bài công khai = ArticleCard + nội dung đầy đủ.",
        allOf: [
          schema("ArticleCard"),
          {
            type: "object",
            required: ["content", "student_note", "source_name", "source_url", "quick_points"],
            properties: {
              content: { type: "string" },
              student_note: { type: "string", nullable: true },
              source_name: { type: "string" },
              source_url: { type: "string", format: "uri" },
              quick_points: {
                type: "array",
                nullable: true,
                minItems: 3,
                maxItems: 3,
                items: { type: "string", minLength: 1, maxLength: 200 },
                description: "Hiểu nhanh: 3 ý chính Admin đã duyệt. null = chưa có, hoặc bài đã sửa sau khi duyệt.",
              },
            },
          },
        ],
      },
      AdminArticle: {
        type: "object",
        description: "Bài ở trang Admin: mọi cột của bảng articles + category_name (danh mục chính) + extra_categories (danh mục phụ).",
        required: [
          "id", "title", "category_id", "category_name", "extra_categories", "image_url", "summary", "student_note",
          "source_name", "source_url", "status", "published_at", "created_by", "updated_by",
          "created_at", "updated_at",
        ],
        properties: {
          id: maSo,
          title: { type: "string" },
          category_id: maSo,
          category_name: { type: "string" },
          extra_categories: {
            type: "array",
            description: "Danh mục phụ, gồm cả danh mục đang ẩn.",
            items: { type: "object", required: ["id", "name"], properties: { id: maSo, name: { type: "string", example: "Bảo mật" } } },
          },
          image_url: linkCoTheRong,
          summary: { type: "string", nullable: true },
          content: { type: "string", nullable: true, description: "Danh sách Admin không trả content; chỉ có ở API chi tiết." },
          student_note: { type: "string", nullable: true },
          source_name: { type: "string", nullable: true },
          source_url: { type: "string", format: "uri", nullable: true },
          status: { type: "string", enum: ["draft", "published", "hidden"] },
          published_at: ngayGioCoTheRong,
          created_by: maNguoiDung,
          updated_by: { ...maNguoiDung, nullable: true },
          created_at: ngayGio,
          updated_at: ngayGio,
        },
      },
      Category: {
        type: "object",
        required: ["id", "code", "name", "description", "sort_order"],
        properties: {
          id: maSo,
          code: { type: "string", example: "ai" },
          name: { type: "string", example: "Trí tuệ nhân tạo" },
          description: { type: "string", nullable: true },
          sort_order: { type: "integer" },
          is_visible: { type: "boolean", description: "Chỉ có ở API Admin." },
          article_count: { type: "integer", description: "Chỉ có ở API Admin." },
        },
      },
      Profile: {
        type: "object",
        required: ["id", "email", "full_name", "role", "status", "created_at"],
        properties: {
          id: maNguoiDung,
          email: { type: "string", format: "email", example: "sv1@technews.test" },
          full_name: { type: "string", example: "Sinh viên 1" },
          role: { type: "string", enum: ["student", "admin"] },
          status: { type: "string", enum: ["active", "locked"] },
          created_at: ngayGio,
        },
      },
      Feedback: {
        type: "object",
        required: [
          "id", "type", "title", "content", "article_id", "article_title", "status",
          "admin_reply", "replied_at", "created_at", "updated_at",
        ],
        properties: {
          id: maSo,
          type: { type: "string", enum: ["suggestion", "app_bug", "topic_request", "broken_link"] },
          title: { type: "string" },
          content: { type: "string" },
          article_id: { ...maSo, nullable: true },
          article_title: { type: "string", nullable: true },
          status: { type: "string", enum: ["new", "in_progress", "resolved"] },
          admin_reply: { type: "string", nullable: true },
          replied_at: ngayGioCoTheRong,
          created_at: ngayGio,
          updated_at: ngayGio,
          user_email: { type: "string", format: "email", description: "Chỉ có ở API Admin." },
          user_full_name: { type: "string", description: "Chỉ có ở API Admin." },
        },
      },
      PhanTrangMeta: {
        type: "object",
        required: ["page", "limit", "total"],
        properties: {
          page: { type: "integer", example: 1 },
          limit: { type: "integer", example: 20 },
          total: { type: "integer", example: 57 },
        },
      },
      Loi: {
        type: "object",
        required: ["error"],
        properties: {
          error: {
            type: "object",
            required: ["code", "message"],
            properties: {
              code: { type: "string", enum: MA_LOI },
              message: { type: "string", description: "Câu tiếng Việt hiển thị được cho người dùng." },
            },
          },
        },
      },
      KetQuaDangNhap: {
        type: "object",
        required: ["access_token", "refresh_token", "expires_at", "user"],
        properties: {
          access_token: { type: "string", example: "<access_token>" },
          refresh_token: { type: "string", example: "<refresh_token>" },
          expires_at: { ...ngayGio, description: "Lúc access_token hết hạn (ISO 8601 UTC)." },
          user: schema("Profile"),
        },
      },
    },
    parameters: {
      page: {
        name: "page",
        in: "query",
        required: false,
        description: "Trang, từ 1. Trang vượt quá → data rỗng.",
        schema: { type: "integer", minimum: 1, default: 1 },
      },
      limit: {
        name: "limit",
        in: "query",
        required: false,
        description: "Số dòng mỗi trang, 1–50.",
        schema: { type: "integer", minimum: 1, maximum: 50, default: 20 },
      },
    },
    responses: {
      Loi400: moTaLoi("Dữ liệu gửi lên không hợp lệ", "VALIDATION_ERROR", "Email không đúng định dạng"),
      Loi401: moTaLoi("Chưa đăng nhập, token sai hoặc hết hạn", "UNAUTHENTICATED", "Bạn cần đăng nhập để tiếp tục"),
      Loi403: moTaLoi("Không có quyền hoặc tài khoản bị khóa", "FORBIDDEN", "Bạn không có quyền quản trị"),
      Loi404: moTaLoi("Không tìm thấy", "NOT_FOUND", "Không tìm thấy dữ liệu"),
      Loi409: moTaLoi("Trùng dữ liệu hoặc sai trạng thái", "DUPLICATE", "Dữ liệu bị trùng với dữ liệu đã có"),
      Loi429: moTaLoi("Hết lượt sử dụng", "LIMIT_REACHED", "AI đã hết lượt miễn phí, vui lòng thử lại sau"),
      Loi500: moTaLoi("Lỗi không lường trước", "INTERNAL_ERROR", "Có lỗi xảy ra, vui lòng thử lại sau"),
      Loi502: moTaLoi(
        "Dịch vụ bên ngoài lỗi, chậm quá 8 giây hoặc trả sai dạng",
        "UPSTREAM_ERROR",
        "Không lấy được dữ liệu từ dịch vụ bên ngoài, vui lòng thử lại",
      ),
    },
  },
};

export const duongDanChung: MoTaDuongDan = {
  "/api/health": {
    get: {
      tags: [TAG_CHUNG],
      operationId: "kiemTraSucKhoe",
      summary: "Kiểm tra API còn sống và kết nối được database",
      security: [],
      responses: {
        "200": {
          description: "API và database đều ổn",
          content: {
            "application/json": {
              schema: taoDuLieu({
                type: "object",
                required: ["ok", "database"],
                properties: { ok: { type: "boolean" }, database: { type: "boolean" } },
              }),
              example: { data: { ok: true, database: true } },
            },
          },
        },
        "500": loi(500),
      },
    },
  },
  "/api/realtime": {
    get: {
      tags: [TAG_CHUNG],
      operationId: "layCauHinhTinHieu",
      summary: "Cách nối kênh tín hiệu thời gian thực (Supabase Realtime Broadcast)",
      description:
        "Web Admin và App nối WebSocket tới websocket_url?apikey=<api_key>&vsn=1.0.0, vào kênh realtime:<channel> " +
        "rồi nghe các tín hiệu broadcast: binh_luan { loai: bai | video, ma }, tim { loai: bai | video, ma }, phan_hoi { ma }. " +
        "Tín hiệu chỉ báo có thay đổi, không mang dữ liệu: nhận xong thì gọi lại API thường để lấy số liệu thật. " +
        "api_key là khóa công khai (anon / publishable) của Supabase, không phải khóa bí mật.",
      security: [],
      responses: {
        "200": {
          description: "Cấu hình kênh",
          content: {
            "application/json": {
              schema: taoDuLieu({
                type: "object",
                required: ["websocket_url", "api_key", "channel"],
                properties: {
                  websocket_url: { type: "string", example: "wss://<project>.supabase.co/realtime/v1/websocket" },
                  api_key: { type: "string", description: "Khóa công khai của Supabase" },
                  channel: { type: "string", example: "technews" },
                },
              }),
            },
          },
        },
        "500": loi(500),
      },
    },
  },
};
