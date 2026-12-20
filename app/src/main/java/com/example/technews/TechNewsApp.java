package com.example.technews;

import android.app.Activity;
import android.app.Application;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.Window;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatDelegate;
import androidx.core.view.WindowInsetsControllerCompat;

import com.example.technews.chung.TienIchActivity;
import com.example.technews.moduleA.DanhSachDanhMucActivity;
import com.example.technews.moduleA.TrangChuActivity;
import com.example.technews.moduleC.TaiKhoanActivity;

// Tự động đồng bộ thanh trạng thái sáng và gắn nút Quay lại cho toàn bộ màn phụ
public class TechNewsApp extends Application {

    @Override
    public void onCreate() {
        super.onCreate();
        AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_NO);
        registerActivityLifecycleCallbacks(new ActivityLifecycleCallbacks() {
            @Override
            public void onActivityCreated(@NonNull Activity activity, @Nullable Bundle savedInstanceState) {
                apDungThanhHeThong(activity);
            }

            @Override
            public void onActivityStarted(@NonNull Activity activity) {
                apDungThanhHeThong(activity);
                cauHinhNutQuayLai(activity);
            }

            @Override public void onActivityResumed(@NonNull Activity activity) {}
            @Override public void onActivityPaused(@NonNull Activity activity) {}
            @Override public void onActivityStopped(@NonNull Activity activity) {}
            @Override public void onActivitySaveInstanceState(@NonNull Activity activity, @NonNull Bundle outState) {}
            @Override public void onActivityDestroyed(@NonNull Activity activity) {}
        });
    }

    private void apDungThanhHeThong(Activity manHinh) {
        Window cuaSo = manHinh.getWindow();
        if (cuaSo == null) return;
        cuaSo.setStatusBarColor(Color.TRANSPARENT);
        cuaSo.setNavigationBarColor(Color.WHITE);
        WindowInsetsControllerCompat boDieuKhien =
                new WindowInsetsControllerCompat(cuaSo, cuaSo.getDecorView());
        boDieuKhien.setAppearanceLightStatusBars(true);
        boDieuKhien.setAppearanceLightNavigationBars(true);
    }

    private void cauHinhNutQuayLai(Activity activity) {
        boolean laManChinh = activity instanceof MainActivity
                || activity instanceof TrangChuActivity
                || activity instanceof DanhSachDanhMucActivity
                || activity instanceof TienIchActivity
                || activity instanceof TaiKhoanActivity;

        View btnQuayLai = activity.findViewById(R.id.btnQuayLai);
        View imgLogo = activity.findViewById(R.id.imgLogoTieuDe);
        if (btnQuayLai == null) return;

        if (laManChinh) {
            btnQuayLai.setVisibility(View.GONE);
            if (imgLogo != null) imgLogo.setVisibility(View.VISIBLE);
        } else {
            btnQuayLai.setVisibility(View.VISIBLE);
            btnQuayLai.setOnClickListener(v -> activity.finish());
            if (imgLogo != null) imgLogo.setVisibility(View.GONE);
        }
    }
}
