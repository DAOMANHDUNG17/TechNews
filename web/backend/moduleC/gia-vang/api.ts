import "server-only";
import { doiLoiDatabase, traVeDuLieu, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { thuDongBoGiaVang } from "@/backend/moduleC/gia-vang/dong-bo";
import { layGiaVangDangHien, type DongLichSuGia } from "@/backend/moduleC/gia-vang/truy-van";

// API Giá vàng công khai (GĐ2 – Tiện ích, BR22) — không cần đăng nhập, cho App Android.
//   GET /api/utilities/gold-prices → [{ id, name, unit, buy_price, sell_price, buy_change, sell_change, updated_at }]
// Chỉ loại đang hiện (is_visible), theo sort_order. Chênh lệch = giá hiện tại − giá ở lần ghi lịch sử
// ngay trước (dòng lịch sử thứ 2 gần nhất; dòng mới nhất chính là giá hiện tại). Chưa có lần trước → null.
// Trước khi đọc: loại có mã nguồn được tự cập nhật từ vang.today (tối đa 15 phút/lần, lỗi thì dùng giá đang lưu).

/** GET /api/utilities/gold-prices. Không có loại nào → []. */
export async function layGiaVang(): Promise<Response> {
  try {
    await thuDongBoGiaVang();
    const ketQua = await layGiaVangDangHien();
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);

    // Gom lịch sử theo loại vàng (đã sắp mới nhất trước)
    const theoLoai = new Map<number, DongLichSuGia[]>();
    for (const dong of ketQua.lichSu) {
      const ds = theoLoai.get(dong.gold_price_id) ?? [];
      ds.push(dong);
      theoLoai.set(dong.gold_price_id, ds);
    }

    return traVeDuLieu(
      ketQua.danhSach.map((vang) => {
        const lichSu = theoLoai.get(vang.id) ?? [];
        const lanTruoc = lichSu[1]; // dòng thứ 2 gần nhất
        return {
          id: vang.id,
          name: vang.name,
          unit: vang.unit,
          buy_price: vang.buy_price,
          sell_price: vang.sell_price,
          buy_change: lanTruoc ? vang.buy_price - lanTruoc.buy_price : null,
          sell_change: lanTruoc ? vang.sell_price - lanTruoc.sell_price : null,
          // Lúc đổi giá gần nhất; không có lịch sử thì dùng lúc sửa loại vàng
          updated_at: lichSu[0]?.recorded_at ?? vang.updated_at,
        };
      }),
    );
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
