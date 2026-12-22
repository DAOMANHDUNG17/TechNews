import "server-only";
import type { NextRequest } from "next/server";
import { doiLoiDatabase, traVeDanhSach, traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { docPhanTrang } from "@/backend/shared/phan-trang";
import { chuanHoaTuKhoa } from "@/backend/shared/tim-kiem";
import { yeuCauAdmin } from "@/backend/shared/xac-thuc";
import { doiTrangThaiTaiKhoan, layBangTaiKhoan, layTaiKhoanTheoId } from "@/backend/moduleC/quan-ly-tai-khoan/truy-van";
import type { TrangThaiTaiKhoan, VaiTro } from "@/shared/kieu-du-lieu";

// API Admin quản lý tài khoản (C06). Chỉ Admin (BR17):
// chưa đăng nhập → 401, không phải Admin → 403 FORBIDDEN, Admin bị khóa → 403 ACCOUNT_LOCKED.
//   GET   /api/admin/users?q&role&status&page&limit   danh sách tài khoản, mới tạo trước
//   PATCH /api/admin/users/:id/status                 { status: active | locked } — khóa / mở khóa
// Không có API đổi role (BR11), không xóa tài khoản. Khóa chỉ đổi profiles.status, dữ liệu cũ giữ nguyên (BR12).
// Tài khoản bị khóa bị chặn ngay ở request kế tiếp: yeuCauDangNhap đọc status mỗi lần gọi; login/refresh cũng chặn.

const VAI_TRO_HOP_LE: readonly VaiTro[] = ["student", "admin"];
const TRANG_THAI_HOP_LE: readonly TrangThaiTaiKhoan[] = ["active", "locked"];

/** UUID dạng 8-4-4-4-12 chữ số hex (không phân biệt hoa/thường). */
const MAU_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const LOI_VAI_TRO = "Vai trò chỉ nhận student hoặc admin";
const LOI_TRANG_THAI = "Trạng thái chỉ nhận active hoặc locked";
const LOI_MA_TAI_KHOAN = "Mã tài khoản không hợp lệ";
const LOI_KHONG_THAY = "Không tìm thấy tài khoản";
const LOI_BODY = "Dữ liệu gửi lên không hợp lệ";
const LOI_TU_KHOA = "Không thể tự khóa tài khoản của chính mình";

type ThamSoDuongDan = { params: Promise<{ id: string }> };

function laTrangThai(giaTri: unknown): giaTri is TrangThaiTaiKhoan {
  return typeof giaTri === "string" && TRANG_THAI_HOP_LE.includes(giaTri as TrangThaiTaiKhoan);
}

// ---------------------------------------------------------------- /api/admin/users

/** GET /api/admin/users?q&role&status&page&limit → { data: Profile[], meta }. q tìm trong email hoặc họ tên. */
export async function layDanhSachTaiKhoan(request: NextRequest): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const thamSo = request.nextUrl.searchParams;
    const timKiem = chuanHoaTuKhoa(thamSo.get("q"));
    if ("loi" in timKiem) return timKiem.loi;

    const role = thamSo.get("role");
    let vaiTro: VaiTro | null = null;
    if (role !== null && role !== "") {
      if (!VAI_TRO_HOP_LE.includes(role as VaiTro)) return traVeLoi(400, "VALIDATION_ERROR", LOI_VAI_TRO);
      vaiTro = role as VaiTro;
    }

    const status = thamSo.get("status");
    let trangThai: TrangThaiTaiKhoan | null = null;
    if (status !== null && status !== "") {
      if (!laTrangThai(status)) return traVeLoi(400, "VALIDATION_ERROR", LOI_TRANG_THAI);
      trangThai = status;
    }

    const phanTrang = docPhanTrang(thamSo);
    if ("loi" in phanTrang) return phanTrang.loi;

    const ketQua = await layBangTaiKhoan({
      tuKhoa: timKiem.tuKhoa,
      vaiTro,
      trangThai,
      tu: phanTrang.tu,
      den: phanTrang.den,
    });
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    return traVeDanhSach(ketQua.danhSach, { page: phanTrang.page, limit: phanTrang.limit, total: ketQua.tong });
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}

// ---------------------------------------------------------------- /api/admin/users/[id]/status

/**
 * PATCH /api/admin/users/:id/status — body { status } → { data: Profile }.
 * Chỉ đọc status; role, email, full_name… gửi kèm bị bỏ qua (BR11, BR18).
 * Admin không tự khóa được chính mình (409). status trùng hiện tại → 200, không ghi database.
 */
export async function doiTrangThaiTaiKhoanAdmin(request: Request, { params }: ThamSoDuongDan): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    const maTaiKhoan = (await params).id;
    if (!MAU_UUID.test(maTaiKhoan)) return traVeLoi(400, "VALIDATION_ERROR", LOI_MA_TAI_KHOAN);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return traVeLoi(400, "VALIDATION_ERROR", LOI_BODY);
    }
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return traVeLoi(400, "VALIDATION_ERROR", LOI_BODY);
    }
    const { status } = body as Record<string, unknown>;
    if (!laTrangThai(status)) return traVeLoi(400, "VALIDATION_ERROR", LOI_TRANG_THAI);

    const hienTai = await layTaiKhoanTheoId(maTaiKhoan);
    if (hienTai.loi) return doiLoiDatabase(hienTai.loi);
    if (!hienTai.taiKhoan) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY);

    // Tự khóa mình → mất quyền vào ngay lập tức, không ai mở lại được nếu chỉ có 1 Admin
    if (maTaiKhoan.toLowerCase() === kiemTra.nguoiDung.id.toLowerCase() && status === "locked") {
      return traVeLoi(409, "INVALID_STATE", LOI_TU_KHOA);
    }
    if (hienTai.taiKhoan.status === status) return traVeDuLieu(hienTai.taiKhoan);

    const ketQua = await doiTrangThaiTaiKhoan(maTaiKhoan, status);
    if (ketQua.loi) return doiLoiDatabase(ketQua.loi);
    if (!ketQua.taiKhoan) return traVeLoi(404, "NOT_FOUND", LOI_KHONG_THAY);
    return traVeDuLieu(ketQua.taiKhoan);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
