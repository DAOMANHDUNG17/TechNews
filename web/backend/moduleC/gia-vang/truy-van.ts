import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";

// Truy vấn giá vàng (BR22). Không có logic HTTP ở đây.
//   - layGiaVangDangHien: cho API công khai (chỉ đọc).
//   - các hàm còn lại: cho API quản trị (thêm, sửa, xóa, xem lịch sử).
// KHÔNG bao giờ ghi gold_price_history: trigger trg_gold_price_history tự ghi khi thêm loại vàng hoặc đổi giá,
// với recorded_by = updated_by của dòng vừa ghi (nên mọi lần thêm/sửa đều phải gửi updated_by;
// null = máy chủ tự cập nhật từ vang.today, xem dong-bo.ts).
// Xóa loại vàng → lịch sử bị xóa theo (khóa ngoại ON DELETE CASCADE).

type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

/** PostgREST báo trang vượt quá số dòng (.range quá cuối). */
const MA_TRANG_VUOT_QUA = "PGRST103";

export type DongGiaVang = {
  id: number;
  name: string;
  unit: string;
  buy_price: number;
  sell_price: number;
  updated_at: string;
};

export type DongLichSuGia = {
  gold_price_id: number;
  buy_price: number;
  sell_price: number;
  recorded_at: string;
};

/**
 * Loại vàng đang hiện (sort_order tăng rồi id tăng) + lịch sử của các loại đó
 * (recorded_at giảm rồi id giảm — dòng đầu của mỗi loại là giá hiện tại).
 * bigint đổi sang number (giá ≤ 1.000.000.000 nên không mất chính xác).
 */
export async function layGiaVangDangHien(): Promise<
  KetQua<{ danhSach: DongGiaVang[]; lichSu: DongLichSuGia[] }>
> {
  const supabase = taoSupabaseQuanTri();
  const { data, error } = await supabase
    .from("gold_prices")
    .select("id, name, unit, buy_price, sell_price, updated_at")
    .eq("is_visible", true)
    .order("sort_order", { ascending: true })
    .order("id", { ascending: true });
  if (error) return { loi: error };
  const danhSach: DongGiaVang[] = (data ?? []).map((d) => ({
    id: Number(d.id),
    name: String(d.name),
    unit: String(d.unit),
    buy_price: Number(d.buy_price),
    sell_price: Number(d.sell_price),
    updated_at: String(d.updated_at),
  }));
  if (danhSach.length === 0) return { loi: null, danhSach, lichSu: [] };

  const lichSu = await supabase
    .from("gold_price_history")
    .select("gold_price_id, buy_price, sell_price, recorded_at")
    .in("gold_price_id", danhSach.map((d) => d.id))
    .order("recorded_at", { ascending: false })
    .order("id", { ascending: false });
  if (lichSu.error) return { loi: lichSu.error };
  return {
    loi: null,
    danhSach,
    lichSu: (lichSu.data ?? []).map((d) => ({
      gold_price_id: Number(d.gold_price_id),
      buy_price: Number(d.buy_price),
      sell_price: Number(d.sell_price),
      recorded_at: String(d.recorded_at),
    })),
  };
}

// ---------------------------------------------------------------- tự cập nhật (dong-bo.ts)

export type GiaVangCoMaNguon = {
  id: number;
  unit: string;
  buy_price: number;
  sell_price: number;
  source_code: string;
};

/** Các loại vàng có gắn mã nguồn (cả đang ẩn, để lúc hiện lại đã có giá mới). */
export async function layGiaVangCoMaNguon(): Promise<KetQua<{ danhSach: GiaVangCoMaNguon[] }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("gold_prices")
    .select("id, unit, buy_price, sell_price, source_code")
    .not("source_code", "is", null)
    .order("id", { ascending: true });
  if (error) return { loi: error };
  const danhSach = (data ?? []).map((d) => ({
    id: Number(d.id),
    unit: String(d.unit),
    buy_price: Number(d.buy_price),
    sell_price: Number(d.sell_price),
    source_code: String(d.source_code),
  }));
  return { loi: null, danhSach };
}

/**
 * Ghi giá lấy từ nguồn, updated_by = null ("Tự động"). Chỉ ghi khi mã nguồn và đơn vị vẫn như lúc đọc:
 * Admin vừa bỏ mã hoặc đổi đơn vị trong lúc đang gọi nguồn → daGhi = false, không đè lên.
 */
export async function capNhatGiaTuDong(
  vang: GiaVangCoMaNguon,
  giaMua: number,
  giaBan: number,
): Promise<KetQua<{ daGhi: boolean }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("gold_prices")
    .update({ buy_price: giaMua, sell_price: giaBan, updated_by: null })
    .eq("id", vang.id)
    .eq("source_code", vang.source_code)
    .eq("unit", vang.unit)
    .select("id");
  if (error) return { loi: error };
  return { loi: null, daGhi: (data ?? []).length > 0 };
}

// ---------------------------------------------------------------- quản trị (chỉ Admin)

/** Loại vàng ở API quản trị (cả đang ẩn). */
export type GoldPriceAdmin = {
  id: number;
  name: string;
  unit: string;
  buy_price: number;
  sell_price: number;
  sort_order: number;
  is_visible: boolean;
  /** Mã của vang.today: giá tự cập nhật. null = Admin nhập tay. */
  source_code: string | null;
  updated_at: string;
  /** Họ tên người sửa gần nhất; không có tên thì email; giá do máy chủ tự cập nhật thì "Tự động". */
  updated_by_name: string | null;
};

export type DongLichSuAdmin = {
  id: number;
  buy_price: number;
  sell_price: number;
  recorded_at: string;
  recorded_by_name: string | null;
};

/** Bảng gold_prices chỉ có 1 khóa ngoại tới profiles (updated_by), vẫn ghi rõ tên khóa cho dễ đọc. */
const COT_GIA_VANG_ADMIN =
  "id, name, unit, buy_price, sell_price, sort_order, is_visible, source_code, updated_at, " +
  "nguoi_sua:profiles!gold_prices_updated_by_fkey(full_name, email)";
const COT_LICH_SU_ADMIN =
  "id, buy_price, sell_price, recorded_at, nguoi_ghi:profiles!gold_price_history_recorded_by_fkey(full_name, email)";

type NguoiNhung = { full_name: string | null; email: string | null } | null;

/** Tên hiện thay cho người khi giá do máy chủ tự cập nhật. */
const TU_DONG = "Tự động";

/** Họ tên (đã trim) → email → null. */
function tenNguoi(nguoi: NguoiNhung): string | null {
  const ten = nguoi?.full_name?.trim();
  if (ten) return ten;
  return nguoi?.email || null;
}

type DongGiaVangAdmin = {
  id: number | string;
  name: string;
  unit: string;
  buy_price: number | string;
  sell_price: number | string;
  sort_order: number;
  is_visible: boolean;
  source_code: string | null;
  updated_at: string;
  nguoi_sua: NguoiNhung;
};

function doiDongAdmin(d: DongGiaVangAdmin): GoldPriceAdmin {
  return {
    id: Number(d.id),
    name: d.name,
    unit: d.unit,
    buy_price: Number(d.buy_price),
    sell_price: Number(d.sell_price),
    sort_order: d.sort_order,
    is_visible: d.is_visible,
    source_code: d.source_code,
    updated_at: d.updated_at,
    updated_by_name: d.source_code && !d.nguoi_sua ? TU_DONG : tenNguoi(d.nguoi_sua),
  };
}

export type GiaVangMoi = {
  name: string;
  unit: string;
  buy_price: number;
  sell_price: number;
  sort_order: number;
  is_visible: boolean;
  source_code: string | null;
  updated_by: string;
};

/** Các cột được đổi bằng PATCH; updated_by luôn có (Admin đang sửa). */
export type ThayDoiGiaVang = Partial<Omit<GiaVangMoi, "updated_by">> & { updated_by: string };

/** Mọi loại vàng (cả đang ẩn), sắp sort_order tăng rồi id tăng. */
export async function layTatCaGiaVangAdmin(): Promise<KetQua<{ danhSach: GoldPriceAdmin[] }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("gold_prices")
    .select(COT_GIA_VANG_ADMIN)
    .order("sort_order", { ascending: true })
    .order("id", { ascending: true });
  if (error) return { loi: error };
  return { loi: null, danhSach: ((data ?? []) as unknown as DongGiaVangAdmin[]).map(doiDongAdmin) };
}

/** 1 loại vàng theo id. Không có → null. */
export async function layGiaVangTheoId(id: number): Promise<KetQua<{ giaVang: GoldPriceAdmin | null }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("gold_prices")
    .select(COT_GIA_VANG_ADMIN)
    .eq("id", id)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, giaVang: data ? doiDongAdmin(data as unknown as DongGiaVangAdmin) : null };
}

/** Thêm loại vàng. Trùng tên / trùng mã nguồn → 23505 (gold_prices_name_uq / gold_prices_source_code_uq). Trigger tự ghi 1 dòng lịch sử. */
export async function themGiaVang(moi: GiaVangMoi): Promise<KetQua<{ giaVang: GoldPriceAdmin }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("gold_prices")
    .insert(moi)
    .select(COT_GIA_VANG_ADMIN)
    .single();
  if (error) return { loi: error };
  return { loi: null, giaVang: doiDongAdmin(data as unknown as DongGiaVangAdmin) };
}

/** Sửa loại vàng. Không có id → null. Trigger chỉ ghi lịch sử khi buy_price/sell_price thật sự đổi. */
export async function suaGiaVang(id: number, thayDoi: ThayDoiGiaVang): Promise<KetQua<{ giaVang: GoldPriceAdmin | null }>> {
  const { data, error } = await taoSupabaseQuanTri()
    .from("gold_prices")
    .update(thayDoi)
    .eq("id", id)
    .select(COT_GIA_VANG_ADMIN)
    .maybeSingle();
  if (error) return { loi: error };
  return { loi: null, giaVang: data ? doiDongAdmin(data as unknown as DongGiaVangAdmin) : null };
}

/** Xóa loại vàng (lịch sử xóa theo nhờ cascade). daXoa = false khi không có id. */
export async function xoaGiaVang(id: number): Promise<KetQua<{ daXoa: boolean }>> {
  const { data, error } = await taoSupabaseQuanTri().from("gold_prices").delete().eq("id", id).select("id");
  if (error) return { loi: error };
  return { loi: null, daXoa: (data ?? []).length > 0 };
}

/** Lịch sử giá của 1 loại vàng, mới nhất trước (recorded_at giảm rồi id giảm), có phân trang. */
export async function layLichSuGiaAdmin(
  id: number,
  tu: number,
  den: number,
): Promise<KetQua<{ danhSach: DongLichSuAdmin[]; tong: number }>> {
  const supabase = taoSupabaseQuanTri();
  const { data, error, count } = await supabase
    .from("gold_price_history")
    .select(COT_LICH_SU_ADMIN, { count: "exact" })
    .eq("gold_price_id", id)
    .order("recorded_at", { ascending: false })
    .order("id", { ascending: false })
    .range(tu, den);
  if (error) {
    if (error.code !== MA_TRANG_VUOT_QUA) return { loi: error };
    // Trang vượt quá → data: [] với total đúng (lỗi 416 không kèm count nên đếm lại)
    const dem = await supabase
      .from("gold_price_history")
      .select("id", { count: "exact", head: true })
      .eq("gold_price_id", id);
    if (dem.error) return { loi: dem.error };
    return { loi: null, danhSach: [], tong: dem.count ?? 0 };
  }
  type DongLichSu = {
    id: number | string;
    buy_price: number | string;
    sell_price: number | string;
    recorded_at: string;
    nguoi_ghi: NguoiNhung;
  };
  const danhSach = ((data ?? []) as unknown as DongLichSu[]).map((d) => ({
    id: Number(d.id),
    buy_price: Number(d.buy_price),
    sell_price: Number(d.sell_price),
    recorded_at: d.recorded_at,
    recorded_by_name: d.nguoi_ghi ? tenNguoi(d.nguoi_ghi) : TU_DONG,
  }));
  return { loi: null, danhSach, tong: count ?? 0 };
}
