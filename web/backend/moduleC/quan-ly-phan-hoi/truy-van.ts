import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import {
  COT_PHAN_HOI,
  MA_TRANG_VUOT_QUA,
  doiDong,
  type DongPhanHoi,
} from "@/backend/moduleC/phan-hoi-cua-toi/truy-van";
import type { Feedback, LoaiPhanHoi, TrangThaiPhanHoi } from "@/shared/kieu-du-lieu";

// Truy vấn database cho Admin quản lý phản hồi (C05, C09). Không có logic HTTP ở đây.
// Admin thấy phản hồi của MỌI người dùng, kèm email + họ tên người gửi. Không trả user_id, replied_by.
// Bảng feedback có 2 khóa ngoại tới profiles (user_id, replied_by) → phải chỉ rõ khóa feedback_user_id_fkey.

type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

const COT_PHAN_HOI_ADMIN = `${COT_PHAN_HOI}, profiles!feedback_user_id_fkey(email, full_name)`;

type DongPhanHoiAdmin = DongPhanHoi & { profiles: { email: string; full_name: string | null } | null };

/** Feedback + user_email, user_full_name của người gửi (không để lại object profiles). */
function doiDongAdmin({ profiles, ...dong }: DongPhanHoiAdmin): Feedback {
  return { ...doiDong(dong), user_email: profiles?.email ?? "", user_full_name: profiles?.full_name ?? "" };
}

export type BoLocPhanHoi = {
  /** null = mọi trạng thái. */
  trangThai: TrangThaiPhanHoi | null;
  /** null = mọi loại. */
  loai: LoaiPhanHoi | null;
  /** Vị trí dòng đầu / cuối (đã gồm), tính từ 0 — lấy từ docPhanTrang. */
  tu: number;
  den: number;
};

/** Phản hồi của mọi người theo bộ lọc, mới nhất trước (created_at giảm, trùng thì id giảm). */
export async function layBangPhanHoiAdmin(boLoc: BoLocPhanHoi): Promise<KetQua<{ danhSach: Feedback[]; tong: number }>> {
  const supabase = taoSupabaseQuanTri();

  let truyVan = supabase.from("feedback").select(COT_PHAN_HOI_ADMIN, { count: "exact" });
  if (boLoc.trangThai) truyVan = truyVan.eq("status", boLoc.trangThai);
  if (boLoc.loai) truyVan = truyVan.eq("type", boLoc.loai);
  const { data, error, count } = await truyVan
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(boLoc.tu, boLoc.den);

  if (error) {
    if (error.code !== MA_TRANG_VUOT_QUA) return { loi: error };
    // Trang vượt quá số trang → data: [] với total đúng. Lỗi 416 không kèm count → đếm lại (head: true)
    // với CÙNG bộ lọc như trên.
    let truyVanDem = supabase.from("feedback").select("id", { count: "exact", head: true });
    if (boLoc.trangThai) truyVanDem = truyVanDem.eq("status", boLoc.trangThai);
    if (boLoc.loai) truyVanDem = truyVanDem.eq("type", boLoc.loai);
    const dem = await truyVanDem;
    if (dem.error) return { loi: dem.error };
    return { loi: null, danhSach: [], tong: dem.count ?? 0 };
  }

  return { loi: null, danhSach: ((data ?? []) as unknown as DongPhanHoiAdmin[]).map(doiDongAdmin), tong: count ?? 0 };
}

/** 1 phản hồi (của bất kỳ ai). Không có → null. */
export async function layPhanHoiAdminTheoId(maPhanHoi: number): Promise<KetQua<{ phanHoi: Feedback | null }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("feedback")
    .select(COT_PHAN_HOI_ADMIN)
    .eq("id", maPhanHoi)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, phanHoi: data ? doiDongAdmin(data as unknown as DongPhanHoiAdmin) : null };
}

export type ThayDoiPhanHoi = {
  status?: TrangThaiPhanHoi;
  /** Đã trim, không rỗng. Có thì ghi kèm replied_by. */
  admin_reply?: string;
};

/**
 * Cập nhật status và/hoặc admin_reply trong 1 câu update (không lưu được nửa chừng).
 * Có admin_reply → replied_by = maAdmin (BR18); trigger check_feedback tự đặt replied_at = now()
 * và vẫn chặn sai luồng BR14 (P0001). Trả bản ghi sau khi sửa, hoặc null khi không có dòng.
 */
export async function suaPhanHoi(
  maPhanHoi: number,
  thayDoi: ThayDoiPhanHoi,
  maAdmin: string,
): Promise<KetQua<{ phanHoi: Feedback | null }>> {
  const banGhi: Record<string, unknown> = {};
  if (thayDoi.status !== undefined) banGhi.status = thayDoi.status;
  if (thayDoi.admin_reply !== undefined) {
    banGhi.admin_reply = thayDoi.admin_reply;
    banGhi.replied_by = maAdmin;
  }

  const { data, error } = await taoSupabaseQuanTri()
    .from("feedback")
    .update(banGhi)
    .eq("id", maPhanHoi)
    .select(COT_PHAN_HOI_ADMIN)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, phanHoi: data ? doiDongAdmin(data as unknown as DongPhanHoiAdmin) : null };
}
