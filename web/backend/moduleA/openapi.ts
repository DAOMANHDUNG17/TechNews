import "server-only";
import type { MoTaDuongDan } from "@/backend/shared/openapi/chung";

// Mô tả OpenAPI (Swagger) cho API của Module A — Dũng (tin tức công khai, danh mục, bảng bài, thống kê).
// Thêm API mới của module → khai báo ở đây (cùng commit với code API), rồi xem tại
// http://localhost:8000/api-docs. Chưa có trên /api-docs thì task chưa PASS.
// - Mỗi đường dẫn: tags [TAG_MODULE_A], operationId (tên hàm trong api.ts), summary tiếng Việt.
// - API cần đăng nhập: security: [{ bearerAuth: [] }]; API công khai: security: [].
// - Dùng lại schema(...), taoDuLieu(...), taoDanhSach(...), loi(400|401|...) trong shared/openapi/chung.ts.
// - Chỉ mô tả API ĐÃ có code. Hiện chưa có API nào → để {} (ví dụ mẫu ở cuối file).

export const TAG_MODULE_A = "Module A – Tin tức, Danh mục, Thống kê (Dũng)";

export const duongDanModuleA: MoTaDuongDan = {};

/* ===== VÍ DỤ MẪU (bỏ comment khi đã có code API thật) =====
import { loi, schema, taoDanhSach, taoDuLieu } from "@/backend/shared/openapi/chung";

export const duongDanModuleA: MoTaDuongDan = {
  // GET công khai, có phân trang
  "/api/articles": {
    get: {
      tags: [TAG_MODULE_A],
      operationId: "layDanhSachBaiCongKhai",
      summary: "Danh sách bài công khai",
      security: [],
      parameters: [
        { name: "category", in: "query", schema: { type: "string" }, description: "Mã danh mục, vd. ai" },
        { name: "q", in: "query", schema: { type: "string", maxLength: 100 }, description: "Từ khóa" },
        { $ref: "#/components/parameters/page" },
        { $ref: "#/components/parameters/limit" },
      ],
      responses: {
        "200": {
          description: "Danh sách bài, mới nhất trước",
          content: { "application/json": { schema: taoDanhSach(schema("ArticleCard")) } },
        },
        "400": loi(400),
        "500": loi(500),
      },
    },
  },
  // API Admin, cần Bearer token
  "/api/admin/categories": {
    get: {
      tags: [TAG_MODULE_A],
      operationId: "layDanhSachDanhMucAdmin",
      summary: "Danh sách danh mục (gồm cả danh mục ẩn)",
      security: [{ bearerAuth: [] }],
      responses: {
        "200": {
          description: "Danh mục + article_count",
          content: { "application/json": { schema: taoDuLieu({ type: "array", items: schema("Category") }) } },
        },
        "401": loi(401),
        "403": loi(403),
        "500": loi(500),
      },
    },
  },
};
*/
