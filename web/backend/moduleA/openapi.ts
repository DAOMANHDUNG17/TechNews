import "server-only";
import { loi, moTaLoi, schema, taoDanhSach, taoDuLieu, type MoTaDuongDan } from "@/backend/shared/openapi/chung";

// Mô tả OpenAPI (Swagger) cho API của Module A — Dũng (tin tức công khai, danh mục, bảng bài, thống kê).
// Thêm API mới của module → khai báo ở đây (cùng commit với code API), rồi xem tại
// http://localhost:8000/api-docs. Chưa có trên /api-docs thì task chưa PASS.
// - Mỗi đường dẫn: tags [TAG_MODULE_A], operationId (tên hàm trong api.ts), summary tiếng Việt.
// - API cần đăng nhập: security: [{ bearerAuth: [] }]; API công khai: security: [].
// - Dùng lại schema(...), taoDuLieu(...), taoDanhSach(...), loi(400|401|...) trong shared/openapi/chung.ts.
// - Chỉ mô tả API ĐÃ có code; mô tả phải khớp code thật (tham số, mã lỗi, câu thông báo).

export const TAG_MODULE_A = "Module A – Tin tức, Danh mục, Thống kê (Dũng)";

export const duongDanModuleA: MoTaDuongDan = {
  // W06 (A08) — backend/moduleA/tin-cong-khai/api.ts → layDanhSachDanhMuc
  "/api/categories": {
    get: {
      tags: [TAG_MODULE_A],
      operationId: "layDanhSachDanhMuc",
      summary: "Danh sách danh mục đang hiển thị",
      description:
        "Không cần đăng nhập. Chỉ trả danh mục có is_visible = true (BR05), " +
        "sắp theo sort_order tăng rồi name tăng. Không trả is_visible, article_count.",
      security: [],
      responses: {
        "200": {
          description: "Danh mục đang hiển thị",
          content: {
            "application/json": {
              schema: taoDuLieu({ type: "array", items: schema("Category") }),
              example: {
                data: [
                  { id: 1, code: "ai", name: "Trí tuệ nhân tạo", description: "Tin về AI, học máy", sort_order: 1 },
                  { id: 2, code: "lap-trinh", name: "Lập trình", description: null, sort_order: 2 },
                ],
              },
            },
          },
        },
        "500": loi(500),
      },
    },
  },
  // W06 (A08) — backend/moduleA/tin-cong-khai/api.ts → layDanhSachBai
  "/api/articles": {
    get: {
      tags: [TAG_MODULE_A],
      operationId: "layDanhSachBai",
      summary: "Danh sách bài công khai (lọc, tìm, phân trang)",
      description: [
        "Không cần đăng nhập. Chỉ bài công khai: bài Published **và** danh mục đang hiển thị (BR05).",
        "Sắp mới nhất trước (published_at giảm, rồi id giảm). Không trả content.",
        "Trang vượt quá số trang → 200, `data: []`, `meta.total` vẫn là tổng số bài khớp bộ lọc.",
      ].join("\n\n"),
      security: [],
      parameters: [
        {
          name: "category",
          in: "query",
          required: false,
          schema: { type: "string" },
          description: "Mã danh mục, vd. ai. Không tồn tại hoặc đang ẩn → data rỗng, không lỗi.",
        },
        {
          name: "q",
          in: "query",
          required: false,
          schema: { type: "string", maxLength: 100 },
          description:
            "Từ khóa, tìm không phân biệt hoa/thường trong title hoặc summary. " +
            "Bỏ khoảng trắng 2 đầu; rỗng = không lọc; % _ , ( ) được tìm đúng nghĩa đen.",
        },
        { $ref: "#/components/parameters/page" },
        { $ref: "#/components/parameters/limit" },
      ],
      responses: {
        "200": {
          description: "Danh sách bài, mới nhất trước",
          content: {
            "application/json": {
              schema: taoDanhSach(schema("ArticleCard")),
              example: {
                data: [
                  {
                    id: 1,
                    title: "Mô hình ngôn ngữ lớn là gì? Giải thích cho sinh viên năm nhất",
                    image_url: null,
                    summary: "Tổng quan về LLM và cách chúng được huấn luyện.",
                    category_id: 1,
                    category_code: "ai",
                    category_name: "Trí tuệ nhân tạo",
                    published_at: "2026-12-03T07:45:00Z",
                  },
                ],
                meta: { page: 1, limit: 2, total: 1 },
              },
            },
          },
        },
        "400": moTaLoi(
          "Tham số không hợp lệ (page, limit, q quá 100 ký tự)",
          "VALIDATION_ERROR",
          "Tham số limit phải là số nguyên từ 1 đến 50",
        ),
        "500": loi(500),
      },
    },
  },
};

/* ===== VÍ DỤ MẪU API Admin cần Bearer token (W07 — chép vào duongDanModuleA khi đã có code thật) =====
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
*/
