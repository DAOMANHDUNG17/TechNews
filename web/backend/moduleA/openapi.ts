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

/** Tham số đường dẫn {id} của danh mục. */
const thamSoMaDanhMuc = {
  name: "id",
  in: "path",
  required: true,
  description: "Mã danh mục (số nguyên dương).",
  schema: { type: "integer", format: "int64", minimum: 1 },
  example: 1,
};

const khongThayDanhMuc = moTaLoi("Không có danh mục này", "NOT_FOUND", "Không tìm thấy danh mục");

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
  // W07 (A05) — backend/moduleA/danh-muc/api.ts → layDanhSachDanhMucAdmin, themDanhMucAdmin
  "/api/admin/categories": {
    get: {
      tags: [TAG_MODULE_A],
      operationId: "layDanhSachDanhMucAdmin",
      summary: "Danh sách danh mục (Admin, gồm cả danh mục ẩn)",
      description:
        "Mọi danh mục, kể cả đang ẩn, sắp theo sort_order tăng rồi name tăng. " +
        "Có is_visible và article_count (đếm mọi trạng thái bài: nháp, công khai, ẩn).",
      security: [{ bearerAuth: [] }],
      responses: {
        "200": {
          description: "Danh mục + is_visible, article_count",
          content: {
            "application/json": {
              schema: taoDuLieu({ type: "array", items: schema("Category") }),
              example: {
                data: [
                  { id: 1, code: "ai", name: "Trí tuệ nhân tạo", description: "Tin về AI, học máy", sort_order: 1, is_visible: true, article_count: 2 },
                  { id: 7, code: "blockchain", name: "Blockchain", description: null, sort_order: 7, is_visible: false, article_count: 1 },
                ],
              },
            },
          },
        },
        "401": loi(401),
        "403": loi(403),
        "500": loi(500),
      },
    },
    post: {
      tags: [TAG_MODULE_A],
      operationId: "themDanhMucAdmin",
      summary: "Thêm danh mục",
      description:
        "code: chữ thường không dấu, số, dấu gạch ngang (vd. lap-trinh), ≤ 50 ký tự, không đổi được sau này. " +
        "name: 1–50 ký tự. Mã và tên không được trùng (không phân biệt hoa/thường, BR08). " +
        "description rỗng → null. sort_order mặc định 0. Danh mục mới luôn đang hiển thị.",
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["code", "name"],
              properties: {
                code: { type: "string", maxLength: 50, pattern: "^[a-z0-9]+(-[a-z0-9]+)*$", example: "test-dm" },
                name: { type: "string", minLength: 1, maxLength: 50, example: "TEST-Danh mục" },
                description: { type: "string", nullable: true, example: "Mô tả ngắn" },
                sort_order: { type: "integer", minimum: 0, default: 0, example: 99 },
              },
            },
          },
        },
      },
      responses: {
        "201": {
          description: "Đã thêm (article_count = 0, is_visible = true)",
          content: { "application/json": { schema: taoDuLieu(schema("Category")) } },
        },
        "400": moTaLoi(
          "Sai định dạng (gom lỗi của mọi ô)",
          "VALIDATION_ERROR",
          "Mã danh mục chỉ gồm chữ thường không dấu, số và dấu gạch ngang. Vui lòng nhập tên danh mục",
        ),
        "401": loi(401),
        "403": loi(403),
        "409": {
          description: "Trùng mã hoặc tên (BR08)",
          content: {
            "application/json": {
              schema: schema("Loi"),
              examples: {
                trungMa: { summary: "Trùng mã", value: { error: { code: "DUPLICATE", message: "Mã danh mục đã tồn tại" } } },
                trungTen: { summary: "Trùng tên", value: { error: { code: "DUPLICATE", message: "Tên danh mục đã tồn tại" } } },
              },
            },
          },
        },
        "500": loi(500),
      },
    },
  },
  // W07 (A05) — backend/moduleA/danh-muc/api.ts → suaDanhMucAdmin, xoaDanhMucAdmin
  "/api/admin/categories/{id}": {
    patch: {
      tags: [TAG_MODULE_A],
      operationId: "suaDanhMucAdmin",
      summary: "Sửa danh mục / ẩn, hiện danh mục",
      description:
        "Gửi trường nào thì đổi trường đó. Không đổi được code (gửi code → 400). " +
        "is_visible chỉ nhận true/false. Ẩn danh mục không đổi trạng thái các bài bên trong; " +
        "bài chỉ tạm biến mất khỏi App (BR06).",
      security: [{ bearerAuth: [] }],
      parameters: [thamSoMaDanhMuc],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              minProperties: 1,
              properties: {
                name: { type: "string", minLength: 1, maxLength: 50, example: "TEST-Đổi tên" },
                description: { type: "string", nullable: true },
                sort_order: { type: "integer", minimum: 0 },
                is_visible: { type: "boolean", example: false },
              },
            },
          },
        },
      },
      responses: {
        "200": {
          description: "Danh mục sau khi sửa",
          content: { "application/json": { schema: taoDuLieu(schema("Category")) } },
        },
        "400": moTaLoi("Sai dữ liệu, gửi code, hoặc body rỗng", "VALIDATION_ERROR", "Không được đổi mã danh mục"),
        "401": loi(401),
        "403": loi(403),
        "404": khongThayDanhMuc,
        "409": moTaLoi("Trùng tên (BR08)", "DUPLICATE", "Tên danh mục đã tồn tại"),
        "500": loi(500),
      },
    },
    delete: {
      tags: [TAG_MODULE_A],
      operationId: "xoaDanhMucAdmin",
      summary: "Xóa danh mục chưa có bài",
      description:
        "Chỉ xóa được danh mục chưa có bài nào (kể cả nháp/ẩn). Còn bài → 409, hãy ẩn danh mục thay vì xóa (BR07).",
      security: [{ bearerAuth: [] }],
      parameters: [thamSoMaDanhMuc],
      responses: {
        "204": { description: "Đã xóa (không có body)" },
        "400": moTaLoi("Mã danh mục không phải số nguyên dương", "VALIDATION_ERROR", "Mã danh mục không hợp lệ"),
        "401": loi(401),
        "403": loi(403),
        "404": khongThayDanhMuc,
        "409": moTaLoi("Danh mục đang có bài (BR07)", "INVALID_STATE", "Danh mục đang có bài viết, hãy ẩn thay vì xóa"),
        "500": loi(500),
      },
    },
  },
  // W09 (A06) — backend/moduleA/bang-bai/api.ts → layBangBaiAdminApi
  "/api/admin/articles": {
    get: {
      tags: [TAG_MODULE_A],
      operationId: "layBangBaiAdminApi",
      summary: "Bảng bài viết (Admin): lọc, tìm, phân trang",
      description: [
        "Mọi bài, kể cả nháp và đã ẩn. Sắp sửa gần nhất trước (updated_at giảm, rồi id giảm).",
        "Mỗi dòng là AdminArticle **không có content** (chi tiết bài ở API của Module B).",
        "category_id không tồn tại → 200, `data: []`. Trang vượt quá → 200, `data: []`, `meta.total` vẫn đúng.",
      ].join("\n\n"),
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: "status",
          in: "query",
          required: false,
          schema: { type: "string", enum: ["draft", "published", "hidden"] },
          description: "Lọc theo trạng thái. Không gửi = mọi trạng thái.",
        },
        {
          name: "category_id",
          in: "query",
          required: false,
          schema: { type: "integer", format: "int64", minimum: 1 },
          description: "Lọc theo mã danh mục (id). Không gửi = mọi danh mục.",
        },
        {
          name: "q",
          in: "query",
          required: false,
          schema: { type: "string", maxLength: 100 },
          description: "Từ khóa, tìm không phân biệt hoa/thường CHỈ trong title; % _ , ( ) được tìm đúng nghĩa đen.",
        },
        { $ref: "#/components/parameters/page" },
        { $ref: "#/components/parameters/limit" },
      ],
      responses: {
        "200": {
          description: "Danh sách bài (không có content) + meta",
          content: { "application/json": { schema: taoDanhSach(schema("AdminArticle")) } },
        },
        "400": moTaLoi(
          "Tham số không hợp lệ (status, category_id, q, page, limit)",
          "VALIDATION_ERROR",
          "Trạng thái chỉ nhận draft, published hoặc hidden",
        ),
        "401": loi(401),
        "403": loi(403),
        "500": loi(500),
      },
    },
  },
};

