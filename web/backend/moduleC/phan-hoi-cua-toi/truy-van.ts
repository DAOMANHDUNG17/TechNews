import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import type { Feedback, LoaiPhanHoi, TrangThaiPhanHoi } from "@/shared/kieu-du-lieu";

// Truy vấn database cho "Phản hồi của tôi" (C09). Không có logic HTTP ở đây.
// Client quản trị bỏ qua RLS → MỌI câu truy vấn bảng feedback đều có .eq("user_id", maNguoiDung) (BR18).
// Không trả user_id, replied_by, user_email, user_full_name (chỉ API Admin W21 có tên/email người gửi).
// COT_PHAN_HOI, DongPhanHoi, doiDong, MA_TRANG_VUOT_QUA được export để quan-ly-phan-hoi/ (W21-BE) dùng lại.

type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

/** 10 cột của Feedback + tên bài qua khóa ngoại article_id (vẫn có tên kể cả khi bài đã bị ẩn sau khi gửi). */
export const COT_PHAN_HOI =
  "id, type, title, content, article_id, status, admin_reply, replied_at, created_at, updated_at, articles(title)";

/** PostgREST: .range() bắt đầu sau dòng cuối → 416 "Requested range not satisfiable". */
export const MA_TRANG_VUOT_QUA = "PGRST103";

/** Dòng Supabase trả về: tên bài nằm trong object articles: { title }. */
export type DongPhanHoi = Omit<Feedback, "article_title" | "user_email" | "user_full_name"> & {
  articles: { title: string } | null;
};

/** articles: { title } → article_title (không để lại object articles). */
export function doiDong({ articles, ...phanHoi }: DongPhanHoi): Feedback {
  return {
    ...phanHoi,
    id: Number(phanHoi.id),
    article_id: phanHoi.article_id === null ? null : Number(phanHoi.article_id),
    article_title: articles?.title ?? null,
  };
}

export type PhanHoiGuiLen = {
  type: LoaiPhanHoi;
  /** Đã trim. */
  title: string;
  /** Đã trim. */
  content: string;
  article_id: number | null;
};

/**
 * Thêm phản hồi với user_id của người gọi. Trigger check_feedback tự đặt status = 'new', xóa admin_reply/replied_*;
 * gửi trùng content trong 1 phút → P0001 (BR16) — api.ts dựa vào lỗi này, không đọc trước rồi mới thêm.
 */
export async function themPhanHoi(maNguoiDung: string, duLieu: PhanHoiGuiLen): Promise<KetQua<{ phanHoi: Feedback }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("feedback")
    .insert({ ...duLieu, user_id: maNguoiDung })
    .select(COT_PHAN_HOI)
    .single();
  if (error) return { loi: error };
  return { loi: null, phanHoi: doiDong(data as unknown as DongPhanHoi) };
}

/**
 * Phản hồi của người gọi, mới nhất trước (created_at giảm, trùng thì id giảm → các trang không trùng/sót).
 * trangThai null = mọi trạng thái. tu/den lấy từ docPhanTrang.
 */
export async function layPhanHoiCuaToi(
  maNguoiDung: string,
  trangThai: TrangThaiPhanHoi | null,
  tu: number,
  den: number,
): Promise<KetQua<{ danhSach: Feedback[]; tong: number }>> {
  const supabase = taoSupabaseQuanTri();

  let truyVan = supabase.from("feedback").select(COT_PHAN_HOI, { count: "exact" }).eq("user_id", maNguoiDung);
  if (trangThai) truyVan = truyVan.eq("status", trangThai);
  const { data, error, count } = await truyVan
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(tu, den);

  if (error) {
    if (error.code !== MA_TRANG_VUOT_QUA) return { loi: error };
    // Trang vượt quá số trang: trả data: [] với total đúng. Lỗi 416 không kèm count → đếm lại (head: true)
    // với CÙNG bộ lọc như trên.
    let truyVanDem = supabase.from("feedback").select("id", { count: "exact", head: true }).eq("user_id", maNguoiDung);
    if (trangThai) truyVanDem = truyVanDem.eq("status", trangThai);
    const dem = await truyVanDem;
    if (dem.error) return { loi: dem.error };
    return { loi: null, danhSach: [], tong: dem.count ?? 0 };
  }

  return { loi: null, danhSach: ((data ?? []) as unknown as DongPhanHoi[]).map(doiDong), tong: count ?? 0 };
}

/** 1 phản hồi của người gọi. Không có, hoặc là của người khác → null. */
export async function layPhanHoiCuaToiTheoId(
  maNguoiDung: string,
  maPhanHoi: number,
): Promise<KetQua<{ phanHoi: Feedback | null }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("feedback")
    .select(COT_PHAN_HOI)
    .eq("user_id", maNguoiDung)
    .eq("id", maPhanHoi)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, phanHoi: data ? doiDong(data as unknown as DongPhanHoi) : null };
}

/** Bài có trong public_articles không (nháp / ẩn / danh mục ẩn / không tồn tại → false). */
export async function baiCongKhaiTonTai(maBai: number): Promise<KetQua<{ tonTai: boolean }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("public_articles")
    .select("id")
    .eq("id", maBai)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, tonTai: data !== null };
}
