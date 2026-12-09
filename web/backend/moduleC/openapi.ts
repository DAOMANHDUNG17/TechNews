import "server-only";
import { loi, moTaLoi, schema, taoDuLieu, type MoTaDuongDan } from "@/backend/shared/openapi/chung";

// Mô tả OpenAPI (Swagger) cho API của Module C — Khánh (tài khoản, phản hồi, quản lý tài khoản).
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
      security: [{ bearerAuth: [] }],
      responses: {
        "200": {
          description: "Profile của người đang đăng nhập",
          content: { "application/json": { schema: taoDuLieu(schema("Profile")) } },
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
      summary: "Đổi họ tên của tài khoản đang đăng nhập",
      description:
        "Chỉ đổi được full_name (cắt khoảng trắng 2 đầu, 1–100 ký tự). " +
        "Các trường khác trong body (role, status, email…) bị bỏ qua, không ghi (BR11, BR18).",
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { type: "object", required: ["full_name"], properties: { full_name: hoTen } },
          },
        },
      },
      responses: {
        "200": {
          description: "Profile sau khi đổi",
          content: { "application/json": { schema: taoDuLieu(schema("Profile")) } },
        },
        "400": moTaLoi("Họ tên rỗng hoặc quá 100 ký tự", "VALIDATION_ERROR", "Vui lòng nhập họ tên"),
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
};
