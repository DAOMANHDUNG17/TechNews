import "server-only";
import { after } from "next/server";
import type { CauHinhTinHieu, DuLieuTinHieu, SuKienTinHieu } from "@/shared/kieu-du-lieu";
import { traVeDuLieu, traVeLoi } from "@/backend/shared/phan-hoi";

// Tín hiệu thời gian thực qua Supabase Realtime Broadcast (kênh công khai "technews").
//   - Máy chủ: ghi database xong thì gọi guiTinHieu(...). Gửi chạy SAU khi đã trả kết quả (after),
//     lỗi hay chậm cũng không làm hỏng / chậm API.
//   - Web / App: GET /api/realtime lấy địa chỉ + khóa công khai, nối WebSocket, nghe tín hiệu rồi tự gọi lại API cũ.
// Tín hiệu chỉ mang mã số. Ai cầm khóa công khai cũng gửi được tín hiệu giả, nhưng tín hiệu giả chỉ làm
// màn hình tải lại thêm 1 lần, không đổi được dữ liệu (dữ liệu thật luôn lấy qua API).

export const KENH_TIN_HIEU = "technews";

/** Chờ Supabase tối đa bao lâu khi gửi tín hiệu (ms). */
const THOI_GIAN_CHO = 3000;

async function guiNgay(suKien: SuKienTinHieu, duLieu: DuLieuTinHieu): Promise<void> {
  const url = process.env.SUPABASE_URL;
  const khoa = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !khoa) return;
  // Không gửi được tín hiệu thì chỉ ghi log ngắn (không in khóa, không ném lỗi):
  // màn hình vẫn đúng khi người dùng tải lại / mở lại
  try {
    const phanHoi = await fetch(`${url}/realtime/v1/api/broadcast`, {
      method: "POST",
      headers: { apikey: khoa, Authorization: `Bearer ${khoa}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messages: [{ topic: KENH_TIN_HIEU, event: suKien, payload: duLieu, private: false }] }),
      cache: "no-store",
      signal: AbortSignal.timeout(THOI_GIAN_CHO),
    });
    if (!phanHoi.ok) console.error(`[tin-hieu] Supabase từ chối tín hiệu "${suKien}": HTTP ${phanHoi.status}`);
    await phanHoi.body?.cancel(); // không cần nội dung trả về
  } catch (loi) {
    console.error(`[tin-hieu] Không gửi được tín hiệu "${suKien}": ${loi instanceof Error ? loi.name : "lỗi không rõ"}`);
  }
}

/** Báo "có thay đổi" cho mọi Web / App đang nghe. Gọi sau khi ghi database thành công. */
export function guiTinHieu(suKien: SuKienTinHieu, duLieu: DuLieuTinHieu): void {
  try {
    after(() => guiNgay(suKien, duLieu));
  } catch {
    // Ngoài 1 lần gọi API (không có after) → gửi luôn
    void guiNgay(suKien, duLieu);
  }
}

/**
 * Khóa có đúng là khóa CÔNG KHAI không: "sb_publishable_..." hoặc JWT có role = "anon".
 * Chỉ đọc phần payload để chặn đưa nhầm khóa bí mật (sb_secret_..., JWT service_role) lên trình duyệt / App;
 * không kiểm tra chữ ký (đây không phải bước xác thực). Trả mô tả ngắn để ghi log, KHÔNG chứa khóa.
 */
function kiemTraKhoaCongKhai(khoa: string): { dung: true } | { dung: false; dang: string } {
  if (khoa.startsWith("sb_publishable_")) return { dung: true };
  if (khoa.startsWith("sb_secret_")) return { dung: false, dang: "khóa bí mật sb_secret_" };
  const phan = khoa.split(".");
  if (phan.length !== 3) return { dung: false, dang: "không phải sb_publishable_ cũng không phải JWT" };
  try {
    const noiDung: unknown = JSON.parse(Buffer.from(phan[1], "base64url").toString("utf8"));
    const vaiTro = typeof noiDung === "object" && noiDung !== null ? (noiDung as { role?: unknown }).role : undefined;
    if (vaiTro === "anon") return { dung: true };
    return { dung: false, dang: `JWT role = ${typeof vaiTro === "string" ? vaiTro : "không có"}` };
  } catch {
    return { dung: false, dang: "JWT không đọc được" };
  }
}

const LOI_CAU_HINH = "Máy chủ chưa cấu hình kênh thời gian thực";

// GET /api/realtime — công khai. Trả cách nối kênh tín hiệu; api_key là khóa công khai (anon / publishable)
// mà Supabase cho phép đưa lên trình duyệt / App: chính sách RLS chặn đọc dữ liệu riêng tư bằng khóa này.
// SUPABASE_ANON_KEY không phải khóa công khai → 500, không bao giờ trả khóa đó ra ngoài.
export function GET(): Response {
  const url = process.env.SUPABASE_URL;
  const khoaCongKhai = process.env.SUPABASE_ANON_KEY;
  if (!url || !khoaCongKhai) {
    console.error(`[tin-hieu] Thiếu biến môi trường ${!url ? "SUPABASE_URL" : "SUPABASE_ANON_KEY"}`);
    return traVeLoi(500, "INTERNAL_ERROR", LOI_CAU_HINH);
  }
  const kiemTra = kiemTraKhoaCongKhai(khoaCongKhai);
  if (!kiemTra.dung) {
    console.error(`[tin-hieu] SUPABASE_ANON_KEY không phải khóa công khai (${kiemTra.dang}), không trả cho /api/realtime`);
    return traVeLoi(500, "INTERNAL_ERROR", LOI_CAU_HINH);
  }
  const cauHinh: CauHinhTinHieu = {
    websocket_url: `${url.replace(/^http/, "ws")}/realtime/v1/websocket`,
    api_key: khoaCongKhai,
    channel: KENH_TIN_HIEU,
  };
  return traVeDuLieu(cauHinh);
}
