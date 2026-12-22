import "server-only";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import type { Profile } from "@/shared/kieu-du-lieu";

// Truy vấn database cho phần tài khoản (C08, GD2-SUATK). Không có logic HTTP ở đây.

/** 6 trường Profile trả cho App/Web (không có updated_at). */
const COT_PROFILE = "id, email, full_name, role, status, created_at";

/** Profile + 3 cột của 09_ho_so_mo_rong.sql — chỉ GET/PATCH /api/me trả. */
const COT_HO_SO = `${COT_PROFILE}, phone, gender, location`;

/** Mã lỗi Postgres "cột không tồn tại": Supabase chưa chạy 09_ho_so_mo_rong.sql. */
const COT_CHUA_CO = "42703";

export type GioiTinh = "male" | "female" | "other";

/** Hồ sơ cá nhân của GET/PATCH /api/me: Profile + số điện thoại, giới tính, địa điểm (null = chưa có). */
export type HoSoCaNhan = Profile & {
  phone: string | null;
  gender: GioiTinh | null;
  location: string | null;
};

/** Các cột người dùng được tự sửa (PATCH /api/me). Không có role, status, email (BR11, BR18). */
export type ThayDoiHoSo = {
  full_name?: string;
  phone?: string | null;
  gender?: GioiTinh | null;
  location?: string | null;
};

/** Đọc 1 dòng profiles theo id (= auth.users.id). Không có → null; lỗi database → ném lỗi. */
export async function layProfileTheoId(id: string): Promise<Profile | null> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("profiles")
    .select(COT_PROFILE)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return (data as Profile | null) ?? null;
}

/**
 * Hồ sơ đầy đủ của 1 người. Không có dòng → null; lỗi database → ném lỗi.
 * Database chưa có 3 cột mới (chưa chạy 09) → trả Profile cũ kèm 3 trường null, để App không bị lỗi.
 */
export async function layHoSoCaNhan(id: string): Promise<HoSoCaNhan | null> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("profiles")
    .select(COT_HO_SO)
    .eq("id", id)
    .maybeSingle();
  if (error?.code === COT_CHUA_CO) {
    const profile = await layProfileTheoId(id);
    return profile ? { ...profile, phone: null, gender: null, location: null } : null;
  }
  if (error) throw error;
  return (data as HoSoCaNhan | null) ?? null;
}

/**
 * Sửa hồ sơ của chính người dùng (PATCH /api/me). CHỈ ghi các cột có trong thayDoi —
 * role, status, email không bao giờ lấy từ body (BR11, BR18).
 * Trả hồ sơ sau khi sửa; không có dòng → null; lỗi database → ném lỗi.
 */
export async function capNhatHoSo(id: string, thayDoi: ThayDoiHoSo): Promise<HoSoCaNhan | null> {
  // Chỉ lấy lại id: đọc hồ sơ ở bước sau để dùng chung cách xử lý "chưa chạy 09" của layHoSoCaNhan
  const { data, error } = await taoSupabaseQuanTri()
    .from("profiles")
    .update(thayDoi)
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return layHoSoCaNhan(id);
}
