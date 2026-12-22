import "server-only";

// Kiểm tra dữ liệu bài gửi lên (B08). Không có logic HTTP, không gọi database.
// W15 dùng cho POST/PATCH /api/admin/articles; W17-BE dùng lại layTruongConThieu khi xuất bản.
// Giới hạn khớp CHECK của bảng articles (database/01_schema.sql).

/** CHECK articles_title_len: char_length(btrim(title)) từ 1 đến 200. */
const TIEU_DE_TOI_DA = 200;
/** CHECK articles_summary_len: char_length(summary) ≤ 500. */
const MO_TA_TOI_DA = 500;

/** Các ô Admin được gửi khi thêm/sửa bài. Ô không có = không đổi (PATCH) / để trống (POST). */
export type DuLieuBai = {
  title?: string;
  /** Danh mục chính. */
  category_id?: number;
  /** Danh mục phụ (không nằm trong bảng articles); gửi = thay toàn bộ. */
  extra_category_ids?: number[];
  image_url?: string | null;
  summary?: string | null;
  content?: string | null;
  student_note?: string | null;
  source_name?: string | null;
  source_url?: string | null;
};

export const LOI_GUI_TRANG_THAI =
  "Không đổi trạng thái ở đây, hãy dùng POST /api/admin/articles/:id/status";

/** Kết quả kiểm tra 1 ô: giá trị đã chuẩn hóa, hoặc câu lỗi. */
type KiemTra<T> = { giaTri: T } | { loi: string };

/** Chuỗi hoặc null; cắt khoảng trắng 2 đầu, gộp dấu tiếng Việt (NFC); rỗng → null. Sai kiểu → lỗi nêu tên ô. */
function docChuoi(giaTri: unknown, tenO: string): KiemTra<string | null> {
  if (giaTri === null) return { giaTri: null };
  if (typeof giaTri !== "string") return { loi: `${tenO} phải là chuỗi ký tự` };
  const chuoi = giaTri.normalize("NFC").trim();
  return { giaTri: chuoi === "" ? null : chuoi };
}

/** Đếm ký tự như char_length của Postgres (theo code point, không theo UTF-16). */
function demKyTu(chuoi: string): number {
  return Array.from(chuoi).length;
}

function kiemTraTieuDe(giaTri: unknown): KiemTra<string> {
  const doc = docChuoi(giaTri ?? null, "Tiêu đề");
  if ("loi" in doc) return doc;
  if (doc.giaTri === null) return { loi: "Vui lòng nhập tiêu đề" };
  if (demKyTu(doc.giaTri) > TIEU_DE_TOI_DA) return { loi: `Tiêu đề tối đa ${TIEU_DE_TOI_DA} ký tự` };
  return { giaTri: doc.giaTri };
}

/** Danh mục: số nguyên dương kiểu number trong JSON (không nhận chuỗi "1"). */
function kiemTraDanhMuc(giaTri: unknown): KiemTra<number> {
  if (giaTri === undefined || giaTri === null) return { loi: "Vui lòng chọn danh mục" };
  if (typeof giaTri !== "number" || !Number.isSafeInteger(giaTri) || giaTri <= 0) {
    return { loi: "Danh mục không hợp lệ" };
  }
  return { giaTri };
}

/** Danh mục phụ: mảng số nguyên dương (bỏ số trùng); null hoặc [] = không có danh mục phụ. */
function kiemTraDanhMucPhu(giaTri: unknown): KiemTra<number[]> {
  if (giaTri === null) return { giaTri: [] };
  if (!Array.isArray(giaTri) || !giaTri.every((id) => Number.isSafeInteger(id) && id > 0)) {
    return { loi: "Danh mục phụ không hợp lệ" };
  }
  return { giaTri: [...new Set<number>(giaTri)] };
}

function kiemTraMoTaNgan(giaTri: unknown): KiemTra<string | null> {
  const doc = docChuoi(giaTri, "Mô tả ngắn");
  if ("loi" in doc) return doc;
  if (doc.giaTri !== null && demKyTu(doc.giaTri) > MO_TA_TOI_DA) {
    return { loi: `Mô tả ngắn tối đa ${MO_TA_TOI_DA} ký tự` };
  }
  return doc;
}

/** Link: null hoặc URL đọc được, bắt đầu bằng https:// (CHECK articles_image_https / articles_source_https). */
function kiemTraLink(giaTri: unknown, tenO: string): KiemTra<string | null> {
  const doc = docChuoi(giaTri, tenO);
  if ("loi" in doc || doc.giaTri === null) return doc;
  if (!doc.giaTri.startsWith("https://")) return { loi: `${tenO} phải bắt đầu bằng https://` };
  try {
    new URL(doc.giaTri);
  } catch {
    return { loi: `${tenO} không hợp lệ` };
  }
  return doc;
}

/**
 * Kiểm tra body thêm/sửa bài → { duLieu } chỉ gồm các ô hợp lệ đã chuẩn hóa, hoặc { loi } (1 câu, nối bằng ". ").
 * - them: bắt buộc title, category_id. sua: mọi ô tùy chọn; title, category_id không được null.
 * - Gửi status → lỗi (đổi trạng thái là W17-BE).
 * - id, created_by, updated_by, published_at, created_at, updated_at và trường lạ → bỏ qua (BR18).
 */
export function kiemTraDuLieuBai(
  body: Record<string, unknown>,
  cheDo: "them" | "sua",
): { duLieu: DuLieuBai } | { loi: string } {
  const cacLoi: string[] = [];
  const duLieu: DuLieuBai = {};
  const coGui = (ten: string) => body[ten] !== undefined;

  if ("status" in body) cacLoi.push(LOI_GUI_TRANG_THAI);

  if (cheDo === "them" || coGui("title")) {
    const ketQua = kiemTraTieuDe(body.title);
    if ("loi" in ketQua) cacLoi.push(ketQua.loi);
    else duLieu.title = ketQua.giaTri;
  }
  if (cheDo === "them" || coGui("category_id")) {
    const ketQua = kiemTraDanhMuc(body.category_id);
    if ("loi" in ketQua) cacLoi.push(ketQua.loi);
    else duLieu.category_id = ketQua.giaTri;
  }
  if (coGui("extra_category_ids")) {
    const ketQua = kiemTraDanhMucPhu(body.extra_category_ids);
    if ("loi" in ketQua) cacLoi.push(ketQua.loi);
    else duLieu.extra_category_ids = ketQua.giaTri;
  }

  const cacO: Array<[keyof DuLieuBai, (giaTri: unknown) => KiemTra<string | null>]> = [
    ["image_url", (g) => kiemTraLink(g, "Link ảnh")],
    ["summary", kiemTraMoTaNgan],
    ["content", (g) => docChuoi(g, "Nội dung giới thiệu")],
    ["student_note", (g) => docChuoi(g, "Dành cho sinh viên CNTT")],
    ["source_name", (g) => docChuoi(g, "Tên nguồn")],
    ["source_url", (g) => kiemTraLink(g, "Link nguồn")],
  ];
  for (const [ten, kiemTra] of cacO) {
    if (!coGui(ten)) continue;
    const ketQua = kiemTra(body[ten]);
    if ("loi" in ketQua) cacLoi.push(ketQua.loi);
    else (duLieu as Record<string, unknown>)[ten] = ketQua.giaTri;
  }

  if (cacLoi.length > 0) return { loi: cacLoi.join(". ") };
  return { duLieu };
}

// ---------------------------------------------------------------- BR03: ô bắt buộc khi không còn là nháp

/** Ô bắt buộc để bài ở trạng thái published/hidden (CHECK articles_publish_ready) + nhãn tiếng Việt. */
export const TRUONG_BAT_BUOC_XUAT_BAN = [
  { truong: "summary", nhan: "Mô tả ngắn" },
  { truong: "content", nhan: "Nội dung giới thiệu" },
  { truong: "source_name", nhan: "Tên nguồn" },
  { truong: "source_url", nhan: "Link nguồn" },
] as const;

type TruongBatBuoc = (typeof TRUONG_BAT_BUOC_XUAT_BAN)[number]["truong"];

/** Nhãn các ô bắt buộc còn trống (null hoặc chỉ khoảng trắng), theo thứ tự TRUONG_BAT_BUOC_XUAT_BAN. */
export function layTruongConThieu(bai: Partial<Record<TruongBatBuoc, string | null | undefined>>): string[] {
  return TRUONG_BAT_BUOC_XUAT_BAN.filter(({ truong }) => !bai[truong]?.trim()).map(({ nhan }) => nhan);
}
