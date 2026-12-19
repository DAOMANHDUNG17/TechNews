import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";

// Truy vấn bảng exchange_rates cho API Tỷ giá (BR20). Không có logic HTTP ở đây.
// Ghi bằng client quản trị (bảng chỉ cho service_role ghi). KHÔNG gửi prev_rate_vnd:
// trigger keep_prev_rate tự chuyển giá cũ sang prev_rate_vnd khi rate_vnd đổi.

type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

export type DongTyGia = {
  code: string;
  rate_vnd: number;
  prev_rate_vnd: number | null;
  source_updated_at: string;
};

/** Giá mới lấy từ nguồn, chuẩn bị upsert. */
export type TyGiaMoi = { code: string; rate_vnd: number; source_updated_at: string };

/** Đọc tỷ giá của các mã cần (thứ tự do api.ts tự sắp theo hằng). */
export async function docTyGia(cacMa: string[]): Promise<KetQua<{ danhSach: DongTyGia[] }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("exchange_rates")
    .select("code, rate_vnd, prev_rate_vnd, source_updated_at")
    .in("code", cacMa);
  if (error) return { loi: error };
  // numeric có thể về dạng chuỗi → đổi sang number
  const danhSach = (data ?? []).map((d) => ({
    code: String(d.code),
    rate_vnd: Number(d.rate_vnd),
    prev_rate_vnd: d.prev_rate_vnd === null ? null : Number(d.prev_rate_vnd),
    source_updated_at: String(d.source_updated_at),
  }));
  return { loi: null, danhSach };
}

/** Upsert theo code. Dòng đã có → UPDATE (trigger giữ giá cũ); dòng mới → INSERT (prev = null). */
export async function ghiTyGia(danhSach: TyGiaMoi[]): Promise<{ loi: PostgrestError | null }> {
  const { error } = await taoSupabaseQuanTri().from("exchange_rates").upsert(danhSach, { onConflict: "code" });
  return { loi: error };
}
