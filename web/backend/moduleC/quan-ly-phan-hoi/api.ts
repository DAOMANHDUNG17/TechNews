import "server-only";
import type { NextRequest } from "next/server";
import { doiLoiDatabase, traVeDanhSach, traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { docMaSo } from "@/backend/shared/doc-ma-so";
import { docPhanTrang } from "@/backend/shared/phan-trang";
import { yeuCauAdmin } from "@/backend/shared/xac-thuc";
import { guiTinHieu } from "@/backend/shared/tin-hieu";
import {
  layBangPhanHoiAdmin,
  layPhanHoiAdminTheoId,
  suaPhanHoi,
  type ThayDoiPhanHoi,
} from "@/backend/moduleC/quan-ly-phan-hoi/truy-van";
import type { LoaiPhanHoi, TrangThaiPhanHoi } from "@/shared/kieu-du-lieu";

// API Admin quản lý phản hồi (C05 xem, C09 trả lời + đổi trạng thái). Chỉ Admin (BR17):
// chưa đăng nhập → 401, không phải Admin → 403 FORBIDDEN, Admin bị khóa → 403 ACCOUNT_LOCKED.
//   GET   /api/admin/feedback?status&type&page&limit   phản hồi của mọi người, mới nhất trước
//   GET   /api/admin/feedback/:id                      1 phản hồi, kèm email + họ tên người gửi
//   PATCH /api/admin/feedback/:id                      { status?, admin_reply? }
// replied_by luôn = Admin lấy từ token (BR18). Không xóa, không sửa nội dung sinh viên gửi (BR15).

const LOAI_HOP_LE: readonly LoaiPhanHoi[] = ["suggestion", "app_bug", "topic_request", "broken_link"];
const TRANG_THAI_HOP_LE: readonly TrangThaiPhanHoi[] = ["new", "in_progress", "resolved"];

/** Nhãn tiếng Việt (backend không import frontend/shared/dinh-dang.ts). */
const NHAN_TRANG_THAI: Record<TrangThaiPhanHoi, string> = {
  new: "Mới",
  in_progress: "Đang xử lý",
  resolved: "Đã xử lý",
};

/** Luồng trạng thái hợp lệ (BR14) — trigger check_feedback là chốt chặn cuối. */
const LUONG_HOP_LE: Record<TrangThaiPhanHoi, readonly TrangThaiPhanHoi[]> = {
  new: ["in_progress", "resolved"],
  in_progress: ["resolved"],
  resolved: [],
};

const DO_DAI_TRA_LOI_TOI_DA = 2000;

const LOI_TRANG_THAI = "Trạng thái chỉ nhận new, in_progress hoặc resolved";
const LOI_LOAI = "Loại phản hồi chỉ nhận suggestion, app_bug, topic_request hoặc broken_link";
const LOI_MA_PHAN_HOI = "Mã phản hồi không hợp lệ";
const LOI_KHONG_THAY = "Không tìm thấy phản hồi";
const LOI_BODY = "Dữ liệu gửi lên không hợp lệ";
const LOI_KHONG_CO_GI = "Không có thông tin nào để cập nhật";
const LOI_TRA_LOI_KIEU = "Lời trả lời phải là chuỗi";
const LOI_TRA_LOI_RONG = "Lời trả lời không được để trống";
const LOI_TRA_LOI_DAI = `Lời trả lời tối đa ${DO_DAI_TRA_LOI_TOI_DA} ký tự`;

type ThamSoDuongDan = { params: Promise<{ id: string }> };

function laTrangThai(giaTri: unknown): giaTri is TrangThaiPhanHoi {
  return typeof giaTri === "string" && TRANG_THAI_HOP_LE.includes(giaTri as TrangThaiPhanHoi);
}

/** Đọc body PATCH: chỉ status, admin_reply; trường khác bỏ qua. admin_reply trả về đã trim. */
function kiemTraBodySua(body: unknown): { thayDoi: ThayDoiPhanHoi } | { loi: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { loi: LOI_BODY };
  const { status, admin_reply } = body as Record<string, unknown>;
  if (status === undefined && admin_reply === undefined) return { loi: LOI_KHONG_CO_GI };

  const thayDoi: ThayDoiPhanHoi = {};
  if (status !== undefined) {
    if (!laTrangThai(status)) return { loi: LOI_TRANG_THAI };
    thayDoi.status = status;
  }
  if (admin_reply !== undefined) {
    if (typeof admin_reply !== "string") return { loi: LOI_TRA_LOI_KIEU };
    const traLoi = admin_reply.trim();
    if (traLoi === "") return { loi: LOI_TRA_LOI_RONG };
    // Đếm theo ký tự Unicode cho khớp char_length của Postgres
    if ([...traLoi].length > DO_DAI_TRA_LOI_TOI_DA) return { loi: LOI_TRA_LOI_DAI };
    thayDoi.admin_reply = traLoi;
  }
  return { thayDoi };
}

// ---------------------------------------------------------------- /api/admin/feedback

/** GET /api/admin/feedback?status&type&page&limit → { data: Feedback[], meta } (kèm user_email, user_full_name). */
export async function layDanhSachPhanHoiAdmin(request: NextRequest): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const thamSo = request.nextUrl.searchParams;
    const status = thamSo.get("status");
    const type = thamSo.get("type");
    let trangThai: TrangThaiPhanHoi | null = null;
    let loai: LoaiPhanHoi | null = null;
    if (status !== null && status !== "") {
      if (!laTrangThai(status)) return traVeLoi(400, "VALIDATION_ERROR", LOI_TRANG_THAI);
      trangThai = status;
    }
    if (type !== null && type !== "") {
      if (!LOAI_HOP_LE.includes(type as LoaiPhanHoi)) return traVeLoi(400, "VALIDATION_ERROR", LOI_LOAI);
      loai = type as LoaiPhanHoi;
    }

    const phanTrang = docPhanTrang(thamSo);
    if ("loi" in phanTrang) return phanTrang.loi;

    const ketQua = await layBangPhanHoiAdmin({ trangThai, loai, tu: phanTrang.tu, den: phanTrang.den });
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    return traVeDanhSach(ketQua.danhSach, { page: phanTrang.page, limit: phanTrang.limit, total: ketQua.tong });
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

// ---------------------------------------------------------------- /api/admin/feedback/[id]

/** GET /api/admin/feedback/:id → { data: Feedback } (kèm user_email, user_full_name). */
export async function layPhanHoiAdmin(request: Request, { params }: ThamSoDuongDan): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const maPhanHoi = docMaSo((await params).id);
    if (maPhanHoi === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_PHAN_HOI);

    const ketQua = await layPhanHoiAdminTheoId(maPhanHoi);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    if (!ketQua.phanHoi) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY);
    return traVeDuLieu(ketQua.phanHoi);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

/**
 * PATCH /api/admin/feedback/:id — body { status?, admin_reply? } → { data: Feedback }.
 * status trùng trạng thái hiện tại = không đổi (không lỗi), để Web gửi cả 2 ô cùng lúc được.
 * Trả lời lại = sửa lời trả lời cũ (tối đa 1 lời trả lời — BR15); trả lời được ở mọi trạng thái.
 */
export async function suaPhanHoiAdmin(request: Request, { params }: ThamSoDuongDan): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const maPhanHoi = docMaSo((await params).id);
    if (maPhanHoi === null) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_PHAN_HOI);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return traVeLoi(400, "VALIDATION_ERROR", LOI_BODY);
    }
    const ketQuaKiemTra = kiemTraBodySua(body);
    if ("loi" in ketQuaKiemTra) return traVeLoi(400, "VALIDATION_ERROR", ketQuaKiemTra.loi);
    const thayDoi = ketQuaKiemTra.thayDoi;

    const hienTai = await layPhanHoiAdminTheoId(maPhanHoi);
    if (hienTai.loi) return doiLoiDatabase(hienTai.loi);
    if (!hienTai.phanHoi) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY);

    // BR14: kiểm tra trước để có câu tiếng Việt rõ ràng
    const trangThaiCu = hienTai.phanHoi.status;
    if (thayDoi.status === trangThaiCu) delete thayDoi.status;
    if (thayDoi.status !== undefined && !LUONG_HOP_LE[trangThaiCu].includes(thayDoi.status)) {
      return traVeLoi(
        409,
        "INVALID_STATE",
        `Không thể chuyển phản hồi từ ${NHAN_TRANG_THAI[trangThaiCu]} sang ${NHAN_TRANG_THAI[thayDoi.status]}`,
      );
    }
    // Chỉ gửi status trùng → không có gì đổi
    if (thayDoi.status === undefined && thayDoi.admin_reply === undefined) return traVeDuLieu(hienTai.phanHoi);

    const ketQua = await suaPhanHoi(maPhanHoi, thayDoi, kiemTra.nguoiDung.id);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi); // P0001 lọt qua (2 Admin sửa cùng lúc) → 409
    if (!ketQua.phanHoi) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY);
    guiTinHieu("phan_hoi", { ma: ketQua.phanHoi.id });
    return traVeDuLieu(ketQua.phanHoi);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
