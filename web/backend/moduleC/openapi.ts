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
  },
};
