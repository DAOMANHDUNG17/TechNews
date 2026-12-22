package com.example.technews.moduleA;

import android.app.Activity;
import android.content.Intent;
import android.view.View;
import android.widget.TextView;

import androidx.annotation.NonNull;

import com.example.technews.R;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.PhienDangNhap;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Nhãn "🔥 5" (số ngày đọc liên tiếp) ở Trang chủ và thẻ hồ sơ màn Tài khoản. Bấm → màn Lịch sử đọc.
// Số liệu từ GET /api/me/reading-streak. Khách hoặc tải lỗi thì ẩn nhãn, không báo gì.
public class NhanChuoiDoc {

    // Gọi mỗi lần màn hiện lại để số ngày luôn mới
    public static void hien(Activity manHinh, TextView txtChuoi) {
        String token = PhienDangNhap.layToken(manHinh);
        if (token == null) {
            txtChuoi.setVisibility(View.GONE);
            return;
        }
        txtChuoi.setOnClickListener(v -> manHinh.startActivity(new Intent(manHinh, LichSuDocActivity.class)));
        ApiClient.taoApi(ApiModuleA.class).layChuoiNgayDoc(token).enqueue(new Callback<PhanHoiDuLieu<ChuoiNgayDoc>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<ChuoiNgayDoc>> call,
                                   @NonNull Response<PhanHoiDuLieu<ChuoiNgayDoc>> phanHoi) {
                // Vừa đăng xuất / đổi tài khoản trong lúc chờ → bỏ kết quả cũ
                if (!token.equals(PhienDangNhap.layToken(manHinh))) return;
                if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                    int soNgay = phanHoi.body().data.current_streak;
                    txtChuoi.setText(manHinh.getString(R.string.a_nhan_chuoi, soNgay));
                    txtChuoi.setContentDescription(manHinh.getString(R.string.a_mo_ta_nhan_chuoi, soNgay));
                    txtChuoi.setVisibility(View.VISIBLE);
                } else {
                    txtChuoi.setVisibility(View.GONE);
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<ChuoiNgayDoc>> call, @NonNull Throwable loi) {
                txtChuoi.setVisibility(View.GONE);
            }
        });
    }
}
