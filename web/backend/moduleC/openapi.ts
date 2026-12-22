import "server-only";
import { loi, moTaLoi, schema, taoDanhSach, taoDuLieu, type MoTaDuongDan } from "@/backend/shared/openapi/chung";

// Mô tả OpenAPI (Swagger) cho API của Module C — Khánh (tài khoản, phản hồi, quản lý tài khoản, giá vàng, bình luận, từ cấm).
// Thêm API mới của module → khai báo ở đây (cùng commit với code API), rồi xem tại
// http://localhost:8000/api-docs. Chưa có trên /api-docs thì task chưa PASS.
// - Mỗi đường dẫn: tags [TAG_MODULE_C], operationId (tên hàm trong api.ts), summary tiếng Việt.
// - API cần đăng nhập: security: [{ bearerAuth: [] }]; API công khai: security: [].
// - Dùng lại schema("Profile"), taoDuLieu(...), taoDanhSach(...), loi(400|401|...) trong shared/openapi/chung.ts.
// - Chỉ mô tả API ĐÃ có code; mô tả phải khớp code thật (body, mã lỗi, câu thông báo).

export const TAG_MODULE_C = "Module C – Tài khoản, Phản hồi (Khánh)";

const taiKhoanBiKhoa = moTaLoi("Tài khoản bị khóa (BR12)", "ACCOUNT_LOCKED", "Tài khoản đã bị khóa");

/** Body { full_name } — dùng cho register (kèm email, password) và PATCH /api/me. */
const hoTen = { type: "string", minLength: 1, maxLength: 100, example: "Nguyễn Văn A" };

/** GD2-SUATK: 3 trường hồ sơ mở rộng (09_ho_so_mo_rong.sql). null = chưa có / xóa. */
const soDienThoai = { type: "string", nullable: true, pattern: "^0[0-9]{9}$", example: "0901234567" };
const gioiTinh = {
  type: "string",
  nullable: true,
  enum: ["male", "female", "other", null],
  description: "male = Nam, female = Nữ, other = Khác.",
};
const diaDiem = { type: "string", nullable: true, minLength: 1, maxLength: 100, example: "Hà Nội" };

/** Hồ sơ của GET/PATCH /api/me = Profile + phone, gender, location (các API khác vẫn trả Profile 6 trường). */
const hoSoCaNhan = {
  allOf: [
    schema("Profile"),
    {
      type: "object",
      required: ["phone", "gender", "location"],
      properties: { phone: soDienThoai, gender: gioiTinh, location: diaDiem },
    },
  ],
};

/** Lỗi 400 có nhiều câu khác nhau → mỗi câu 1 ví dụ trên /api-docs. */
function loi400NhieuCau(moTa: string, cacCau: Record<string, string>) {
  return {
    description: moTa,
    content: {
      "application/json": {
        schema: schema("Loi"),
        examples: Object.fromEntries(
          Object.entries(cacCau).map(([ten, cau]) => [
            ten,
            { summary: cau, value: { error: { code: "VALIDATION_ERROR", message: cau } } },
          ]),
        ),
      },
    },
  };
}

/** 403 của API Admin: không phải Admin (FORBIDDEN) hoặc Admin bị khóa (ACCOUNT_LOCKED) — BR17. */
const loiAdmin403 = {
  description: "Không phải Admin, hoặc Admin bị khóa",
  content: {
    "application/json": {
      schema: schema("Loi"),
      examples: {
        khongPhaiAdmin: { summary: "Không phải Admin", value: { error: { code: "FORBIDDEN", message: "Bạn không có quyền quản trị" } } },
        biKhoa: { summary: "Tài khoản bị khóa", value: { error: { code: "ACCOUNT_LOCKED", message: "Tài khoản đã bị khóa" } } },
      },
    },
  },
};

/** ?status= của danh sách phản hồi (dùng cho Admin). */
const thamSoTrangThaiPhanHoi = {
  name: "status",
  in: "query",
  required: false,
  description: "Lọc theo trạng thái: new (Mới), in_progress (Đang xử lý), resolved (Đã xử lý). Bỏ trống = tất cả.",
  schema: { type: "string", enum: ["new", "in_progress", "resolved"] },
};

/** :id của phản hồi. */
const thamSoMaPhanHoi = {
  name: "id",
  in: "path",
  required: true,
  description: "Mã phản hồi (số nguyên dương).",
  schema: { type: "integer", format: "int64", minimum: 1 },
  example: 1,
};

/** :id của loại vàng. */
const thamSoMaGiaVang = {
  name: "id",
  in: "path",
  required: true,
  description: "Mã loại vàng (số nguyên dương).",
  schema: { type: "integer", format: "int64", minimum: 1 },
  example: 1,
};

/** Schema GoldPriceAdmin (GĐ2-GV) — loại vàng ở API quản trị (cả đang ẩn). */
const GoldPriceAdmin = {
  type: "object",
  required: ["id", "name", "unit", "buy_price", "sell_price", "sort_order", "is_visible", "source_code", "updated_at", "updated_by_name"],
  properties: {
    id: { type: "integer", format: "int64" },
    name: { type: "string", minLength: 1, maxLength: 100 },
    unit: { type: "string", enum: ["luong", "chi"] },
    buy_price: { type: "integer", format: "int64", description: "Đồng, > 0, ≤ 1.000.000.000." },
    sell_price: { type: "integer", format: "int64", description: "Đồng, ≥ buy_price, ≤ 1.000.000.000." },
    sort_order: { type: "integer", minimum: 0 },
    is_visible: { type: "boolean", description: "false → không hiện trên App (BR22)." },
    source_code: {
      type: "string",
      nullable: true,
      pattern: "^[A-Z0-9]{2,20}$",
      description: "Mã của vang.today → giá tự cập nhật. null → Admin nhập tay.",
    },
    updated_at: { type: "string", format: "date-time" },
    updated_by_name: {
      type: "string",
      nullable: true,
      description: "Họ tên người sửa gần nhất; không có tên thì email; giá do máy chủ tự cập nhật thì \"Tự động\"; không rõ thì null.",
    },
  },
};

/** Schema GoldPriceHistory (GĐ2-GV) — 1 lần ghi giá (do trigger ghi khi thêm mới hoặc đổi giá). */
const GoldPriceHistory = {
  type: "object",
  required: ["id", "buy_price", "sell_price", "recorded_at", "recorded_by_name"],
  properties: {
    id: { type: "integer", format: "int64" },
    buy_price: { type: "integer", format: "int64" },
    sell_price: { type: "integer", format: "int64" },
    recorded_at: { type: "string", format: "date-time" },
    recorded_by_name: {
      type: "string",
      nullable: true,
      description: "Họ tên (không có thì email) Admin đã ghi giá; máy chủ tự cập nhật từ vang.today thì \"Tự động\".",
    },
  },
};

const viDuGiaVangAdmin = {
  id: 1,
  name: "Vàng miếng SJC 1 lượng",
  unit: "luong",
  buy_price: 150500000,
  sell_price: 152300000,
  sort_order: 1,
  is_visible: true,
  source_code: "SJL1L10",
  updated_at: "2026-12-18T16:27:38.295847+00:00",
  updated_by_name: "Quản trị viên",
};

/** 400 của POST/PATCH giá vàng: vài câu lỗi hay gặp (BR22). */
const loiGiaVang400 = {
  description: "Dữ liệu không hợp lệ (BR22). Nhiều ô sai → các câu nối bằng \". \".",
  content: {
    "application/json": {
      schema: schema("Loi"),
      examples: {
        giaBanNhoHon: {
          summary: "Giá bán < giá mua",
          value: { error: { code: "VALIDATION_ERROR", message: "Giá bán phải lớn hơn hoặc bằng giá mua" } },
        },
        donViSai: {
          summary: "Đơn vị sai",
          value: { error: { code: "VALIDATION_ERROR", message: "Đơn vị chỉ nhận luong hoặc chi" } },
        },
        maNguonSai: {
          summary: "Mã nguồn sai",
          value: { error: { code: "VALIDATION_ERROR", message: "Mã nguồn không hợp lệ" } },
        },
        nhieuO: {
          summary: "Nhiều ô sai",
          value: {
            error: {
              code: "VALIDATION_ERROR",
              message: "Vui lòng nhập tên loại vàng. Giá mua phải là số nguyên lớn hơn 0",
            },
          },
        },
      },
    },
  },
};

/** 409 của POST/PATCH giá vàng. */
const trungGiaVang = {
  description: "Trùng tên (không phân biệt hoa/thường, BR22) hoặc mã nguồn đã gắn cho loại vàng khác",
  content: {
    "application/json": {
      schema: schema("Loi"),
      examples: {
        trungTen: { summary: "Trùng tên", value: { error: { code: "DUPLICATE", message: "Tên loại vàng đã tồn tại" } } },
        trungMaNguon: {
          summary: "Trùng mã nguồn",
          value: { error: { code: "DUPLICATE", message: "Mã nguồn đã được dùng cho loại vàng khác" } },
        },
      },
    },
  },
};
const khongThayGiaVang = moTaLoi("Không có loại vàng này", "NOT_FOUND", "Không tìm thấy loại vàng");
const maGiaVangSai = moTaLoi("Mã loại vàng không phải số nguyên dương", "VALIDATION_ERROR", "Mã loại vàng không hợp lệ");

/** Thuộc tính body của POST/PATCH giá vàng. */
const oGiaVang = {
  name: { type: "string", minLength: 1, maxLength: 100, example: "TEST-Vàng A" },
  unit: { type: "string", enum: ["luong", "chi"], example: "luong" },
  buy_price: { type: "integer", format: "int64", minimum: 1, maximum: 1000000000, example: 100000000 },
  sell_price: { type: "integer", format: "int64", minimum: 1, maximum: 1000000000, example: 101000000 },
  sort_order: { type: "integer", minimum: 0, maximum: 2147483647, example: 10 },
  is_visible: { type: "boolean", example: true },
  source_code: {
    type: "string",
    nullable: true,
    description: "Mã của vang.today (tự viết hoa, 2–20 chữ cái/số). Chuỗi rỗng hoặc null → nhập tay.",
    example: "DOHCML",
  },
};

const maSo64 = { type: "integer", format: "int64", minimum: 1 };
const trangThaiBinhLuan = {
  type: "string",
  enum: ["pending", "approved", "hidden"],
  description: "approved Đang hiện, hidden Đã ẩn (BR30). pending Chờ duyệt: chỉ còn ở dữ liệu cũ, bình luận mới không có.",
};
const noiDungBinhLuan = { type: "string", minLength: 1, maxLength: 500 };

/** GĐ2-BL: bình luận ở API công khai — không có email người viết (BR33). */
const BinhLuanCongKhai = {
  type: "object",
  required: ["id", "content", "author_name", "created_at"],
  properties: {
    id: maSo64,
    content: noiDungBinhLuan,
    author_name: { type: "string", description: "Họ tên người viết; trống thì \"Người dùng\"." },
    created_at: { type: "string", format: "date-time" },
  },
};

/** GĐ2-BL: kết quả POST /api/me/comments. */
const BinhLuanVuaGui = {
  type: "object",
  required: ["id", "article_id", "content", "status", "created_at"],
  properties: {
    id: maSo64,
    article_id: maSo64,
    content: noiDungBinhLuan,
    status: trangThaiBinhLuan,
    created_at: { type: "string", format: "date-time" },
  },
};

/** GĐ2-BL: bình luận của tôi = bình luận + tên bài (cả khi bài đã ẩn) + lúc duyệt. */
const BinhLuanCuaToi = {
  type: "object",
  required: [...BinhLuanVuaGui.required, "article_title", "reviewed_at"],
  properties: {
    ...BinhLuanVuaGui.properties,
    article_title: { type: "string" },
    reviewed_at: { type: "string", format: "date-time", nullable: true, description: "Lúc hệ thống lọc hoặc Admin đổi trạng thái gần nhất." },
  },
};

/** GĐ2-BL, GĐ2-LOC: bình luận ở API Admin = thêm người viết, người duyệt và kết quả lọc từ cấm. */
const BinhLuanAdmin = {
  type: "object",
  required: [...BinhLuanCuaToi.required, "user_email", "user_full_name", "reviewed_by_name", "auto_hidden", "blocked_word"],
  properties: {
    ...BinhLuanCuaToi.properties,
    user_email: { type: "string" },
    user_full_name: { type: "string", description: "Có thể là chuỗi rỗng." },
    reviewed_by_name: {
      type: "string",
      nullable: true,
      description: "Họ tên Admin đổi trạng thái; trống thì email; hệ thống tự ẩn thì \"Tự động\"; chưa ai đổi thì null.",
    },
    auto_hidden: { type: "boolean", description: "true = hệ thống tự ẩn vì có từ cấm, Admin chưa đổi tay." },
    blocked_word: {
      type: "string",
      nullable: true,
      description: "Từ cấm đã khớp lúc gửi (giữ cả khi Admin đã bỏ ẩn). Chỉ API Admin có trường này.",
    },
  },
};

const viDuBinhLuanCuaToi = {
  id: 12,
  article_id: 1,
  article_title: "Mô hình ngôn ngữ lớn là gì? Giải thích cho sinh viên năm nhất",
  content: "Bài viết dễ hiểu, cảm ơn nhóm!",
  status: "approved",
  created_at: "2026-12-19T02:15:30Z",
  reviewed_at: "2026-12-19T03:00:00Z",
};
const viDuBinhLuanAdmin = {
  ...viDuBinhLuanCuaToi,
  user_email: "sv1@technews.test",
  user_full_name: "Sinh viên Một",
  reviewed_by_name: "Quản trị viên",
  auto_hidden: false,
  blocked_word: null,
};
const viDuBinhLuanTuAn = {
  ...viDuBinhLuanAdmin,
  id: 13,
  content: "Trang này lừa đảo",
  status: "hidden",
  reviewed_at: "2026-12-19T02:15:30Z",
  reviewed_by_name: "Tự động",
  auto_hidden: true,
  blocked_word: "lừa đảo",
};

/** GĐ2-LOC: 1 từ cấm. */
const TuCam = {
  type: "object",
  required: ["id", "word", "created_by_name", "created_at"],
  properties: {
    id: maSo64,
    word: { type: "string", minLength: 1, maxLength: 50 },
    created_by_name: { type: "string", nullable: true, description: "Họ tên Admin thêm; trống thì email; từ mẫu có sẵn thì null." },
    created_at: { type: "string", format: "date-time" },
  },
};
const viDuTuCam = { id: 18, word: "hàng giả", created_by_name: "Quản trị viên", created_at: "2026-12-21T02:00:00Z" };

/** GĐ2-BL: ?status= của danh sách bình luận. */
const thamSoTrangThaiBinhLuan = {
  name: "status",
  in: "query",
  required: false,
  description: "Lọc theo trạng thái: pending (Chờ duyệt), approved (Đã duyệt), hidden (Đã ẩn). Bỏ trống = tất cả.",
  schema: { type: "string", enum: ["pending", "approved", "hidden"] },
};

const khongThayBai = moTaLoi("Bài không công khai hoặc không tồn tại", "NOT_FOUND", "Không tìm thấy bài viết");

export const duongDanModuleC: MoTaDuongDan = {
  // W03 — backend/moduleC/tai-khoan/api.ts → dangNhap
  "/api/auth/login": {
    post: {
      tags: [TAG_MODULE_C],
      operationId: "dangNhap",
      summary: "Đăng nhập bằng email và mật khẩu",
      description:
        "Email được cắt khoảng trắng 2 đầu và đổi chữ thường. Không kiểm tra role " +
        "(App Android dùng chung; Website tự chặn tài khoản không phải admin). " +
        "Tài khoản bị khóa → 403, không trả token.",
      security: [],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["email", "password"],
              properties: {
                email: { type: "string", format: "email", example: "admin@technews.test" },
                password: { type: "string", format: "password", example: "<mat-khau>" },
              },
            },
          },
        },
      },
      responses: {
        "200": {
          description: "Đăng nhập thành công",
          content: { "application/json": { schema: taoDuLieu(schema("KetQuaDangNhap")) } },
        },
        "400": loi(400),
        "401": moTaLoi("Sai email hoặc mật khẩu", "UNAUTHENTICATED", "Email hoặc mật khẩu không đúng"),
        "403": taiKhoanBiKhoa,
        "500": loi(500),
      },
    },
  },
  // W03 — backend/moduleC/tai-khoan/api.ts → layToiLa
  "/api/me": {
    get: {
      tags: [TAG_MODULE_C],
      operationId: "layToiLa",
      summary: "Thông tin tài khoản đang đăng nhập",
      description: "Profile kèm phone, gender, location (null nếu chưa có).",
      security: [{ bearerAuth: [] }],
      responses: {
        "200": {
          description: "Hồ sơ của người đang đăng nhập",
          content: { "application/json": { schema: taoDuLieu(hoSoCaNhan) } },
        },
        "401": loi(401),
        "403": taiKhoanBiKhoa,
        "500": loi(500),
      },
    },
    // W19 — backend/moduleC/tai-khoan/api.ts → suaToiLa
    patch: {
      tags: [TAG_MODULE_C],
      operationId: "suaToiLa",
      summary: "Sửa hồ sơ của tài khoản đang đăng nhập",
      description:
        "Gửi 1 hoặc nhiều trường; chỉ ghi các trường gửi lên. full_name: cắt khoảng trắng 2 đầu, 1–100 ký tự. " +
        "phone: 10 chữ số, bắt đầu bằng 0. gender: male/female/other. location: tối đa 100 ký tự. " +
        "phone, gender, location gửi null hoặc \"\" = xóa. " +
        "Các trường khác trong body (role, status, email…) bị bỏ qua, không ghi (BR11, BR18). " +
        "Không đổi được email.",
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              minProperties: 1,
              properties: { full_name: hoTen, phone: soDienThoai, gender: gioiTinh, location: diaDiem },
            },
            examples: {
              hoTen: { summary: "Chỉ đổi họ tên (App cũ)", value: { full_name: "Nguyễn Văn A" } },
              nhieuTruong: {
                summary: "Đổi nhiều trường",
                value: { full_name: "Nguyễn Văn A", phone: "0901234567", gender: "male", location: "Hà Nội" },
              },
              xoaSoDienThoai: { summary: "Xóa số điện thoại", value: { phone: "" } },
            },
          },
        },
      },
      responses: {
        "200": {
          description: "Hồ sơ sau khi đổi",
          content: { "application/json": { schema: taoDuLieu(hoSoCaNhan) } },
        },
        "400": loi400NhieuCau("Dữ liệu không hợp lệ (nhiều lỗi ghép bằng \". \")", {
          khongCoGi: "Không có thông tin nào để cập nhật",
          hoTen: "Vui lòng nhập họ tên",
          soDienThoai: "Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0",
          gioiTinh: "Giới tính không hợp lệ",
          diaDiem: "Địa điểm tối đa 100 ký tự",
        }),
        "401": loi(401),
        "403": taiKhoanBiKhoa,
        "500": loi(500),
      },
    },
  },
  // GD2-SUATK — backend/moduleC/tai-khoan/api.ts → doiMatKhau
  "/api/me/password": {
    post: {
      tags: [TAG_MODULE_C],
      operationId: "doiMatKhau",
      summary: "Đổi mật khẩu của tài khoản đang đăng nhập",
      description:
        "Mật khẩu mới theo đúng quy tắc đăng ký (8–72 ký tự) và phải khác mật khẩu cũ. " +
        "Mật khẩu hiện tại sai → 400 (không phải 401, để App không hiểu nhầm là hết phiên). " +
        "Đổi xong, mọi phiên của tài khoản bị hủy (cả token đang dùng): App gọi lại POST /api/auth/login " +
        "bằng mật khẩu mới để lấy token mới.",
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["current_password", "new_password"],
              properties: {
                current_password: { type: "string", format: "password", example: "<mat-khau-cu>" },
                new_password: { type: "string", format: "password", minLength: 8, maxLength: 72, example: "<mat-khau-moi>" },
              },
            },
          },
        },
      },
      responses: {
        "200": {
          description: "Đã đổi mật khẩu",
          content: {
            "application/json": {
              schema: taoDuLieu({ type: "object", required: ["ok"], properties: { ok: { type: "boolean", example: true } } }),
            },
          },
        },
        "400": loi400NhieuCau("Dữ liệu không hợp lệ hoặc mật khẩu hiện tại sai (nhiều lỗi ghép bằng \". \")", {
          saiMatKhauCu: "Mật khẩu hiện tại không đúng",
          thieuMatKhauCu: "Vui lòng nhập mật khẩu hiện tại",
          quaNgan: "Mật khẩu mới phải có ít nhất 8 ký tự",
          quaDai: "Mật khẩu mới tối đa 72 ký tự",
          trungMatKhauCu: "Mật khẩu mới phải khác mật khẩu cũ",
        }),
        "401": loi(401),
        "403": taiKhoanBiKhoa,
        "500": loi(500),
      },
    },
  },
  // W19 — backend/moduleC/tai-khoan/api.ts → dangKy
  "/api/auth/register": {
    post: {
      tags: [TAG_MODULE_C],
      operationId: "dangKy",
      summary: "Đăng ký tài khoản sinh viên",
      description:
        "Luôn tạo tài khoản role student, status active (BR11) — role/status gửi lên bị bỏ qua. " +
        "Dùng được ngay, không cần xác nhận email. Không trả token: gọi POST /api/auth/login sau khi đăng ký. " +
        "Email cắt khoảng trắng 2 đầu và đổi chữ thường; mật khẩu 8–72 ký tự; họ tên 1–100 ký tự.",
      security: [],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["email", "password", "full_name"],
              properties: {
                email: { type: "string", format: "email", example: "sv-moi@technews.test" },
                password: { type: "string", format: "password", minLength: 8, maxLength: 72, example: "<mat-khau>" },
                full_name: hoTen,
              },
            },
          },
        },
      },
      responses: {
        "201": {
          description: "Đã tạo tài khoản",
          content: {
            "application/json": {
              schema: taoDuLieu({ type: "object", required: ["user"], properties: { user: schema("Profile") } }),
            },
          },
        },
        "400": moTaLoi(
          "Sai định dạng (gom lỗi của mọi ô)",
          "VALIDATION_ERROR",
          "Email không đúng định dạng. Mật khẩu phải có ít nhất 8 ký tự. Vui lòng nhập họ tên",
        ),
        "409": moTaLoi("Email đã có tài khoản", "DUPLICATE", "Email đã được đăng ký"),
        "500": loi(500),
      },
    },
  },
  // W19 — backend/moduleC/tai-khoan/api.ts → lamMoiPhien
  "/api/auth/refresh": {
    post: {
      tags: [TAG_MODULE_C],
      operationId: "lamMoiPhien",
      summary: "Làm mới token bằng refresh_token",
      description:
        "Trả token mới giống đăng nhập. Mỗi refresh_token chỉ dùng 1 lần: lưu lại refresh_token mới. " +
        "Token sai, hết hạn, đã dùng hoặc phiên đã đăng xuất → 401. Tài khoản bị khóa → 403, không trả token.",
      security: [],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["refresh_token"],
              properties: { refresh_token: { type: "string", example: "<refresh_token>" } },
            },
          },
        },
      },
      responses: {
        "200": {
          description: "Token mới",
          content: { "application/json": { schema: taoDuLieu(schema("KetQuaDangNhap")) } },
        },
        "400": moTaLoi("Thiếu refresh_token", "VALIDATION_ERROR", "Vui lòng gửi refresh_token"),
        "401": moTaLoi(
          "refresh_token sai, hết hạn hoặc đã dùng",
          "UNAUTHENTICATED",
          "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại",
        ),
        "403": taiKhoanBiKhoa,
        "500": loi(500),
      },
    },
  },
  // W19 — backend/moduleC/tai-khoan/api.ts → dangXuat
  "/api/auth/logout": {
    post: {
      tags: [TAG_MODULE_C],
      operationId: "dangXuat",
      summary: "Đăng xuất (hủy phiên hiện tại)",
      description:
        "Hủy phiên của token đang gửi (chỉ thiết bị này, thiết bị khác vẫn đăng nhập): refresh_token của " +
        "phiên không dùng được nữa. App/Web phải tự xóa token đang lưu. Tài khoản bị khóa vẫn đăng xuất được.",
      security: [{ bearerAuth: [] }],
      responses: {
        "204": { description: "Đã đăng xuất (không có body)" },
        "401": loi(401),
        "500": loi(500),
      },
    },
  },
  // W20 (C09) — backend/moduleC/phan-hoi-cua-toi/api.ts → layDanhSachPhanHoiCuaToi, guiPhanHoi
  "/api/me/feedback": {
    get: {
      tags: [TAG_MODULE_C],
      operationId: "layDanhSachPhanHoiCuaToi",
      summary: "Danh sách phản hồi của tôi",
      description:
        "Cần đăng nhập (student hoặc admin). Chỉ phản hồi của chính mình (BR18), mới nhất trước " +
        "(`created_at` giảm, trùng thì `id` giảm). Có `admin_reply`, `replied_at` khi Admin đã trả lời. " +
        "`page` quá số trang → `data: []`, `total` vẫn đúng.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: "status",
          in: "query",
          required: false,
          description: "Lọc theo trạng thái: new (Mới), in_progress (Đang xử lý), resolved (Đã xử lý). Bỏ trống = tất cả.",
          schema: { type: "string", enum: ["new", "in_progress", "resolved"] },
        },
        { $ref: "#/components/parameters/page" },
        { $ref: "#/components/parameters/limit" },
      ],
      responses: {
        "200": {
          description: "Phản hồi của tôi",
          content: { "application/json": { schema: taoDanhSach(schema("Feedback")) } },
        },
        "400": {
          description: "status / page / limit sai",
          content: {
            "application/json": {
              schema: schema("Loi"),
              examples: {
                trangThaiSai: {
                  summary: "status không hợp lệ",
                  value: { error: { code: "VALIDATION_ERROR", message: "Trạng thái chỉ nhận new, in_progress hoặc resolved" } },
                },
                limitSai: {
                  summary: "limit ngoài 1–50",
                  value: { error: { code: "VALIDATION_ERROR", message: "Tham số limit phải là số nguyên từ 1 đến 50" } },
                },
              },
            },
          },
        },
        "401": loi(401),
        "403": taiKhoanBiKhoa,
        "500": loi(500),
      },
    },
    post: {
      tags: [TAG_MODULE_C],
      operationId: "guiPhanHoi",
      summary: "Gửi phản hồi",
      description:
        "Cần đăng nhập. `user_id` lấy từ token (BR18). Chỉ nhận `type`, `title`, `content`, `article_id`; " +
        "trường khác (`status`, `admin_reply`, `user_id`…) bị bỏ qua. Phản hồi mới luôn `status: new` (BR14). " +
        "`title` (1–150 ký tự) và `content` (10–2000 ký tự) được cắt khoảng trắng 2 đầu trước khi kiểm tra và lưu. " +
        "`broken_link` bắt buộc `article_id` (BR13); có `article_id` thì bài phải đang công khai. " +
        "Gửi trùng `content` trong 1 phút → 409 (BR16). Không sửa / xóa được sau khi gửi (BR15).",
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["type", "title", "content"],
              properties: {
                type: { type: "string", enum: ["suggestion", "app_bug", "topic_request", "broken_link"] },
                title: { type: "string", minLength: 1, maxLength: 150 },
                content: { type: "string", minLength: 10, maxLength: 2000 },
                article_id: {
                  type: "integer",
                  format: "int64",
                  minimum: 1,
                  nullable: true,
                  description: "Bắt buộc khi type = broken_link.",
                },
              },
            },
            examples: {
              gopY: {
                summary: "Góp ý (suggestion)",
                value: { type: "suggestion", title: "Thêm chế độ tối", content: "Mong ứng dụng có chế độ tối để đọc buổi tối." },
              },
              baoLinkLoi: {
                summary: "Báo link lỗi (broken_link) — gửi từ màn chi tiết bài",
                value: { type: "broken_link", title: "Link nguồn không mở được", content: "Bấm vào link nguồn báo lỗi 404.", article_id: 1 },
              },
            },
          },
        },
      },
      responses: {
        "201": {
          description: "Đã gửi (status: new)",
          content: { "application/json": { schema: taoDuLieu(schema("Feedback")) } },
        },
        "400": {
          description: "Dữ liệu sai — trả lỗi đầu tiên gặp",
          content: {
            "application/json": {
              schema: schema("Loi"),
              examples: {
                body: { summary: "Body không phải JSON object", value: { error: { code: "VALIDATION_ERROR", message: "Dữ liệu gửi lên không hợp lệ" } } },
                loai: {
                  summary: "type sai",
                  value: { error: { code: "VALIDATION_ERROR", message: "Loại phản hồi chỉ nhận suggestion, app_bug, topic_request hoặc broken_link" } },
                },
                tieuDe: { summary: "title rỗng / quá 150 ký tự", value: { error: { code: "VALIDATION_ERROR", message: "Tiêu đề phải từ 1 đến 150 ký tự" } } },
                noiDung: { summary: "content dưới 10 / quá 2000 ký tự", value: { error: { code: "VALIDATION_ERROR", message: "Nội dung phải từ 10 đến 2000 ký tự" } } },
                maBai: { summary: "article_id không phải số nguyên dương", value: { error: { code: "VALIDATION_ERROR", message: "Mã bài viết không hợp lệ" } } },
                thieuBai: {
                  summary: "broken_link thiếu article_id (BR13)",
                  value: { error: { code: "VALIDATION_ERROR", message: "Báo link lỗi phải gắn với một bài viết" } },
                },
              },
            },
          },
        },
        "401": loi(401),
        "403": taiKhoanBiKhoa,
        "404": moTaLoi("Bài không công khai hoặc không tồn tại", "NOT_FOUND", "Không tìm thấy bài viết"),
        "409": moTaLoi(
          "Gửi trùng nội dung trong 1 phút (BR16, câu của trigger)",
          "DUPLICATE",
          "Phản hồi trùng nội dung vừa gửi, vui lòng đợi 1 phút (BR16)",
        ),
        "500": loi(500),
      },
    },
  },

  // W20 (C09) — backend/moduleC/phan-hoi-cua-toi/api.ts → layPhanHoiCuaToiChiTiet
  "/api/me/feedback/{id}": {
    get: {
      tags: [TAG_MODULE_C],
      operationId: "layPhanHoiCuaToiChiTiet",
      summary: "Chi tiết 1 phản hồi của tôi",
      description:
        "Cần đăng nhập. Phản hồi của người khác → 404 cùng câu như không tồn tại (BR18). " +
        "Có `admin_reply`, `replied_at` khi Admin đã trả lời.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          description: "Mã phản hồi (số nguyên dương).",
          schema: { type: "integer", format: "int64", minimum: 1 },
          example: 1,
        },
      ],
      responses: {
        "200": {
          description: "Phản hồi",
          content: { "application/json": { schema: taoDuLieu(schema("Feedback")) } },
        },
        "400": moTaLoi("id không phải số nguyên dương", "VALIDATION_ERROR", "Mã phản hồi không hợp lệ"),
        "401": loi(401),
        "403": taiKhoanBiKhoa,
        "404": moTaLoi("Không có, hoặc là phản hồi của người khác", "NOT_FOUND", "Không tìm thấy phản hồi"),
        "500": loi(500),
      },
    },
  },
  // W21-BE (C05) — backend/moduleC/quan-ly-phan-hoi/api.ts → layDanhSachPhanHoiAdmin
  "/api/admin/feedback": {
    get: {
      tags: [TAG_MODULE_C],
      operationId: "layDanhSachPhanHoiAdmin",
      summary: "Admin: danh sách phản hồi của mọi người dùng",
      description:
        "Chỉ Admin (BR17). Mới nhất trước (`created_at` giảm, trùng thì `id` giảm). Mỗi phản hồi kèm " +
        "`user_email`, `user_full_name` của người gửi. Lọc `status` và `type` kết hợp được. " +
        "`page` quá số trang → `data: []`, `total` vẫn đúng theo bộ lọc.",
      security: [{ bearerAuth: [] }],
      parameters: [
        thamSoTrangThaiPhanHoi,
        {
          name: "type",
          in: "query",
          required: false,
          description:
            "Lọc theo loại: suggestion (Góp ý), app_bug (Báo lỗi ứng dụng), topic_request (Đề xuất chủ đề), " +
            "broken_link (Báo link lỗi). Bỏ trống = tất cả.",
          schema: { type: "string", enum: ["suggestion", "app_bug", "topic_request", "broken_link"] },
        },
        { $ref: "#/components/parameters/page" },
        { $ref: "#/components/parameters/limit" },
      ],
      responses: {
        "200": {
          description: "Phản hồi (kèm email, họ tên người gửi)",
          content: { "application/json": { schema: taoDanhSach(schema("Feedback")) } },
        },
        "400": {
          description: "status / type / page / limit sai",
          content: {
            "application/json": {
              schema: schema("Loi"),
              examples: {
                trangThaiSai: {
                  summary: "status không hợp lệ",
                  value: { error: { code: "VALIDATION_ERROR", message: "Trạng thái chỉ nhận new, in_progress hoặc resolved" } },
                },
                loaiSai: {
                  summary: "type không hợp lệ",
                  value: {
                    error: { code: "VALIDATION_ERROR", message: "Loại phản hồi chỉ nhận suggestion, app_bug, topic_request hoặc broken_link" },
                  },
                },
              },
            },
          },
        },
        "401": loi(401),
        "403": loiAdmin403,
        "500": loi(500),
      },
    },
  },

  // W21-BE (C05, C09) — backend/moduleC/quan-ly-phan-hoi/api.ts → layPhanHoiAdmin, suaPhanHoiAdmin
  "/api/admin/feedback/{id}": {
    get: {
      tags: [TAG_MODULE_C],
      operationId: "layPhanHoiAdmin",
      summary: "Admin: chi tiết 1 phản hồi",
      description: "Chỉ Admin. Kèm `user_email`, `user_full_name` của người gửi.",
      security: [{ bearerAuth: [] }],
      parameters: [thamSoMaPhanHoi],
      responses: {
        "200": {
          description: "Phản hồi",
          content: { "application/json": { schema: taoDuLieu(schema("Feedback")) } },
        },
        "400": moTaLoi("id không phải số nguyên dương", "VALIDATION_ERROR", "Mã phản hồi không hợp lệ"),
        "401": loi(401),
        "403": loiAdmin403,
        "404": moTaLoi("Không có phản hồi này", "NOT_FOUND", "Không tìm thấy phản hồi"),
        "500": loi(500),
      },
    },
    patch: {
      tags: [TAG_MODULE_C],
      operationId: "suaPhanHoiAdmin",
      summary: "Admin: trả lời và/hoặc đổi trạng thái phản hồi",
      description:
        "Chỉ Admin. Chỉ đọc `status`, `admin_reply`; trường khác (`title`, `content`, `user_id`, `replied_by`…) bị bỏ qua — " +
        "không sửa nội dung sinh viên gửi (BR15). `replied_by` = Admin lấy từ token (BR18), `replied_at` do database tự đặt. " +
        "`admin_reply` được cắt khoảng trắng 2 đầu, 1–2000 ký tự; trả lời lại = sửa lời trả lời cũ (chỉ 1 lời trả lời), " +
        "trả lời được ở mọi trạng thái. Luồng trạng thái (BR14): Mới → Đang xử lý, Mới → Đã xử lý, Đang xử lý → Đã xử lý; " +
        "`status` trùng trạng thái hiện tại = không đổi (không lỗi). Gửi cả 2 ô → cập nhật trong 1 lần.",
      security: [{ bearerAuth: [] }],
      parameters: [thamSoMaPhanHoi],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                status: { type: "string", enum: ["new", "in_progress", "resolved"] },
                admin_reply: { type: "string", minLength: 1, maxLength: 2000 },
              },
            },
            examples: {
              traLoi: { summary: "Chỉ trả lời", value: { admin_reply: "Cảm ơn bạn, nhóm đã ghi nhận góp ý." } },
              doiTrangThai: { summary: "Chỉ đổi trạng thái", value: { status: "in_progress" } },
              caHai: { summary: "Trả lời và đóng phản hồi", value: { status: "resolved", admin_reply: "Đã sửa link nguồn của bài." } },
            },
          },
        },
      },
      responses: {
        "200": {
          description: "Phản hồi sau khi sửa",
          content: { "application/json": { schema: taoDuLieu(schema("Feedback")) } },
        },
        "400": {
          description: "Dữ liệu sai",
          content: {
            "application/json": {
              schema: schema("Loi"),
              examples: {
                body: { summary: "Body không phải JSON object", value: { error: { code: "VALIDATION_ERROR", message: "Dữ liệu gửi lên không hợp lệ" } } },
                rong: { summary: "Không có status lẫn admin_reply", value: { error: { code: "VALIDATION_ERROR", message: "Không có thông tin nào để cập nhật" } } },
                trangThaiSai: {
                  summary: "status không hợp lệ",
                  value: { error: { code: "VALIDATION_ERROR", message: "Trạng thái chỉ nhận new, in_progress hoặc resolved" } },
                },
                traLoiKieu: { summary: "admin_reply không phải chuỗi", value: { error: { code: "VALIDATION_ERROR", message: "Lời trả lời phải là chuỗi" } } },
                traLoiRong: { summary: "admin_reply rỗng", value: { error: { code: "VALIDATION_ERROR", message: "Lời trả lời không được để trống" } } },
                traLoiDai: { summary: "admin_reply quá 2000 ký tự", value: { error: { code: "VALIDATION_ERROR", message: "Lời trả lời tối đa 2000 ký tự" } } },
              },
            },
          },
        },
        "401": loi(401),
        "403": loiAdmin403,
        "404": moTaLoi("Không có phản hồi này", "NOT_FOUND", "Không tìm thấy phản hồi"),
        "409": moTaLoi("Sai luồng trạng thái (BR14)", "INVALID_STATE", "Không thể chuyển phản hồi từ Đã xử lý sang Mới"),
        "500": loi(500),
      },
    },
  },
  // W22-BE (C06) — backend/moduleC/quan-ly-tai-khoan/api.ts → layDanhSachTaiKhoan
  "/api/admin/users": {
    get: {
      tags: [TAG_MODULE_C],
      operationId: "layDanhSachTaiKhoan",
      summary: "Admin: danh sách tài khoản",
      description:
        "Chỉ Admin (BR17). Mới tạo trước (`created_at` giảm, trùng thì `id` giảm). `q` tìm trong email hoặc họ tên " +
        "(không phân biệt hoa/thường, tối đa 100 ký tự). Lọc `q`, `role`, `status` kết hợp được. " +
        "`page` quá số trang → `data: []`, `total` vẫn đúng theo bộ lọc.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: "q",
          in: "query",
          required: false,
          description: "Từ khóa tìm trong email hoặc họ tên. Bỏ trống = không lọc.",
          schema: { type: "string", maxLength: 100 },
          example: "sv",
        },
        {
          name: "role",
          in: "query",
          required: false,
          description: "Lọc theo vai trò: student (Sinh viên), admin (Quản trị). Bỏ trống = tất cả.",
          schema: { type: "string", enum: ["student", "admin"] },
        },
        {
          name: "status",
          in: "query",
          required: false,
          description: "Lọc theo trạng thái: active (Đang hoạt động), locked (Đã khóa). Bỏ trống = tất cả.",
          schema: { type: "string", enum: ["active", "locked"] },
        },
        { $ref: "#/components/parameters/page" },
        { $ref: "#/components/parameters/limit" },
      ],
      responses: {
        "200": {
          description: "Tài khoản",
          content: { "application/json": { schema: taoDanhSach(schema("Profile")) } },
        },
        "400": {
          description: "q / role / status / page / limit sai",
          content: {
            "application/json": {
              schema: schema("Loi"),
              examples: {
                vaiTroSai: { summary: "role không hợp lệ", value: { error: { code: "VALIDATION_ERROR", message: "Vai trò chỉ nhận student hoặc admin" } } },
                trangThaiSai: {
                  summary: "status không hợp lệ",
                  value: { error: { code: "VALIDATION_ERROR", message: "Trạng thái chỉ nhận active hoặc locked" } },
                },
                tuKhoaDai: { summary: "q quá 100 ký tự", value: { error: { code: "VALIDATION_ERROR", message: "Từ khóa tìm kiếm tối đa 100 ký tự" } } },
              },
            },
          },
        },
        "401": loi(401),
        "403": loiAdmin403,
        "500": loi(500),
      },
    },
  },

  // W22-BE (C06) — backend/moduleC/quan-ly-tai-khoan/api.ts → doiTrangThaiTaiKhoanAdmin
  "/api/admin/users/{id}/status": {
    patch: {
      tags: [TAG_MODULE_C],
      operationId: "doiTrangThaiTaiKhoanAdmin",
      summary: "Admin: khóa / mở khóa tài khoản",
      description:
        "Chỉ Admin. Chỉ đọc `status`; `role`, `email`, `full_name`… gửi kèm bị bỏ qua — không có API đổi vai trò (BR11). " +
        "Khóa chỉ đổi trạng thái, không xóa dữ liệu cũ (bài đã lưu, phản hồi — BR12). Tài khoản bị khóa bị chặn ngay ở " +
        "request kế tiếp (403 `ACCOUNT_LOCKED`), kể cả đăng nhập và làm mới token. Khóa được cả Admin khác, " +
        "nhưng không tự khóa được chính mình (409). `status` trùng trạng thái hiện tại → 200, không đổi gì.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          description: "Mã tài khoản (UUID).",
          schema: { type: "string", format: "uuid" },
          example: "00000000-0000-0000-0000-000000000000",
        },
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["status"],
              properties: { status: { type: "string", enum: ["active", "locked"] } },
            },
            examples: {
              khoa: { summary: "Khóa tài khoản", value: { status: "locked" } },
              moKhoa: { summary: "Mở khóa tài khoản", value: { status: "active" } },
            },
          },
        },
      },
      responses: {
        "200": {
          description: "Tài khoản sau khi đổi",
          content: { "application/json": { schema: taoDuLieu(schema("Profile")) } },
        },
        "400": {
          description: "id / body sai",
          content: {
            "application/json": {
              schema: schema("Loi"),
              examples: {
                maSai: { summary: "id không phải UUID", value: { error: { code: "VALIDATION_ERROR", message: "Mã tài khoản không hợp lệ" } } },
                body: { summary: "Body không phải JSON object", value: { error: { code: "VALIDATION_ERROR", message: "Dữ liệu gửi lên không hợp lệ" } } },
                trangThaiSai: {
                  summary: "status thiếu hoặc sai",
                  value: { error: { code: "VALIDATION_ERROR", message: "Trạng thái chỉ nhận active hoặc locked" } },
                },
              },
            },
          },
        },
        "401": loi(401),
        "403": loiAdmin403,
        "404": moTaLoi("Không có tài khoản này", "NOT_FOUND", "Không tìm thấy tài khoản"),
        "409": moTaLoi("Admin tự khóa chính mình", "INVALID_STATE", "Không thể tự khóa tài khoản của chính mình"),
        "500": loi(500),
      },
    },
  },
  // GĐ2-TI (BR22) — backend/moduleC/gia-vang/api.ts → layGiaVang
  "/api/utilities/gold-prices": {
    get: {
      tags: [TAG_MODULE_C],
      operationId: "layGiaVang",
      summary: "Giá vàng đang hiện",
      description: [
        "Không cần đăng nhập. Chỉ loại vàng đang hiện (BR22), sắp `sort_order` tăng rồi `id` tăng. Không có loại nào → `[]`.",
        "Giá là số nguyên đồng. `buy_change`/`sell_change` = giá hiện tại − giá ở lần ghi lịch sử ngay trước; chưa có lần trước → null.",
        "`updated_at` = lúc đổi giá gần nhất (dòng lịch sử mới nhất).",
        "Loại có mã nguồn được máy chủ tự cập nhật từ vang.today trước khi trả (tối đa 15 phút/lần). Nguồn lỗi → vẫn 200 với giá đang lưu. **Giá chỉ mang tính tham khảo.**",
      ].join("\n\n"),
      security: [],
      responses: {
        "200": {
          description: "Các loại vàng",
          content: {
            "application/json": {
              schema: taoDuLieu({
                type: "array",
                items: {
                  type: "object",
                  required: ["id", "name", "unit", "buy_price", "sell_price", "buy_change", "sell_change", "updated_at"],
                  properties: {
                    id: { type: "integer", format: "int64" },
                    name: { type: "string" },
                    unit: { type: "string", enum: ["luong", "chi"] },
                    buy_price: { type: "integer", format: "int64", description: "Đồng." },
                    sell_price: { type: "integer", format: "int64", description: "Đồng." },
                    buy_change: { type: "integer", format: "int64", nullable: true },
                    sell_change: { type: "integer", format: "int64", nullable: true },
                    updated_at: { type: "string", format: "date-time" },
                  },
                },
              }),
              example: {
                data: [
                  {
                    id: 1, name: "Vàng miếng SJC 1 lượng", unit: "luong", buy_price: 150500000, sell_price: 152300000,
                    buy_change: 500000, sell_change: 300000, updated_at: "2026-12-18T02:00:00+00:00",
                  },
                  {
                    id: 2, name: "Nhẫn tròn 9999", unit: "chi", buy_price: 14800000, sell_price: 15100000,
                    buy_change: null, sell_change: null, updated_at: "2026-12-17T02:00:00+00:00",
                  },
                ],
              },
            },
          },
        },
        "500": loi(500),
      },
    },
  },

  // GĐ2-GV (BR22) — backend/moduleC/gia-vang/quan-tri.ts → layDanhSachGiaVangAdmin, themGiaVangAdmin
  "/api/admin/gold-prices": {
    get: {
      tags: [TAG_MODULE_C],
      operationId: "layDanhSachGiaVangAdmin",
      summary: "Admin: mọi loại vàng (cả đang ẩn)",
      description:
        "Chỉ Admin. Sắp `sort_order` tăng rồi `id` tăng. Giá là số nguyên đồng. Loại có `source_code` được tự cập nhật từ vang.today trước khi trả (tối đa 15 phút/lần).",
      security: [{ bearerAuth: [] }],
      responses: {
        "200": {
          description: "Mọi loại vàng",
          content: {
            "application/json": {
              schema: taoDuLieu({ type: "array", items: GoldPriceAdmin }),
              example: { data: [viDuGiaVangAdmin] },
            },
          },
        },
        "401": loi(401),
        "403": loiAdmin403,
        "500": loi(500),
      },
    },
    post: {
      tags: [TAG_MODULE_C],
      operationId: "themGiaVangAdmin",
      summary: "Admin: thêm loại vàng",
      description: [
        "Chỉ Admin. Giá phải là số nguyên kiểu number (không nhận chuỗi, không nhận số lẻ), 0 < giá mua ≤ giá bán ≤ 1.000.000.000 (BR22).",
        "Tên 1–100 ký tự, duy nhất không phân biệt hoa/thường. Mặc định `sort_order` 0, `is_visible` true. Trường lạ bị bỏ qua.",
        "`updated_by` = Admin lấy từ token; database tự ghi 1 dòng lịch sử giá.",
      ].join("\n\n"),
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["name", "unit", "buy_price", "sell_price"],
              properties: oGiaVang,
            },
            example: { name: "TEST-Vàng A", unit: "luong", buy_price: 100000000, sell_price: 101000000 },
          },
        },
      },
      responses: {
        "201": {
          description: "Đã thêm",
          content: {
            "application/json": {
              schema: taoDuLieu(GoldPriceAdmin),
              example: {
                data: {
                  ...viDuGiaVangAdmin, id: 4, name: "TEST-Vàng A", buy_price: 100000000, sell_price: 101000000,
                  sort_order: 0, source_code: null, updated_by_name: "Test GV Admin",
                },
              },
            },
          },
        },
        "400": loiGiaVang400,
        "401": loi(401),
        "403": loiAdmin403,
        "409": trungGiaVang,
        "500": loi(500),
      },
    },
  },

  // GĐ2-GVTD — backend/moduleC/gia-vang/quan-tri.ts → dongBoGiaVangAdmin
  "/api/admin/gold-prices/sync": {
    post: {
      tags: [TAG_MODULE_C],
      operationId: "dongBoGiaVangAdmin",
      summary: "Admin: cập nhật giá vàng từ vang.today ngay",
      description: [
        "Chỉ Admin, không có body. Lấy giá mới cho mọi loại có `source_code` (cả đang ẩn), không chờ 15 phút.",
        "Nguồn tính theo lượng; loại có đơn vị `chi` được chia 10. Giá khác giá đang lưu mới ghi, nên lịch sử không bị trùng.",
        "`ma_khong_thay` = mã đang gắn nhưng nguồn không có giá VND. Nguồn lỗi → 502, giá đang lưu giữ nguyên.",
      ].join("\n\n"),
      security: [{ bearerAuth: [] }],
      responses: {
        "200": {
          description: "Đã đồng bộ",
          content: {
            "application/json": {
              schema: taoDuLieu({
                type: "object",
                required: ["so_cap_nhat", "so_khong_doi", "ma_khong_thay", "dong_bo_luc"],
                properties: {
                  so_cap_nhat: { type: "integer", description: "Số loại vừa đổi giá." },
                  so_khong_doi: { type: "integer", description: "Số loại giá vẫn như cũ." },
                  ma_khong_thay: { type: "array", items: { type: "string" } },
                  dong_bo_luc: { type: "string", format: "date-time" },
                },
              }),
              example: {
                data: { so_cap_nhat: 3, so_khong_doi: 1, ma_khong_thay: [], dong_bo_luc: "2026-12-21T02:15:00.000Z" },
              },
            },
          },
        },
        "401": loi(401),
        "403": loiAdmin403,
        "500": loi(500),
        "502": loi(502),
      },
    },
  },

  // GĐ2-GV (BR22) — backend/moduleC/gia-vang/quan-tri.ts → suaGiaVangAdmin, xoaGiaVangAdmin
  "/api/admin/gold-prices/{id}": {
    patch: {
      tags: [TAG_MODULE_C],
      operationId: "suaGiaVangAdmin",
      summary: "Admin: sửa loại vàng (đổi giá, tên, thứ tự, ẩn/hiện)",
      description: [
        "Chỉ Admin. Gửi 1 hay nhiều ô; trường lạ bị bỏ qua; không có ô hợp lệ nào → 400.",
        "Chỉ gửi 1 giá → so với giá còn lại đang có, giá bán < giá mua → 400.",
        "Đổi giá → database tự ghi 1 dòng lịch sử; chỉ đổi tên/thứ tự/ẩn hiện hoặc gửi đúng giá đang có → không ghi.",
      ].join("\n\n"),
      security: [{ bearerAuth: [] }],
      parameters: [thamSoMaGiaVang],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { type: "object", properties: oGiaVang },
            example: { buy_price: 100500000, sell_price: 101300000 },
          },
        },
      },
      responses: {
        "200": {
          description: "Loại vàng sau khi sửa",
          content: {
            "application/json": {
              schema: taoDuLieu(GoldPriceAdmin),
              example: { data: viDuGiaVangAdmin },
            },
          },
        },
        "400": {
          description: "Mã sai, dữ liệu sai (BR22) hoặc body không có ô nào hợp lệ",
          content: {
            "application/json": {
              schema: schema("Loi"),
              examples: {
                ...loiGiaVang400.content["application/json"].examples,
                maSai: {
                  summary: "Mã loại vàng sai",
                  value: { error: { code: "VALIDATION_ERROR", message: "Mã loại vàng không hợp lệ" } },
                },
                rong: {
                  summary: "Không có ô hợp lệ",
                  value: { error: { code: "VALIDATION_ERROR", message: "Không có thông tin nào để cập nhật" } },
                },
              },
            },
          },
        },
        "401": loi(401),
        "403": loiAdmin403,
        "404": khongThayGiaVang,
        "409": trungGiaVang,
        "500": loi(500),
      },
    },
    delete: {
      tags: [TAG_MODULE_C],
      operationId: "xoaGiaVangAdmin",
      summary: "Admin: xóa loại vàng (xóa luôn lịch sử giá)",
      description: "Chỉ Admin. Lịch sử giá của loại này bị xóa theo (ON DELETE CASCADE).",
      security: [{ bearerAuth: [] }],
      parameters: [thamSoMaGiaVang],
      responses: {
        "204": { description: "Đã xóa, không có body" },
        "400": maGiaVangSai,
        "401": loi(401),
        "403": loiAdmin403,
        "404": khongThayGiaVang,
        "500": loi(500),
      },
    },
  },

  // GĐ2-GV (BR22) — backend/moduleC/gia-vang/quan-tri.ts → layLichSuGiaVangAdmin
  "/api/admin/gold-prices/{id}/history": {
    get: {
      tags: [TAG_MODULE_C],
      operationId: "layLichSuGiaVangAdmin",
      summary: "Admin: lịch sử giá của 1 loại vàng",
      description:
        "Chỉ Admin. Mới nhất trước (`recorded_at` giảm rồi `id` giảm). Trang vượt quá → `data: []`, `meta.total` vẫn đúng.",
      security: [{ bearerAuth: [] }],
      parameters: [
        thamSoMaGiaVang,
        { $ref: "#/components/parameters/page" },
        { $ref: "#/components/parameters/limit" },
      ],
      responses: {
        "200": {
          description: "Lịch sử giá",
          content: {
            "application/json": {
              schema: taoDanhSach(GoldPriceHistory),
              example: {
                data: [
                  {
                    id: 4, buy_price: 150500000, sell_price: 152300000,
                    recorded_at: "2026-12-18T16:27:38.295847+00:00", recorded_by_name: "Quản trị viên",
                  },
                  {
                    id: 1, buy_price: 150000000, sell_price: 152000000,
                    recorded_at: "2026-12-18T16:27:38.295847+00:00", recorded_by_name: "Quản trị viên",
                  },
                ],
                meta: { page: 1, limit: 20, total: 2 },
              },
            },
          },
        },
        "400": {
          description: "Mã loại vàng sai, hoặc page/limit sai",
          content: {
            "application/json": {
              schema: schema("Loi"),
              examples: {
                maSai: {
                  summary: "Mã loại vàng sai",
                  value: { error: { code: "VALIDATION_ERROR", message: "Mã loại vàng không hợp lệ" } },
                },
                limitSai: {
                  summary: "limit ngoài 1–50",
                  value: { error: { code: "VALIDATION_ERROR", message: "Tham số limit phải là số nguyên từ 1 đến 50" } },
                },
              },
            },
          },
        },
        "401": loi(401),
        "403": loiAdmin403,
        "404": khongThayGiaVang,
        "500": loi(500),
      },
    },
  },
  // GĐ2-BL (R23, BR30, BR33) — backend/moduleC/binh-luan/api.ts → layBinhLuanCuaBai
  "/api/articles/{id}/comments": {
    get: {
      tags: [TAG_MODULE_C],
      operationId: "layBinhLuanCuaBai",
      summary: "Bình luận đang hiện của 1 bài",
      description:
        "Không cần đăng nhập. Chỉ bình luận `approved` (BR30), mới nhất trước. Không bao giờ có email người viết (BR33). " +
        "`meta.total` = số bình luận đã duyệt, App dùng làm số trên nút Bình luận.",
      security: [],
      parameters: [
        { name: "id", in: "path", required: true, description: "Mã bài viết (số nguyên dương).", schema: maSo64, example: 1 },
        { $ref: "#/components/parameters/page" },
        { $ref: "#/components/parameters/limit" },
      ],
      responses: {
        "200": {
          description: "Bình luận đã duyệt",
          content: {
            "application/json": {
              schema: taoDanhSach(BinhLuanCongKhai),
              example: {
                data: [
                  { id: 12, content: "Bài viết dễ hiểu, cảm ơn nhóm!", author_name: "Sinh viên Một", created_at: "2026-12-19T02:15:30Z" },
                ],
                meta: { page: 1, limit: 20, total: 1 },
              },
            },
          },
        },
        "400": moTaLoi("id / page / limit sai", "VALIDATION_ERROR", "Mã bài viết không hợp lệ"),
        "404": khongThayBai,
        "500": loi(500),
      },
    },
  },
  // GĐ2-BL (R23, BR29–BR32) — backend/moduleC/binh-luan/api.ts → layDanhSachBinhLuanCuaToi, guiBinhLuan
  "/api/me/comments": {
    get: {
      tags: [TAG_MODULE_C],
      operationId: "layDanhSachBinhLuanCuaToi",
      summary: "Bình luận của tôi",
      description:
        "Cần đăng nhập. Chỉ bình luận của người gọi, đủ mọi trạng thái, mới nhất trước. " +
        "`article_title` có cả khi bài nay đã ẩn.",
      security: [{ bearerAuth: [] }],
      parameters: [thamSoTrangThaiBinhLuan, { $ref: "#/components/parameters/page" }, { $ref: "#/components/parameters/limit" }],
      responses: {
        "200": {
          description: "Bình luận của tôi",
          content: {
            "application/json": {
              schema: taoDanhSach(BinhLuanCuaToi),
              example: { data: [viDuBinhLuanCuaToi], meta: { page: 1, limit: 20, total: 1 } },
            },
          },
        },
        "400": moTaLoi("status / page / limit sai", "VALIDATION_ERROR", "Trạng thái chỉ nhận pending, approved hoặc hidden"),
        "401": loi(401),
        "403": taiKhoanBiKhoa,
        "500": loi(500),
      },
    },
    post: {
      tags: [TAG_MODULE_C],
      operationId: "guiBinhLuan",
      summary: "Gửi bình luận",
      description:
        "Cần đăng nhập. Người viết lấy từ token (BR34). Nội dung cắt khoảng trắng 2 đầu, 1–500 ký tự; chỉ bình luận bài đang công khai (BR29). " +
        "Hệ thống so với danh sách từ cấm rồi tự đặt `status` (BR30): không có từ cấm → `approved`, hiện ngay; có → `hidden`. " +
        "Không trả từ đã khớp. Gửi kèm `status` cũng bị bỏ qua. Gửi rồi không sửa, không xóa được (BR31).",
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["article_id", "content"],
              properties: { article_id: maSo64, content: noiDungBinhLuan },
            },
            example: { article_id: 1, content: "Bài viết dễ hiểu, cảm ơn nhóm!" },
          },
        },
      },
      responses: {
        "201": {
          description: "Đã gửi. `status` = approved (hiện ngay) hoặc hidden (có từ cấm, bị tự ẩn)",
          content: {
            "application/json": {
              schema: taoDuLieu(BinhLuanVuaGui),
              example: {
                data: {
                  id: 12, article_id: 1, content: "Bài viết dễ hiểu, cảm ơn nhóm!",
                  status: "approved", created_at: "2026-12-19T02:15:30Z",
                },
              },
            },
          },
        },
        "400": {
          description: "Dữ liệu không hợp lệ. Nhiều ô sai → các câu nối bằng \". \".",
          content: {
            "application/json": {
              schema: schema("Loi"),
              examples: {
                noiDungTrong: {
                  summary: "Nội dung trống",
                  value: { error: { code: "VALIDATION_ERROR", message: "Vui lòng nhập nội dung bình luận" } },
                },
                noiDungDai: {
                  summary: "Quá 500 ký tự",
                  value: { error: { code: "VALIDATION_ERROR", message: "Bình luận tối đa 500 ký tự" } },
                },
                maBaiSai: {
                  summary: "article_id sai",
                  value: { error: { code: "VALIDATION_ERROR", message: "Mã bài viết không hợp lệ" } },
                },
              },
            },
          },
        },
        "401": loi(401),
        "403": taiKhoanBiKhoa,
        "404": khongThayBai,
        "409": moTaLoi(
          "Cùng người, cùng bài, cùng nội dung trong 1 phút (BR32)",
          "DUPLICATE",
          "Bình luận trùng nội dung vừa gửi, vui lòng đợi 1 phút (BR32)",
        ),
        "500": loi(500),
      },
    },
  },
  // GĐ2-BL (R24) — backend/moduleC/quan-ly-binh-luan/api.ts → layDanhSachBinhLuanAdmin
  "/api/admin/comments": {
    get: {
      tags: [TAG_MODULE_C],
      operationId: "layDanhSachBinhLuanAdmin",
      summary: "Admin: bình luận của mọi người dùng",
      description:
        "Chỉ Admin (BR17). Mới nhất trước, kèm người viết và người duyệt. Lọc `status`, `auto_hidden`, `article_id`, `q` kết hợp được. " +
        "`page` quá số trang → `data: []`, `total` vẫn đúng theo bộ lọc.",
      security: [{ bearerAuth: [] }],
      parameters: [
        thamSoTrangThaiBinhLuan,
        {
          name: "auto_hidden",
          in: "query",
          required: false,
          description: "true = chỉ bình luận bị hệ thống tự ẩn mà Admin chưa đổi tay (số trên chuông = `meta.total`). Bỏ trống = không lọc.",
          schema: { type: "boolean" },
        },
        { name: "article_id", in: "query", required: false, description: "Chỉ bình luận của bài này.", schema: maSo64 },
        {
          name: "q",
          in: "query",
          required: false,
          description: "Tìm trong nội dung bình luận, không phân biệt hoa/thường, tối đa 100 ký tự.",
          schema: { type: "string", maxLength: 100 },
        },
        { $ref: "#/components/parameters/page" },
        { $ref: "#/components/parameters/limit" },
      ],
      responses: {
        "200": {
          description: "Bình luận theo bộ lọc",
          content: {
            "application/json": {
              schema: taoDanhSach(BinhLuanAdmin),
              example: { data: [viDuBinhLuanTuAn, viDuBinhLuanAdmin], meta: { page: 1, limit: 20, total: 2 } },
            },
          },
        },
        "400": moTaLoi("status / auto_hidden / article_id / q / page / limit sai", "VALIDATION_ERROR", "Trạng thái chỉ nhận pending, approved hoặc hidden"),
        "401": loi(401),
        "403": loiAdmin403,
        "500": loi(500),
      },
    },
  },
  // GĐ2-BL (R24, BR30, BR31) — backend/moduleC/quan-ly-binh-luan/api.ts → doiTrangThaiBinhLuanAdmin
  "/api/admin/comments/{id}/status": {
    patch: {
      tags: [TAG_MODULE_C],
      operationId: "doiTrangThaiBinhLuanAdmin",
      summary: "Admin: ẩn hoặc hiện lại bình luận",
      description:
        "Chỉ Admin. approved ⇄ hidden, dùng để bỏ ẩn khi lọc nhầm; không quay lại pending (BR30). Đổi xong `auto_hidden` = false. " +
        "Người duyệt lấy từ token, `reviewed_at` do database ghi. Không sửa được nội dung (BR31).",
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: "id", in: "path", required: true, description: "Mã bình luận (số nguyên dương).", schema: maSo64, example: 12 },
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["status"],
              properties: { status: { type: "string", enum: ["approved", "hidden"] } },
            },
            example: { status: "approved" },
          },
        },
      },
      responses: {
        "200": {
          description: "Bình luận sau khi đổi trạng thái",
          content: { "application/json": { schema: taoDuLieu(BinhLuanAdmin), example: { data: viDuBinhLuanAdmin } } },
        },
        "400": {
          description: "Mã bình luận hoặc trạng thái sai",
          content: {
            "application/json": {
              schema: schema("Loi"),
              examples: {
                trangThaiSai: {
                  summary: "status không phải approved / hidden",
                  value: { error: { code: "VALIDATION_ERROR", message: "Trạng thái chỉ nhận approved hoặc hidden" } },
                },
                maSai: {
                  summary: "id sai",
                  value: { error: { code: "VALIDATION_ERROR", message: "Mã bình luận không hợp lệ" } },
                },
              },
            },
          },
        },
        "401": loi(401),
        "403": loiAdmin403,
        "404": moTaLoi("Không có bình luận này", "NOT_FOUND", "Không tìm thấy bình luận"),
        "409": moTaLoi("Trùng trạng thái hiện tại", "INVALID_STATE", "Bình luận đã ở trạng thái Đã duyệt"),
        "500": loi(500),
      },
    },
  },

  // GĐ2-LOC — backend/moduleC/tu-cam/api.ts → layDanhSachTuCam, themTuCamAdmin
  "/api/admin/banned-words": {
    get: {
      tags: [TAG_MODULE_C],
      operationId: "layDanhSachTuCam",
      summary: "Admin: danh sách từ cấm",
      description: "Chỉ Admin (BR17). Mọi từ, mới nhất trước, không phân trang.",
      security: [{ bearerAuth: [] }],
      responses: {
        "200": {
          description: "Danh sách từ cấm",
          content: {
            "application/json": {
              schema: taoDuLieu({ type: "array", items: TuCam }),
              example: { data: [viDuTuCam] },
            },
          },
        },
        "401": loi(401),
        "403": loiAdmin403,
        "500": loi(500),
      },
    },
    post: {
      tags: [TAG_MODULE_C],
      operationId: "themTuCamAdmin",
      summary: "Admin: thêm từ cấm",
      description: [
        "Chỉ Admin. Từ hoặc cụm từ 1–50 ký tự (cắt khoảng trắng 2 đầu). Trùng sau khi bỏ dấu, bỏ hoa thường → 409.",
        "Bình luận bị so theo NGUYÊN TỪ, không phân biệt hoa thường và dấu: từ 1 âm tiết dễ trùng từ bình thường (\"chó\" trùng \"cho\"), nên thêm cả cụm từ.",
        "Thêm từ KHÔNG lọc lại bình luận đã có, chỉ áp dụng cho bình luận gửi sau đó.",
      ].join("\n\n"),
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { type: "object", required: ["word"], properties: { word: TuCam.properties.word } },
            example: { word: "hàng giả" },
          },
        },
      },
      responses: {
        "201": {
          description: "Đã thêm",
          content: { "application/json": { schema: taoDuLieu(TuCam), example: { data: viDuTuCam } } },
        },
        "400": moTaLoi("Trống, quá 50 ký tự hoặc không có chữ/số nào", "VALIDATION_ERROR", "Vui lòng nhập từ cấm"),
        "401": loi(401),
        "403": loiAdmin403,
        "409": moTaLoi("Từ đã có (so sau chuẩn hóa)", "DUPLICATE", "Từ này đã có trong danh sách"),
        "500": loi(500),
      },
    },
  },

  // GĐ2-LOC — backend/moduleC/tu-cam/api.ts → xoaTuCamAdmin
  "/api/admin/banned-words/{id}": {
    delete: {
      tags: [TAG_MODULE_C],
      operationId: "xoaTuCamAdmin",
      summary: "Admin: xóa từ cấm",
      description: "Chỉ Admin. Bình luận đã bị từ này ẩn vẫn giữ nguyên, muốn hiện lại thì đổi trạng thái từng bình luận.",
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: "id", in: "path", required: true, description: "Mã từ cấm (số nguyên dương).", schema: maSo64, example: 18 },
      ],
      responses: {
        "204": { description: "Đã xóa, không có body" },
        "400": moTaLoi("Mã sai", "VALIDATION_ERROR", "Mã từ cấm không hợp lệ"),
        "401": loi(401),
        "403": loiAdmin403,
        "404": moTaLoi("Không có từ này", "NOT_FOUND", "Không tìm thấy từ cấm"),
        "500": loi(500),
      },
    },
  },
};
