import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { taoSupabaseQuanTri } from "@/backend/shared/supabase-may-chu";

// Truy vấn giá vàng (BR22). Không có logic HTTP ở đây. Chỉ ĐỌC gold_prices, gold_price_history.
// Lịch sử do trigger trg_gold_price_history tự ghi khi thêm loại vàng hoặc đổi giá.
// (Hàm quản trị giá vàng sẽ thêm vào file này ở task sau.)

type KetQua<T> = ({ loi: null } & T) | { loi: PostgrestError };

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
