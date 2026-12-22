import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";
import { taoBoLocTimKiem } from "@/backend/shared/tim-kiem";
import type { Profile, TrangThaiTaiKhoan, VaiTro } from "@/shared/kieu-du-lieu";

// Truy vấn database cho Admin quản lý tài khoản (C06). Không có logic HTTP ở đây.
// Chỉ đọc / đổi profiles.status. Không đổi role (BR11), không xóa tài khoản; khóa không đụng dữ liệu cũ (BR12).

type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

/** Đúng 6 trường Profile — không lấy updated_at. */
const COT_PROFILE = "id, email, full_name, role, status, created_at";

/** Cột tìm kiếm ?q= — email hoặc họ tên. */
const COT_TIM_KIEM = ["email", "full_name"];

/** PostgREST: .range() bắt đầu sau dòng cuối → 416 "Requested range not satisfiable". */
const MA_TRANG_VUOT_QUA = "PGRST103";

export type BoLocTaiKhoan = {
  /** Từ khóa đã chuẩn hóa (chuanHoaTuKhoa); null = không tìm. */
  tuKhoa: string | null;
  /** null = mọi vai trò. */
  vaiTro: VaiTro | null;
  /** null = mọi trạng thái. */
  trangThai: TrangThaiTaiKhoan | null;
  /** Vị trí dòng đầu / cuối (đã gồm), tính từ 0 — lấy từ docPhanTrang. */
  tu: number;
  den: number;
};

/** Tài khoản theo bộ lọc, mới tạo trước (created_at giảm, trùng thì id giảm). tong = đếm theo bộ lọc. */
export async function layBangTaiKhoan(boLoc: BoLocTaiKhoan): Promise<KetQua<{ danhSach: Profile[]; tong: number }>> {
  const supabase = taoSupabaseQuanTri();
  const boLocTimKiem = boLoc.tuKhoa ? taoBoLocTimKiem(boLoc.tuKhoa, COT_TIM_KIEM) : null;

  let truyVan = supabase.from("profiles").select(COT_PROFILE, { count: "exact" });
  if (boLoc.vaiTro) truyVan = truyVan.eq("role", boLoc.vaiTro);
  if (boLoc.trangThai) truyVan = truyVan.eq("status", boLoc.trangThai);
  if (boLocTimKiem) truyVan = truyVan.or(boLocTimKiem);
  const { data, error, count } = await truyVan
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(boLoc.tu, boLoc.den);

  if (error) {
    if (error.code !== MA_TRANG_VUOT_QUA) return { loi: error };
    // Trang vượt quá số trang → data: [] với total đúng. Lỗi 416 không kèm count → đếm lại (head: true)
    // với CÙNG bộ lọc như trên.
    let truyVanDem = supabase.from("profiles").select("id", { count: "exact", head: true });
    if (boLoc.vaiTro) truyVanDem = truyVanDem.eq("role", boLoc.vaiTro);
    if (boLoc.trangThai) truyVanDem = truyVanDem.eq("status", boLoc.trangThai);
    if (boLocTimKiem) truyVanDem = truyVanDem.or(boLocTimKiem);
    const dem = await truyVanDem;
    if (dem.error) return { loi: dem.error };
    return { loi: null, danhSach: [], tong: dem.count ?? 0 };
  }

  return { loi: null, danhSach: (data ?? []) as Profile[], tong: count ?? 0 };
}

/** 1 tài khoản theo id. Không có → null. */
export async function layTaiKhoanTheoId(maTaiKhoan: string): Promise<KetQua<{ taiKhoan: Profile | null }>> {
  const { data, error } = await taoSupabaseQuanTri().from("profiles").select(COT_PROFILE).eq("id", maTaiKhoan).maybeSingle();
  if (error) return { loi: error };
  return { loi: null, taiKhoan: (data as Profile | null) ?? null };
}

/** Chỉ đổi status. Trả profile sau khi đổi, hoặc null khi không có dòng. */
export async function doiTrangThaiTaiKhoan(
  maTaiKhoan: string,
  trangThai: TrangThaiTaiKhoan,
): Promise<KetQua<{ taiKhoan: Profile | null }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("profiles")
    .update({ status: trangThai })
    .eq("id", maTaiKhoan)
    .select(COT_PROFILE)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, taiKhoan: (data as Profile | null) ?? null };
}
