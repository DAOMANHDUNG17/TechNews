import "server-only";
import type { NextRequest } from "next/server";
import type { PostgrestError } from "@supabase/supabase-js";
import { doiLoiDatabase, traVeDanhSach, traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { docMaSo } from "@/backend/shared/doc-ma-so";
import { docPhanTrang } from "@/backend/shared/phan-trang";
import { yeuCauAdmin } from "@/backend/shared/xac-thuc";
import { LoiDichVuNgoai, traVeLoiDichVuNgoai } from "@/backend/shared/goi-ngoai";
import { dongBoGiaVang, thuDongBoGiaVang } from "@/backend/moduleC/gia-vang/dong-bo";
import {
  docBodyObject,
  kiemTraDonVi,
  kiemTraGia,
  kiemTraHienThi,
  kiemTraMaNguon,
  kiemTraTen,
  kiemTraThuTu,
  LOI_GIA_BAN_NHO_HON,
} from "@/backend/moduleC/gia-vang/kiem-tra";
import {
  layGiaVangTheoId,
  layLichSuGiaAdmin,
  layTatCaGiaVangAdmin,
  suaGiaVang,
  themGiaVang,
  xoaGiaVang,
  type ThayDoiGiaVang,
} from "@/backend/moduleC/gia-vang/truy-van";

// API quản trị giá vàng (GĐ2-GV, BR22) — chỉ Admin, cho Website Admin. Mọi hàm gọi yeuCauAdmin ĐẦU TIÊN
// (401 / 403), trước khi đọc tham số hay body. Tách khỏi api.ts (API công khai cho App) cho dễ đọc.
//   /api/admin/gold-prices                 GET (mọi loại, cả ẩn), POST (thêm)
//   /api/admin/gold-prices/[id]            PATCH (sửa, đổi giá, ẩn/hiện), DELETE (xóa, lịch sử xóa theo)
//   /api/admin/gold-prices/[id]/history    GET lịch sử giá, mới nhất trước, có phân trang
//   /api/admin/gold-prices/sync            POST lấy giá từ vang.today ngay (loại có source_code)
// updated_by luôn = Admin lấy từ token (BR18); trigger dùng nó làm recorded_by khi ghi lịch sử.
// API không tự ghi gold_price_history: trigger chỉ ghi khi thêm mới hoặc giá thật sự đổi.

const LOI_MA_SAI = "Mã loại vàng không hợp lệ";
const LOI_KHONG_THAY = "Không tìm thấy loại vàng";

type ThamSoDuongDan = { params: Promise<{ id: string }> };

/**
 * Lỗi database khi thêm/sửa: trùng tên / mã nguồn (23505) → 409; CHECK giá (23514) còn lọt,
 * vd. 2 Admin cùng sửa 1 lúc → 400 câu cặp giá; còn lại → doiLoiDatabase.
 */
function doiLoiGhi(loi: PostgrestError): Response {
  const chiTiet = `${loi.message ?? ""} ${loi.details ?? ""}`;
  if (loi.code === "23505" && chiTiet.includes("gold_prices_name_uq")) {
    return traVeLoi(409, "DUPLICATE", "Tên loại vàng đã tồn tại");
  }
  if (loi.code === "23505" && chiTiet.includes("gold_prices_source_code_uq")) {
    return traVeLoi(409, "DUPLICATE", "Mã nguồn đã được dùng cho loại vàng khác");
  }
  if (loi.code === "23514" && chiTiet.includes("gold_prices_gia_check")) {
    return traVeLoi(400, "VALIDATION_ERROR", LOI_GIA_BAN_NHO_HON);
  }
  return doiLoiDatabase(loi);
}

// ---------------------------------------------------------------- /api/admin/gold-prices

/** GET /api/admin/gold-prices → { data: GoldPriceAdmin[] } mọi loại (cả ẩn), sort_order rồi id. */
export async function layDanhSachGiaVangAdmin(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    await thuDongBoGiaVang();
    const ketQua = await layTatCaGiaVangAdmin();
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    return traVeDuLieu(ketQua.danhSach);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/** POST /api/admin/gold-prices — body { name, unit, buy_price, sell_price, sort_order?, is_visible?, source_code? } → 201. */
export async function themGiaVangAdmin(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const doc = await docBodyObject(request, "{ name, unit, buy_price, sell_price, sort_order?, is_visible?, source_code? }");
    if ("loi" in doc) return doc.loi;
    const body = doc.body;

    // Kiểm tra mọi ô rồi gom lỗi, để báo hết ô sai trong 1 lần
    const ten = kiemTraTen(body.name);
    const donVi = kiemTraDonVi(body.unit);
    const giaMua = kiemTraGia(body.buy_price, "Giá mua");
    const giaBan = kiemTraGia(body.sell_price, "Giá bán");
    const thuTu = body.sort_order === undefined ? { giaTri: 0 } : kiemTraThuTu(body.sort_order);
    const hien = body.is_visible === undefined ? { giaTri: true } : kiemTraHienThi(body.is_visible);
    const maNguon = body.source_code === undefined ? { giaTri: null } : kiemTraMaNguon(body.source_code);
    const cacLoi = [ten, donVi, giaMua, giaBan].flatMap((o) => ("loi" in o ? [o.loi] : []));
    // So cặp giá chỉ khi cả 2 giá đều hợp lệ
    if ("giaTri" in giaMua && "giaTri" in giaBan && giaBan.giaTri < giaMua.giaTri) cacLoi.push(LOI_GIA_BAN_NHO_HON);
    cacLoi.push(...[thuTu, hien, maNguon].flatMap((o) => ("loi" in o ? [o.loi] : [])));
    if (cacLoi.length > 0 || "loi" in ten || "loi" in donVi || "loi" in giaMua || "loi" in giaBan
      || "loi" in thuTu || "loi" in hien || "loi" in maNguon) {
      return traVeLoi(400, "VALIDATION_ERROR", cacLoi.join(". "));
    }

    const ketQua = await themGiaVang({
      name: ten.giaTri,
      unit: donVi.giaTri,
      buy_price: giaMua.giaTri,
      sell_price: giaBan.giaTri,
      sort_order: thuTu.giaTri,
      is_visible: hien.giaTri,
      source_code: maNguon.giaTri,
      updated_by: kiemTra.nguoiDung.id,
    });
    if (ketQua.loi) return doiLoiGhi(ketQua.loi);
    return traVeDuLieu(ketQua.giaVang, 201);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

// ---------------------------------------------------------------- /api/admin/gold-prices/sync

/** POST /api/admin/gold-prices/sync → lấy giá từ nguồn ngay, không chờ 15 phút. Nguồn lỗi → 502 UPSTREAM_ERROR. */
export async function dongBoGiaVangAdmin(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    return traVeDuLieu(await dongBoGiaVang({ batBuoc: true }));
  } catch (loi) {
    if (loi instanceof LoiDichVuNgoai) return traVeLoiDichVuNgoai();
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

// ---------------------------------------------------------------- /api/admin/gold-prices/[id]

/**
 * PATCH /api/admin/gold-prices/[id] — body gồm 1 hay nhiều ô { name, unit, buy_price, sell_price,
 * sort_order, is_visible, source_code } → GoldPriceAdmin. Trường lạ bị bỏ qua.
 * Chỉ gửi 1 giá → so với giá còn lại đang có trong database trước khi ghi (BR22).
 */
export async function suaGiaVangAdmin(request: Request, { params }: ThamSoDuongDan): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const id = docMaSo((await params).id);
    if (id === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_SAI);

    const doc = await docBodyObject(request, "{ name?, unit?, buy_price?, sell_price?, sort_order?, is_visible?, source_code? }");
    if ("loi" in doc) return doc.loi;
    const body = doc.body;

    const cacLoi: string[] = [];
    const thayDoi: Omit<ThayDoiGiaVang, "updated_by"> = {};
    if (body.name !== undefined) {
      const ten = kiemTraTen(body.name);
      if ("loi" in ten) cacLoi.push(ten.loi);
      else thayDoi.name = ten.giaTri;
    }
    if (body.unit !== undefined) {
      const donVi = kiemTraDonVi(body.unit);
      if ("loi" in donVi) cacLoi.push(donVi.loi);
      else thayDoi.unit = donVi.giaTri;
    }
    if (body.buy_price !== undefined) {
      const giaMua = kiemTraGia(body.buy_price, "Giá mua");
      if ("loi" in giaMua) cacLoi.push(giaMua.loi);
      else thayDoi.buy_price = giaMua.giaTri;
    }
    if (body.sell_price !== undefined) {
      const giaBan = kiemTraGia(body.sell_price, "Giá bán");
      if ("loi" in giaBan) cacLoi.push(giaBan.loi);
      else thayDoi.sell_price = giaBan.giaTri;
    }
    if (thayDoi.buy_price !== undefined && thayDoi.sell_price !== undefined && thayDoi.sell_price < thayDoi.buy_price) {
      cacLoi.push(LOI_GIA_BAN_NHO_HON);
    }
    if (body.sort_order !== undefined) {
      const thuTu = kiemTraThuTu(body.sort_order);
      if ("loi" in thuTu) cacLoi.push(thuTu.loi);
      else thayDoi.sort_order = thuTu.giaTri;
    }
    if (body.is_visible !== undefined) {
      const hien = kiemTraHienThi(body.is_visible);
      if ("loi" in hien) cacLoi.push(hien.loi);
      else thayDoi.is_visible = hien.giaTri;
    }
    if (body.source_code !== undefined) {
      const maNguon = kiemTraMaNguon(body.source_code);
      if ("loi" in maNguon) cacLoi.push(maNguon.loi);
      else thayDoi.source_code = maNguon.giaTri;
    }
    if (cacLoi.length > 0) return traVeLoi(400, "VALIDATION_ERROR", cacLoi.join(". "));
    if (Object.keys(thayDoi).length === 0) {
      return traVeLoi(400, "VALIDATION_ERROR", "Không có thông tin nào để cập nhật");
    }

    // Chỉ gửi 1 trong 2 giá → lấy giá còn lại đang có để so, trả đúng câu thay vì lỗi CHECK của database
    const coMua = thayDoi.buy_price !== undefined;
    const coBan = thayDoi.sell_price !== undefined;
    if (coMua !== coBan) {
      const hienTai = await layGiaVangTheoId(id);
      if (hienTai.loi) return doiLoiDatabase(hienTai.loi);
      if (!hienTai.giaVang) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY);
      const mua = thayDoi.buy_price ?? hienTai.giaVang.buy_price;
      const ban = thayDoi.sell_price ?? hienTai.giaVang.sell_price;
      if (ban < mua) return traVeLoi(400, "VALIDATION_ERROR", LOI_GIA_BAN_NHO_HON);
    }

    const ketQua = await suaGiaVang(id, { ...thayDoi, updated_by: kiemTra.nguoiDung.id });
    if (ketQua.loi) return doiLoiGhi(ketQua.loi);
    if (!ketQua.giaVang) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY);
    return traVeDuLieu(ketQua.giaVang);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/** DELETE /api/admin/gold-prices/[id] → 204. Lịch sử của loại này bị xóa theo (cascade). */
export async function xoaGiaVangAdmin(request: Request, { params }: ThamSoDuongDan): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const id = docMaSo((await params).id);
    if (id === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_SAI);

    const ketQua = await xoaGiaVang(id);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    if (!ketQua.daXoa) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY);
    return traVeDuLieu(null, 204);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

// ---------------------------------------------------------------- /api/admin/gold-prices/[id]/history

/** GET /api/admin/gold-prices/[id]/history?page&limit → { data: [...], meta }. Trang vượt quá → data: []. */
export async function layLichSuGiaVangAdmin(request: NextRequest, { params }: ThamSoDuongDan): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const id = docMaSo((await params).id);
    if (id === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_SAI);

    const phanTrang = docPhanTrang(request.nextUrl.searchParams);
    if ("loi" in phanTrang) return phanTrang.loi;

    // Loại vàng không có → 404 (không trả [] để Web phân biệt được với "chưa có lịch sử")
    const giaVang = await layGiaVangTheoId(id);
    if (giaVang.loi) return doiLoiDatabase(giaVang.loi);
    if (!giaVang.giaVang) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY);

    const ketQua = await layLichSuGiaAdmin(id, phanTrang.tu, phanTrang.den);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    return traVeDanhSach(ketQua.danhSach, { page: phanTrang.page, limit: phanTrang.limit, total: ketQua.tong });
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
