import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { doiLoiDatabase, traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { docMaSo } from "@/backend/shared/doc-ma-so";
import { yeuCauAdmin } from "@/backend/shared/xac-thuc";
import {
  layDanhMucTheoId,
  layTatCaDanhMuc,
  suaDanhMuc,
  themDanhMuc,
  xoaDanhMuc,
  type ThayDoiDanhMuc,
} from "@/backend/moduleA/danh-muc/truy-van";

// API quản lý danh mục (A05) — chỉ Admin. Mọi hàm gọi yeuCauAdmin ĐẦU TIÊN (401 / 403), trước khi đọc body.
//   /api/admin/categories        GET (danh sách), POST (thêm)
//   /api/admin/categories/[id]   PATCH (sửa, ẩn/hiện), DELETE (xóa danh mục chưa có bài)

/** Khớp CHECK categories_code_format: chữ thường không dấu, số, gạch ngang giữa các cụm, ≤ 50. */
const MAU_MA = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MA_TOI_DA = 50;
/** Khớp CHECK categories_name_len (char_length(btrim(name)) từ 1 đến 50). */
const TEN_TOI_DA = 50;
/** Cột sort_order kiểu integer của Postgres. */
const THU_TU_TOI_DA = 2147483647;

const LOI_CON_BAI = "Danh mục đang có bài viết, hãy ẩn thay vì xóa";
const LOI_KHONG_THAY = "Không tìm thấy danh mục";
const LOI_MA_SAI = "Mã danh mục không hợp lệ";

type ThamSoDuongDan = { params: Promise<{ id: string }> };

// ---------------------------------------------------------------- kiểm tra dữ liệu gửi lên

/** Đọc body JSON dạng object. Sai → { loi } (400). */
async function docBodyObject(request: Request, moTa: string): Promise<{ body: Record<string, unknown> } | { loi: Response }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { loi: traVeLoi(400, "VALIDATION_ERROR", "Dữ liệu gửi lên phải là JSON hợp lệ") };
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { loi: traVeLoi(400, "VALIDATION_ERROR", `Dữ liệu gửi lên phải là JSON dạng ${moTa}`) };
  }
  return { body: body as Record<string, unknown> };
}

/** Kết quả kiểm tra 1 ô: giá trị đã chuẩn hóa, hoặc câu lỗi. */
type KiemTra<T> = { giaTri: T } | { loi: string };

function kiemTraMa(giaTri: unknown): KiemTra<string> {
  const ma = typeof giaTri === "string" ? giaTri.trim() : "";
  if (!ma) return { loi: "Vui lòng nhập mã danh mục" };
  if (ma.length > MA_TOI_DA) return { loi: `Mã danh mục tối đa ${MA_TOI_DA} ký tự` };
  if (!MAU_MA.test(ma)) return { loi: "Mã danh mục chỉ gồm chữ thường không dấu, số và dấu gạch ngang" };
  return { giaTri: ma };
}

function kiemTraTen(giaTri: unknown): KiemTra<string> {
  // NFC: chữ tiếng Việt gõ kiểu tổ hợp được gộp lại → đếm đúng ký tự, so trùng tên đúng
  const ten = typeof giaTri === "string" ? giaTri.normalize("NFC").trim() : "";
  if (!ten) return { loi: "Vui lòng nhập tên danh mục" };
  if (Array.from(ten).length > TEN_TOI_DA) return { loi: `Tên danh mục tối đa ${TEN_TOI_DA} ký tự` };
  return { giaTri: ten };
}

/** Mô tả: chuỗi hoặc null; cắt khoảng trắng, rỗng → null. */
function kiemTraMoTa(giaTri: unknown): KiemTra<string | null> {
  if (giaTri === null) return { giaTri: null };
  if (typeof giaTri !== "string") return { loi: "Mô tả phải là chuỗi ký tự" };
  const moTa = giaTri.normalize("NFC").trim();
  return { giaTri: moTa === "" ? null : moTa };
}

/** Thứ tự: số nguyên ≥ 0 (kiểu number trong JSON, không nhận chuỗi "1"). */
function kiemTraThuTu(giaTri: unknown): KiemTra<number> {
  if (typeof giaTri !== "number" || !Number.isInteger(giaTri) || giaTri < 0) {
    return { loi: "Thứ tự hiển thị phải là số nguyên từ 0 trở lên" };
  }
  if (giaTri > THU_TU_TOI_DA) return { loi: "Thứ tự hiển thị quá lớn" };
  return { giaTri };
}

/** Ẩn/hiện: chỉ true/false (không nhận chuỗi "false" — chuỗi này là truthy, dễ hiểu nhầm). */
function kiemTraHienThi(giaTri: unknown): KiemTra<boolean> {
  if (typeof giaTri !== "boolean") return { loi: "Trạng thái hiển thị (is_visible) chỉ nhận true hoặc false" };
  return { giaTri };
}

/**
 * Lỗi database khi thêm/sửa: 23505 → câu rõ ràng theo tên unique index bị vi phạm (BR08);
 * còn lại → doiLoiDatabase. Postgres ghi tên index trong message: ... unique constraint "categories_code_uq".
 */
function doiLoiGhi(loi: PostgrestError): Response {
  if (loi.code === "23505") {
    const chiTiet = `${loi.message ?? ""} ${loi.details ?? ""}`;
    if (chiTiet.includes("categories_code_uq")) return traVeLoi(409, "DUPLICATE", "Mã danh mục đã tồn tại");
    if (chiTiet.includes("categories_name_uq")) return traVeLoi(409, "DUPLICATE", "Tên danh mục đã tồn tại");
  }
  return doiLoiDatabase(loi);
}

// ---------------------------------------------------------------- /api/admin/categories

/** GET /api/admin/categories → { data: Category[] } mọi danh mục (cả ẩn) + is_visible, article_count. */
export async function layDanhSachDanhMucAdmin(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const ketQua = await layTatCaDanhMuc();
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    return traVeDuLieu(ketQua.danhSach);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/** POST /api/admin/categories — body { code, name, description?, sort_order? } → 201 Category (article_count 0). */
export async function themDanhMucAdmin(request: Request): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const doc = await docBodyObject(request, "{ code, name, description?, sort_order? }");
    if ("loi" in doc) return doc.loi;
    const body = doc.body;

    // Kiểm tra mọi ô, gom lỗi để báo rõ ô nào sai
    const ma = kiemTraMa(body.code);
    const ten = kiemTraTen(body.name);
    const moTa = body.description === undefined ? { giaTri: null } : kiemTraMoTa(body.description);
    const thuTu = body.sort_order === undefined ? { giaTri: 0 } : kiemTraThuTu(body.sort_order);
    const cacLoi = [ma, ten, moTa, thuTu].flatMap((o) => ("loi" in o ? [o.loi] : []));
    if (cacLoi.length > 0 || "loi" in ma || "loi" in ten || "loi" in moTa || "loi" in thuTu) {
      return traVeLoi(400, "VALIDATION_ERROR", cacLoi.join(". "));
    }

    const ketQua = await themDanhMuc({
      code: ma.giaTri,
      name: ten.giaTri,
      description: moTa.giaTri,
      sort_order: thuTu.giaTri,
    });
    if (ketQua.loi) return doiLoiGhi(ketQua.loi);
    return traVeDuLieu(ketQua.danhMuc, 201);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

// ---------------------------------------------------------------- /api/admin/categories/[id]

/**
 * PATCH /api/admin/categories/[id] — body { name?, description?, sort_order?, is_visible? } → Category.
 * Không đổi được code. Ẩn/hiện chỉ đổi is_visible, KHÔNG đổi trạng thái bài bên trong (BR06).
 */
export async function suaDanhMucAdmin(request: Request, { params }: ThamSoDuongDan): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const id = docMaSo((await params).id);
    if (id === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_SAI);

    const doc = await docBodyObject(request, "{ name?, description?, sort_order?, is_visible? }");
    if ("loi" in doc) return doc.loi;
    const body = doc.body;

    // Chỉ lấy 4 trường được phép; trường lạ khác bị bỏ qua
    const cacLoi: string[] = [];
    const thayDoi: ThayDoiDanhMuc = {};
    if ("code" in body) cacLoi.push("Không được đổi mã danh mục");
    if (body.name !== undefined) {
      const ten = kiemTraTen(body.name);
      if ("loi" in ten) cacLoi.push(ten.loi);
      else thayDoi.name = ten.giaTri;
    }
    if (body.description !== undefined) {
      const moTa = kiemTraMoTa(body.description);
      if ("loi" in moTa) cacLoi.push(moTa.loi);
      else thayDoi.description = moTa.giaTri;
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
    if (cacLoi.length > 0) return traVeLoi(400, "VALIDATION_ERROR", cacLoi.join(". "));
    if (Object.keys(thayDoi).length === 0) {
      return traVeLoi(400, "VALIDATION_ERROR", "Không có thông tin nào để cập nhật");
    }

    const ketQua = await suaDanhMuc(id, thayDoi);
    if (ketQua.loi) return doiLoiGhi(ketQua.loi);
    if (!ketQua.danhMuc) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY);
    return traVeDuLieu(ketQua.danhMuc);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/** DELETE /api/admin/categories/[id] → 204. Danh mục còn bài (kể cả nháp/ẩn) → 409 (BR07). */
export async function xoaDanhMucAdmin(request: Request, { params }: ThamSoDuongDan): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const id = docMaSo((await params).id);
    if (id === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_SAI);

    // Kiểm tra trước để trả câu rõ ràng; database vẫn chặn bằng khóa ngoại "on delete restrict"
    const hienTai = await layDanhMucTheoId(id);
    if (hienTai.loi) return doiLoiDatabase(hienTai.loi);
    if (!hienTai.danhMuc) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY);
    if ((hienTai.danhMuc.article_count ?? 0) > 0) return traVeLoi(409, "INVALID_STATE", LOI_CON_BAI);

    const ketQua = await xoaDanhMuc(id);
    if (ketQua.loi) {
      // 23503: có bài vừa được thêm vào danh mục giữa lúc kiểm tra và lúc xóa
      if (ketQua.loi.code === "23503") return traVeLoi(409, "INVALID_STATE", LOI_CON_BAI);
      return doiLoiDatabase(ketQua.loi);
    }
    if (!ketQua.daXoa) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY); // vừa bị người khác xóa
    return traVeDuLieu(null, 204);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
