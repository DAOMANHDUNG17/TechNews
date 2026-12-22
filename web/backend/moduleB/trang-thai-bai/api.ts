import "server-only";
import { doiLoiDatabase, traVeDuLieu, traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { docMaSo } from "@/backend/shared/doc-ma-so";
import { yeuCauAdmin } from "@/backend/shared/xac-thuc";
import { layTruongConThieu } from "@/backend/moduleB/quan-ly-bai/kiem-tra";
import { layBaiAdminTheoId } from "@/backend/moduleB/quan-ly-bai/truy-van";
import { doiTrangThaiBai } from "@/backend/moduleB/trang-thai-bai/truy-van";
import type { TrangThaiBai } from "@/shared/kieu-du-lieu";

// API đổi trạng thái bài (B06) — chỉ Admin. Gọi yeuCauAdmin ĐẦU TIÊN (401 / 403), trước khi đọc body/tham số.
//   POST /api/admin/articles/[id]/status   body { status: "draft" | "published" | "hidden" }
// Luồng hợp lệ (BR02): Nháp → Đã xuất bản; Đã xuất bản → Đã ẩn; Đã ẩn → Đã xuất bản; Đã ẩn → Nháp.
// Kiểm tra trước để trả câu rõ ràng; trigger check_article_status vẫn chặn lần cuối (P0001 → 409, giữ câu của trigger).
// published_at do trigger đặt ở lần xuất bản đầu tiên và giữ nguyên về sau (BR04) — API không tự ghi.

/** Nhãn tiếng Việt của trạng thái (giống giao diện; backend không import frontend). */
const NHAN_TRANG_THAI: Record<TrangThaiBai, string> = {
  draft: "Nháp",
  published: "Đã xuất bản",
  hidden: "Đã ẩn",
};

/** BR02: trạng thái cũ → các trạng thái được chuyển sang. */
const LUONG_HOP_LE: Record<TrangThaiBai, TrangThaiBai[]> = {
  draft: ["published"],
  published: ["hidden"],
  hidden: ["published", "draft"],
};

const LOI_THIEU_TRUONG = "Chưa đủ thông tin để xuất bản";

type ThamSoDuongDan = { params: Promise<{ id: string }> };

function laTrangThai(giaTri: unknown): giaTri is TrangThaiBai {
  return typeof giaTri === "string" && Object.hasOwn(NHAN_TRANG_THAI, giaTri);
}

/**
 * POST /api/admin/articles/[id]/status → 200 AdminArticle với trạng thái mới.
 * 400 id/body/status sai hoặc thiếu trường khi xuất bản (câu "Chưa đủ thông tin để xuất bản: <nhãn>, ...");
 * 404 không có bài; 409 trùng trạng thái, sai luồng, danh mục đang ẩn (trigger).
 */
export async function doiTrangThaiBaiAdmin(request: Request, { params }: ThamSoDuongDan): Promise<Response> {
  try {
    const kiemTra = await yeuCauAdmin(request);
    if (kiemTra.loi) return kiemTra.loi;

    // 1. Mã bài
    const id = docMaSo((await params).id);
    if (id === null) return traVeLoi(400, "VALIDATION_ERROR", "Mã bài viết không hợp lệ");

    // 2. Body { status } — trường khác bị bỏ qua
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return traVeLoi(400, "VALIDATION_ERROR", "Dữ liệu gửi lên phải là JSON hợp lệ");
    }
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return traVeLoi(400, "VALIDATION_ERROR", "Dữ liệu gửi lên phải là JSON dạng { status }");
    }
    const trangThaiMoi = (body as Record<string, unknown>).status;
    if (!laTrangThai(trangThaiMoi)) {
      return traVeLoi(400, "VALIDATION_ERROR", "Trạng thái chỉ nhận draft, published hoặc hidden");
    }

    // 3. Bài hiện tại
    const hienTai = await layBaiAdminTheoId(id);
    if (hienTai.loi) return doiLoiDatabase(hienTai.loi);
    const bai = hienTai.bai;
    if (!bai) return traVeLoi(404, "NOT_FOUND", "Không tìm thấy bài viết");

    // 4. Trùng trạng thái
    if (bai.status === trangThaiMoi) {
      return traVeLoi(409, "INVALID_STATE", `Bài đã ở trạng thái ${NHAN_TRANG_THAI[trangThaiMoi]}`);
    }

    // 5. Sai luồng BR02
    if (!LUONG_HOP_LE[bai.status].includes(trangThaiMoi)) {
      return traVeLoi(
        409,
        "INVALID_STATE",
        `Không thể chuyển từ ${NHAN_TRANG_THAI[bai.status]} sang ${NHAN_TRANG_THAI[trangThaiMoi]}`,
      );
    }

    // 6. Xuất bản phải đủ trường (BR03) — câu đúng mẫu để W17-FE tô đỏ ô thiếu
    if (trangThaiMoi === "published") {
      const conThieu = layTruongConThieu(bai);
      if (conThieu.length > 0) {
        return traVeLoi(400, "VALIDATION_ERROR", `${LOI_THIEU_TRUONG}: ${conThieu.join(", ")}`);
      }
    }

    // 7. Ghi
    const ketQua = await doiTrangThaiBai(id, trangThaiMoi, kiemTra.nguoiDung.id);
    if (ketQua.loi) {
      // 23514 = CHECK articles_publish_ready (bài vừa bị sửa giữa lúc kiểm tra và lúc ghi)
      if (ketQua.loi.code === "23514") return traVeLoi(400, "VALIDATION_ERROR", LOI_THIEU_TRUONG);
      return doiLoiDatabase(ketQua.loi); // P0001: danh mục ẩn, sai luồng do 2 người bấm cùng lúc → 409
    }
    if (!ketQua.bai) return traVeLoi(404, "NOT_FOUND", "Không tìm thấy bài viết");
    return traVeDuLieu(ketQua.bai);
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi);
  }
}
