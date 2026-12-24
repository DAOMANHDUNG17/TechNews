package com.example.technews.moduleC;

import android.app.Activity;
import android.app.Application;
import android.content.Intent;
import android.os.Bundle;
import android.widget.Button;

import androidx.annotation.NonNull;
import androidx.lifecycle.Lifecycle;
import androidx.lifecycle.LifecycleOwner;

import com.example.technews.R;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.ChuyenMan;
import com.example.technews.chung.KenhTinHieu;
import com.example.technews.chung.PhanHoiDanhSach;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Nút Bình luận ở màn Chi tiết bài (moduleB) (C12 – Khánh): hiện số bình luận đang hiện, vd. "Bình luận (3)".
// Bấm thì mở BinhLuanActivity của bài. Lỗi khi đếm → giữ chữ "Bình luận", không báo.
// Mỗi lần quay lại màn Chi tiết (vd. vừa gửi bình luận xong) thì tự đếm lại, không phải sửa ChiTietBaiActivity.
// Thời gian thực (KenhTinHieu): trong lúc màn Chi tiết đang hiện, có người bình luận / Admin ẩn, hiện lại ở bài này → đếm lại.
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

    // Đăng ký nghe vòng đời màn Chi tiết: hiện lại → đếm lại + nghe tín hiệu; rời màn → thôi nghe tín hiệu;
    // đóng màn → thôi nghe vòng đời. Giữ bộ nghe trong tag của nút để gọi gan(...) nhiều lần (tải lại bài)
    // không bị đăng ký trùng.
    private static void theoDoiQuayLai(Activity manHinh, Button nut, long maBai) {
        Application ungDung = manHinh.getApplication();
        Object cu = nut.getTag(R.id.c_the_nghe_vong_doi);
        if (cu instanceof BoNgheVongDoi) ((BoNgheVongDoi) cu).thoi(ungDung);
        BoNgheVongDoi boNghe = new BoNgheVongDoi(manHinh, nut, maBai);
        nut.setTag(R.id.c_the_nghe_vong_doi, boNghe);
        ungDung.registerActivityLifecycleCallbacks(boNghe);
        // gan(...) thường chạy lúc màn đang hiện (tải bài xong) → onActivityResumed đã qua, phải nghe tín hiệu ngay
        if (manHinh instanceof LifecycleOwner
                && ((LifecycleOwner) manHinh).getLifecycle().getCurrentState().isAtLeast(Lifecycle.State.RESUMED)) {
            KenhTinHieu.dangKy(boNghe.nguoiNghe);
        }
    }

    // Bộ nghe vòng đời màn Chi tiết + bộ nghe tín hiệu bình luận của bài đó
    private static class BoNgheVongDoi implements Application.ActivityLifecycleCallbacks {
        private final Activity manHinh;
        private final Runnable demLai;
        // Tín hiệu bình luận của đúng bài này, hoặc vừa nối lại mạng → đếm lại
        final KenhTinHieu.NguoiNghe nguoiNghe;

        BoNgheVongDoi(Activity manHinh, Button nut, long maBai) {
            this.manHinh = manHinh;
            this.nguoiNghe = (suKien, loai, ma) -> {
                boolean dungBai = KenhTinHieu.BINH_LUAN.equals(suKien) && KenhTinHieu.LOAI_BAI.equals(loai) && ma == maBai;
                if (dungBai || KenhTinHieu.KET_NOI_LAI.equals(suKien)) demBinhLuan(manHinh, nut, maBai);
            };
            this.demLai = () -> demBinhLuan(manHinh, nut, maBai);
        }

        // Thôi nghe cả vòng đời lẫn tín hiệu (gan(...) lại cho bài khác, hoặc màn đóng)
        void thoi(Application ungDung) {
            KenhTinHieu.huyDangKy(nguoiNghe);
            ungDung.unregisterActivityLifecycleCallbacks(this);
        }

        @Override
        public void onActivityResumed(@NonNull Activity man) {
            if (man != manHinh) return;
            demLai.run();
            KenhTinHieu.dangKy(nguoiNghe);
        }

        @Override
        public void onActivityPaused(@NonNull Activity man) {
            if (man == manHinh) KenhTinHieu.huyDangKy(nguoiNghe);
        }

        @Override
        public void onActivityDestroyed(@NonNull Activity man) {
            if (man == manHinh) thoi(man.getApplication());
        }

        @Override
        public void onActivityCreated(@NonNull Activity man, Bundle trangThai) {
        }

        @Override
        public void onActivityStarted(@NonNull Activity man) {
        }

        @Override
        public void onActivityStopped(@NonNull Activity man) {
        }

        @Override
        public void onActivitySaveInstanceState(@NonNull Activity man, @NonNull Bundle trangThai) {
        }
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
