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
  // API Admin có tham số đường dẫn, cần Bearer token (W15)
  "/api/admin/articles/{id}": {
    get: {
      tags: [TAG_MODULE_B],
      operationId: "layBaiAdmin",
      summary: "Chi tiết 1 bài (Admin)",
      security: [{ bearerAuth: [] }],
      parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer", format: "int64" } }],
      responses: {
        "200": {
          description: "Bài đầy đủ, kể cả content",
          content: { "application/json": { schema: taoDuLieu(schema("AdminArticle")) } },
        },
        "401": loi(401),
        "403": loi(403),
        "404": loi(404),
        "500": loi(500),
      },
    },
  },
*/
