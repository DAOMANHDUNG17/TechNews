import "server-only";
import type { MoTaDuongDan } from "@/backend/shared/openapi/chung";

// Mô tả OpenAPI (Swagger) cho API của Module B — Thịnh (chi tiết bài, soạn/sửa bài, trạng thái bài, bài đã lưu).
// Thêm API mới của module → khai báo ở đây (cùng commit với code API), rồi xem tại
// http://localhost:8000/api-docs. Chưa có trên /api-docs thì task chưa PASS.
// - Mỗi đường dẫn: tags [TAG_MODULE_B], operationId (tên hàm trong api.ts), summary tiếng Việt.
// - API cần đăng nhập: security: [{ bearerAuth: [] }]; API công khai: security: [].
// - Dùng lại schema(...), taoDuLieu(...), taoDanhSach(...), loi(400|401|...) trong shared/openapi/chung.ts.
// - Chỉ mô tả API ĐÃ có code. Hiện chưa có API nào → để {} (ví dụ mẫu ở cuối file).

export const TAG_MODULE_B = "Module B – Bài viết, Bài đã lưu (Thịnh)";

export const duongDanModuleB: MoTaDuongDan = {};

/* ===== VÍ DỤ MẪU (bỏ comment khi đã có code API thật) =====
import { loi, schema, taoDanhSach, taoDuLieu } from "@/backend/shared/openapi/chung";

export const duongDanModuleB: MoTaDuongDan = {
  // GET cần đăng nhập, có phân trang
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
  // API Admin có tham số đường dẫn, cần Bearer token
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
};
*/
