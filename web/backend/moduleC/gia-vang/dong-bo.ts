import "server-only";
import { layJsonNgoai, nemLoiDichVuNgoai } from "@/backend/shared/goi-ngoai";
import { capNhatGiaTuDong, layGiaVangCoMaNguon, type GiaVangCoMaNguon } from "@/backend/moduleC/gia-vang/truy-van";

// Tự cập nhật giá vàng từ vang.today (GĐ2-GVTD) — miễn phí, không cần key, giá CHỈ MANG TÍNH THAM KHẢO.
//   Loại vàng có source_code → lấy giá của mã đó ghi vào gold_prices. Không có mã → Admin nhập tay, bỏ qua.
//   Chỉ ghi khi giá khác giá đang lưu; trigger của database tự ghi lịch sử nên ▲/▼ trên App chạy như cũ.
// Không có tiến trình chạy ngầm: mỗi khi có người xem giá vàng thì kiểm tra, quá 15 phút mới gọi nguồn 1 lần.

const URL_NGUON = "https://www.vang.today/api/prices";
const DONG_BO_MOI_MS = 15 * 60 * 1000;
/** Vừa lỗi thì chờ 1 phút mới thử lại, để người xem không phải đợi nguồn đang hỏng ở mọi lần gọi. */
const CHO_SAU_LOI_MS = 60 * 1000;
/** Giá lớn nhất database cho lưu (BR22). */
const GIA_TOI_DA = 1_000_000_000;

export type KetQuaDongBo = {
  so_cap_nhat: number;
  so_khong_doi: number;
  /** Mã đang gắn cho loại vàng nhưng nguồn không có giá (hoặc không phải giá VND). */
  ma_khong_thay: string[];
  dong_bo_luc: string;
};

type CapGia = { mua: number; ban: number };

/** Trước thời điểm này thì chưa cần gọi nguồn. Mất khi khởi động lại máy chủ → lần xem đầu tự đồng bộ. */
let dongBoTiepTu = 0;
/** Lần đồng bộ đang chạy; lời gọi đến sau chờ chung, không gọi nguồn 2 lần cùng lúc. */
let dangChay: Promise<KetQuaDongBo> | null = null;

/** Gọi vang.today → giá VND mỗi LƯỢNG theo mã. Sai dạng → LoiDichVuNgoai. */
async function layGiaNguon(): Promise<Map<string, CapGia>> {
  const json = (await layJsonNgoai(URL_NGUON)) as { success?: unknown; prices?: unknown } | null;
  if (json?.success !== true || typeof json.prices !== "object" || json.prices === null || Array.isArray(json.prices)) {
    return nemLoiDichVuNgoai("vang.today trả JSON sai dạng");
  }
  const bang = new Map<string, CapGia>();
  for (const [ma, gia] of Object.entries(json.prices as Record<string, Record<string, unknown> | null>)) {
    if (gia?.currency !== "VND") continue; // vd. XAUUSD tính bằng USD
    if (typeof gia.buy === "number" && typeof gia.sell === "number") bang.set(ma, { mua: gia.buy, ban: gia.sell });
  }
  if (bang.size === 0) return nemLoiDichVuNgoai("vang.today không trả giá VND nào");
  return bang;
}

/** Nguồn tính theo lượng; 1 lượng = 10 chỉ. Làm tròn tới đồng. */
function doiDonVi(gia: CapGia, unit: string): CapGia {
  const chia = unit === "chi" ? 10 : 1;
  return { mua: Math.round(gia.mua / chia), ban: Math.round(gia.ban / chia) };
}

/** Đồng bộ 1 loại vàng. */
async function dongBoMotLoai(vang: GiaVangCoMaNguon, giaNguon: CapGia): Promise<"cap_nhat" | "khong_doi" | "bo_qua"> {
  const moi = doiDonVi(giaNguon, vang.unit);
  if (!(moi.mua > 0 && moi.ban >= moi.mua && moi.ban <= GIA_TOI_DA)) {
    console.warn(`[Giá vàng] Bỏ qua ${vang.source_code}: giá nguồn không hợp lệ (mua ${moi.mua}, bán ${moi.ban})`);
    return "bo_qua";
  }
  if (moi.mua === vang.buy_price && moi.ban === vang.sell_price) return "khong_doi"; // lịch sử không bị ghi trùng
  const ketQua = await capNhatGiaTuDong(vang, moi.mua, moi.ban);
  if (ketQua.loi) throw new Error("Không ghi được giá vàng tự động", { cause: ketQua.loi });
  return ketQua.daGhi ? "cap_nhat" : "bo_qua";
}

async function chayDongBo(): Promise<KetQuaDongBo> {
  const dsVang = await layGiaVangCoMaNguon();
  if (dsVang.loi) throw new Error("Không đọc được các loại vàng có mã nguồn", { cause: dsVang.loi });
  const bang = await layGiaNguon();

  const coGia = dsVang.danhSach.filter((v) => bang.has(v.source_code));
  const ketQua = await Promise.all(coGia.map((v) => dongBoMotLoai(v, bang.get(v.source_code)!)));
  return {
    so_cap_nhat: ketQua.filter((k) => k === "cap_nhat").length,
    so_khong_doi: ketQua.filter((k) => k === "khong_doi").length,
    ma_khong_thay: dsVang.danhSach.filter((v) => !bang.has(v.source_code)).map((v) => v.source_code),
    dong_bo_luc: new Date().toISOString(),
  };
}

/**
 * Đồng bộ giá vàng. batBuoc = false → mới đồng bộ trong 15 phút thì bỏ qua (trả null).
 * Nguồn lỗi → ném LoiDichVuNgoai; database lỗi → ném Error. Giá đang lưu giữ nguyên.
 */
export async function dongBoGiaVang({ batBuoc }: { batBuoc: boolean }): Promise<KetQuaDongBo | null> {
  if (dangChay) return dangChay;
  if (!batBuoc && Date.now() < dongBoTiepTu) return null;

  dangChay = chayDongBo();
  try {
    const ketQua = await dangChay;
    dongBoTiepTu = Date.now() + DONG_BO_MOI_MS;
    return ketQua;
  } catch (loi) {
    dongBoTiepTu = Date.now() + CHO_SAU_LOI_MS;
    throw loi;
  } finally {
    dangChay = null;
  }
}

/** Dùng trước khi ĐỌC giá vàng: cần thì đồng bộ, lỗi gì cũng chỉ ghi log để API vẫn trả giá đang lưu. */
export async function thuDongBoGiaVang(): Promise<void> {
  try {
    await dongBoGiaVang({ batBuoc: false });
  } catch (loi) {
    console.warn("[Giá vàng] Chưa tự cập nhật được, dùng giá đang lưu:", loi);
  }
}
