import "server-only";
import { doiLoiDatabase, traVeDuLieu, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { yeuCauAdmin } from "@/backend/shared/xac-thuc";
import { ngayVietNam } from "@/backend/moduleA/ngay-viet-nam";
import {
  demBinhLuanChoDuyet,
  demLuotThichTheoBai,
  demNguoiDocTheoBai,
  layTenBai,
  type SoTheoBai,
} from "@/backend/moduleA/thong-ke-tuong-tac/truy-van";

// API Thống kê tương tác (GĐ2-BL, R25) — Website Admin: khối ở trang Thống kê và chuông Thông báo. Chỉ Admin (BR17).
//   GET /api/admin/stats/interactions → { top_read_7d, top_liked, pending_comments }
// API thống kê cũ /api/admin/stats (thong-ke/) giữ nguyên.

const SO_BAI_TOP = 5;
const SO_NGAY = 7;
const MOT_NGAY_MS = 24 * 60 * 60 * 1000;

/** Các bài có số lớn nhất: giảm dần, bằng nhau thì article_id nhỏ trước. */
function layBaiDungDau(soTheoBai: SoTheoBai): [maBai: number, so: number][] {
  return [...soTheoBai].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, SO_BAI_TOP);
}

/** GET /api/admin/stats/interactions. Không có tham số; query string lạ bỏ qua. */
export async function layThongKeTuongTac(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    // 7 ngày gồm cả hôm nay: từ hôm nay − 6. Việt Nam không đổi giờ mùa nên lùi 24 giờ = lùi đúng 1 ngày.
    const bayGio = new Date();
    const tuNgay = ngayVietNam(new Date(bayGio.getTime() - (SO_NGAY - 1) * MOT_NGAY_MS));

    // 3 phần độc lập → chạy song song
    const [nguoiDoc, luotThich, choDuyet] = await Promise.all([
      demNguoiDocTheoBai(tuNgay, ngayVietNam(bayGio)),
      demLuotThichTheoBai(),
      demBinhLuanChoDuyet(),
    ]);
    if (nguoiDoc.loi) return doiLoiDatabase(nguoiDoc.loi);
    if (luotThich.loi) return doiLoiDatabase(luotThich.loi);
    if (choDuyet.loi) return doiLoiDatabase(choDuyet.loi);

    const topDoc = layBaiDungDau(nguoiDoc.soTheoBai);
    const topThich = layBaiDungDau(luotThich.soTheoBai);
    const ten = await layTenBai([...new Set([...topDoc, ...topThich].map(([maBai]) => maBai))]);
    if (ten.loi) return doiLoiDatabase(ten.loi);

    const tenBai = (maBai: number) => ten.tenTheoBai.get(maBai) ?? "";
    return traVeDuLieu({
      top_read_7d: topDoc.map(([maBai, so]) => ({ article_id: maBai, title: tenBai(maBai), reader_count: so })),
      top_liked: topThich.map(([maBai, so]) => ({ article_id: maBai, title: tenBai(maBai), like_count: so })),
      pending_comments: choDuyet.so,
    });
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
