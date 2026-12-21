package com.example.technews.moduleC;

import android.app.Activity;
import android.app.Application;
import android.content.Intent;
import android.os.Bundle;
import android.widget.Button;

import androidx.annotation.NonNull;

import com.example.technews.R;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.ChuyenMan;
import com.example.technews.chung.PhanHoiDanhSach;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Nút Bình luận ở màn Chi tiết bài (moduleB) (C12 – Khánh): hiện số bình luận đang hiện, vd. "Bình luận (3)".
// Bấm thì mở BinhLuanActivity của bài. Lỗi khi đếm → giữ chữ "Bình luận", không báo.
// Mỗi lần quay lại màn Chi tiết (vd. vừa gửi bình luận xong) thì tự đếm lại, không phải sửa ChiTietBaiActivity.
public class NutBinhLuan {

    // Gọi trong ChiTietBaiActivity.hienBaiViet(...) sau khi tải bài thành công
    public static void gan(Activity manHinh, Button nut, long maBai) {
        nut.setText(R.string.c_nut_binh_luan);
        nut.setOnClickListener(v -> {
            Intent yDinh = new Intent(manHinh, BinhLuanActivity.class);
            yDinh.putExtra(ChuyenMan.MA_BAI, maBai);
            manHinh.startActivity(yDinh);
        });
        theoDoiQuayLai(manHinh, nut, maBai);
        demBinhLuan(manHinh, nut, maBai);
    }

    // Đăng ký nghe vòng đời màn Chi tiết: hiện lại → đếm lại; đóng màn → thôi nghe.
    // Giữ bộ nghe trong tag của nút để gọi gan(...) nhiều lần (tải lại bài) không bị đăng ký trùng.
    private static void theoDoiQuayLai(Activity manHinh, Button nut, long maBai) {
        Application ungDung = manHinh.getApplication();
        Object cu = nut.getTag(R.id.c_the_nghe_vong_doi);
        if (cu instanceof Application.ActivityLifecycleCallbacks) {
            ungDung.unregisterActivityLifecycleCallbacks((Application.ActivityLifecycleCallbacks) cu);
        }
        Application.ActivityLifecycleCallbacks boNghe = new Application.ActivityLifecycleCallbacks() {
            @Override
            public void onActivityResumed(@NonNull Activity man) {
                if (man == manHinh) demBinhLuan(manHinh, nut, maBai);
            }

            @Override
            public void onActivityDestroyed(@NonNull Activity man) {
                if (man == manHinh) ungDung.unregisterActivityLifecycleCallbacks(this);
            }

            @Override
            public void onActivityCreated(@NonNull Activity man, Bundle trangThai) {
            }

            @Override
            public void onActivityStarted(@NonNull Activity man) {
            }

            @Override
            public void onActivityPaused(@NonNull Activity man) {
            }

            @Override
            public void onActivityStopped(@NonNull Activity man) {
            }

            @Override
            public void onActivitySaveInstanceState(@NonNull Activity man, @NonNull Bundle trangThai) {
            }
        };
        nut.setTag(R.id.c_the_nghe_vong_doi, boNghe);
        ungDung.registerActivityLifecycleCallbacks(boNghe);
    }

    // Gọi GET /api/articles/{id}/comments?limit=1, chỉ cần meta.total
    private static void demBinhLuan(Activity manHinh, Button nut, long maBai) {
        ApiClient.taoApi(ApiModuleC.class).layBinhLuanCuaBai(maBai, 1, 1)
                .enqueue(new Callback<PhanHoiDanhSach<Comment>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDanhSach<Comment>> call,
                                           @NonNull Response<PhanHoiDanhSach<Comment>> phanHoi) {
                        if (manHinh.isFinishing() || manHinh.isDestroyed()) return;
                        if (!phanHoi.isSuccessful() || phanHoi.body() == null || phanHoi.body().meta == null) return;
                        nut.setText(manHinh.getString(R.string.c_nut_binh_luan_so, phanHoi.body().meta.total));
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDanhSach<Comment>> call, @NonNull Throwable loi) {
                        // Mất mạng: giữ chữ "Bình luận"
                    }
                });
    }
}
