import "server-only";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import type { Profile } from "@/shared/kieu-du-lieu";

// Truy vấn database cho phần tài khoản (C08). Không có logic HTTP ở đây.

/** 6 trường Profile trả cho App/Web (không có updated_at). */
const COT_PROFILE = "id, email, full_name, role, status, created_at";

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
 * Đổi họ tên của chính người dùng (PATCH /api/me). CHỈ ghi cột full_name —
 * role, status, email không bao giờ lấy từ body (BR11, BR18).
 * Trả Profile sau khi đổi; không có dòng → null; lỗi database → ném lỗi.
 */
export async function capNhatHoTen(id: string, hoTen: string): Promise<Profile | null> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("profiles")
    .update({ full_name: hoTen })
    .eq("id", id)
    .select(COT_PROFILE)
    .maybeSingle();
  if (error) throw error;
  return (data as Profile | null) ?? null;
}
