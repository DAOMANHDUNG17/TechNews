package com.example.technews;

import android.app.Activity;
import android.app.Application;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.Window;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.example.technews.chung.CaiDatHienThi;
import com.example.technews.chung.TienIchActivity;
import com.example.technews.moduleA.DanhSachDanhMucActivity;
import com.example.technews.moduleA.TrangChuActivity;
import com.example.technews.moduleC.TaiKhoanActivity;

import java.util.Map;
import java.util.WeakHashMap;

// Áp cài đặt hiển thị (sáng/tối, cỡ chữ) cho mọi màn, đồng bộ thanh trạng thái và gắn nút Quay lại cho màn phụ.
// Mọi việc làm qua ActivityLifecycleCallbacks nên không phải sửa từng Activity của 3 module.
public class TechNewsApp extends Application {

    // Mỗi màn đang sống được tạo với phiên bản cài đặt nào (WeakHashMap: màn đóng thì tự rơi khỏi danh sách)
    private final Map<Activity, Integer> phienBanCuaMan = new WeakHashMap<>();

    @Override
    public void onCreate() {
        super.onCreate();
        CaiDatHienThi.apDungGiaoDien(this);
        registerActivityLifecycleCallbacks(new ActivityLifecycleCallbacks() {
            @Override
            public void onActivityCreated(@NonNull Activity activity, @Nullable Bundle savedInstanceState) {
                apDungCoChu(activity);
                phienBanCuaMan.put(activity, CaiDatHienThi.layPhienBan());
                apDungThanhHeThong(activity);
            }

            @Override
            public void onActivityStarted(@NonNull Activity activity) {
                apDungThanhHeThong(activity);
                cauHinhNutQuayLai(activity);
            }

            // Các tab mở bằng REORDER_TO_FRONT nên màn cũ chỉ được đưa lên, không tự tạo lại.
            // Cài đặt đã đổi từ lúc màn được tạo → tạo lại để nhận màu và cỡ chữ mới.
            @Override
            public void onActivityResumed(@NonNull Activity activity) {
                Integer phienBan = phienBanCuaMan.get(activity);
                if (phienBan != null && phienBan != CaiDatHienThi.layPhienBan()) {
                    phienBanCuaMan.put(activity, CaiDatHienThi.layPhienBan());
                    activity.recreate();
                }
            }

            @Override public void onActivityPaused(@NonNull Activity activity) {}
            @Override public void onActivityStopped(@NonNull Activity activity) {}
            @Override public void onActivitySaveInstanceState(@NonNull Activity activity, @NonNull Bundle outState) {}
            @Override public void onActivityDestroyed(@NonNull Activity activity) {}
        });
    }

    // Cỡ chữ: gọi trong onActivityCreated, chạy giống nhau từ API 24 tới 36.
    // - onActivityCreated được gọi trong super.onCreate() của màn, TRƯỚC setContentView → mọi chữ "sp" inflate sau đó
    //   (kể cả dòng RecyclerView, hộp thoại tạo sau) đều theo cỡ mới.
    // - KHÔNG dùng onActivityPreCreated + applyOverrideConfiguration: lúc đó hệ thống đã gọi setTheme() → getResources(),
    //   applyOverrideConfiguration sẽ ném IllegalStateException; và onActivityPreCreated chỉ có từ API 29.
    // - Resources.updateConfiguration đã "deprecated" nhưng vẫn chạy trên mọi bản Android hiện có và cập nhật đúng
    //   scaledDensity (kể cả bảng phóng chữ phi tuyến của API 34+). Xoay màn → hệ thống đặt lại cỡ chữ gốc,
    //   nhưng màn được tạo lại nên lại đi qua đây.
    private void apDungCoChu(Activity manHinh) {
        CaiDatHienThi.apDungCoChu(manHinh);
    }

    // Thanh trạng thái trong suốt; chữ/biểu tượng trên thanh sáng hay tối tùy giao diện đang dùng
    private void apDungThanhHeThong(Activity manHinh) {
        Window cuaSo = manHinh.getWindow();
        if (cuaSo == null) return;
        boolean toi = CaiDatHienThi.dangToi(manHinh);
        cuaSo.setStatusBarColor(Color.TRANSPARENT);
        cuaSo.setNavigationBarColor(ContextCompat.getColor(manHinh, R.color.mau_the));
        WindowInsetsControllerCompat boDieuKhien =
                new WindowInsetsControllerCompat(cuaSo, cuaSo.getDecorView());
        boDieuKhien.setAppearanceLightStatusBars(!toi);
        boDieuKhien.setAppearanceLightNavigationBars(!toi);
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
