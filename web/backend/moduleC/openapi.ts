import "server-only";
import { loi, moTaLoi, schema, taoDanhSach, taoDuLieu, type MoTaDuongDan } from "@/backend/shared/openapi/chung";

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
};
