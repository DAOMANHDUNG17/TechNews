package com.example.technews.moduleA;

import android.content.Context;

import androidx.annotation.NonNull;

import com.example.technews.chung.ApiClient;
import com.example.technews.chung.PhienDangNhap;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Móc nối ghi Lịch sử đọc, gọi từ ChiTietBaiActivity.hienBaiViet(...) sau khi tải bài thành công.
public class GhiLichSuDoc {

    // Đã đăng nhập thì gọi POST /api/me/history ở luồng nền; khách thì không ghi gì (BR24).
    // Lỗi gì cũng bỏ qua: không báo, không đăng xuất, không làm hỏng màn Chi tiết bài.
    public static void ghi(Context context, long maBai) {
        String token = PhienDangNhap.layToken(context);
        if (token == null) return;
        ApiClient.taoApi(ApiModuleA.class)
                .ghiLichSuDoc(token, new YeuCauGhiDoc(maBai))
                .enqueue(new Callback<Void>() {
                    @Override
                    public void onResponse(@NonNull Call<Void> call, @NonNull Response<Void> phanHoi) {
                        // Không cần làm gì, kể cả khi API trả lỗi
                    }

                    @Override
                    public void onFailure(@NonNull Call<Void> call, @NonNull Throwable loi) {
                        // Mất mạng: bỏ qua
                    }
                });
    }
}
