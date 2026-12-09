import "server-only";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import type { Profile } from "@/shared/kieu-du-lieu";

// Truy vấn database cho phần tài khoản (C08). Không có logic HTTP ở đây.

/** Đọc 1 dòng profiles theo id (= auth.users.id). Không có → null; lỗi database → ném lỗi. */
export async function layProfileTheoId(id: string): Promise<Profile | null> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("profiles")
    .select("id, email, full_name, role, status, created_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return (data as Profile | null) ?? null;
}
