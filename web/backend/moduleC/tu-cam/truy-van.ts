import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";

// Truy vấn database cho danh sách từ cấm (GĐ2-LOC). Không có logic HTTP ở đây.
// word_normalized do database tự sinh (chuan_hoa_binh_luan) và là UNIQUE → trùng sau chuẩn hóa báo lỗi 23505.

type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

export type TuCam = {
  id: number;
  word: string;
  /** Họ tên Admin thêm, trống thì email; từ mẫu trong file SQL → null. */
  created_by_name: string | null;
  created_at: string;
};

const COT_TU_CAM = "id, word, created_at, profiles!banned_words_created_by_fkey(email, full_name)";

type DongTuCam = {
  id: number;
  word: string;
  created_at: string;
  profiles: { email: string; full_name: string | null } | null;
};

function doiDong(dong: DongTuCam): TuCam {
  return {
    id: Number(dong.id),
    word: dong.word,
    created_by_name: dong.profiles?.full_name?.trim() || dong.profiles?.email || null,
    created_at: dong.created_at,
  };
}

/** Mọi từ cấm, mới nhất trước. */
export async function layTatCaTuCam(): Promise<KetQua<{ danhSach: TuCam[] }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("banned_words")
    .select(COT_TU_CAM)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (error) return { loi: error };
  return { loi: null, danhSach: (data as unknown as DongTuCam[]).map(doiDong) };
}

export async function themTuCam(tu: string, maAdmin: string): Promise<KetQua<{ tuCam: TuCam }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("banned_words")
    .insert({ word: tu, created_by: maAdmin })
    .select(COT_TU_CAM)
    .single();
  if (error) return { loi: error };
  return { loi: null, tuCam: doiDong(data as unknown as DongTuCam) };
}

/** Xóa 1 từ. daXoa = false khi không có từ này. */
export async function xoaTuCam(id: number): Promise<KetQua<{ daXoa: boolean }>> {
  const { data, error } = await taoSupabaseQuanTri().from("banned_words").delete().eq("id", id).select("id");
  if (error) return { loi: error };
  return { loi: null, daXoa: data.length > 0 };
}
