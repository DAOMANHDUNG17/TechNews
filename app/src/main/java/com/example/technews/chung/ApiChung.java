package com.example.technews.chung;

import retrofit2.Call;
import retrofit2.http.GET;

// API dùng chung: kiểm tra App có kết nối được máy chủ không; lấy cách nối kênh tín hiệu thời gian thực
public interface ApiChung {

    // GET /api/health → { "data": { "ok": true, "database": true } }
    @GET("api/health")
    Call<PhanHoiDuLieu<TrangThaiMayChu>> kiemTraKetNoi();

    // GET /api/realtime → cách nối kênh tín hiệu thời gian thực (KenhTinHieu dùng)
    @GET("api/realtime")
    Call<PhanHoiDuLieu<CauHinhTinHieu>> layCauHinhTinHieu();

    // Dữ liệu trả về của /api/health
    class TrangThaiMayChu {
        public boolean ok;
        public boolean database;
    }

    // Dữ liệu trả về của /api/realtime. api_key là khóa CÔNG KHAI của Supabase (không phải khóa bí mật)
    class CauHinhTinHieu {
        public String websocket_url;
        public String api_key;
        public String channel;
    }
}
