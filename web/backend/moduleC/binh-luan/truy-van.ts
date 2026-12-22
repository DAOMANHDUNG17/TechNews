import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import { MA_TRANG_VUOT_QUA } from "@/backend/moduleC/phan-hoi-cua-toi/truy-van";

// Truy vấn database cho Bình luận: công khai và của tôi (GĐ2-BL). Không có logic HTTP ở đây.
// Client quản trị bỏ qua RLS → truy vấn công khai luôn lọc status = 'approved' (BR30),
// truy vấn "của tôi" luôn có .eq("user_id", maNguoiDung) (BR34).
// Kiểu, danh sách trạng thái, COT_BINH_LUAN, doiDong được export để quan-ly-binh-luan/ dùng lại.

type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

export const TRANG_THAI_BINH_LUAN = ["pending", "approved", "hidden"] as const;
export type TrangThaiBinhLuan = (typeof TRANG_THAI_BINH_LUAN)[number];

/** Bình luận ở API công khai: không có email, không có mã người viết (BR33). */
export type BinhLuanCongKhai = { id: number; content: string; author_name: string; created_at: string };

/** Kết quả POST /api/me/comments. */
export type BinhLuanVuaGui = {
  id: number;
  article_id: number;
  content: string;
  status: TrangThaiBinhLuan;
  created_at: string;
};

/** Bình luận của tôi. article_title có cả khi bài nay đã ẩn. */
export type BinhLuanCuaToi = BinhLuanVuaGui & { article_title: string; reviewed_at: string | null };

export const COT_BINH_LUAN = "id, article_id, content, status, created_at, reviewed_at, articles(title)";

/** Dòng Supabase trả về: tên bài nằm trong object articles: { title }. */
export type DongBinhLuan = Omit<BinhLuanCuaToi, "article_title"> & { articles: { title: string } | null };

/** articles: { title } → article_title. */
export function doiDong(dong: DongBinhLuan): BinhLuanCuaToi {
  return {
    id: Number(dong.id),
    article_id: Number(dong.article_id),
    article_title: dong.articles?.title ?? "",
    content: dong.content,
    status: dong.status,
    created_at: dong.created_at,
    reviewed_at: dong.reviewed_at,
  };
}

/** Bình luận đã duyệt của 1 bài, mới nhất trước. tong = số bình luận đã duyệt (số trên nút Bình luận của App). */
export async function layBinhLuanDaDuyet(
  maBai: number,
  tu: number,
  den: number,
): Promise<KetQua<{ danhSach: BinhLuanCongKhai[]; tong: number }>> {
  const supabase = taoSupabaseQuanTri();
  // 2 khóa ngoại tới profiles (user_id, reviewed_by) → phải ghi rõ tên khóa. Chỉ đọc full_name, không đọc email.
  const { data, error, count } = await supabase
    .from("comments")
    .select("id, content, created_at, profiles!comments_user_id_fkey(full_name)", { count: "exact" })
    .eq("article_id", maBai)
    .eq("status", "approved")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(tu, den);

  if (error) {
    if (error.code !== MA_TRANG_VUOT_QUA) return { loi: error };
    // Trang vượt quá số trang → data: [] với total đúng. Lỗi 416 không kèm count → đếm lại cùng bộ lọc.
    const dem = await supabase
      .from("comments")
      .select("id", { count: "exact", head: true })
      .eq("article_id", maBai)
      .eq("status", "approved");
    if (dem.error) return { loi: dem.error };
    return { loi: null, danhSach: [], tong: dem.count ?? 0 };
  }

  const cacDong = data as unknown as {
    id: number;
    content: string;
    created_at: string;
    profiles: { full_name: string | null } | null;
  }[];
  const danhSach = cacDong.map((dong) => ({
    id: Number(dong.id),
    content: dong.content,
    author_name: dong.profiles?.full_name?.trim() || "Người dùng", // BR33
    created_at: dong.created_at,
  }));
  return { loi: null, danhSach, tong: count ?? 0 };
}

/**
 * Thêm bình luận với user_id của người gọi. Trigger check_comment so từ cấm rồi tự đặt status = 'approved'
 * hoặc 'hidden' (BR30, file 08_loc_tu_cam.sql) → đọc lại status sau khi thêm, không tự đoán;
 * gửi trùng nội dung trong 1 phút → P0001 có "BR32" — api.ts dựa vào lỗi này, không đọc trước rồi mới thêm.
 */
export async function themBinhLuan(
  maNguoiDung: string,
  maBai: number,
  noiDung: string,
): Promise<KetQua<{ binhLuan: BinhLuanVuaGui }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("comments")
    .insert({ user_id: maNguoiDung, article_id: maBai, content: noiDung })
    .select("id, article_id, content, status, created_at")
    .single();
  if (error) return { loi: error };
  const dong = data as BinhLuanVuaGui;
  return { loi: null, binhLuan: { ...dong, id: Number(dong.id), article_id: Number(dong.article_id) } };
}

/** Bình luận của người gọi, mới nhất trước. trangThai null = mọi trạng thái. */
export async function layBinhLuanCuaToi(
  maNguoiDung: string,
  trangThai: TrangThaiBinhLuan | null,
  tu: number,
  den: number,
): Promise<KetQua<{ danhSach: BinhLuanCuaToi[]; tong: number }>> {
  const supabase = taoSupabaseQuanTri();

  let truyVan = supabase.from("comments").select(COT_BINH_LUAN, { count: "exact" }).eq("user_id", maNguoiDung);
  if (trangThai) truyVan = truyVan.eq("status", trangThai);
  const { data, error, count } = await truyVan
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(tu, den);

  if (error) {
    if (error.code !== MA_TRANG_VUOT_QUA) return { loi: error };
    let truyVanDem = supabase.from("comments").select("id", { count: "exact", head: true }).eq("user_id", maNguoiDung);
    if (trangThai) truyVanDem = truyVanDem.eq("status", trangThai);
    const dem = await truyVanDem;
    if (dem.error) return { loi: dem.error };
    return { loi: null, danhSach: [], tong: dem.count ?? 0 };
  }

  return { loi: null, danhSach: (data as unknown as DongBinhLuan[]).map(doiDong), tong: count ?? 0 };
}
