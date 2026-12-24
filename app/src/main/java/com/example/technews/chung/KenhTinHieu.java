package com.example.technews.chung;

import android.net.Uri;
import android.os.Handler;
import android.os.Looper;

import androidx.annotation.NonNull;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.concurrent.TimeUnit;

import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import okhttp3.WebSocket;
import okhttp3.WebSocketListener;
import retrofit2.Call;
import retrofit2.Callback;

// Kênh tín hiệu thời gian thực dùng chung cả App (Supabase Realtime Broadcast, kênh công khai "technews").
// Máy chủ ghi xong (bình luận, tim, phản hồi) thì gửi tín hiệu "có thay đổi" kèm mã số;
// màn nhận được tự gọi lại API cũ để lấy số liệu thật. Tín hiệu KHÔNG mang nội dung, email hay tên.
//   - Màn nào cần: dangKy(...) trong onResume, huyDangKy(...) trong onPause.
//   - Có màn đang nghe → tự nối WebSocket (OkHttp có sẵn, không thêm thư viện);
//     không còn màn nào nghe 15 giây (vd. App xuống nền) → tự đóng cho đỡ tốn pin.
//   - Địa chỉ + khóa công khai lấy từ GET /api/realtime, không ghi khóa trong App.
//   - Rớt mạng → tự nối lại (chờ 1s, 2s, 5s, 10s, 30s). Nối lại xong báo KET_NOI_LAI để màn tải lại (có thể đã lỡ tín hiệu).
// Mọi hàm chạy trên luồng chính; người nghe cũng được gọi trên luồng chính (đổi view được ngay).
public final class KenhTinHieu {

    // Người nghe: suKien = BINH_LUAN | TIM | PHAN_HOI | KET_NOI_LAI;
    // loai = "bai" | "video" (null với PHAN_HOI, KET_NOI_LAI); ma = mã bài / video / phản hồi (0 với KET_NOI_LAI)
    public interface NguoiNghe {
        void nhanTinHieu(String suKien, String loai, long ma);
    }

    public static final String BINH_LUAN = "binh_luan";
    public static final String TIM = "tim";
    public static final String PHAN_HOI = "phan_hoi";
    public static final String KET_NOI_LAI = "ket_noi_lai";
    public static final String LOAI_BAI = "bai";
    public static final String LOAI_VIDEO = "video";

    private static final long NHIP_TIM = 25_000;   // Supabase cần "heartbeat" đều, im lặng quá 60 giây sẽ ngắt
    private static final long CHO_DONG = 15_000;
    private static final long[] CHO_NOI_LAI = {1_000, 2_000, 5_000, 10_000, 30_000};

    private static final Handler luongChinh = new Handler(Looper.getMainLooper());
    private static final Set<NguoiNghe> dsNguoiNghe = new LinkedHashSet<>();

    private static OkHttpClient mayKhach;
    private static ApiChung.CauHinhTinHieu cauHinh;
    private static boolean dangLayCauHinh = false;
    private static WebSocket ketNoi;
    private static String chuDe;               // "realtime:technews"
    private static int soRef = 0;
    private static String refVaoKenh;
    private static String refNhipDangCho;      // heartbeat đã gửi mà máy chủ chưa trả lời
    private static boolean daVaoKenh = false;  // đã vào kênh ít nhất 1 lần → lần sau là nối lại
    private static int soLanThu = 0;

    private KenhTinHieu() {
    }

    // Màn bắt đầu nghe (gọi trong onResume)
    public static void dangKy(@NonNull NguoiNghe nguoiNghe) {
        dsNguoiNghe.add(nguoiNghe);
        luongChinh.removeCallbacks(dongKhiRanh);
        if (ketNoi == null) {
            luongChinh.removeCallbacks(noiLai);
            moKetNoi();
        }
    }

    // Màn thôi nghe (gọi trong onPause). Không còn ai nghe 15 giây thì đóng kết nối
    public static void huyDangKy(@NonNull NguoiNghe nguoiNghe) {
        dsNguoiNghe.remove(nguoiNghe);
        if (dsNguoiNghe.isEmpty()) {
            luongChinh.removeCallbacks(dongKhiRanh);
            luongChinh.postDelayed(dongKhiRanh, CHO_DONG);
        }
    }

    private static final Runnable noiLai = KenhTinHieu::moKetNoi;

    // Gửi heartbeat; lần trước chưa được trả lời → kết nối đã chết dù máy chưa biết → hủy để nối lại
    private static final Runnable guiNhipTim = new Runnable() {
        @Override
        public void run() {
            if (ketNoi == null) return;
            if (refNhipDangCho != null) {
                ketNoi.cancel();
                return;
            }
            refNhipDangCho = guiTin(ketNoi, "phoenix", "heartbeat", new JsonObject());
            luongChinh.postDelayed(this, NHIP_TIM);
        }
    };

    private static final Runnable dongKhiRanh = () -> {
        if (!dsNguoiNghe.isEmpty()) return;
        luongChinh.removeCallbacks(noiLai);
        luongChinh.removeCallbacks(guiNhipTim);
        WebSocket cu = ketNoi;
        ketNoi = null;
        if (cu != null) cu.close(1000, null);
    };

    // (1) Lấy cấu hình (1 lần) rồi nối WebSocket
    private static void moKetNoi() {
        if (ketNoi != null || dsNguoiNghe.isEmpty()) return;
        if (cauHinh == null) {
            layCauHinh();
            return;
        }
        if (mayKhach == null) {
            mayKhach = new OkHttpClient.Builder()
                    .connectTimeout(15, TimeUnit.SECONDS)
                    .readTimeout(0, TimeUnit.SECONDS) // WebSocket chờ tín hiệu lâu, không đặt hạn đọc
                    .build();
        }
        chuDe = "realtime:" + cauHinh.channel;
        String diaChi = cauHinh.websocket_url + "?apikey="
                + Uri.encode(cauHinh.api_key) + "&vsn=1.0.0";
        ketNoi = mayKhach.newWebSocket(new Request.Builder().url(diaChi).build(), new BoNghe());
    }

    // GET /api/realtime → địa chỉ WebSocket, khóa công khai, tên kênh
    private static void layCauHinh() {
        if (dangLayCauHinh) return;
        dangLayCauHinh = true;
        ApiClient.taoApi(ApiChung.class).layCauHinhTinHieu().enqueue(new Callback<PhanHoiDuLieu<ApiChung.CauHinhTinHieu>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<ApiChung.CauHinhTinHieu>> call,
                                   @NonNull retrofit2.Response<PhanHoiDuLieu<ApiChung.CauHinhTinHieu>> phanHoi) {
                dangLayCauHinh = false;
                ApiChung.CauHinhTinHieu duLieu = phanHoi.body() != null ? phanHoi.body().data : null;
                if (phanHoi.isSuccessful() && duLieu != null && duLieu.websocket_url != null
                        && duLieu.api_key != null && duLieu.channel != null) {
                    cauHinh = duLieu;
                    moKetNoi();
                } else {
                    henNoiLai();
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<ApiChung.CauHinhTinHieu>> call, @NonNull Throwable loi) {
                dangLayCauHinh = false;
                henNoiLai();
            }
        });
    }

    private static void henNoiLai() {
        luongChinh.removeCallbacks(noiLai);
        if (dsNguoiNghe.isEmpty()) return;
        long cho = CHO_NOI_LAI[Math.min(soLanThu, CHO_NOI_LAI.length - 1)];
        soLanThu++;
        luongChinh.postDelayed(noiLai, cho);
    }

    private static String guiTin(WebSocket ws, String topic, String event, JsonObject payload) {
        String ref = String.valueOf(++soRef);
        JsonObject tin = new JsonObject();
        tin.addProperty("topic", topic);
        tin.addProperty("event", event);
        tin.add("payload", payload);
        tin.addProperty("ref", ref);
        if ("phx_join".equals(event)) tin.addProperty("join_ref", ref);
        ws.send(tin.toString());
        return ref;
    }

    // (2) Xử lý tin từ máy chủ (đã chuyển về luồng chính)
    private static void xuLyTin(WebSocket ws, String vanBan) {
        if (ws != ketNoi) return; // tin của kết nối cũ đã bỏ
        JsonObject tin;
        try {
            tin = JsonParser.parseString(vanBan).getAsJsonObject();
        } catch (RuntimeException loi) {
            return;
        }
        String topic = chuoi(tin, "topic");
        String event = chuoi(tin, "event");
        String ref = chuoi(tin, "ref");
        JsonObject payload = tin.has("payload") && tin.get("payload").isJsonObject() ? tin.getAsJsonObject("payload") : null;

        if ("phoenix".equals(topic)) {
            if (ref != null && ref.equals(refNhipDangCho)) refNhipDangCho = null;
            return;
        }
        if (!dungChuDe(topic)) return;

        if ("phx_reply".equals(event) && ref != null && ref.equals(refVaoKenh)) {
            if (payload == null || !"ok".equals(chuoi(payload, "status"))) {
                ws.cancel();
                return;
            }
            soLanThu = 0;
            refNhipDangCho = null;
            luongChinh.removeCallbacks(guiNhipTim);
            luongChinh.postDelayed(guiNhipTim, NHIP_TIM);
            if (daVaoKenh) phat(KET_NOI_LAI, null, 0);
            daVaoKenh = true;
        } else if ("broadcast".equals(event) && payload != null) {
            String suKien = chuoi(payload, "event");
            JsonObject duLieu = payload.has("payload") && payload.get("payload").isJsonObject()
                    ? payload.getAsJsonObject("payload") : null;
            if (duLieu == null || !(BINH_LUAN.equals(suKien) || TIM.equals(suKien) || PHAN_HOI.equals(suKien))) return;
            long ma;
            try {
                ma = duLieu.get("ma").getAsLong();
            } catch (RuntimeException loi) {
                return;
            }
            phat(suKien, chuoi(duLieu, "loai"), ma);
        } else if ("phx_error".equals(event) || "phx_close".equals(event)) {
            ws.cancel();
        }
    }

    private static boolean dungChuDe(String topic) {
        return chuDe != null && chuDe.equals(topic);
    }

    // Kết nối đóng / lỗi (đã chuyển về luồng chính) → nối lại nếu còn người nghe
    private static void xuLyDong(WebSocket ws) {
        if (ws != ketNoi) return;
        ketNoi = null;
        luongChinh.removeCallbacks(guiNhipTim);
        henNoiLai();
    }

    private static void phat(String suKien, String loai, long ma) {
        for (NguoiNghe nguoiNghe : new ArrayList<>(dsNguoiNghe)) {
            try {
                nguoiNghe.nhanTinHieu(suKien, loai, ma);
            } catch (RuntimeException loi) {
                // 1 màn lỗi không làm hỏng các màn khác
            }
        }
    }

    private static String chuoi(JsonObject doiTuong, String ten) {
        JsonElement giaTri = doiTuong.get(ten);
        return giaTri != null && giaTri.isJsonPrimitive() ? giaTri.getAsString() : null;
    }

    // Bộ nghe của OkHttp (chạy trên luồng của OkHttp) → chuyển mọi việc về luồng chính
    private static class BoNghe extends WebSocketListener {
        @Override
        public void onOpen(@NonNull WebSocket ws, @NonNull Response phanHoi) {
            luongChinh.post(() -> {
                if (ws != ketNoi || cauHinh == null) return;
                JsonObject phatSong = new JsonObject();
                phatSong.addProperty("ack", false);
                phatSong.addProperty("self", false);
                JsonObject hienDien = new JsonObject();
                hienDien.addProperty("key", "");
                hienDien.addProperty("enabled", false);
                JsonObject caiDat = new JsonObject();
                caiDat.add("broadcast", phatSong);
                caiDat.add("presence", hienDien);
                caiDat.add("postgres_changes", new JsonArray());
                caiDat.addProperty("private", false);
                JsonObject payload = new JsonObject();
                payload.add("config", caiDat);
                payload.addProperty("access_token", cauHinh.api_key);
                refVaoKenh = guiTin(ws, chuDe, "phx_join", payload);
            });
        }

        @Override
        public void onMessage(@NonNull WebSocket ws, @NonNull String vanBan) {
            luongChinh.post(() -> xuLyTin(ws, vanBan));
        }

        @Override
        public void onClosing(@NonNull WebSocket ws, int ma, @NonNull String lyDo) {
            ws.close(1000, null);
        }

        @Override
        public void onClosed(@NonNull WebSocket ws, int ma, @NonNull String lyDo) {
            luongChinh.post(() -> xuLyDong(ws));
        }

        @Override
        public void onFailure(@NonNull WebSocket ws, @NonNull Throwable loi, Response phanHoi) {
            luongChinh.post(() -> xuLyDong(ws));
        }
    }
}
