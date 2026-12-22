import "server-only";
import { isAuthApiError, type Session } from "@supabase/supabase-js";
import { taoSupabaseCongKhai, taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import { traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { layNguoiDung, yeuCauDangNhap } from "@/backend/shared/xac-thuc";
import {
  capNhatHoSo,
  layHoSoCaNhan,
  layProfileTheoId,
  type GioiTinh,
  type ThayDoiHoSo,
} from "@/backend/moduleC/tai-khoan/truy-van";
import type { KetQuaDangNhap, Profile } from "@/shared/kieu-du-lieu";

// API tài khoản (C08):
//   W03: POST /api/auth/login, GET /api/me
//   W19: POST /api/auth/register, POST /api/auth/refresh, POST /api/auth/logout, PATCH /api/me
//   GD2-SUATK: GET/PATCH /api/me thêm phone, gender, location; POST /api/me/password

const DINH_DANG_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAT_KHAU_TOI_THIEU = 8;
/** Supabase Auth (bcrypt) chỉ nhận mật khẩu tối đa 72 byte. */
const MAT_KHAU_TOI_DA = 72;
/** Khớp CHECK profiles_full_name_len (char_length ≤ 100). */
const HO_TEN_TOI_DA = 100;
/** Khớp CHECK profiles_phone_check (09_ho_so_mo_rong.sql): số di động Việt Nam 10 số. */
const DINH_DANG_SO_DIEN_THOAI = /^0[0-9]{9}$/;
/** Khớp CHECK profiles_gender_check. */
const CAC_GIOI_TINH: readonly GioiTinh[] = ["male", "female", "other"];
/** Khớp CHECK profiles_location_len (char_length 1–100). */
const DIA_DIEM_TOI_DA = 100;

const LOI_PHIEN_HET_HAN = "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại";

/**
 * Supabase trả expires_at là số giây kể từ 1970. Contract quy định mọi ngày giờ là
 * chuỗi ISO 8601 UTC, nên đổi sang dạng "2026-12-09T10:00:00Z" (bỏ phần mili giây cho gọn).
 */
function doiGiayThanhIso(soGiay: number): string {
  return new Date(soGiay * 1000).toISOString().replace(/\.\d{3}Z$/, "Z");
}

/**
 * Supabase Auth từ chối vì lỗi của NGƯỜI DÙNG (sai mật khẩu, refresh_token sai/đã dùng...) → trả 4xx.
 * Supabase trả 400 kèm code (vd. invalid_credentials). Riêng 401 không có code = key của MÁY CHỦ sai
 * ("Invalid API key", kiểm tra SUPABASE_ANON_KEY) → không phải lỗi người dùng, để thành 500.
 */
function laLoiNguoiDung(loi: unknown): boolean {
  return isAuthApiError(loi) && loi.status !== 401;
}

/** Phiên Supabase + Profile → KetQuaDangNhap (dùng chung cho login và refresh). */
function taoKetQuaDangNhap(phien: Session, user: Profile): KetQuaDangNhap {
  const hetHanGiay = phien.expires_at ?? Math.floor(Date.now() / 1000) + phien.expires_in;
  return {
    access_token: phien.access_token,
    refresh_token: phien.refresh_token,
    expires_at: doiGiayThanhIso(hetHanGiay),
    user,
  };
}

/**
 * Đọc body JSON dạng object. Sai → { loi } (400).
 * moTa: dạng body mong đợi để ghi trong câu lỗi, vd. "{ email, password }".
 */
async function docBodyObject(
  request: Request,
  moTa: string,
): Promise<{ body: Record<string, unknown> } | { loi: Response }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { loi: traVeLoi(400, "VALIDATION_ERROR", "Dữ liệu gửi lên phải là JSON hợp lệ") };
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { loi: traVeLoi(400, "VALIDATION_ERROR", `Dữ liệu gửi lên phải là JSON dạng ${moTa}`) };
  }
  return { body: body as Record<string, unknown> };
}

/** Email: cắt khoảng trắng 2 đầu, đổi chữ thường. Trả email chuẩn hóa hoặc câu lỗi. */
function kiemTraEmail(giaTri: unknown): { email: string } | { loi: string } {
  const email = typeof giaTri === "string" ? giaTri.trim().toLowerCase() : "";
  if (!email) return { loi: "Vui lòng nhập email" };
  if (!DINH_DANG_EMAIL.test(email)) return { loi: "Email không đúng định dạng" };
  return { email };
}

/** Họ tên: cắt khoảng trắng 2 đầu, 1–100 ký tự (đếm như char_length của Postgres). */
function kiemTraHoTen(giaTri: unknown): { hoTen: string } | { loi: string } {
  // NFC: chữ tiếng Việt gõ kiểu tổ hợp được gộp lại, đếm đúng số ký tự như khi hiển thị
  const hoTen = typeof giaTri === "string" ? giaTri.normalize("NFC").trim() : "";
  if (!hoTen) return { loi: "Vui lòng nhập họ tên" };
  if (Array.from(hoTen).length > HO_TEN_TOI_DA) return { loi: `Họ tên tối đa ${HO_TEN_TOI_DA} ký tự` };
  return { hoTen };
}

/**
 * Quy tắc mật khẩu của đăng ký, dùng lại cho đổi mật khẩu: 8 ký tự trở lên, tối đa 72 byte.
 * tenO: tên ô viết hoa chữ đầu để ghép câu lỗi, vd. "Mật khẩu", "Mật khẩu mới". Hợp lệ → null.
 */
function kiemTraMatKhau(giaTri: unknown, tenO = "Mật khẩu"): string | null {
  if (typeof giaTri !== "string" || giaTri === "") return `Vui lòng nhập ${tenO.toLowerCase()}`;
  if (Array.from(giaTri).length < MAT_KHAU_TOI_THIEU) {
    return `${tenO} phải có ít nhất ${MAT_KHAU_TOI_THIEU} ký tự`;
  }
  // Đếm theo byte: chữ có dấu chiếm 2–3 byte, nên mật khẩu có dấu được ít ký tự hơn
  if (new TextEncoder().encode(giaTri).length > MAT_KHAU_TOI_DA) return `${tenO} tối đa ${MAT_KHAU_TOI_DA} ký tự`;
  return null;
}

/** null hoặc chuỗi chỉ có khoảng trắng = xóa (về null). */
function laXoaTrong(giaTri: unknown): boolean {
  return giaTri === null || (typeof giaTri === "string" && giaTri.trim() === "");
}

/** Số điện thoại: null/"" = xóa; còn lại cắt khoảng trắng 2 đầu, phải khớp ^0[0-9]{9}$. */
function kiemTraSoDienThoai(giaTri: unknown): { phone: string | null } | { loi: string } {
  if (laXoaTrong(giaTri)) return { phone: null };
  const phone = typeof giaTri === "string" ? giaTri.trim() : "";
  if (!DINH_DANG_SO_DIEN_THOAI.test(phone)) return { loi: "Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0" };
  return { phone };
}

/** Giới tính: null/"" = xóa; còn lại phải là male, female hoặc other. */
function kiemTraGioiTinh(giaTri: unknown): { gender: GioiTinh | null } | { loi: string } {
  if (laXoaTrong(giaTri)) return { gender: null };
  const gender = CAC_GIOI_TINH.find((gt) => gt === giaTri);
  return gender ? { gender } : { loi: "Giới tính không hợp lệ" };
}

/** Địa điểm: null/"" = xóa; còn lại cắt khoảng trắng 2 đầu, tối đa 100 ký tự (đếm như char_length). */
function kiemTraDiaDiem(giaTri: unknown): { location: string | null } | { loi: string } {
  if (laXoaTrong(giaTri)) return { location: null };
  if (typeof giaTri !== "string") return { loi: "Địa điểm không hợp lệ" };
  const location = giaTri.normalize("NFC").trim();
  if (Array.from(location).length > DIA_DIEM_TOI_DA) return { loi: `Địa điểm tối đa ${DIA_DIEM_TOI_DA} ký tự` };
  return { location };
}

/**
 * Đọc access_token từ header "Authorization: Bearer <token>" — CHỈ dùng cho logout, vì cần chính
 * token để thu hồi phiên. Việc xác thực token vẫn do layNguoiDung (xac-thuc.ts) làm.
 */
function docTokenDangXuat(request: Request): string | null {
  const khop = request.headers.get("authorization")?.trim().match(/^Bearer\s+(\S+)$/i);
  return khop ? khop[1] : null;
}

/**
 * POST /api/auth/login — body { email, password }.
 * Không kiểm tra role ở đây: App Android dùng chung; Website tự chặn tài khoản không phải admin (W05).
 */
export async function dangNhap(request: Request): Promise<Response> {
  try {
    const doc = await docBodyObject(request, "{ email, password }");
    if ("loi" in doc) return doc.loi;
    const { password } = doc.body;

    // Kiểm tra từng ô, gom lỗi lại để báo rõ ô nào sai
    const cacLoi: string[] = [];
    const ktEmail = kiemTraEmail(doc.body.email);
    if ("loi" in ktEmail) cacLoi.push(ktEmail.loi);
    if (typeof password !== "string" || password === "") cacLoi.push("Vui lòng nhập mật khẩu");
    if (cacLoi.length > 0 || "loi" in ktEmail || typeof password !== "string") {
      return traVeLoi(400, "VALIDATION_ERROR", cacLoi.join(". "));
    }

    const { data, error } = await taoSupabaseCongKhai().auth.signInWithPassword({
      email: ktEmail.email,
      password,
    });
    if (error) {
      // Supabase Auth từ chối (sai email/mật khẩu...). Không nói rõ sai ô nào.
      if (laLoiNguoiDung(error)) {
        return traVeLoi(401, "UNAUTHENTICATED", "Email hoặc mật khẩu không đúng");
      }
      throw error; // key máy chủ sai, mạng, Supabase sập → 500
    }
    const phien = data.session;
    if (!phien) throw new Error("Supabase không trả phiên đăng nhập");

    const user = await layProfileTheoId(data.user.id);
    if (!user) {
      // Có tài khoản Auth nhưng thiếu dòng profiles → coi như không đăng nhập được
      return traVeLoi(401, "UNAUTHENTICATED", "Email hoặc mật khẩu không đúng");
    }
    if (user.status === "locked") {
      // BR12: tài khoản bị khóa → không trả token
      return traVeLoi(403, "ACCOUNT_LOCKED", "Tài khoản đã bị khóa");
    }

    return traVeDuLieu(taoKetQuaDangNhap(phien, user));
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/**
 * POST /api/auth/register — body { email, password, full_name } → 201 { user: Profile }.
 * Luôn tạo tài khoản student (BR11): KHÔNG đọc role/status/id từ body. Không trả token —
 * App gọi /api/auth/login ngay sau khi đăng ký.
 */
export async function dangKy(request: Request): Promise<Response> {
  try {
    const doc = await docBodyObject(request, "{ email, password, full_name }");
    if ("loi" in doc) return doc.loi;
    const { password } = doc.body;

    // Kiểm tra cả 3 ô, gom lỗi lại để báo rõ ô nào sai
    const cacLoi: string[] = [];
    const ktEmail = kiemTraEmail(doc.body.email);
    if ("loi" in ktEmail) cacLoi.push(ktEmail.loi);
    const loiMatKhau = kiemTraMatKhau(password);
    if (loiMatKhau) cacLoi.push(loiMatKhau);
    const ktHoTen = kiemTraHoTen(doc.body.full_name);
    if ("loi" in ktHoTen) cacLoi.push(ktHoTen.loi);
    if (cacLoi.length > 0 || "loi" in ktEmail || "loi" in ktHoTen || typeof password !== "string") {
      return traVeLoi(400, "VALIDATION_ERROR", cacLoi.join(". "));
    }

    // Tạo bằng API quản trị (service_role) với email_confirm: true, không dùng auth.signUp():
    // tài khoản dùng được ngay, không phụ thuộc cài đặt "Confirm email" của Supabase, không gửi mail.
    // Trigger handle_new_user tự tạo dòng profiles (role student, status active) từ user_metadata.full_name.
    const { data, error } = await taoSupabaseQuanTri().auth.admin.createUser({
      email: ktEmail.email,
      password,
      email_confirm: true,
      user_metadata: { full_name: ktHoTen.hoTen },
    });
    if (error) {
      if (isAuthApiError(error)) {
        // Email đã có: Supabase trả HTTP 422, code "email_exists"
        if (error.code === "email_exists" || error.code === "user_already_exists") {
          return traVeLoi(409, "DUPLICATE", "Email đã được đăng ký");
        }
        // Supabase tự chặn (mật khẩu yếu theo cài đặt dự án, email không hợp lệ...)
        if (error.code === "weak_password") {
          return traVeLoi(400, "VALIDATION_ERROR", "Mật khẩu chưa đủ mạnh, vui lòng chọn mật khẩu khác");
        }
        if (error.code === "email_address_invalid" || error.code === "validation_failed") {
          return traVeLoi(400, "VALIDATION_ERROR", "Email hoặc mật khẩu không hợp lệ");
        }
      }
      throw error; // mạng, Supabase sập, lỗi lạ → 500
    }

    const user = await layProfileTheoId(data.user.id);
    if (!user) throw new Error("Trigger handle_new_user không tạo dòng profiles");
    return traVeDuLieu({ user }, 201);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/**
 * POST /api/auth/refresh — body { refresh_token } → như login (token mới + Profile).
 * Mỗi refresh_token chỉ dùng được 1 lần; dùng xong phải lưu refresh_token mới trả về.
 */
export async function lamMoiPhien(request: Request): Promise<Response> {
  try {
    const doc = await docBodyObject(request, "{ refresh_token }");
    if ("loi" in doc) return doc.loi;
    const refreshToken = doc.body.refresh_token;
    if (typeof refreshToken !== "string" || refreshToken.trim() === "") {
      return traVeLoi(400, "VALIDATION_ERROR", "Vui lòng gửi refresh_token");
    }

    const { data, error } = await taoSupabaseCongKhai().auth.refreshSession({
      refresh_token: refreshToken.trim(),
    });
    if (error) {
      // Token sai, hết hạn, đã dùng, hoặc phiên đã đăng xuất → đăng nhập lại
      if (laLoiNguoiDung(error)) return traVeLoi(401, "UNAUTHENTICATED", LOI_PHIEN_HET_HAN);
      throw error; // key máy chủ sai, mạng, Supabase sập → 500 (không bắt App đăng xuất oan)
    }
    const phien = data.session;
    if (!phien || !data.user) throw new Error("Supabase không trả phiên mới");

    const user = await layProfileTheoId(data.user.id);
    if (!user) return traVeLoi(401, "UNAUTHENTICATED", LOI_PHIEN_HET_HAN);
    if (user.status === "locked") {
      // BR12: bị khóa sau khi đăng nhập → không cấp token mới (giống login)
      return traVeLoi(403, "ACCOUNT_LOCKED", "Tài khoản đã bị khóa");
    }

    return traVeDuLieu(taoKetQuaDangNhap(phien, user));
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/**
 * POST /api/auth/logout (Bearer) → 204. Tài khoản bị khóa VẪN đăng xuất được,
 * nên dùng layNguoiDung (chỉ kiểm tra token) thay vì yeuCauDangNhap (chặn tài khoản khóa).
 *
 * Lưu ý: access_token là JWT, không thu hồi được — nơi nào chỉ kiểm tra chữ ký JWT vẫn chấp nhận nó
 * tới khi hết hạn (expires_at). API TechNews xác thực qua supabase.auth.getUser (hỏi Supabase phiên còn
 * không) nên từ chối ngay. refresh_token của phiên này bị hủy → không làm mới được nữa.
 * App/Web vẫn phải tự xóa token đang lưu.
 */
export async function dangXuat(request: Request): Promise<Response> {
  try {
    const nguoiDung = await layNguoiDung(request);
    const token = docTokenDangXuat(request);
    if (!nguoiDung || !token) {
      return traVeLoi(401, "UNAUTHENTICATED", "Bạn cần đăng nhập để tiếp tục");
    }

    // "local" = chỉ phiên hiện tại (thiết bị này). Mặc định của supabase-js là "global" (mọi thiết bị).
    const { error } = await taoSupabaseQuanTri().auth.admin.signOut(token, "local");
    if (error) {
      // Phiên vừa bị hủy ở nơi khác (đăng xuất 2 lần cùng lúc) → coi như đã đăng xuất
      const daHetPhien = isAuthApiError(error) && [403, 404].includes(error.status);
      if (!daHetPhien) throw error;
    }
    return traVeDuLieu(null, 204);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/**
 * GET /api/me — hồ sơ của người đang đăng nhập: Profile + phone, gender, location (null nếu chưa có).
 * 401 chưa đăng nhập, 403 bị khóa.
 */
export async function layToiLa(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauDangNhap(request);
    if (kiemTra.loi) return kiemTra.loi;

    const hoSo = await layHoSoCaNhan(kiemTra.nguoiDung.id);
    if (!hoSo) return traVeLoi(401, "UNAUTHENTICATED", "Bạn cần đăng nhập để tiếp tục");
    return traVeDuLieu(hoSo);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/**
 * PATCH /api/me — body { full_name?, phone?, gender?, location? } (1 hoặc nhiều trường) → hồ sơ sau khi đổi.
 * Chỉ ghi các trường gửi lên; role, status, email, id trong body bị bỏ qua (BR11, BR18).
 * phone/gender/location gửi null hoặc "" = xóa. App cũ gửi { full_name } vẫn chạy như trước.
 */
export async function suaToiLa(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauDangNhap(request);
    if (kiemTra.loi) return kiemTra.loi; // 401, 403 bị khóa

    const doc = await docBodyObject(request, "{ full_name?, phone?, gender?, location? }");
    if ("loi" in doc) return doc.loi;
    const { body } = doc;

    // Kiểm tra từng trường có gửi lên (undefined = không gửi), gom lỗi lại để báo rõ ô nào sai
    const thayDoi: ThayDoiHoSo = {};
    const cacLoi: string[] = [];
    if (body.full_name !== undefined) {
      const kt = kiemTraHoTen(body.full_name);
      if ("loi" in kt) cacLoi.push(kt.loi);
      else thayDoi.full_name = kt.hoTen;
    }
    if (body.phone !== undefined) {
      const kt = kiemTraSoDienThoai(body.phone);
      if ("loi" in kt) cacLoi.push(kt.loi);
      else thayDoi.phone = kt.phone;
    }
    if (body.gender !== undefined) {
      const kt = kiemTraGioiTinh(body.gender);
      if ("loi" in kt) cacLoi.push(kt.loi);
      else thayDoi.gender = kt.gender;
    }
    if (body.location !== undefined) {
      const kt = kiemTraDiaDiem(body.location);
      if ("loi" in kt) cacLoi.push(kt.loi);
      else thayDoi.location = kt.location;
    }
    if (cacLoi.length > 0) return traVeLoi(400, "VALIDATION_ERROR", cacLoi.join(". "));
    if (Object.keys(thayDoi).length === 0) {
      return traVeLoi(400, "VALIDATION_ERROR", "Không có thông tin nào để cập nhật");
    }

    const hoSo = await capNhatHoSo(kiemTra.nguoiDung.id, thayDoi);
    if (!hoSo) return traVeLoi(401, "UNAUTHENTICATED", "Bạn cần đăng nhập để tiếp tục");
    return traVeDuLieu(hoSo);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/**
 * POST /api/me/password — body { current_password, new_password } → 200 { ok: true }.
 * Mật khẩu hiện tại sai → 400 (KHÔNG dùng 401, để App không hiểu nhầm là hết phiên).
 * Đổi xong, Supabase tự hủy MỌI phiên của tài khoản (cả access_token, refresh_token App đang dùng) →
 * App gọi lại POST /api/auth/login bằng mật khẩu mới để lấy token mới. Không ghi mật khẩu ra log.
 */
export async function doiMatKhau(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauDangNhap(request);
    if (kiemTra.loi) return kiemTra.loi; // 401, 403 bị khóa
    const nguoiDung = kiemTra.nguoiDung;

    const doc = await docBodyObject(request, "{ current_password, new_password }");
    if ("loi" in doc) return doc.loi;
    const { current_password: matKhauCu, new_password: matKhauMoi } = doc.body;

    const cacLoi: string[] = [];
    if (typeof matKhauCu !== "string" || matKhauCu === "") cacLoi.push("Vui lòng nhập mật khẩu hiện tại");
    const loiMatKhauMoi = kiemTraMatKhau(matKhauMoi, "Mật khẩu mới");
    if (loiMatKhauMoi) cacLoi.push(loiMatKhauMoi);
    if (cacLoi.length > 0 || typeof matKhauCu !== "string" || typeof matKhauMoi !== "string") {
      return traVeLoi(400, "VALIDATION_ERROR", cacLoi.join(". "));
    }
    if (matKhauMoi === matKhauCu) {
      return traVeLoi(400, "VALIDATION_ERROR", "Mật khẩu mới phải khác mật khẩu cũ");
    }

    // Xác minh mật khẩu cũ: đăng nhập thử bằng client thường (máy chủ không lưu phiên)
    const { data: dangNhapThu, error: loiDangNhap } = await taoSupabaseCongKhai().auth.signInWithPassword({
      email: nguoiDung.email,
      password: matKhauCu,
    });
    if (loiDangNhap) {
      // Supabase trả 400 (invalid_credentials) khi sai mật khẩu; lỗi khác (key máy chủ sai, mạng...) → 500
      if (laLoiNguoiDung(loiDangNhap) && loiDangNhap.status === 400) {
        return traVeLoi(400, "VALIDATION_ERROR", "Mật khẩu hiện tại không đúng");
      }
      throw loiDangNhap;
    }
    // Hủy ngay phiên vừa tạo để thử mật khẩu (không để phiên thừa trên Supabase nếu bước đổi bị lỗi)
    if (dangNhapThu.session) {
      await taoSupabaseQuanTri().auth.admin.signOut(dangNhapThu.session.access_token, "local");
    }

    const { error: loiDoi } = await taoSupabaseQuanTri().auth.admin.updateUserById(nguoiDung.id, {
      password: matKhauMoi,
    });
    if (loiDoi) {
      if (isAuthApiError(loiDoi)) {
        if (loiDoi.code === "same_password") {
          return traVeLoi(400, "VALIDATION_ERROR", "Mật khẩu mới phải khác mật khẩu cũ");
        }
        if (loiDoi.code === "weak_password") {
          return traVeLoi(400, "VALIDATION_ERROR", "Mật khẩu chưa đủ mạnh, vui lòng chọn mật khẩu khác");
        }
      }
      throw loiDoi; // mạng, Supabase sập, lỗi lạ → 500
    }
    return traVeDuLieu({ ok: true });
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
