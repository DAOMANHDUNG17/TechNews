// Cửa DUY NHẤT để Frontend nói chuyện với Backend (giống App Android: chỉ qua HTTP).
// Tự gắn token đăng nhập, đọc khuôn { data } / { data, meta } / { error } của API.
// Không import code Backend, không dùng thư viện Supabase, không đọc key.

import type { MaLoi, PhanHoiDanhSach, PhanHoiLoi, PhanHoiThanhCong } from "@/shared/kieu-du-lieu";

/** Khóa localStorage giữ access_token (W05 lưu token vào đây khi đăng nhập). */
export const KHOA_TOKEN = "technews_token";

export function layToken(): string | null {
  try {
    return localStorage.getItem(KHOA_TOKEN);
  } catch {
    return null; // chạy trên máy chủ hoặc trình duyệt chặn localStorage
  }
}

export function luuToken(token: string): void {
  try {
    localStorage.setItem(KHOA_TOKEN, token);
  } catch {
    // bỏ qua: không lưu được thì lần sau phải đăng nhập lại
  }
}

export function xoaToken(): void {
  try {
    localStorage.removeItem(KHOA_TOKEN);
  } catch {
    // bỏ qua
  }
}

/** Lỗi khi gọi API. Trang hiện cho người dùng bằng: message.error(loi.message). */
export class LoiApi extends Error {
  /** Mã HTTP (0 = không kết nối được máy chủ). */
  maHttp: number;
  code: MaLoi | "NETWORK_ERROR";

  constructor(maHttp: number, code: MaLoi | "NETWORK_ERROR", thongBao: string) {
    super(thongBao);
    this.name = "LoiApi";
    this.maHttp = maHttp;
    this.code = code;
  }
}

type PhuongThuc = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

const loiMang = () => new LoiApi(0, "NETWORK_ERROR", "Không kết nối được máy chủ, vui lòng thử lại");

/**
 * 401 → token hết hạn/sai: xóa token rồi chuyển /login.
 * Trừ khi đang ở /login hoặc đang gọi /api/auth/login (sai mật khẩu cũng trả 401,
 * trang Đăng nhập cần hiện lỗi tại chỗ).
 */
function xuLyChuaDangNhap(duongDan: string): void {
  xoaToken();
  const dangGoiDangNhap = duongDan.split("?")[0] === "/api/auth/login";
  if (!dangGoiDangNhap && window.location.pathname !== "/login") {
    window.location.href = "/login";
  }
}

/** Gửi yêu cầu (body là JSON, hoặc FormData khi tải file), trả nguyên JSON khi thành công (204 → null); lỗi → ném LoiApi. */
async function guiYeuCau(method: PhuongThuc, duongDan: string, body?: unknown): Promise<unknown> {
  const headers: Record<string, string> = {};
  const laFormData = body instanceof FormData; // trình duyệt tự đặt Content-Type kèm ranh giới multipart
  if (body !== undefined && !laFormData) headers["Content-Type"] = "application/json";
  const token = layToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let phanHoi: Response;
  try {
    phanHoi = await fetch(duongDan, {
      method,
      headers,
      body: body === undefined || laFormData ? body : JSON.stringify(body),
    });
  } catch {
    throw loiMang(); // mất mạng, máy chủ không chạy
  }

  if (phanHoi.status === 401) xuLyChuaDangNhap(duongDan);
  if (phanHoi.status === 204) return null;

  let noiDung: unknown;
  try {
    noiDung = await phanHoi.json();
  } catch {
    throw loiMang(); // JSON hỏng (vd. máy chủ trả trang HTML lỗi)
  }

  const loi = (noiDung as Partial<PhanHoiLoi> | null)?.error;
  if (loi) throw new LoiApi(phanHoi.status, loi.code, loi.message);
  if (!phanHoi.ok) throw loiMang();
  return noiDung;
}

/**
 * Gọi API, trả phần `data`. API trả 204 (vd. xóa xong) → null.
 *   const toi = await goiApi<Profile>("GET", "/api/me");
 *   await goiApi<Category>("POST", "/api/admin/categories", { code, name });
 */
export async function goiApi<T>(method: PhuongThuc, duongDan: string, body?: unknown): Promise<T> {
  const noiDung = (await guiYeuCau(method, duongDan, body)) as PhanHoiThanhCong<T> | null;
  return (noiDung === null ? null : noiDung.data) as T;
}

/**
 * Gọi API danh sách có phân trang (GET), trả { data, meta: { page, limit, total } }.
 *   const { data, meta } = await goiApiDanhSach<AdminArticle>("/api/admin/articles?page=1&limit=20");
 */
export async function goiApiDanhSach<T>(duongDan: string): Promise<PhanHoiDanhSach<T>> {
  return (await guiYeuCau("GET", duongDan)) as PhanHoiDanhSach<T>;
}
