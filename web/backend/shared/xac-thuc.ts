import "server-only";
import { isAuthApiError, isAuthSessionMissingError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import { traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import type { Profile } from "@/shared/kieu-du-lieu";

// Chốt chặn quyền cho mọi API (Website Admin và App Android).
// Không API nào tự đọc header Authorization; luôn gọi yeuCauDangNhap hoặc yeuCauAdmin.
//
// Cách dùng thống nhất:
//   const kiemTra = await yeuCauAdmin(request);
//   if (kiemTra.loi) return kiemTra.loi;     // Response 401/403 có sẵn
//   const nguoiDung = kiemTra.nguoiDung;     // dùng nguoiDung.id cho created_by/updated_by (BR18)

export type KetQuaKiemTra =
  | { nguoiDung: Profile; loi?: undefined }
  | { loi: Response; nguoiDung?: undefined };

/** Đọc token từ header "Authorization: Bearer <token>"; thiếu hoặc sai dạng → null. */
function docToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  const khop = header?.trim().match(/^Bearer\s+(\S+)$/i);
  return khop ? khop[1] : null;
}

/**
 * Trả Profile của người gọi, hoặc null nếu: thiếu/sai dạng header, token sai/hết hạn, không có profile.
 * Lỗi không lường trước (Supabase sập, mất mạng) → ném lỗi, KHÔNG trả null (để thành 500, không thành 401).
 */
export async function layNguoiDung(request: Request): Promise<Profile | null> {
  const token = docToken(request);
  if (!token) return null;

  const supabase = taoSupabaseQuanTri();
  const { data: xacMinh, error: loiXacMinh } = await supabase.auth.getUser(token);
  if (loiXacMinh) {
    // AuthApiError = Supabase Auth trả lời 4xx (token sai, hết hạn) → chưa đăng nhập.
    // AuthSessionMissingError = phiên của token đã bị hủy (đã đăng xuất) → cũng là chưa đăng nhập.
    // Lỗi khác (mạng, 5xx) → ném ra cho nơi gọi trả 500.
    if (isAuthApiError(loiXacMinh) || isAuthSessionMissingError(loiXacMinh)) return null;
    throw loiXacMinh;
  }

  const { data: profile, error: loiProfile } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, status, created_at")
    .eq("id", xacMinh.user.id)
    .maybeSingle();
  if (loiProfile) throw loiProfile;
  return (profile as Profile | null) ?? null;
}

/** Bắt buộc đăng nhập: chưa đăng nhập → 401, bị khóa → 403 ACCOUNT_LOCKED (BR12). */
export async function yeuCauDangNhap(request: Request): Promise<KetQuaKiemTra> {
  try {
    const nguoiDung = await layNguoiDung(request);
    if (!nguoiDung) {
      return { loi: traVeLoi(401, "UNAUTHENTICATED", "Bạn cần đăng nhập để tiếp tục") };
    }
    if (nguoiDung.status === "locked") {
      return { loi: traVeLoi(403, "ACCOUNT_LOCKED", "Tài khoản đã bị khóa") };
    }
    return { nguoiDung };
  } catch (loi) {
    return { loi: xuLyLoiKhongLuongTruoc(loi) };
  }
}

/** Bắt buộc là Admin: như yeuCauDangNhap + không phải admin → 403 FORBIDDEN (BR17). */
export async function yeuCauAdmin(request: Request): Promise<KetQuaKiemTra> {
  const kiemTra = await yeuCauDangNhap(request);
  if (kiemTra.loi) return kiemTra;
  if (kiemTra.nguoiDung.role !== "admin") {
    return { loi: traVeLoi(403, "FORBIDDEN", "Bạn không có quyền quản trị") };
  }
  return kiemTra;
}
