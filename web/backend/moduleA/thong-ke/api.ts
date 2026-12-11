import "server-only";
import { doiLoiDatabase, traVeDuLieu, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { yeuCauAdmin } from "@/backend/shared/xac-thuc";
import { layTatCaDanhMuc } from "@/backend/moduleA/danh-muc/truy-van";
import { laySoLieuTong } from "@/backend/moduleA/thong-ke/truy-van";
import type { AdminStats } from "@/shared/kieu-du-lieu";

// API thống kê (A09) — trang đầu Website Admin (W12). Chỉ Admin (BR17).
//   GET /api/admin/stats → { data: AdminStats }
// 6 số tổng đọc từ view admin_stats; articles_by_category dùng lại layTatCaDanhMuc() của W07
// (mọi danh mục kể cả ẩn / 0 bài, cùng thứ tự trang Danh mục, article_count đếm mọi trạng thái bài).

/** GET /api/admin/stats. Không có tham số; query string lạ bỏ qua. */
export async function layThongKe(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    // 2 lần đọc độc lập → chạy song song
    const [tong, danhMuc] = await Promise.all([laySoLieuTong(), layTatCaDanhMuc()]);
    if (tong.loi) return doiLoiDatabase(tong.loi);
    if (danhMuc.loi) return doiLoiDatabase(danhMuc.loi);

    const thongKe: AdminStats = {
      ...tong.soLieu,
      articles_by_category: danhMuc.danhSach.map((dm) => ({
        category_id: Number(dm.id),
        category_name: dm.name,
        count: Number(dm.article_count ?? 0),
      })),
    };
    return traVeDuLieu(thongKe);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
