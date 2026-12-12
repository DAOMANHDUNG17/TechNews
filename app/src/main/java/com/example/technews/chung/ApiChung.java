package com.example.technews.chung;

import retrofit2.Call;
import retrofit2.http.GET;

// API dùng chung: kiểm tra App có kết nối được máy chủ không
public interface ApiChung {

    // GET /api/health → { "data": { "ok": true, "database": true } }
    @GET("api/health")
    Call<PhanHoiDuLieu<TrangThaiMayChu>> kiemTraKetNoi();

    // Dữ liệu trả về của /api/health
    class TrangThaiMayChu {
        public boolean ok;
        public boolean database;
    }
}
