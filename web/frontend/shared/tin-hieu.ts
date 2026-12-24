"use client";

// Nghe tín hiệu thời gian thực (Supabase Realtime Broadcast) cho Website Admin.
//   - Cả trang dùng chung 1 kết nối WebSocket: có trang / khối nào đang nghe thì mở, không còn ai nghe 15 giây thì đóng.
//   - Địa chỉ + khóa công khai lấy từ GET /api/realtime (không ghi khóa trong code, không cần biến môi trường riêng).
//   - Nối WebSocket thẳng theo giao thức của Supabase Realtime (Phoenix), không dùng thư viện Supabase:
//     frontend chỉ NGHE tín hiệu "có thay đổi", dữ liệu thật vẫn lấy qua API (goiApi).
//   - Rớt mạng → tự nối lại (chờ 1s, 2s, 5s, 10s, 30s); nối lại xong báo mọi trang tải lại vì có thể đã lỡ tín hiệu.
// Dùng: useTinHieu(["binh_luan"], taiLaiBang, (duLieu) => duLieu.loai === "bai").

import { useEffect, useRef } from "react";
import { goiApi } from "@/frontend/shared/goi-api";
import type { CauHinhTinHieu, DuLieuTinHieu, SuKienTinHieu } from "@/shared/kieu-du-lieu";

/** "ket_noi_lai" = vừa nối lại sau khi rớt mạng (có thể đã lỡ tín hiệu). */
type TinHieuNhan = { suKien: SuKienTinHieu; duLieu: DuLieuTinHieu } | { suKien: "ket_noi_lai" };
type NguoiNghe = (tinHieu: TinHieuNhan) => void;

const CAC_SU_KIEN: readonly SuKienTinHieu[] = ["binh_luan", "tim", "phan_hoi"];
const NHIP_TIM = 25_000; // Supabase cần nhận "heartbeat" đều đặn, quá 60 giây im lặng sẽ ngắt
const CHO_DONG = 15_000;
const CHO_NOI_LAI = [1_000, 2_000, 5_000, 10_000, 30_000];
/** Gộp các tín hiệu đến dồn dập thành 1 lần tải; 2 lần tải cách nhau ít nhất KHOANG_CACH_TAI. */
const CHO_GOP = 700;
const KHOANG_CACH_TAI = 2_000;

const dsNguoiNghe = new Set<NguoiNghe>();
let cauHinh: CauHinhTinHieu | null = null;
let ketNoi: WebSocket | null = null;
let soRef = 0;
let refVaoKenh: string | null = null;
let refNhipDangCho: string | null = null;
let daVaoKenh = false;
let soLanThu = 0;
let henNhip: ReturnType<typeof setInterval> | undefined;
let henNoiLai: ReturnType<typeof setTimeout> | undefined;
let henDong: ReturnType<typeof setTimeout> | undefined;

function phat(tinHieu: TinHieuNhan) {
  for (const nghe of [...dsNguoiNghe]) {
    try {
      nghe(tinHieu);
    } catch {
      // 1 trang lỗi không làm hỏng các trang khác
    }
  }
}

function guiTin(ws: WebSocket, topic: string, event: string, payload: unknown): string {
  const ref = String(++soRef);
  ws.send(JSON.stringify({ topic, event, payload, ref, join_ref: event === "phx_join" ? ref : undefined }));
  return ref;
}

function henNoiLaiSau() {
  clearTimeout(henNoiLai);
  if (dsNguoiNghe.size === 0) return;
  const cho = CHO_NOI_LAI[Math.min(soLanThu, CHO_NOI_LAI.length - 1)];
  soLanThu++;
  henNoiLai = setTimeout(() => void moKetNoi(), cho);
}

async function moKetNoi() {
  if (ketNoi || dsNguoiNghe.size === 0 || typeof WebSocket === "undefined") return;
  if (!cauHinh) {
    try {
      cauHinh = await goiApi<CauHinhTinHieu>("GET", "/api/realtime");
    } catch {
      henNoiLaiSau();
      return;
    }
  }
  if (ketNoi || dsNguoiNghe.size === 0) return;

  const chuDe = `realtime:${cauHinh.channel}`;
  const khoa = cauHinh.api_key;
  const ws = new WebSocket(`${cauHinh.websocket_url}?apikey=${encodeURIComponent(khoa)}&vsn=1.0.0`);
  ketNoi = ws;

  ws.onopen = () => {
    refVaoKenh = guiTin(ws, chuDe, "phx_join", {
      config: { broadcast: { ack: false, self: false }, presence: { key: "", enabled: false }, postgres_changes: [], private: false },
      access_token: khoa,
    });
  };

  ws.onmessage = (e) => {
    let tin: { topic?: string; event?: string; ref?: string | null; payload?: Record<string, unknown> };
    try {
      tin = JSON.parse(String(e.data));
    } catch {
      return;
    }
    if (tin.topic === "phoenix" && tin.ref === refNhipDangCho) {
      refNhipDangCho = null; // máy chủ đã trả lời heartbeat
      return;
    }
    if (tin.topic !== chuDe) return;
    if (tin.event === "phx_reply" && tin.ref === refVaoKenh) {
      if (tin.payload?.status !== "ok") {
        ws.close();
        return;
      }
      soLanThu = 0;
      clearInterval(henNhip);
      refNhipDangCho = null;
      henNhip = setInterval(() => {
        // Heartbeat trước chưa được trả lời → kết nối đã chết dù trình duyệt chưa biết → đóng để nối lại
        if (refNhipDangCho !== null) ws.close();
        else refNhipDangCho = guiTin(ws, "phoenix", "heartbeat", {});
      }, NHIP_TIM);
      if (daVaoKenh) phat({ suKien: "ket_noi_lai" });
      daVaoKenh = true;
    } else if (tin.event === "broadcast") {
      const suKien = tin.payload?.event;
      const duLieu = tin.payload?.payload as DuLieuTinHieu | undefined;
      if (CAC_SU_KIEN.includes(suKien as SuKienTinHieu) && duLieu && typeof duLieu.ma === "number") {
        phat({ suKien: suKien as SuKienTinHieu, duLieu });
      }
    } else if (tin.event === "phx_error" || tin.event === "phx_close") {
      ws.close();
    }
  };

  ws.onclose = () => {
    if (ketNoi !== ws) return;
    ketNoi = null;
    clearInterval(henNhip);
    henNoiLaiSau();
  };
}

function dangKy(nghe: NguoiNghe) {
  dsNguoiNghe.add(nghe);
  clearTimeout(henDong);
  if (!ketNoi) {
    clearTimeout(henNoiLai);
    void moKetNoi();
  }
}

function huyDangKy(nghe: NguoiNghe) {
  dsNguoiNghe.delete(nghe);
  if (dsNguoiNghe.size > 0) return;
  clearTimeout(henDong);
  henDong = setTimeout(() => {
    if (dsNguoiNghe.size > 0) return;
    clearTimeout(henNoiLai);
    clearInterval(henNhip);
    const ws = ketNoi;
    ketNoi = null;
    ws?.close();
  }, CHO_DONG);
}

// Quay lại tab mà kết nối đã rớt (máy ngủ, đổi mạng) → nối lại ngay, không chờ hết lượt chờ
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && !ketNoi && dsNguoiNghe.size > 0) {
      soLanThu = 0;
      clearTimeout(henNoiLai);
      void moKetNoi();
    }
  });
}

/**
 * Nghe tín hiệu trong lúc component còn hiện. Tín hiệu đúng loại (và qua boLoc nếu có) → gọi xuLy()
 * (gộp tín hiệu dồn dập thành 1 lần). Vừa nối lại sau khi rớt mạng → cũng gọi xuLy() để không lỡ thay đổi.
 * xuLy / boLoc luôn dùng bản mới nhất của lần vẽ gần nhất, không cần useCallback.
 */
export function useTinHieu(
  cacSuKien: readonly SuKienTinHieu[],
  xuLy: () => void,
  boLoc?: (duLieu: DuLieuTinHieu, suKien: SuKienTinHieu) => boolean,
): void {
  const moiNhat = useRef({ cacSuKien, xuLy, boLoc });
  useEffect(() => {
    moiNhat.current = { cacSuKien, xuLy, boLoc };
  });

  useEffect(() => {
    let hen: ReturnType<typeof setTimeout> | undefined;
    let lanTaiTruoc = 0;
    const nghe: NguoiNghe = (tinHieu) => {
      const { cacSuKien: dsSuKien, boLoc: loc } = moiNhat.current;
      if (tinHieu.suKien !== "ket_noi_lai") {
        if (!dsSuKien.includes(tinHieu.suKien)) return;
        if (loc && !loc(tinHieu.duLieu, tinHieu.suKien)) return;
      }
      if (hen !== undefined) return; // đã hẹn 1 lần tải, tín hiệu này gộp vào đó
      const cho = Math.max(CHO_GOP, lanTaiTruoc + KHOANG_CACH_TAI - Date.now());
      hen = setTimeout(() => {
        hen = undefined;
        lanTaiTruoc = Date.now();
        moiNhat.current.xuLy();
      }, cho);
    };
    dangKy(nghe);
    return () => {
      clearTimeout(hen);
      huyDangKy(nghe);
    };
  }, []);
}
