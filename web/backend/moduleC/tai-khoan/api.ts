import "server-only";
import { isAuthApiError } from "@supabase/supabase-js";
import { taoSupabaseCongKhai } from "@/backend/shared/supabase-may-chu";
import { traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { yeuCauDangNhap } from "@/backend/shared/xac-thuc";
import { layProfileTheoId } from "@/backend/moduleC/tai-khoan/truy-van";
import type { KetQuaDangNhap } from "@/shared/kieu-du-lieu";

// API tài khoản (C08 phần 1): POST /api/auth/login, GET /api/me.
// Phần còn lại (register, refresh, logout, PATCH /api/me) làm ở W19.

const DINH_DANG_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Supabase trả expires_at là số giây kể từ 1970. Contract quy định mọi ngày giờ là
 * chuỗi ISO 8601 UTC, nên đổi sang dạng "2026-12-09T10:00:00Z" (bỏ phần mili giây cho gọn).
 */
function doiGiayThanhIso(soGiay: number): string {
  return new Date(soGiay * 1000).toISOString().replace(/\.\d{3}Z$/, "Z");
}

/**
 * POST /api/auth/login — body { email, password }.
 * Không kiểm tra role ở đây: App Android dùng chung; Website tự chặn tài khoản không phải admin (W05).
 */
export async function dangNhap(request: Request): Promise<Response> {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return traVeLoi(400, "VALIDATION_ERROR", "Dữ liệu gửi lên phải là JSON hợp lệ");
    }
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return traVeLoi(400, "VALIDATION_ERROR", "Dữ liệu gửi lên phải là JSON dạng { email, password }");
    }
    const { email: emailGoc, password } = body as Record<string, unknown>;

    // Kiểm tra từng ô, gom lỗi lại để báo rõ ô nào sai
    const cacLoi: string[] = [];
    const email = typeof emailGoc === "string" ? emailGoc.trim().toLowerCase() : "";
    if (!email) cacLoi.push("Vui lòng nhập email");
    else if (!DINH_DANG_EMAIL.test(email)) cacLoi.push("Email không đúng định dạng");
    if (typeof password !== "string" || password === "") cacLoi.push("Vui lòng nhập mật khẩu");
    if (cacLoi.length > 0 || typeof password !== "string") {
      return traVeLoi(400, "VALIDATION_ERROR", cacLoi.join(". "));
    }

    const { data, error } = await taoSupabaseCongKhai().auth.signInWithPassword({ email, password });
    if (error) {
      // AuthApiError = Supabase Auth từ chối (sai email/mật khẩu...). Không nói rõ sai ô nào.
      if (isAuthApiError(error)) {
        return traVeLoi(401, "UNAUTHENTICATED", "Email hoặc mật khẩu không đúng");
      }
      throw error; // mạng, Supabase sập → 500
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

    const hetHanGiay = phien.expires_at ?? Math.floor(Date.now() / 1000) + phien.expires_in;
    const ketQua: KetQuaDangNhap = {
      access_token: phien.access_token,
      refresh_token: phien.refresh_token,
      expires_at: doiGiayThanhIso(hetHanGiay),
      user,
    };
    return traVeDuLieu(ketQua);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/** GET /api/me — trả Profile của người đang đăng nhập (401 chưa đăng nhập, 403 bị khóa). */
export async function layToiLa(request: Request): Promise<Response> {
  const kiemTra = await yeuCauDangNhap(request);
  if (kiemTra.loi) return kiemTra.loi;
  return traVeDuLieu(kiemTra.nguoiDung);
}
