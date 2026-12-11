import "server-only";
import { loi, moTaLoi, schema, taoDuLieu, type MoTaDuongDan } from "@/backend/shared/openapi/chung";

// Mô tả OpenAPI (Swagger) cho API của Module B — Thịnh (chi tiết bài, soạn/sửa bài, trạng thái bài, bài đã lưu).
// Thêm API mới của module → khai báo ở đây (cùng commit với code API), rồi xem tại
// http://localhost:8000/api-docs. Chưa có trên /api-docs thì task chưa PASS.
// - Mỗi đường dẫn: tags [TAG_MODULE_B], operationId (tên hàm trong api.ts), summary tiếng Việt.
// - API cần đăng nhập: security: [{ bearerAuth: [] }]; API công khai: security: [].
// - Dùng lại schema(...), taoDuLieu(...), taoDanhSach(...), loi(400|401|...) trong shared/openapi/chung.ts.
// - Chỉ mô tả API ĐÃ có code; mô tả phải khớp code thật (tham số, mã lỗi, câu thông báo).

export const TAG_MODULE_B = "Module B – Bài viết, Bài đã lưu (Thịnh)";

/** Tham số đường dẫn {id} của bài. */
const thamSoMaBai = {
  name: "id",
  in: "path",
  required: true,
  description: "Mã bài viết (số nguyên dương).",
  schema: { type: "integer", format: "int64", minimum: 1 },
  example: 1,
};

const linkHttps = { type: "string", nullable: true, pattern: "^https://", format: "uri" };

/** Body thêm/sửa bài (W15). Không có status, created_by, updated_by, published_at (máy chủ tự quản). */
const BaiVietGuiLen = {
  type: "object",
  properties: {
    title: { type: "string", minLength: 1, maxLength: 200, example: "TEST-Bài mới" },
    category_id: { type: "integer", format: "int64", minimum: 1, example: 1 },
    image_url: { ...linkHttps, example: "https://example.com/anh.jpg" },
    summary: { type: "string", nullable: true, maxLength: 500 },
    content: { type: "string", nullable: true },
    student_note: { type: "string", nullable: true },
    source_name: { type: "string", nullable: true },
    source_url: { ...linkHttps, example: "https://example.com/bai-goc" },
  },
};

export const duongDanModuleB: MoTaDuongDan = {
  // W14 (B09) — backend/moduleB/chi-tiet-bai/api.ts → layChiTietBai
  "/api/articles/{id}": {
    get: {
      tags: [TAG_MODULE_B],
      operationId: "layChiTietBai",
      summary: "Chi tiết 1 bài công khai",
      description:
        "Không cần đăng nhập. Chỉ bài công khai: bài Published **và** danh mục đang hiển thị (BR05). " +
        "Bài nháp, đã ẩn, thuộc danh mục ẩn hoặc không tồn tại → cùng 1 lỗi 404 (không để lộ là bài có tồn tại).",
      security: [],
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          description: "Mã bài viết (số nguyên dương).",
          schema: { type: "integer", format: "int64", minimum: 1 },
          example: 1,
        },
      ],
      responses: {
        "200": {
          description: "Bài công khai, đủ nội dung",
          content: {
            "application/json": {
              schema: taoDuLieu(schema("ArticleDetail")),
              example: {
                data: {
                  id: 1,
                  title: "Mô hình ngôn ngữ lớn là gì? Giải thích cho sinh viên năm nhất",
                  image_url: null,
                  summary: "Tổng quan về LLM và cách chúng được huấn luyện.",
                  category_id: 1,
                  category_code: "ai",
                  category_name: "Trí tuệ nhân tạo",
                  published_at: "2026-12-03T07:45:00Z",
                  content: "Mô hình ngôn ngữ lớn (LLM) là ...",
                  student_note: "Đọc kèm bài về mạng nơ-ron.",
                  source_name: "Nguồn mẫu",
                  source_url: "https://example.com/llm-la-gi",
                },
              },
            },
          },
        },
        "400": moTaLoi("Mã bài viết không phải số nguyên dương", "VALIDATION_ERROR", "Mã bài viết không hợp lệ"),
        "404": moTaLoi("Bài không công khai hoặc không tồn tại", "NOT_FOUND", "Không tìm thấy bài viết"),
        "500": loi(500),
      },
    },
  },

  // W15 (B08) — backend/moduleB/quan-ly-bai/api.ts → themBaiAdmin
  // (GET /api/admin/articles — bảng bài — do Module A mô tả.)
  "/api/admin/articles": {
    post: {
      tags: [TAG_MODULE_B],
      operationId: "themBaiAdmin",
      summary: "Thêm bài mới (Admin) — luôn là nháp",
      description:
        "Chỉ Admin. Bài mới luôn `status: draft`, `published_at: null` (BR01). " +
        "**Không** nhận `status` (gửi → 400; đổi trạng thái dùng `POST /api/admin/articles/{id}/status`). " +
        "`created_by`, `updated_by` lấy từ token (BR18); các cột máy chủ tự quản (`id`, `created_by`, `updated_by`, " +
        "`published_at`, `created_at`, `updated_at`) và trường lạ gửi lên bị bỏ qua. " +
        "Chữ được cắt khoảng trắng 2 đầu, chuỗi rỗng → null. Danh mục đang ẩn vẫn hợp lệ (BR06).",
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { ...BaiVietGuiLen, required: ["title", "category_id"] },
            example: {
              title: "TEST-Bài mới",
              category_id: 1,
              summary: "Tóm tắt ngắn",
              source_name: "Nguồn mẫu",
              source_url: "https://example.com/bai-goc",
            },
          },
        },
      },
      responses: {
        "201": {
          description: "Đã thêm bài nháp, đủ cột (kể cả content)",
          content: { "application/json": { schema: taoDuLieu(schema("AdminArticle")) } },
        },
        "400": moTaLoi(
          "Sai dữ liệu (gom lỗi của mọi ô), gửi status, hoặc body không phải JSON",
          "VALIDATION_ERROR",
          "Vui lòng nhập tiêu đề. Link nguồn phải bắt đầu bằng https://",
        ),
        "401": loi(401),
        "403": loi(403),
        "404": moTaLoi("category_id không tồn tại", "NOT_FOUND", "Không tìm thấy danh mục"),
        "500": loi(500),
      },
    },
  },

  // W15 (B08) — backend/moduleB/quan-ly-bai/api.ts → layBaiAdmin, suaBaiAdmin
  "/api/admin/articles/{id}": {
    get: {
      tags: [TAG_MODULE_B],
      operationId: "layBaiAdmin",
      summary: "Chi tiết 1 bài (Admin)",
      description: "Chỉ Admin. Mọi trạng thái (draft, published, hidden), đủ cột kể cả `content`.",
      security: [{ bearerAuth: [] }],
      parameters: [thamSoMaBai],
      responses: {
        "200": {
          description: "Bài đầy đủ, kể cả content",
          content: { "application/json": { schema: taoDuLieu(schema("AdminArticle")) } },
        },
        "400": moTaLoi("Mã bài viết không phải số nguyên dương", "VALIDATION_ERROR", "Mã bài viết không hợp lệ"),
        "401": loi(401),
        "403": loi(403),
        "404": moTaLoi("Không có bài với mã này", "NOT_FOUND", "Không tìm thấy bài viết"),
        "500": loi(500),
      },
    },
    patch: {
      tags: [TAG_MODULE_B],
      operationId: "suaBaiAdmin",
      summary: "Sửa nội dung bài (Admin)",
      description:
        "Chỉ Admin. Các ô như khi thêm, đều tùy chọn; gửi `null` để xóa ô không bắt buộc " +
        "(`title`, `category_id` không được null). **Không** nhận `status` (gửi → 400). " +
        "`updated_by` lấy từ token (BR18); cột máy chủ tự quản và trường lạ bị bỏ qua. " +
        "Bài đang published/hidden phải giữ đủ Mô tả ngắn, Nội dung giới thiệu, Tên nguồn, Link nguồn (BR03).",
      security: [{ bearerAuth: [] }],
      parameters: [thamSoMaBai],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { ...BaiVietGuiLen, minProperties: 1 },
            example: { summary: "Tóm tắt mới", image_url: null },
          },
        },
      },
      responses: {
        "200": {
          description: "Bài sau khi sửa",
          content: { "application/json": { schema: taoDuLieu(schema("AdminArticle")) } },
        },
        "400": moTaLoi(
          "Sai dữ liệu, gửi status, body không có ô hợp lệ nào, hoặc bài published/hidden bị xóa ô bắt buộc",
          "VALIDATION_ERROR",
          "Bài đã xuất bản/ẩn phải giữ đủ: Link nguồn",
        ),
        "401": loi(401),
        "403": loi(403),
        "404": moTaLoi(
          "Không có bài (\"Không tìm thấy bài viết\") hoặc category_id không tồn tại (\"Không tìm thấy danh mục\")",
          "NOT_FOUND",
          "Không tìm thấy bài viết",
        ),
        "500": loi(500),
      },
    },
  },

  // W17-BE (B06) — backend/moduleB/trang-thai-bai/api.ts → doiTrangThaiBaiAdmin
  "/api/admin/articles/{id}/status": {
    post: {
      tags: [TAG_MODULE_B],
      operationId: "doiTrangThaiBaiAdmin",
      summary: "Xuất bản / Ẩn / Hiện lại / Đưa về nháp (Admin)",
      description:
        "Chỉ Admin. Luồng hợp lệ (BR02): `draft → published`, `published → hidden`, `hidden → published`, " +
        "`hidden → draft`; không có xóa bài. Xuất bản cần đủ Mô tả ngắn, Nội dung giới thiệu, Tên nguồn, Link nguồn " +
        "và danh mục đang hiển thị (BR03). `published_at` ghi ở lần xuất bản đầu tiên và giữ nguyên khi ẩn rồi hiện lại " +
        "hoặc đưa về nháp rồi xuất bản lại (BR04). `updated_by` lấy từ token (BR18). Trường khác `status` trong body bị bỏ qua.",
      security: [{ bearerAuth: [] }],
      parameters: [thamSoMaBai],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["status"],
              properties: { status: { type: "string", enum: ["draft", "published", "hidden"] } },
            },
            example: { status: "published" },
          },
        },
      },
      responses: {
        "200": {
          description: "Bài với trạng thái mới (published_at do máy chủ đặt/giữ)",
          content: { "application/json": { schema: taoDuLieu(schema("AdminArticle")) } },
        },
        "400": {
          description: "Mã bài / body / status sai, hoặc thiếu trường khi xuất bản (nêu nhãn ô thiếu theo thứ tự)",
          content: {
            "application/json": {
              schema: schema("Loi"),
              examples: {
                trangThaiSai: {
                  summary: "status không hợp lệ",
                  value: { error: { code: "VALIDATION_ERROR", message: "Trạng thái chỉ nhận draft, published hoặc hidden" } },
                },
                thieuTruong: {
                  summary: "Thiếu trường để xuất bản",
                  value: { error: { code: "VALIDATION_ERROR", message: "Chưa đủ thông tin để xuất bản: Tên nguồn, Link nguồn" } },
                },
              },
            },
          },
        },
        "401": loi(401),
        "403": loi(403),
        "404": moTaLoi("Không có bài với mã này", "NOT_FOUND", "Không tìm thấy bài viết"),
        "409": {
          description: "Trùng trạng thái hiện tại, sai luồng BR02, hoặc danh mục đang ẩn khi xuất bản",
          content: {
            "application/json": {
              schema: schema("Loi"),
              examples: {
                trungTrangThai: {
                  summary: "Đã ở trạng thái này",
                  value: { error: { code: "INVALID_STATE", message: "Bài đã ở trạng thái Đã xuất bản" } },
                },
                saiLuong: {
                  summary: "Sai luồng BR02",
                  value: { error: { code: "INVALID_STATE", message: "Không thể chuyển từ Nháp sang Đã ẩn" } },
                },
                danhMucAn: {
                  summary: "Danh mục đang ẩn (câu của trigger)",
                  value: { error: { code: "INVALID_STATE", message: "Không xuất bản được: danh mục đang bị ẩn (BR03)" } },
                },
              },
            },
          },
        },
        "500": loi(500),
      },
    },
  },
};

/* ===== VÍ DỤ MẪU (chép vào duongDanModuleB khi đã có code API thật) =====
  // GET cần đăng nhập, có phân trang (W18) — cần import thêm taoDanhSach
  "/api/me/favorites": {
    get: {
      tags: [TAG_MODULE_B],
      operationId: "layBaiDaLuu",
      summary: "Danh sách bài đã lưu của tôi",
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: "#/components/parameters/page" }, { $ref: "#/components/parameters/limit" }],
      responses: {
        "200": {
          description: "Bài đã lưu, lưu mới nhất trước",
          content: { "application/json": { schema: taoDanhSach(schema("ArticleCard")) } },
        },
        "401": loi(401),
        "403": loi(403),
        "500": loi(500),
      },
    },
  },
*/
