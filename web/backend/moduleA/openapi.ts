import "server-only";
import { loi, moTaLoi, schema, taoDanhSach, taoDuLieu, type MoTaDuongDan } from "@/backend/shared/openapi/chung";

// Mô tả OpenAPI (Swagger) cho API của Module A — Dũng (tin tức công khai, danh mục, bảng bài, thống kê, lịch Việt, thời tiết, giá xăng, lịch sử đọc, thống kê tương tác, video ngắn, tim và bình luận video).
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

/** Schema AdminStats (W11) — số liệu trang Thống kê. */
const AdminStats = {
  type: "object",
  required: [
    "total_articles", "published_articles", "draft_articles", "hidden_articles",
    "total_categories", "open_feedback", "articles_by_category",
  ],
  properties: {
    total_articles: { type: "integer", description: "Tổng số bài (mọi trạng thái)." },
    published_articles: { type: "integer", description: "Bài đang công khai." },
    draft_articles: { type: "integer", description: "Bài nháp." },
    hidden_articles: { type: "integer", description: "Bài đã ẩn." },
    total_categories: { type: "integer", description: "Tổng số danh mục (cả danh mục ẩn)." },
    open_feedback: { type: "integer", description: "Phản hồi chưa xử lý xong (Mới + Đang xử lý)." },
    articles_by_category: {
      type: "array",
      description: "Mọi danh mục (cả ẩn, cả 0 bài), sắp sort_order rồi name; count đếm mọi trạng thái bài.",
      items: {
        type: "object",
        required: ["category_id", "category_name", "count"],
        properties: {
          category_id: { type: "integer", format: "int64" },
          category_name: { type: "string" },
          count: { type: "integer" },
        },
      },
    },
  },
};

/** Schema thống kê tương tác (GĐ2-BL, R25). */
const ThongKeTuongTac = {
  type: "object",
  required: ["top_read_7d", "top_liked", "pending_comments"],
  properties: {
    top_read_7d: {
      type: "array",
      maxItems: 5,
      description: "Bài có nhiều người đọc khác nhau nhất trong 7 ngày (gồm hôm nay, giờ Việt Nam).",
      items: {
        type: "object",
        required: ["article_id", "title", "reader_count"],
        properties: {
          article_id: { type: "integer", format: "int64" },
          title: { type: "string" },
          reader_count: { type: "integer", minimum: 1 },
        },
      },
    },
    top_liked: {
      type: "array",
      maxItems: 5,
      description: "Bài được thích nhiều nhất, mọi thời gian.",
      items: {
        type: "object",
        required: ["article_id", "title", "like_count"],
        properties: {
          article_id: { type: "integer", format: "int64" },
          title: { type: "string" },
          like_count: { type: "integer", minimum: 1 },
        },
      },
    },
    pending_comments: { type: "integer", minimum: 0, description: "Số bình luận chờ duyệt (chuông Thông báo)." },
  },
};

/** Schema 1 ngày Lịch Việt (GĐ2-TI). */
const LichNgay = {
  type: "object",
  required: ["date", "weekday", "lunar", "events"],
  properties: {
    date: { type: "string", format: "date", description: "Ngày dương lịch YYYY-MM-DD." },
    weekday: { type: "string", description: "Thứ Hai … Thứ Bảy, Chủ nhật." },
    lunar: {
      type: "object",
      required: ["day", "month", "year", "is_leap_month", "year_name"],
      properties: {
        day: { type: "integer", minimum: 1, maximum: 30 },
        month: { type: "integer", minimum: 1, maximum: 12 },
        year: { type: "integer" },
        is_leap_month: { type: "boolean", description: "true khi đang ở tháng nhuận." },
        year_name: { type: "string", description: "Năm can chi, vd. Bính Ngọ." },
      },
    },
    events: { type: "array", items: { type: "string" }, description: "Sự kiện cố định (BR35); không có → []." },
  },
};

/** Schema Lịch Việt cả tháng (GĐ2-TI). */
const LichThang = {
  type: "object",
  required: ["year", "month", "days"],
  properties: {
    year: { type: "integer" },
    month: { type: "integer" },
    days: {
      type: "array",
      items: {
        type: "object",
        required: ["date", "day", "weekday", "lunar_day", "lunar_month", "is_leap_month", "is_today", "events"],
        properties: {
          date: { type: "string", format: "date" },
          day: { type: "integer" },
          weekday: { type: "integer", minimum: 1, maximum: 7, description: "1 = Thứ Hai … 7 = Chủ nhật." },
          lunar_day: { type: "integer" },
          lunar_month: { type: "integer" },
          is_leap_month: { type: "boolean" },
          is_today: { type: "boolean", description: "So với hôm nay giờ Việt Nam." },
          events: { type: "array", items: { type: "string" } },
        },
      },
    },
  },
};

/** Schema sự kiện sắp tới của Lịch Việt (GD2-SUKIEN). */
const LichSapToi = {
  type: "object",
  required: ["from", "to", "items"],
  properties: {
    from: { type: "string", format: "date", description: "Hôm nay theo giờ Việt Nam." },
    to: { type: "string", format: "date", description: "Hôm nay + days − 1." },
    items: {
      type: "array",
      items: {
        type: "object",
        required: ["date", "weekday", "days_left", "title", "type", "is_day_off", "lunar"],
        properties: {
          date: { type: "string", format: "date" },
          weekday: { type: "string", example: "Thứ Ba" },
          days_left: { type: "integer", minimum: 0, description: "Số ngày nữa; 0 = hôm nay." },
          title: { type: "string" },
          type: {
            type: "string",
            enum: ["holiday", "lunar_day"],
            description: "holiday = ngày lễ / sự kiện; lunar_day = mùng 1 hoặc rằm âm lịch.",
          },
          is_day_off: {
            type: "boolean",
            description:
              "Ngày nghỉ lễ chính thức (Bộ luật Lao động): 1/1, 30/4, 1/5, 2/9, Giỗ Tổ 10/3 âm, Giao thừa và mùng 1–3 Tết. " +
              "Không gồm ngày nghỉ bù. Mùng 1 / rằm luôn false.",
          },
          lunar: {
            type: "object",
            required: ["day", "month", "is_leap_month"],
            properties: {
              day: { type: "integer" },
              month: { type: "integer" },
              is_leap_month: { type: "boolean" },
            },
          },
        },
      },
    },
  },
};

/** Schema Giá xăng (GĐ2-XANG). */
const GiaXang = {
  type: "object",
  required: ["source", "price_date", "updated_at", "items"],
  properties: {
    source: { type: "string", description: "Nơi công bố giá chính." },
    price_date: { type: "string", format: "date", nullable: true, description: "Ngày áp dụng giá." },
    updated_at: { type: "string", format: "date-time", description: "Lúc nguồn thu thập giá." },
    items: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        required: ["name", "unit", "region1", "region2"],
        properties: {
          name: { type: "string" },
          unit: { type: "string" },
          region1: { type: "number", description: "Giá vùng 1." },
          region2: { type: "number", nullable: true, description: "Giá vùng 2; null khi nguồn không có." },
        },
      },
    },
  },
};

/** Schema Thời tiết (GĐ2-TI). */
const ThoiTiet = {
  type: "object",
  required: ["city_code", "city_name", "updated_at", "current", "daily"],
  properties: {
    city_code: { type: "string" },
    city_name: { type: "string" },
    updated_at: { type: "string", format: "date-time", description: "Lúc lấy từ Open-Meteo." },
    current: {
      type: "object",
      required: ["temperature", "humidity", "wind_speed", "weather_code", "description"],
      properties: {
        temperature: { type: "number", description: "°C" },
        humidity: { type: "integer", description: "%" },
        wind_speed: { type: "number", description: "km/h" },
        weather_code: { type: "integer", description: "Mã WMO (bổ sung để App chọn biểu tượng)." },
        description: { type: "string" },
      },
    },
    daily: {
      type: "array",
      minItems: 7,
      maxItems: 7,
      items: {
        type: "object",
        required: ["date", "temp_max", "temp_min", "rain_chance", "weather_code", "description"],
        properties: {
          date: { type: "string", format: "date" },
          temp_max: { type: "number" },
          temp_min: { type: "number" },
          rain_chance: { type: "integer", nullable: true, description: "% khả năng mưa; null nếu nguồn không có." },
          weather_code: { type: "integer" },
          description: { type: "string" },
        },
      },
    },
  },
};

const khongThayDanhMuc = moTaLoi("Không có danh mục này", "NOT_FOUND", "Không tìm thấy danh mục");

/** GĐ2-LS: bài đã đọc = ArticleCard + last_read_at. */
const BaiDaDoc = {
  title: "ReadArticle",
  allOf: [
    schema("ArticleCard"),
    {
      type: "object",
      required: ["last_read_at"],
      properties: { last_read_at: { type: "string", format: "date-time", description: "Lần đọc gần nhất." } },
    },
  ],
};

/** GĐ2-LS: kết quả POST /api/me/history. */
const LuotDoc = {
  type: "object",
  required: ["article_id", "read_on", "read_at"],
  properties: {
    article_id: { type: "integer", format: "int64" },
    read_on: { type: "string", format: "date", description: "Ngày đọc theo giờ Việt Nam, máy chủ tự tính." },
    read_at: { type: "string", format: "date-time", description: "Thời điểm đọc." },
  },
};

/** GĐ2-LS: chuỗi ngày đọc (BR23). */
const ChuoiNgayDoc = {
  type: "object",
  required: ["current_streak", "longest_streak", "read_today", "total_days"],
  properties: {
    current_streak: { type: "integer", minimum: 0, description: "Số ngày đọc liên tiếp tới hôm nay (hoặc tới hôm qua nếu hôm nay chưa đọc)." },
    longest_streak: { type: "integer", minimum: 0, description: "Kỷ lục: chuỗi dài nhất từng có." },
    read_today: { type: "boolean", description: "Hôm nay (giờ Việt Nam) đã đọc chưa." },
    total_days: { type: "integer", minimum: 0, description: "Tổng số ngày khác nhau có đọc." },
  },
};

const taiKhoanKhoa = moTaLoi("Tài khoản bị khóa", "ACCOUNT_LOCKED", "Tài khoản đã bị khóa");

/** Schema ShortVideo (VIDEO-BE1) — video ngắn công khai. */
const ShortVideo = {
  type: "object",
  required: ["id", "youtube_id", "title", "channel_name", "created_at", "like_count", "comment_count"],
  properties: {
    id: { type: "integer", format: "int64" },
    youtube_id: { type: "string", pattern: "^[A-Za-z0-9_-]{11}$", description: "Mã video YouTube (11 ký tự). App phát bằng trình phát nhúng của YouTube." },
    title: { type: "string", maxLength: 200 },
    channel_name: { type: "string", maxLength: 100, description: "Tên kênh YouTube (lấy từ oEmbed), hiện để ghi nguồn." },
    created_at: { type: "string", format: "date-time" },
    like_count: { type: "integer", minimum: 0, description: "Số tim." },
    comment_count: { type: "integer", minimum: 0, description: "Số bình luận đang hiện." },
  },
};

/** Schema ShortVideo ở GET /api/videos — thêm liked theo người gọi (VIDEO-BE2). */
const ShortVideoCongKhai = {
  allOf: [
    ShortVideo,
    {
      type: "object",
      required: ["liked"],
      properties: {
        liked: { type: "boolean", description: "Người gọi đã tim video này chưa. Không có token / token sai → false." },
      },
    },
  ],
};

/** Schema AdminShortVideo — video + is_visible, updated_at (không có liked). */
const AdminShortVideo = {
  allOf: [
    ShortVideo,
    {
      type: "object",
      required: ["is_visible", "updated_at"],
      properties: {
        is_visible: { type: "boolean", description: "false = ẩn khỏi App." },
        updated_at: { type: "string", format: "date-time" },
      },
    },
  ],
};

const viDuVideo = {
  id: 1,
  youtube_id: "aBcDeFgHiJk",
  title: "Mẹo Git trong 60 giây",
  channel_name: "Kênh Lập Trình",
  created_at: "2026-12-22T08:00:00.000Z",
  like_count: 0,
  comment_count: 0,
};

/** Tham số đường dẫn {id} của video. */
const thamSoMaVideo = {
  name: "id",
  in: "path",
  required: true,
  description: "Mã video trong database (số nguyên dương), không phải mã YouTube.",
  schema: { type: "integer", format: "int64", minimum: 1 },
  example: 1,
};

const khongThayVideo = moTaLoi("Không có video này", "NOT_FOUND", "Không tìm thấy video");
const khongThayVideoHien = moTaLoi("Video không tồn tại hoặc đang ẩn", "NOT_FOUND", "Không tìm thấy video");

/** Tim video (VIDEO-BE2). */
const TimVideo = {
  type: "object",
  required: ["like_count", "liked"],
  properties: {
    like_count: { type: "integer", minimum: 0, description: "Số tim sau khi đổi." },
    liked: { type: "boolean" },
  },
};

/** Bình luận video công khai — không có email, không có mã người viết. */
const BinhLuanVideo = {
  type: "object",
  required: ["id", "content", "author_name", "created_at"],
  properties: {
    id: { type: "integer", format: "int64" },
    content: { type: "string", maxLength: 500 },
    author_name: { type: "string", description: "Họ tên người viết; trống → \"Người dùng\"." },
    created_at: { type: "string", format: "date-time" },
  },
};

const BinhLuanVideoVuaGui = {
  type: "object",
  required: ["id", "video_id", "content", "status", "created_at"],
  properties: {
    id: { type: "integer", format: "int64" },
    video_id: { type: "integer", format: "int64" },
    content: { type: "string", maxLength: 500 },
    status: { type: "string", enum: ["approved", "hidden"], description: "Database quyết định: có từ cấm → hidden." },
    created_at: { type: "string", format: "date-time" },
  },
};

const BinhLuanVideoAdmin = {
  type: "object",
  required: ["id", "video_id", "content", "status", "created_at", "user_email", "user_full_name", "auto_hidden", "blocked_word"],
  properties: {
    id: { type: "integer", format: "int64" },
    video_id: { type: "integer", format: "int64" },
    content: { type: "string", maxLength: 500 },
    status: { type: "string", enum: ["approved", "hidden"] },
    created_at: { type: "string", format: "date-time" },
    user_email: { type: "string" },
    user_full_name: { type: "string" },
    auto_hidden: { type: "boolean", description: "true = hệ thống tự ẩn vì có từ cấm, Admin chưa xem lại. Admin đổi trạng thái → false." },
    blocked_word: { type: "string", nullable: true, description: "Từ cấm đã khớp lúc gửi (giữ cả khi Admin đã bỏ ẩn)." },
  },
};

/** Tham số đường dẫn {id} của bình luận video. */
const thamSoMaBinhLuanVideo = {
  name: "id",
  in: "path",
  required: true,
  description: "Mã bình luận video (số nguyên dương).",
  schema: { type: "integer", format: "int64", minimum: 1 },
  example: 1,
};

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
                    categories: [{ id: 1, code: "ai", name: "Trí tuệ nhân tạo" }, { id: 2, code: "security", name: "Bảo mật" }],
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
          description: "Lọc theo mã danh mục (id), khớp cả danh mục chính lẫn phụ. Không gửi = mọi danh mục.",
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
  // W11 (A09) — backend/moduleA/thong-ke/api.ts → layThongKe
  "/api/admin/stats": {
    get: {
      tags: [TAG_MODULE_A],
      operationId: "layThongKe",
      summary: "Số liệu thống kê cho trang đầu Website Admin",
      description:
        "Chỉ Admin. 6 số tổng đọc từ view admin_stats; open_feedback = phản hồi chưa xử lý xong (new + in_progress). " +
        "articles_by_category gồm mọi danh mục (cả danh mục ẩn và 0 bài), cùng thứ tự trang Danh mục; " +
        "1 bài được đếm ở mọi danh mục của nó (chính và phụ) nên tổng count có thể lớn hơn total_articles. Mọi số đếm là số (integer). Không có tham số.",
      security: [{ bearerAuth: [] }],
      responses: {
        "200": {
          description: "Số liệu thống kê",
          content: {
            "application/json": {
              schema: taoDuLieu(AdminStats),
              example: {
                data: {
                  total_articles: 9,
                  published_articles: 7,
                  draft_articles: 1,
                  hidden_articles: 1,
                  total_categories: 7,
                  open_feedback: 1,
                  articles_by_category: [
                    { category_id: 1, category_name: "Trí tuệ nhân tạo", count: 2 },
                    { category_id: 7, category_name: "Blockchain", count: 1 },
                  ],
                },
              },
            },
          },
        },
        "401": loi(401),
        "403": loi(403),
        "500": loi(500),
      },
    },
  },
  // GĐ2-BL (R25) — backend/moduleA/thong-ke-tuong-tac/api.ts → layThongKeTuongTac
  "/api/admin/stats/interactions": {
    get: {
      tags: [TAG_MODULE_A],
      operationId: "layThongKeTuongTac",
      summary: "Thống kê tương tác: đọc nhiều, thích nhiều, bình luận chờ duyệt",
      description:
        "Chỉ Admin. 2 danh sách tối đa 5 bài, số giảm dần, bằng nhau thì `article_id` nhỏ trước; gồm cả bài đã ẩn. " +
        "`reader_count` đếm người, 1 người đọc nhiều ngày chỉ tính 1. Không có tham số.",
      security: [{ bearerAuth: [] }],
      responses: {
        "200": {
          description: "Số liệu tương tác",
          content: {
            "application/json": {
              schema: taoDuLieu(ThongKeTuongTac),
              example: {
                data: {
                  top_read_7d: [
                    { article_id: 1, title: "Mô hình ngôn ngữ lớn là gì? Giải thích cho sinh viên năm nhất", reader_count: 8 },
                  ],
                  top_liked: [
                    { article_id: 1, title: "Mô hình ngôn ngữ lớn là gì? Giải thích cho sinh viên năm nhất", like_count: 12 },
                  ],
                  pending_comments: 3,
                },
              },
            },
          },
        },
        "401": loi(401),
        "403": loi(403),
        "500": loi(500),
      },
    },
  },
  // GĐ2-TI (BR35) — backend/moduleA/lich-viet/api.ts → layLichNgay
  "/api/utilities/calendar": {
    get: {
      tags: [TAG_MODULE_A],
      operationId: "layLichNgay",
      summary: "Lịch Việt 1 ngày: thứ, âm lịch, năm can chi, sự kiện",
      description: [
        "Không cần đăng nhập. Âm lịch tính ở máy chủ theo thuật toán Hồ Ngọc Đức, múi giờ +7 (BR35).",
        "Chỉ hỗ trợ năm 1900–2100. `events`: sự kiện dương lịch trước, âm lịch sau (âm lịch chỉ tính ở tháng không nhuận); không có → `[]`.",
      ].join("\n\n"),
      security: [],
      parameters: [
        {
          name: "date",
          in: "query",
          required: false,
          description: "Ngày dương lịch dạng YYYY-MM-DD. Bỏ trống = hôm nay theo giờ Việt Nam.",
          schema: { type: "string", format: "date" },
          example: "2027-02-06",
        },
      ],
      responses: {
        "200": {
          description: "Thông tin ngày",
          content: {
            "application/json": {
              schema: taoDuLieu(LichNgay),
              example: {
                data: {
                  date: "2027-02-06",
                  weekday: "Thứ Bảy",
                  lunar: { day: 1, month: 1, year: 2027, is_leap_month: false, year_name: "Đinh Mùi" },
                  events: ["Tết Nguyên đán"],
                },
              },
            },
          },
        },
        "400": {
          description: "Ngày sai dạng, không có thật (vd. 2026-02-30) hoặc ngoài 1900–2100",
          content: {
            "application/json": {
              schema: schema("Loi"),
              examples: {
                saiDang: {
                  summary: "Sai dạng / không có thật",
                  value: { error: { code: "VALIDATION_ERROR", message: "Ngày không hợp lệ, dùng dạng YYYY-MM-DD" } },
                },
                ngoaiNam: {
                  summary: "Ngoài 1900–2100",
                  value: { error: { code: "VALIDATION_ERROR", message: "Chỉ hỗ trợ năm 1900–2100" } },
                },
              },
            },
          },
        },
        "500": loi(500),
      },
    },
  },
  // GĐ2-TI (BR35) — backend/moduleA/lich-viet/api.ts → layLichThang
  "/api/utilities/calendar/month": {
    get: {
      tags: [TAG_MODULE_A],
      operationId: "layLichThang",
      summary: "Lịch Việt cả tháng (cho lưới 7 cột)",
      description:
        "Không cần đăng nhập. Đủ mọi ngày của tháng, theo thứ tự. `weekday` là số 1–7 (1 = Thứ Hai … 7 = Chủ nhật); " +
        "`is_today` so với hôm nay giờ Việt Nam. Bỏ trống year/month = tháng hiện tại giờ Việt Nam.",
      security: [],
      parameters: [
        {
          name: "year",
          in: "query",
          required: false,
          description: "Năm dương lịch 1900–2100.",
          schema: { type: "integer", minimum: 1900, maximum: 2100 },
          example: 2026,
        },
        {
          name: "month",
          in: "query",
          required: false,
          description: "Tháng 1–12.",
          schema: { type: "integer", minimum: 1, maximum: 12 },
          example: 12,
        },
      ],
      responses: {
        "200": {
          description: "Các ngày trong tháng",
          content: {
            "application/json": {
              schema: taoDuLieu(LichThang),
              example: {
                data: {
                  year: 2026,
                  month: 12,
                  days: [
                    {
                      date: "2026-12-01", day: 1, weekday: 2, lunar_day: 23, lunar_month: 10,
                      is_leap_month: false, is_today: false, events: [],
                    },
                    {
                      date: "2026-12-24", day: 24, weekday: 4, lunar_day: 16, lunar_month: 11,
                      is_leap_month: false, is_today: false, events: ["Đêm Giáng sinh"],
                    },
                  ],
                },
              },
            },
          },
        },
        "400": {
          description: "Tháng/năm không phải số nguyên, tháng ngoài 1–12 hoặc năm ngoài 1900–2100",
          content: {
            "application/json": {
              schema: schema("Loi"),
              examples: {
                saiThangNam: {
                  summary: "Không phải số nguyên / tháng ngoài 1–12",
                  value: { error: { code: "VALIDATION_ERROR", message: "Tháng hoặc năm không hợp lệ" } },
                },
                ngoaiNam: {
                  summary: "Ngoài 1900–2100",
                  value: { error: { code: "VALIDATION_ERROR", message: "Chỉ hỗ trợ năm 1900–2100" } },
                },
              },
            },
          },
        },
        "500": loi(500),
      },
    },
  },
  // GD2-SUKIEN — backend/moduleA/lich-viet/api.ts → layLichSapToi
  "/api/utilities/calendar/upcoming": {
    get: {
      tags: [TAG_MODULE_A],
      operationId: "layLichSapToi",
      summary: "Các ngày đặc biệt sắp tới (ngày lễ, mùng 1, rằm)",
      description: [
        "Không cần đăng nhập. Duyệt từ HÔM NAY (giờ Việt Nam) tới hôm nay + days − 1, ngày tăng dần; mỗi ngày có thể nhiều mục, cắt theo `limit`.",
        "Mỗi ngày: sự kiện dương lịch, rồi sự kiện âm lịch (`holiday`, gồm cả Giao thừa — ngày cuối năm âm). " +
          "Nếu `include_lunar_days`: thêm mùng 1 / rằm âm lịch (`lunar_day`), trừ ngày đã có sự kiện âm " +
          "(vd. mùng 1 tháng Giêng = Tết Nguyên đán). Tháng nhuận ghi \"tháng 4 nhuận\".",
        "Tính ở máy chủ, không gọi dịch vụ ngoài.",
      ].join("\n\n"),
      security: [],
      parameters: [
        {
          name: "days",
          in: "query",
          required: false,
          description: "Số ngày tính tới, kể cả hôm nay (1–366). Mặc định 60.",
          schema: { type: "integer", minimum: 1, maximum: 366, default: 60 },
        },
        {
          name: "limit",
          in: "query",
          required: false,
          description: "Số mục tối đa (1–50). Mặc định 10.",
          schema: { type: "integer", minimum: 1, maximum: 50, default: 10 },
        },
        {
          name: "include_lunar_days",
          in: "query",
          required: false,
          description: "Có thêm mùng 1 / rằm âm lịch không. Mặc định true.",
          schema: { type: "boolean", default: true },
        },
      ],
      responses: {
        "200": {
          description: "Các ngày đặc biệt sắp tới",
          content: {
            "application/json": {
              schema: taoDuLieu(LichSapToi),
              example: {
                data: {
                  from: "2026-12-21",
                  to: "2027-02-18",
                  items: [
                    {
                      date: "2026-12-22", weekday: "Thứ Ba", days_left: 1,
                      title: "Ngày thành lập Quân đội Nhân dân Việt Nam", type: "holiday", is_day_off: false,
                      lunar: { day: 14, month: 11, is_leap_month: false },
                    },
                    {
                      date: "2027-01-01", weekday: "Thứ Sáu", days_left: 11,
                      title: "Tết Dương lịch", type: "holiday", is_day_off: true,
                      lunar: { day: 24, month: 11, is_leap_month: false },
                    },
                  ],
                },
              },
            },
          },
        },
        "400": {
          description: "Tham số sai: days ngoài 1–366, limit ngoài 1–50, include_lunar_days không phải true/false",
          content: {
            "application/json": {
              schema: schema("Loi"),
              examples: {
                soNgay: {
                  summary: "days sai",
                  value: { error: { code: "VALIDATION_ERROR", message: "Số ngày (days) phải là số nguyên từ 1 đến 366" } },
                },
                soMuc: {
                  summary: "limit sai",
                  value: { error: { code: "VALIDATION_ERROR", message: "Số mục (limit) phải là số nguyên từ 1 đến 50" } },
                },
                ngayAm: {
                  summary: "include_lunar_days sai",
                  value: { error: { code: "VALIDATION_ERROR", message: "include_lunar_days chỉ nhận true hoặc false" } },
                },
              },
            },
          },
        },
        "500": loi(500),
      },
    },
  },
  // GĐ2-TI (BR19) — backend/moduleA/thoi-tiet/api.ts → layDanhSachThanhPho
  "/api/utilities/weather/cities": {
    get: {
      tags: [TAG_MODULE_A],
      operationId: "layDanhSachThanhPho",
      summary: "Danh sách thành phố xem thời tiết",
      description: "Không cần đăng nhập. 6 thành phố cố định ở máy chủ (BR19), phần tử đầu (Hà Nội) là mặc định.",
      security: [],
      responses: {
        "200": {
          description: "6 thành phố, đúng thứ tự hiển thị",
          content: {
            "application/json": {
              schema: taoDuLieu({
                type: "array",
                items: {
                  type: "object",
                  required: ["code", "name"],
                  properties: { code: { type: "string" }, name: { type: "string" } },
                },
              }),
              example: {
                data: [
                  { code: "ha-noi", name: "Hà Nội" },
                  { code: "hai-phong", name: "Hải Phòng" },
                  { code: "hue", name: "Huế" },
                  { code: "da-nang", name: "Đà Nẵng" },
                  { code: "ho-chi-minh", name: "TP. Hồ Chí Minh" },
                  { code: "can-tho", name: "Cần Thơ" },
                ],
              },
            },
          },
        },
        "500": loi(500),
      },
    },
  },
  // GĐ2-TI (BR19) — backend/moduleA/thoi-tiet/api.ts → layThoiTiet
  "/api/utilities/weather": {
    get: {
      tags: [TAG_MODULE_A],
      operationId: "layThoiTiet",
      summary: "Thời tiết hiện tại và 7 ngày của 1 thành phố",
      description: [
        "Không cần đăng nhập. Lấy từ Open-Meteo ở máy chủ, giữ trong bộ nhớ 10 phút cho mỗi thành phố; `updated_at` = lúc lấy từ Open-Meteo.",
        "`daily` có 7 phần tử, ngày đầu là hôm nay giờ Việt Nam. Nhiệt độ °C, gió km/h (1 chữ số thập phân); `humidity`, `rain_chance` là % (số nguyên, `rain_chance` có thể null).",
        "`weather_code` (mã WMO) bổ sung so với tài liệu để App chọn biểu tượng; `description` là câu tiếng Việt.",
        "Open-Meteo lỗi mà còn bản cũ → 200 với bản cũ và `updated_at` cũ; không có bản cũ → 502.",
      ].join("\n\n"),
      security: [],
      parameters: [
        {
          name: "city",
          in: "query",
          required: false,
          description: "Mã thành phố lấy từ /api/utilities/weather/cities. Bỏ trống = ha-noi.",
          schema: { type: "string", default: "ha-noi" },
          example: "da-nang",
        },
      ],
      responses: {
        "200": {
          description: "Thời tiết của thành phố",
          content: {
            "application/json": {
              schema: taoDuLieu(ThoiTiet),
              example: {
                data: {
                  city_code: "ha-noi",
                  city_name: "Hà Nội",
                  updated_at: "2026-12-18T04:15:02.123Z",
                  current: { temperature: 18.4, humidity: 72, wind_speed: 9.7, weather_code: 3, description: "Nhiều mây" },
                  daily: [
                    {
                      date: "2026-12-18", temp_max: 21.3, temp_min: 15.8, rain_chance: 10,
                      weather_code: 3, description: "Nhiều mây",
                    },
                    {
                      date: "2026-12-19", temp_max: 20.1, temp_min: 14.9, rain_chance: 35,
                      weather_code: 61, description: "Mưa nhỏ",
                    },
                    {
                      date: "2026-12-20", temp_max: 22.4, temp_min: 15.2, rain_chance: null,
                      weather_code: 2, description: "Có mây",
                    },
                    {
                      date: "2026-12-21", temp_max: 23.0, temp_min: 16.1, rain_chance: 5,
                      weather_code: 1, description: "Ít mây",
                    },
                    {
                      date: "2026-12-22", temp_max: 22.8, temp_min: 16.4, rain_chance: 15,
                      weather_code: 3, description: "Nhiều mây",
                    },
                    {
                      date: "2026-12-23", temp_max: 19.6, temp_min: 15.0, rain_chance: 60,
                      weather_code: 63, description: "Mưa vừa",
                    },
                    {
                      date: "2026-12-24", temp_max: 20.9, temp_min: 16.5, rain_chance: 20,
                      weather_code: 3, description: "Nhiều mây",
                    },
                  ],
                },
              },
            },
          },
        },
        "400": moTaLoi("Mã thành phố không có trong danh sách", "VALIDATION_ERROR", "Thành phố không hợp lệ"),
        "500": loi(500),
        "502": loi(502),
      },
    },
  },
  // GĐ2-XANG — backend/moduleA/gia-xang/api.ts → layGiaXang
  "/api/utilities/fuel-prices": {
    get: {
      tags: [TAG_MODULE_A],
      operationId: "layGiaXang",
      summary: "Giá xăng dầu bán lẻ vùng 1, vùng 2 (tham khảo)",
      description: [
        "Không cần đăng nhập. Lấy từ VietFuel API (nguồn cộng đồng, tổng hợp từ Petrolimex, PVOil…) ở máy chủ, giữ trong bộ nhớ 30 phút. **Giá chỉ mang tính tham khảo.**",
        "`items` giữ đúng thứ tự của nguồn. Nguồn lỗi mà còn bản cũ → 200 với bản cũ; không có bản cũ → 502.",
      ].join("\n\n"),
      security: [],
      responses: {
        "200": {
          description: "Giá các mặt hàng xăng dầu",
          content: {
            "application/json": {
              schema: taoDuLieu(GiaXang),
              example: {
                data: {
                  source: "Petrolimex",
                  price_date: "2026-12-17",
                  updated_at: "2026-12-20T16:16:38.166Z",
                  items: [
                    { name: "Xăng E10 RON 95-III", unit: "VND/lít", region1: 18040, region2: 18400 },
                    { name: "Xăng E5 RON 92-II", unit: "VND/lít", region1: 17340, region2: 17680 },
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
  // GĐ2-LS (R19, BR24, BR25) — backend/moduleA/lich-su-doc/api.ts → layLichSuDoc, ghiLichSuDoc, xoaToanBoLichSuDoc
  "/api/me/history": {
    get: {
      tags: [TAG_MODULE_A],
      operationId: "layLichSuDoc",
      summary: "Lịch sử đọc của tôi",
      description:
        "Cần đăng nhập. Mỗi bài 1 lần theo lần đọc gần nhất (`last_read_at`), mới nhất trước (BR24). " +
        "Chỉ trả bài còn công khai, `total` cũng chỉ đếm các bài này. Xét 1000 lượt đọc gần nhất. " +
        "`page` quá số trang → `data: []`.",
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: "#/components/parameters/page" }, { $ref: "#/components/parameters/limit" }],
      responses: {
        "200": {
          description: "Bài đã đọc còn công khai",
          content: {
            "application/json": {
              schema: taoDanhSach(BaiDaDoc),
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
                    categories: [{ id: 1, code: "ai", name: "Trí tuệ nhân tạo" }, { id: 2, code: "security", name: "Bảo mật" }],
                    published_at: "2026-12-03T07:45:00Z",
                    last_read_at: "2026-12-19T02:15:30Z",
                  },
                ],
                meta: { page: 1, limit: 20, total: 1 },
              },
            },
          },
        },
        "400": moTaLoi("page / limit sai", "VALIDATION_ERROR", "Tham số limit phải là số nguyên từ 1 đến 50"),
        "401": loi(401),
        "403": taiKhoanKhoa,
        "500": loi(500),
      },
    },
    post: {
      tags: [TAG_MODULE_A],
      operationId: "ghiLichSuDoc",
      summary: "Ghi 1 lượt đọc",
      description:
        "Cần đăng nhập. App gọi khi mở bài thành công. Người dùng lấy từ token (BR34), `read_on` do máy chủ tính theo giờ Việt Nam. " +
        "Mỗi bài mỗi ngày 1 dòng: mở lại trong ngày chỉ cập nhật `read_at` (BR24), vẫn trả 200 như lần đầu.",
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
        "200": {
          description: "Đã ghi",
          content: {
            "application/json": {
              schema: taoDuLieu(LuotDoc),
              example: { data: { article_id: 1, read_on: "2026-12-19", read_at: "2026-12-19T02:15:30Z" } },
            },
          },
        },
        "400": moTaLoi("Body không phải JSON, thiếu article_id hoặc không phải số nguyên dương", "VALIDATION_ERROR", "Mã bài viết không hợp lệ"),
        "401": loi(401),
        "403": taiKhoanKhoa,
        "404": moTaLoi("Bài không công khai hoặc không tồn tại", "NOT_FOUND", "Không tìm thấy bài viết"),
        "500": loi(500),
      },
    },
    delete: {
      tags: [TAG_MODULE_A],
      operationId: "xoaToanBoLichSuDoc",
      summary: "Xóa toàn bộ lịch sử đọc của tôi",
      description:
        "Cần đăng nhập. Xóa mọi lượt đọc của người gọi, nên **chuỗi ngày đọc và kỷ lục cũng về 0** (BR25); App phải hỏi xác nhận trước. " +
        "Lịch sử đang trống vẫn trả 204.",
      security: [{ bearerAuth: [] }],
      responses: {
        "204": { description: "Đã xóa, không có body" },
        "401": loi(401),
        "403": taiKhoanKhoa,
        "500": loi(500),
      },
    },
  },
  // GĐ2-LS (R20, BR23) — backend/moduleA/lich-su-doc/api.ts → layChuoiNgayDoc
  "/api/me/reading-streak": {
    get: {
      tags: [TAG_MODULE_A],
      operationId: "layChuoiNgayDoc",
      summary: "Chuỗi ngày đọc của tôi",
      description:
        "Cần đăng nhập. Ngày đọc = ngày (giờ Việt Nam) có mở ít nhất 1 bài (BR23), kể cả bài nay đã bị ẩn. " +
        "Hôm nay chưa đọc mà hôm qua có đọc thì chuỗi **chưa đứt**: `current_streak` đếm tới hôm qua và `read_today` là false. " +
        "Hôm qua và hôm nay đều không đọc → `current_streak` = 0. Xóa lịch sử đọc thì mọi số về 0 (BR25).",
      security: [{ bearerAuth: [] }],
      responses: {
        "200": {
          description: "Chuỗi ngày đọc",
          content: {
            "application/json": {
              schema: taoDuLieu(ChuoiNgayDoc),
              example: { data: { current_streak: 4, longest_streak: 9, read_today: true, total_days: 21 } },
            },
          },
        },
        "401": loi(401),
        "403": taiKhoanKhoa,
        "500": loi(500),
      },
    },
  },
  // VIDEO-BE1 — backend/moduleA/video-ngan/api.ts → layDanhSachVideo
  "/api/videos": {
    get: {
      tags: [TAG_MODULE_A],
      operationId: "layDanhSachVideo",
      summary: "Danh sách video ngắn (cho App)",
      description:
        "Công khai. Video đang hiện, mới nhất trước (created_at giảm rồi id giảm), tối đa 200, " +
        "**không phân trang** (App nhận đủ danh sách 1 lần rồi tự đảo thứ tự). Máy chủ chỉ giữ mã video, không giữ file video. " +
        "Token không bắt buộc: có token đúng thì liked theo người gọi; không có, sai hoặc hết hạn → coi như khách (liked = false).",
      security: [{}, { bearerAuth: [] }],
      responses: {
        "200": {
          description: "Video ngắn",
          content: {
            "application/json": {
              schema: taoDuLieu({ type: "array", items: ShortVideoCongKhai }),
              example: { data: [{ ...viDuVideo, liked: false }] },
            },
          },
        },
        "500": loi(500),
      },
    },
  },
  // VIDEO-BE1 — backend/moduleA/video-ngan/api.ts → layDanhSachVideoAdmin, themVideoAdmin
  "/api/admin/videos": {
    get: {
      tags: [TAG_MODULE_A],
      operationId: "layDanhSachVideoAdmin",
      summary: "Danh sách video ngắn (Admin, gồm cả video ẩn)",
      description: "Mọi video, cùng thứ tự với /api/videos, không phân trang (tối đa 1000).",
      security: [{ bearerAuth: [] }],
      responses: {
        "200": {
          description: "Video + is_visible, updated_at",
          content: {
            "application/json": {
              schema: taoDuLieu({ type: "array", items: AdminShortVideo }),
              example: { data: [{ ...viDuVideo, is_visible: true, updated_at: "2026-12-22T08:00:00.000Z" }] },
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
      operationId: "themVideoAdmin",
      summary: "Thêm video ngắn từ link YouTube",
      description:
        "url: chỉ https, host youtube.com / www.youtube.com / m.youtube.com / youtu.be; dạng /shorts/<mã>, " +
        "/watch?v=<mã>, /embed/<mã>, youtu.be/<mã> (tham số thừa như ?si= bị bỏ qua). " +
        "Máy chủ hỏi oEmbed của YouTube (không cần key) để lấy tiêu đề và tên kênh. " +
        "title trống → dùng tiêu đề của YouTube (quá 200 ký tự thì cắt); Admin gửi title quá 200 ký tự → 400. " +
        "channel_name luôn lấy từ YouTube (cắt còn 100), Admin không sửa được. Video mới luôn đang hiện.",
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["url"],
              properties: {
                url: { type: "string", example: "https://www.youtube.com/shorts/aBcDeFgHiJk" },
                title: { type: "string", maxLength: 200, nullable: true, description: "Trống = tiêu đề của YouTube." },
              },
            },
          },
        },
      },
      responses: {
        "201": {
          description: "Đã thêm (like_count = 0, comment_count = 0, is_visible = true)",
          content: { "application/json": { schema: taoDuLieu(AdminShortVideo) } },
        },
        "400": {
          description: "Sai link, video không dùng được, hoặc tiêu đề sai",
          content: {
            "application/json": {
              schema: schema("Loi"),
              examples: {
                saiLink: { summary: "Không phải link YouTube", value: { error: { code: "VALIDATION_ERROR", message: "Link phải là video YouTube, vd. https://www.youtube.com/shorts/..." } } },
                khongDungDuoc: { summary: "YouTube trả 400/401/403/404", value: { error: { code: "VALIDATION_ERROR", message: "Video không tồn tại, ở chế độ riêng tư hoặc không cho nhúng" } } },
                tieuDe: { summary: "Tiêu đề quá dài", value: { error: { code: "VALIDATION_ERROR", message: "Tiêu đề tối đa 200 ký tự" } } },
              },
            },
          },
        },
        "401": loi(401),
        "403": loi(403),
        "409": moTaLoi("Video đã có (trùng mã YouTube, kể cả khi gửi link dạng khác)", "DUPLICATE", "Video này đã có trong danh sách"),
        "500": loi(500),
        "502": loi(502),
      },
    },
  },
  // VIDEO-BE1 — backend/moduleA/video-ngan/api.ts → suaVideoAdmin, xoaVideoAdmin
  "/api/admin/videos/{id}": {
    patch: {
      tags: [TAG_MODULE_A],
      operationId: "suaVideoAdmin",
      summary: "Sửa tiêu đề / ẩn, hiện video ngắn",
      description:
        "Gửi trường nào thì đổi trường đó. title: 1–200 ký tự. is_visible chỉ nhận true/false. " +
        "Không đổi được video (url, youtube_id) và tên kênh (channel_name) → 400. Trả video đọc lại kèm like_count, comment_count.",
      security: [{ bearerAuth: [] }],
      parameters: [thamSoMaVideo],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              minProperties: 1,
              properties: {
                title: { type: "string", minLength: 1, maxLength: 200, example: "TEST-Đổi tiêu đề" },
                is_visible: { type: "boolean", example: false },
              },
            },
          },
        },
      },
      responses: {
        "200": {
          description: "Video sau khi sửa",
          content: { "application/json": { schema: taoDuLieu(AdminShortVideo) } },
        },
        "400": moTaLoi("Sai dữ liệu, mã video sai, hoặc không có gì để đổi", "VALIDATION_ERROR", "Không có thông tin nào để cập nhật"),
        "401": loi(401),
        "403": loi(403),
        "404": khongThayVideo,
        "500": loi(500),
      },
    },
    delete: {
      tags: [TAG_MODULE_A],
      operationId: "xoaVideoAdmin",
      summary: "Xóa video ngắn",
      description: "Xóa luôn tim và bình luận của video (on delete cascade).",
      security: [{ bearerAuth: [] }],
      parameters: [thamSoMaVideo],
      responses: {
        "204": { description: "Đã xóa (không có body)" },
        "400": moTaLoi("Mã video không phải số nguyên dương", "VALIDATION_ERROR", "Mã video không hợp lệ"),
        "401": loi(401),
        "403": loi(403),
        "404": khongThayVideo,
        "500": loi(500),
      },
    },
  },
  // VIDEO-BE2 — backend/moduleA/tuong-tac-video/api.ts → timVideo
  "/api/me/video-likes": {
    post: {
      tags: [TAG_MODULE_A],
      operationId: "timVideo",
      summary: "Tim video ngắn",
      description: "user_id lấy từ token. Chỉ tim video đang hiện. Mỗi người 1 tim cho 1 video.",
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { type: "object", required: ["video_id"], properties: { video_id: { type: "integer", format: "int64", minimum: 1, example: 1 } } },
          },
        },
      },
      responses: {
        "201": { description: "Đã tim", content: { "application/json": { schema: taoDuLieu(TimVideo), example: { data: { like_count: 1, liked: true } } } } },
        "400": moTaLoi("video_id không phải số nguyên dương", "VALIDATION_ERROR", "Mã video không hợp lệ"),
        "401": loi(401),
        "404": khongThayVideoHien,
        "409": moTaLoi("Đã tim video này rồi", "DUPLICATE", "Bạn đã thích video này"),
        "500": loi(500),
      },
    },
  },
  // VIDEO-BE2 — backend/moduleA/tuong-tac-video/api.ts → boTimVideo
  "/api/me/video-likes/{videoId}": {
    delete: {
      tags: [TAG_MODULE_A],
      operationId: "boTimVideo",
      summary: "Bỏ tim video ngắn",
      description: "Bỏ được cả khi video đang ẩn.",
      security: [{ bearerAuth: [] }],
      parameters: [{ ...thamSoMaVideo, name: "videoId" }],
      responses: {
        "200": { description: "Đã bỏ tim", content: { "application/json": { schema: taoDuLieu(TimVideo), example: { data: { like_count: 0, liked: false } } } } },
        "400": moTaLoi("Mã video không phải số nguyên dương", "VALIDATION_ERROR", "Mã video không hợp lệ"),
        "401": loi(401),
        "404": moTaLoi("Chưa tim video này", "NOT_FOUND", "Bạn chưa thích video này"),
        "500": loi(500),
      },
    },
  },
  // VIDEO-BE2 — backend/moduleA/tuong-tac-video/api.ts → layBinhLuanVideo
  "/api/videos/{id}/comments": {
    get: {
      tags: [TAG_MODULE_A],
      operationId: "layBinhLuanVideo",
      summary: "Bình luận của 1 video ngắn (cho App)",
      description: "Công khai. Chỉ bình luận đang hiện (approved), mới nhất trước. Không trả email.",
      security: [],
      parameters: [thamSoMaVideo, { $ref: "#/components/parameters/page" }, { $ref: "#/components/parameters/limit" }],
      responses: {
        "200": { description: "Bình luận + meta phân trang", content: { "application/json": { schema: taoDanhSach(BinhLuanVideo) } } },
        "400": loi(400),
        "404": khongThayVideoHien,
        "500": loi(500),
      },
    },
  },
  // VIDEO-BE2 — backend/moduleA/tuong-tac-video/api.ts → guiBinhLuanVideo
  "/api/me/video-comments": {
    post: {
      tags: [TAG_MODULE_A],
      operationId: "guiBinhLuanVideo",
      summary: "Gửi bình luận video ngắn",
      description:
        "user_id lấy từ token. content 1–500 ký tự (đếm theo ký tự Unicode, sau khi bỏ khoảng trắng hai đầu). " +
        "Database tự lọc từ cấm (cùng danh sách với bình luận bài viết): sạch → approved, hiện ngay; có từ cấm → hidden. " +
        "Không trả từ đã khớp. Gửi trùng nội dung trên cùng video trong 1 phút → 409.",
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["video_id", "content"],
              properties: {
                video_id: { type: "integer", format: "int64", minimum: 1, example: 1 },
                content: { type: "string", minLength: 1, maxLength: 500, example: "Video hay quá!" },
              },
            },
          },
        },
      },
      responses: {
        "201": { description: "Đã gửi", content: { "application/json": { schema: taoDuLieu(BinhLuanVideoVuaGui) } } },
        "400": moTaLoi("Sai video_id, nội dung trống hoặc quá 500 ký tự", "VALIDATION_ERROR", "Vui lòng nhập nội dung bình luận"),
        "401": loi(401),
        "404": khongThayVideoHien,
        "409": moTaLoi("Gửi trùng nội dung trong 1 phút", "DUPLICATE", "Bình luận trùng nội dung vừa gửi, vui lòng đợi 1 phút (BR32)"),
        "500": loi(500),
      },
    },
  },
  // VIDEO-BE2 — backend/moduleA/tuong-tac-video/api.ts → layBinhLuanVideoAdmin
  "/api/admin/videos/{id}/comments": {
    get: {
      tags: [TAG_MODULE_A],
      operationId: "layBinhLuanVideoAdmin",
      summary: "Bình luận của 1 video ngắn (Admin, mọi trạng thái)",
      description: "Mọi trạng thái, mới nhất trước, kèm người viết và từ cấm đã khớp. Video đang ẩn vẫn xem được.",
      security: [{ bearerAuth: [] }],
      parameters: [thamSoMaVideo, { $ref: "#/components/parameters/page" }, { $ref: "#/components/parameters/limit" }],
      responses: {
        "200": { description: "Bình luận + meta phân trang", content: { "application/json": { schema: taoDanhSach(BinhLuanVideoAdmin) } } },
        "400": loi(400),
        "401": loi(401),
        "403": loi(403),
        "404": khongThayVideo,
        "500": loi(500),
      },
    },
  },
  // VIDEO-BE2 — backend/moduleA/tuong-tac-video/api.ts → doiTrangThaiBinhLuanVideoAdmin
  "/api/admin/video-comments/{id}/status": {
    patch: {
      tags: [TAG_MODULE_A],
      operationId: "doiTrangThaiBinhLuanVideoAdmin",
      summary: "Ẩn / hiện lại bình luận video ngắn",
      description: "Chỉ đổi trạng thái, không sửa nội dung. Đổi trạng thái → auto_hidden = false.",
      security: [{ bearerAuth: [] }],
      parameters: [thamSoMaBinhLuanVideo],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { type: "object", required: ["status"], properties: { status: { type: "string", enum: ["approved", "hidden"], example: "approved" } } },
          },
        },
      },
      responses: {
        "200": { description: "Bình luận sau khi đổi", content: { "application/json": { schema: taoDuLieu(BinhLuanVideoAdmin) } } },
        "400": moTaLoi("Sai mã hoặc trạng thái", "VALIDATION_ERROR", "Trạng thái chỉ nhận approved hoặc hidden"),
        "401": loi(401),
        "403": loi(403),
        "404": moTaLoi("Không có bình luận này", "NOT_FOUND", "Không tìm thấy bình luận"),
        "409": moTaLoi("Bình luận đã ở trạng thái này", "INVALID_STATE", "Bình luận đã ở trạng thái Đang hiện"),
        "500": loi(500),
      },
    },
  },
};
