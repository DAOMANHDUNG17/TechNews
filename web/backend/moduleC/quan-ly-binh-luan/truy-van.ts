import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import { taoBoLocTimKiem } from "@/backend/shared/tim-kiem";
import {
  COT_BINH_LUAN,
  doiDong,
  type BinhLuanCuaToi,
  type DongBinhLuan,
  type TrangThaiBinhLuan,
} from "@/backend/moduleC/binh-luan/truy-van";
import { MA_TRANG_VUOT_QUA } from "@/backend/moduleC/phan-hoi-cua-toi/truy-van";

// Truy vấn database cho Admin quản lý bình luận (GĐ2-BL). Không có logic HTTP ở đây.
// Bảng comments có 2 khóa ngoại tới profiles (user_id, reviewed_by) → phải ghi rõ tên khóa và đặt tên riêng.

type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

type NguoiDung = { email: string; full_name: string | null } | null;

/** Người duyệt của bình luận do hệ thống tự ẩn (chưa Admin nào đổi tay). */
const TEN_TU_DONG = "Tự động";

/** Bình luận ở API Admin = bình luận của tôi + người viết + người duyệt + kết quả lọc từ cấm. */
export type BinhLuanAdmin = BinhLuanCuaToi & {
  user_email: string;
  user_full_name: string;
  /** Họ tên Admin duyệt, trống thì email; tự ẩn → "Tự động"; chưa ai đổi → null. */
  reviewed_by_name: string | null;
  /** true = hệ thống tự ẩn, Admin chưa xem lại. Admin đổi trạng thái → false. */
  auto_hidden: boolean;
  /** Từ cấm đã khớp lúc gửi (giữ cả khi Admin đã bỏ ẩn); không có → null. */
  blocked_word: string | null;
};

const COT_BINH_LUAN_ADMIN =
  `${COT_BINH_LUAN}, auto_hidden, blocked_word, nguoi_viet:profiles!comments_user_id_fkey(email, full_name), ` +
  "nguoi_duyet:profiles!comments_reviewed_by_fkey(email, full_name)";

type DongBinhLuanAdmin = DongBinhLuan & {
  nguoi_viet: NguoiDung;
  nguoi_duyet: NguoiDung;
  auto_hidden: boolean;
  blocked_word: string | null;
};

function doiDongAdmin(dong: DongBinhLuanAdmin): BinhLuanAdmin {
  return {
    ...doiDong(dong),
    user_email: dong.nguoi_viet?.email ?? "",
    user_full_name: dong.nguoi_viet?.full_name ?? "",
    reviewed_by_name:
      dong.nguoi_duyet?.full_name?.trim() || dong.nguoi_duyet?.email || (dong.auto_hidden ? TEN_TU_DONG : null),
    auto_hidden: dong.auto_hidden,
    blocked_word: dong.blocked_word,
  };
}

export type BoLocBinhLuan = {
  /** null = mọi trạng thái. */
  trangThai: TrangThaiBinhLuan | null;
  /** true = chỉ bình luận bị tự ẩn, false = trừ chúng ra, null = không lọc. */
  tuAn: boolean | null;
  /** null = mọi bài. */
  maBai: number | null;
  /** Từ khóa đã chuẩn hóa (chuanHoaTuKhoa), tìm trong content; null = không tìm. */
  tuKhoa: string | null;
  tu: number;
  den: number;
};

/** Bình luận của mọi người theo bộ lọc, mới nhất trước (created_at giảm, trùng thì id giảm). */
export async function layBangBinhLuan(
  boLoc: BoLocBinhLuan,
): Promise<KetQua<{ danhSach: BinhLuanAdmin[]; tong: number }>> {
  const supabase = taoSupabaseQuanTri();
  const boLocTimKiem = boLoc.tuKhoa ? taoBoLocTimKiem(boLoc.tuKhoa, ["content"]) : null;

  let truyVan = supabase.from("comments").select(COT_BINH_LUAN_ADMIN, { count: "exact" });
  if (boLoc.trangThai) truyVan = truyVan.eq("status", boLoc.trangThai);
  if (boLoc.tuAn !== null) truyVan = truyVan.eq("auto_hidden", boLoc.tuAn);
  if (boLoc.maBai) truyVan = truyVan.eq("article_id", boLoc.maBai);
  if (boLocTimKiem) truyVan = truyVan.or(boLocTimKiem);
  const { data, error, count } = await truyVan
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(boLoc.tu, boLoc.den);

  if (error) {
    if (error.code !== MA_TRANG_VUOT_QUA) return { loi: error };
    // Trang vượt quá số trang → data: [] với total đúng: đếm lại với CÙNG bộ lọc như trên.
    let truyVanDem = supabase.from("comments").select("id", { count: "exact", head: true });
    if (boLoc.trangThai) truyVanDem = truyVanDem.eq("status", boLoc.trangThai);
    if (boLoc.tuAn !== null) truyVanDem = truyVanDem.eq("auto_hidden", boLoc.tuAn);
    if (boLoc.maBai) truyVanDem = truyVanDem.eq("article_id", boLoc.maBai);
    if (boLocTimKiem) truyVanDem = truyVanDem.or(boLocTimKiem);
    const dem = await truyVanDem;
    if (dem.error) return { loi: dem.error };
    return { loi: null, danhSach: [], tong: dem.count ?? 0 };
  }

  return { loi: null, danhSach: (data as unknown as DongBinhLuanAdmin[]).map(doiDongAdmin), tong: count ?? 0 };
}

/** Trạng thái hiện tại của 1 bình luận. Không có → null. */
export async function layTrangThaiBinhLuan(
  maBinhLuan: number,
): Promise<KetQua<{ trangThai: TrangThaiBinhLuan | null }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("comments")
    .select("status")
    .eq("id", maBinhLuan)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, trangThai: (data?.status as TrangThaiBinhLuan | undefined) ?? null };
}

/**
 * Đổi trạng thái, ghi người duyệt; trigger check_comment tự ghi reviewed_at, đặt auto_hidden = false
 * và chặn sai luồng (BR30).
 * Chỉ sửa khi trạng thái vẫn là trangThaiCu: 2 Admin bấm cùng lúc thì người sau không ghi đè tên người duyệt.
 * Không còn khớp (vừa bị đổi hoặc bị xóa) → null.
 */
export async function suaTrangThaiBinhLuan(
  maBinhLuan: number,
  trangThaiCu: TrangThaiBinhLuan,
  trangThaiMoi: TrangThaiBinhLuan,
  maAdmin: string,
): Promise<KetQua<{ binhLuan: BinhLuanAdmin | null }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("comments")
    .update({ status: trangThaiMoi, reviewed_by: maAdmin })
    .eq("id", maBinhLuan)
    .eq("status", trangThaiCu)
    .select(COT_BINH_LUAN_ADMIN)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, binhLuan: data ? doiDongAdmin(data as unknown as DongBinhLuanAdmin) : null };
}
