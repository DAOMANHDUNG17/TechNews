import "server-only";
import { loi, moTaLoi, schema, taoDanhSach, taoDuLieu, type MoTaDuongDan } from "@/backend/shared/openapi/chung";

// Mô tả OpenAPI (Swagger) cho API của Module B — Thịnh (chi tiết bài, soạn/sửa bài, trạng thái bài, Hiểu nhanh, hỏi AI, bài đã lưu, tỷ giá, thích bài).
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
    category_id: { type: "integer", format: "int64", minimum: 1, example: 1, description: "Danh mục chính." },
    extra_category_ids: {
      type: "array",
      items: { type: "integer", format: "int64", minimum: 1 },
      description: "Danh mục phụ. Gửi = thay toàn bộ; [] = bỏ hết; không gửi = giữ nguyên.",
      example: [2, 3],
    },
    image_url: { ...linkHttps, example: "https://example.com/anh.jpg" },
    summary: { type: "string", nullable: true, maxLength: 500 },
    content: { type: "string", nullable: true },
    student_note: { type: "string", nullable: true },
    source_name: { type: "string", nullable: true },
    source_url: { ...linkHttps, example: "https://example.com/bai-goc" },
  },
};

/** W18: tham số đường dẫn {articleId}. */
const thamSoMaBaiLuu = {
  name: "articleId",
  in: "path",
  required: true,
  description: "Mã bài viết (số nguyên dương).",
  schema: { type: "integer", format: "int64", minimum: 1 },
  example: 1,
};

/** W18: bài đã lưu = ArticleCard + saved_at. */
const SavedArticle = {
  title: "SavedArticle",
  allOf: [
    schema("ArticleCard"),
    {
      type: "object",
      required: ["saved_at"],
      properties: { saved_at: { type: "string", format: "date-time", description: "Thời điểm lưu (favorites.created_at)" } },
    },
  ],
};

/** W18: kết quả POST /api/me/favorites. */
const KetQuaLuuBai = {
  type: "object",
  required: ["article_id", "saved_at"],
  properties: {
    article_id: { type: "integer", format: "int64", example: 1 },
    saved_at: { type: "string", format: "date-time", example: "2026-12-11T08:00:00Z" },
  },
};

/** W18: tài khoản bị khóa (BR12). */
const taiKhoanKhoa = moTaLoi("Tài khoản bị khóa", "ACCOUNT_LOCKED", "Tài khoản đã bị khóa");

/** GĐ2-LK: số lượt thích của bài và người gọi đã thích chưa. */
const LuotThich = {
  type: "object",
  required: ["like_count", "liked"],
  properties: {
    like_count: { type: "integer", minimum: 0, description: "Số lượt thích mới nhất của bài." },
    liked: { type: "boolean", description: "Người gọi đã thích bài chưa; khách luôn là false." },
  },
};

/** Hiểu nhanh: 3 ý chính của bài. */
const BaY = {
  type: "array",
  minItems: 3,
  maxItems: 3,
  items: { type: "string", minLength: 1, maxLength: 200 },
};
const BA_Y_MAU = [
  "Mô hình ngôn ngữ lớn học cách đoán từ tiếp theo từ rất nhiều văn bản.",
  "Mô hình có thể viết, tóm tắt và trả lời câu hỏi nhưng vẫn có lúc trả lời sai.",
  "Sinh viên nên kiểm tra lại thông tin quan trọng trước khi sử dụng.",
];
const QuickPoints = {
  type: "object",
  required: ["points", "is_outdated", "updated_at"],
  properties: {
    points: BaY,
    is_outdated: { type: "boolean", description: "true = bài đã sửa sau khi duyệt, App không hiện cho tới khi duyệt lại." },
    updated_at: { type: "string", format: "date-time", example: "2026-12-30T08:00:00Z" },
  },
};
const VI_DU_QUICK_POINTS = { data: { points: BA_Y_MAU, is_outdated: false, updated_at: "2026-12-30T08:00:00Z" } };
const maBaiSai = moTaLoi("Mã bài viết không phải số nguyên dương", "VALIDATION_ERROR", "Mã bài viết không hợp lệ");
const khongThayBai = moTaLoi("Bài không tồn tại", "NOT_FOUND", "Không tìm thấy bài viết");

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
                  categories: [{ id: 1, code: "ai", name: "Trí tuệ nhân tạo" }, { id: 2, code: "security", name: "Bảo mật" }],
                  published_at: "2026-12-03T07:45:00Z",
                  content: "Mô hình ngôn ngữ lớn (LLM) là ...",
                  student_note: "Đọc kèm bài về mạng nơ-ron.",
                  source_name: "Nguồn mẫu",
                  source_url: "https://example.com/llm-la-gi",
                  quick_points: BA_Y_MAU,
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
        "404": moTaLoi("category_id hoặc extra_category_ids có danh mục không tồn tại", "NOT_FOUND", "Không tìm thấy danh mục"),
        "500": loi(500),
      },
    },
  },

  // Q6 — backend/moduleB/anh-bai/api.ts → taiAnhBaiAdmin
  "/api/admin/article-images": {
    post: {
      tags: [TAG_MODULE_B],
      operationId: "taiAnhBaiAdmin",
      summary: "Tải ảnh bài viết lên (Admin)",
      description:
        "Chỉ Admin. Nhận 1 ảnh JPG, PNG hoặc WebP (nhận dạng theo nội dung file), tối đa 4 MB; lưu vào Supabase Storage " +
        "với tên ngẫu nhiên và trả link công khai. Chưa gắn vào bài nào: gửi link này trong `image_url` khi thêm/sửa bài.",
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: {
              type: "object",
              required: ["file"],
              properties: { file: { type: "string", format: "binary" } },
            },
          },
        },
      },
      responses: {
        "201": {
          description: "Đã lưu ảnh",
          content: {
            "application/json": {
              schema: taoDuLieu({
                type: "object",
                required: ["url"],
                properties: { url: { type: "string", format: "uri", pattern: "^https://" } },
              }),
            },
          },
        },
        "400": moTaLoi(
          "Không phải multipart, thiếu file, quá 4 MB hoặc không phải ảnh được hỗ trợ",
          "VALIDATION_ERROR",
          "File không phải ảnh JPG, PNG hoặc WebP",
        ),
        "401": loi(401),
        "403": loi(403),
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

  // Hiểu nhanh — backend/moduleB/hieu-nhanh/api.ts → layHieuNhanh, duyetHieuNhanh, xoaHieuNhanh
  "/api/admin/articles/{id}/quick-points": {
    get: {
      tags: [TAG_MODULE_B],
      operationId: "layHieuNhanh",
      summary: "3 ý chính đã duyệt của bài (Admin)",
      description: "Chỉ Admin. Bài ở mọi trạng thái. Chưa duyệt lần nào → `{ data: null }`.",
      security: [{ bearerAuth: [] }],
      parameters: [thamSoMaBai],
      responses: {
        "200": {
          description: "3 ý đã duyệt, hoặc null",
          content: {
            "application/json": { schema: taoDuLieu({ ...QuickPoints, nullable: true }), example: VI_DU_QUICK_POINTS },
          },
        },
        "400": maBaiSai,
        "401": loi(401),
        "403": loi(403),
        "404": khongThayBai,
        "500": loi(500),
      },
    },
    put: {
      tags: [TAG_MODULE_B],
      operationId: "duyetHieuNhanh",
      summary: "Lưu (duyệt) 3 ý chính của bài (Admin)",
      description:
        "Chỉ Admin. Lưu = duyệt: App thấy ngay ở `quick_points` của `GET /api/articles/{id}`. Đã có thì ghi đè. " +
        "Người duyệt lấy từ token. Sửa bài sau khi duyệt → `is_outdated: true`, phải lưu lại App mới hiện tiếp.",
      security: [{ bearerAuth: [] }],
      parameters: [thamSoMaBai],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { type: "object", required: ["points"], properties: { points: BaY } },
            example: { points: BA_Y_MAU },
          },
        },
      },
      responses: {
        "200": {
          description: "3 ý vừa lưu",
          content: { "application/json": { schema: taoDuLieu(QuickPoints), example: VI_DU_QUICK_POINTS } },
        },
        "400": moTaLoi("Mã bài sai, body không phải JSON hoặc 3 ý không hợp lệ", "VALIDATION_ERROR", "Cần đúng 3 ý, mỗi ý từ 1 đến 200 ký tự"),
        "401": loi(401),
        "403": loi(403),
        "404": khongThayBai,
        "500": loi(500),
      },
    },
    delete: {
      tags: [TAG_MODULE_B],
      operationId: "xoaHieuNhanh",
      summary: "Xóa 3 ý chính của bài (Admin)",
      security: [{ bearerAuth: [] }],
      parameters: [thamSoMaBai],
      responses: {
        "204": { description: "Đã xóa" },
        "400": maBaiSai,
        "401": loi(401),
        "403": loi(403),
        "404": moTaLoi("Bài chưa có 3 ý chính, hoặc bài không tồn tại", "NOT_FOUND", "Bài chưa có Hiểu nhanh"),
        "500": loi(500),
      },
    },
  },
  // Hiểu nhanh — backend/moduleB/hieu-nhanh/api.ts → taoNhapHieuNhanh
  "/api/admin/articles/{id}/quick-points/generate": {
    post: {
      tags: [TAG_MODULE_B],
      operationId: "taoNhapHieuNhanh",
      summary: "AI viết nháp 3 ý chính (Admin) — không lưu",
      description:
        "Chỉ Admin, không cần body. Bài ở mọi trạng thái, nội dung từ 300 ký tự. Kết quả **không** được lưu: " +
        "Admin xem, sửa rồi gọi `PUT /api/admin/articles/{id}/quick-points` để duyệt. Có thể chờ tới 25 giây.",
      security: [{ bearerAuth: [] }],
      parameters: [thamSoMaBai],
      responses: {
        "200": {
          description: "3 ý AI viết nháp",
          content: {
            "application/json": {
              schema: taoDuLieu({ type: "object", required: ["points"], properties: { points: BaY } }),
              example: { data: { points: BA_Y_MAU } },
            },
          },
        },
        "400": moTaLoi("Mã bài sai hoặc bài quá ngắn", "VALIDATION_ERROR", "Nội dung bài quá ngắn để tóm tắt (cần từ 300 ký tự)"),
        "401": loi(401),
        "403": loi(403),
        "404": khongThayBai,
        "429": loi(429),
        "500": loi(500),
        "502": moTaLoi("Chưa cài đặt AI, AI quá tải hoặc trả kết quả không dùng được", "UPSTREAM_ERROR", "AI chưa tạo được tóm tắt, vui lòng thử lại"),
      },
    },
  },
  // W18 (B09) — backend/moduleB/bai-da-luu/api.ts → layDanhSachBaiDaLuu, luuBai
  "/api/me/favorites": {
    get: {
      tags: [TAG_MODULE_B],
      operationId: "layDanhSachBaiDaLuu",
      summary: "Danh sách bài đã lưu của tôi",
      description:
        "Cần đăng nhập (student hoặc admin). Lưu mới nhất trước (`saved_at` giảm dần). " +
        "Chỉ trả bài còn công khai (BR10): bài bị ẩn / về nháp / danh mục bị ẩn không hiện nhưng bản lưu vẫn giữ, " +
        "công khai lại thì hiện lại. `total` chỉ đếm bài còn công khai. `page` quá số trang → `data: []`.",
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: "#/components/parameters/page" }, { $ref: "#/components/parameters/limit" }],
      responses: {
        "200": {
          description: "Bài đã lưu còn công khai",
          content: { "application/json": { schema: taoDanhSach(SavedArticle) } },
        },
        "400": moTaLoi("page / limit sai", "VALIDATION_ERROR", "Tham số limit phải là số nguyên từ 1 đến 50"),
        "401": loi(401),
        "403": taiKhoanKhoa,
        "500": loi(500),
      },
    },
    post: {
      tags: [TAG_MODULE_B],
      operationId: "luuBai",
      summary: "Lưu 1 bài",
      description:
        "Cần đăng nhập. `user_id` lấy từ token (BR18). Chỉ lưu được bài đang công khai. " +
        "Mỗi bài chỉ lưu 1 lần (BR09) — lưu lại → 409.",
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["article_id"],
              properties: { article_id: { type: "integer", format: "int64", minimum: 1, example: 1 } },
            },
          },
        },
      },
      responses: {
        "201": {
          description: "Đã lưu",
          content: { "application/json": { schema: taoDuLieu(KetQuaLuuBai) } },
        },
        "400": moTaLoi("Body không phải JSON, thiếu article_id hoặc không phải số nguyên dương", "VALIDATION_ERROR", "Mã bài viết không hợp lệ"),
        "401": loi(401),
        "403": taiKhoanKhoa,
        "404": moTaLoi("Bài không công khai hoặc không tồn tại", "NOT_FOUND", "Không tìm thấy bài viết"),
        "409": moTaLoi("Đã lưu bài này rồi (BR09, TC04)", "DUPLICATE", "Bài viết đã có trong danh sách đã lưu"),
        "500": loi(500),
      },
    },
  },

  // W18 (B09) — backend/moduleB/bai-da-luu/api.ts → layTrangThaiLuu, boLuuBai
  "/api/me/favorites/{articleId}": {
    get: {
      tags: [TAG_MODULE_B],
      operationId: "layTrangThaiLuu",
      summary: "Bài này tôi đã lưu chưa",
      description: "Cần đăng nhập. Dùng để App tô biểu tượng lưu ở màn chi tiết. Không kiểm tra bài có công khai.",
      security: [{ bearerAuth: [] }],
      parameters: [thamSoMaBaiLuu],
      responses: {
        "200": {
          description: "Trạng thái lưu",
          content: {
            "application/json": {
              schema: taoDuLieu({ type: "object", required: ["saved"], properties: { saved: { type: "boolean" } } }),
              example: { data: { saved: true } },
            },
          },
        },
        "400": moTaLoi("articleId không phải số nguyên dương", "VALIDATION_ERROR", "Mã bài viết không hợp lệ"),
        "401": loi(401),
        "403": taiKhoanKhoa,
        "500": loi(500),
      },
    },
    delete: {
      tags: [TAG_MODULE_B],
      operationId: "boLuuBai",
      summary: "Bỏ lưu 1 bài",
      description: "Cần đăng nhập. Chỉ xóa bản lưu của chính mình (BR18). Bỏ lưu được cả khi bài đang bị ẩn.",
      security: [{ bearerAuth: [] }],
      parameters: [thamSoMaBaiLuu],
      responses: {
        "204": { description: "Đã bỏ lưu (không có body)" },
        "400": moTaLoi("articleId không phải số nguyên dương", "VALIDATION_ERROR", "Mã bài viết không hợp lệ"),
        "401": loi(401),
        "403": taiKhoanKhoa,
        "404": moTaLoi("Chưa lưu bài này", "NOT_FOUND", "Bài viết chưa có trong danh sách đã lưu"),
        "500": loi(500),
      },
    },
  },
  // GĐ2-TI (BR20) — backend/moduleB/ty-gia/api.ts → layTyGia
  "/api/utilities/exchange-rates": {
    get: {
      tags: [TAG_MODULE_B],
      operationId: "layTyGia",
      summary: "Tỷ giá tham khảo 8 ngoại tệ",
      description: [
        "Không cần đăng nhập. **Tỷ giá tham khảo** (giá giữa thị trường), không phải giá mua/bán của ngân hàng (BR20).",
        "Máy chủ lấy từ ExchangeRate-API tối đa 1 lần/giờ (hoặc khi database thiếu ngoại tệ), ghi vào bảng `exchange_rates`, rồi đọc lại từ database.",
        "`vnd` = số đồng cho 1 đơn vị ngoại tệ (2 chữ số thập phân). `change_percent` = % thay đổi so với lần giá trước (2 chữ số); chưa có lần trước → null.",
        "Nguồn chỉ cập nhật 1 lần/ngày nên `updated_at` có thể là hôm qua và `change_percent` thường giữ nguyên cả ngày.",
        "Nguồn lỗi mà database còn tỷ giá → 200 với tỷ giá cũ; database trống → 502.",
      ].join("\n\n"),
      security: [],
      responses: {
        "200": {
          description: "8 ngoại tệ theo thứ tự cố định",
          content: {
            "application/json": {
              schema: taoDuLieu({
                type: "object",
                required: ["updated_at", "source_name", "source_url", "rates"],
                properties: {
                  updated_at: { type: "string", format: "date-time", description: "Lúc nguồn cập nhật gần nhất." },
                  source_name: { type: "string" },
                  source_url: { type: "string", format: "uri" },
                  rates: {
                    type: "array",
                    items: {
                      type: "object",
                      required: ["code", "name", "flag", "vnd", "change_percent"],
                      properties: {
                        code: { type: "string", example: "USD" },
                        name: { type: "string", example: "Đô la Mỹ" },
                        flag: { type: "string", description: "Emoji cờ.", example: "🇺🇸" },
                        vnd: { type: "number", description: "Số đồng cho 1 đơn vị ngoại tệ." },
                        change_percent: { type: "number", nullable: true },
                      },
                    },
                  },
                },
              }),
              example: {
                data: {
                  updated_at: "2026-12-18T00:02:31+00:00",
                  source_name: "ExchangeRate-API",
                  source_url: "https://www.exchangerate-api.com",
                  rates: [
                    { code: "USD", name: "Đô la Mỹ", flag: "🇺🇸", vnd: 26150.5, change_percent: 0.12 },
                    { code: "EUR", name: "Euro", flag: "🇪🇺", vnd: 30512.37, change_percent: -0.05 },
                    { code: "JPY", name: "Yên Nhật", flag: "🇯🇵", vnd: 171.42, change_percent: null },
                  ],
                },
              },
            },
          },
        },
        "500": loi(500),
        "502": loi(502),
      },
    },
  },
  // GĐ2-LK (R21, BR27) — backend/moduleB/thich-bai/api.ts → layLuotThich
  "/api/articles/{id}/likes": {
    get: {
      tags: [TAG_MODULE_B],
      operationId: "layLuotThich",
      summary: "Số lượt thích của 1 bài",
      description:
        "Token **không bắt buộc**: ai cũng xem được số lượt thích (BR27). `liked` chỉ đúng khi gửi token hợp lệ; " +
        "không có token, token sai hoặc hết hạn → coi như khách, `liked` = false, không trả 401.",
      security: [{}, { bearerAuth: [] }],
      parameters: [thamSoMaBai],
      responses: {
        "200": {
          description: "Số lượt thích",
          content: {
            "application/json": {
              schema: taoDuLieu(LuotThich),
              example: { data: { like_count: 12, liked: true } },
            },
          },
        },
        "400": moTaLoi("Mã bài viết không phải số nguyên dương", "VALIDATION_ERROR", "Mã bài viết không hợp lệ"),
        "404": moTaLoi("Bài không công khai hoặc không tồn tại", "NOT_FOUND", "Không tìm thấy bài viết"),
        "500": loi(500),
      },
    },
  },
  // GĐ2-LK (R21, BR26) — backend/moduleB/thich-bai/api.ts → thichBai
  "/api/me/likes": {
    post: {
      tags: [TAG_MODULE_B],
      operationId: "thichBai",
      summary: "Thích 1 bài",
      description:
        "Cần đăng nhập. Người dùng lấy từ token (BR34). Chỉ thích được bài đang công khai, mỗi bài 1 lần (BR26); thích lại → 409.",
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["article_id"],
              properties: { article_id: { type: "integer", format: "int64", minimum: 1, example: 1 } },
            },
          },
        },
      },
      responses: {
        "201": {
          description: "Đã thích",
          content: {
            "application/json": {
              schema: taoDuLieu(LuotThich),
              example: { data: { like_count: 13, liked: true } },
            },
          },
        },
        "400": moTaLoi("Body không phải JSON, thiếu article_id hoặc không phải số nguyên dương", "VALIDATION_ERROR", "Mã bài viết không hợp lệ"),
        "401": loi(401),
        "403": taiKhoanKhoa,
        "404": moTaLoi("Bài không công khai hoặc không tồn tại", "NOT_FOUND", "Không tìm thấy bài viết"),
        "409": moTaLoi("Đã thích bài này rồi (BR26)", "DUPLICATE", "Bạn đã thích bài này"),
        "500": loi(500),
      },
    },
  },
  // GĐ2-LK (R21, BR26) — backend/moduleB/thich-bai/api.ts → boThichBai
  "/api/me/likes/{articleId}": {
    delete: {
      tags: [TAG_MODULE_B],
      operationId: "boThichBai",
      summary: "Bỏ thích 1 bài",
      description: "Cần đăng nhập. Bỏ thích được cả khi bài đang bị ẩn (BR26). Trả số lượt thích mới nhất.",
      security: [{ bearerAuth: [] }],
      parameters: [thamSoMaBaiLuu],
      responses: {
        "200": {
          description: "Đã bỏ thích",
          content: {
            "application/json": {
              schema: taoDuLieu(LuotThich),
              example: { data: { like_count: 12, liked: false } },
            },
          },
        },
        "400": moTaLoi("Mã bài viết không phải số nguyên dương", "VALIDATION_ERROR", "Mã bài viết không hợp lệ"),
        "401": loi(401),
        "403": taiKhoanKhoa,
        "404": moTaLoi("Chưa thích bài này", "NOT_FOUND", "Bạn chưa thích bài này"),
        "500": loi(500),
      },
    },
  },
  // Hỏi AI — backend/moduleB/hoi-ai/api.ts → hoiAIVeBai
  "/api/me/ai-questions": {
    post: {
      tags: [TAG_MODULE_B],
      operationId: "hoiAIVeBai",
      summary: "Hỏi AI về bài đang đọc",
      description:
        "Cần đăng nhập. AI trả lời ngay theo bài công khai đang đọc, chữ thuần (không markdown). " +
        "Máy chủ **không** lưu hội thoại: App gửi kèm các tin gần nhất trong `history`, máy chủ dùng 6 tin cuối, " +
        "mỗi tin cắt còn 1.500 ký tự. Mỗi người có số câu giới hạn mỗi ngày (mặc định 10), cả App cũng có giới hạn chung; " +
        "yêu cầu sai hoặc AI lỗi thì không tính lượt. Có thể chờ tới 25 giây.",
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["article_id", "question"],
              properties: {
                article_id: { type: "integer", format: "int64", minimum: 1, example: 1 },
                question: { type: "string", minLength: 1, maxLength: 300 },
                history: {
                  type: "array",
                  description: "Các tin trước đó, cũ trước mới sau. Không bắt buộc.",
                  items: {
                    type: "object",
                    required: ["role", "text"],
                    properties: { role: { type: "string", enum: ["user", "ai"] }, text: { type: "string", minLength: 1 } },
                  },
                },
              },
            },
            example: {
              article_id: 1,
              question: "Bạn cho mình một ví dụ được không?",
              history: [
                { role: "user", text: "Mô hình ngôn ngữ lớn là gì?" },
                { role: "ai", text: "Đó là chương trình học cách viết tiếp câu chữ từ rất nhiều văn bản." },
              ],
            },
          },
        },
      },
      responses: {
        "200": {
          description: "Câu trả lời của AI",
          content: {
            "application/json": {
              schema: taoDuLieu({
                type: "object",
                required: ["answer", "remaining"],
                properties: {
                  answer: { type: "string", description: "Chữ thuần, có thể có xuống dòng." },
                  remaining: { type: "integer", minimum: 0, description: "Số câu người này còn được hỏi hôm nay." },
                },
              }),
              example: { data: { answer: "Ví dụ minh họa: khi bạn gõ tin nhắn, bàn phím gợi ý từ tiếp theo.", remaining: 8 } },
            },
          },
        },
        "400": moTaLoi("Mã bài, câu hỏi hoặc lịch sử không hợp lệ", "VALIDATION_ERROR", "Câu hỏi cần từ 1 đến 300 ký tự"),
        "401": loi(401),
        "403": taiKhoanKhoa,
        "404": moTaLoi("Bài không công khai hoặc không tồn tại", "NOT_FOUND", "Không tìm thấy bài viết"),
        "429": moTaLoi("Người dùng, cả App hoặc nhà cung cấp AI hết lượt", "LIMIT_REACHED", "Bạn đã hết lượt hỏi AI hôm nay"),
        "500": loi(500),
        "502": moTaLoi("Chưa cài đặt AI, AI quá tải hoặc lỗi", "UPSTREAM_ERROR", "AI đang bận, bạn thử lại sau ít phút"),
      },
    },
  },
};
