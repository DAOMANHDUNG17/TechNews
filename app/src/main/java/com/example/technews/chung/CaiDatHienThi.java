package com.example.technews.chung;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.content.res.Resources;

import androidx.appcompat.app.AppCompatDelegate;

// Cài đặt hiển thị của App (chế độ tối + cỡ chữ). Chỉ là tùy chọn trên máy này nên lưu SharedPreferences,
// không cần đăng nhập. Áp cho mọi màn do TechNewsApp gọi, các màn không phải tự làm gì.
public final class CaiDatHienThi {

    private static final String TEN_TEP = "cai_dat_hien_thi";
    private static final String KHOA_GIAO_DIEN = "giao_dien";
    private static final String KHOA_CO_CHU = "co_chu";

    // Giao diện
    public static final String GIAO_DIEN_SANG = "sang";
    public static final String GIAO_DIEN_TOI = "toi";
    public static final String GIAO_DIEN_HE_THONG = "he_thong";

    // Cỡ chữ: hệ số nhân với cỡ chữ của máy
    public static final float CO_CHU_NHO = 0.9f;
    public static final float CO_CHU_VUA = 1.0f;
    public static final float CO_CHU_LON = 1.15f;
    public static final float CO_CHU_RAT_LON = 1.3f;

    // Tăng 1 mỗi lần đổi cài đặt. Màn nào được tạo với số cũ thì TechNewsApp tạo lại màn đó khi nó hiện lại.
    // Chỉ cần sống trong 1 lần chạy App: tắt App mở lại thì mọi màn đều tạo mới theo cài đặt đã lưu.
    private static int phienBan = 0;

    private CaiDatHienThi() {
    }

    private static SharedPreferences tep(Context context) {
        return context.getApplicationContext().getSharedPreferences(TEN_TEP, Context.MODE_PRIVATE);
    }

    public static String layGiaoDien(Context context) {
        String giaoDien = tep(context).getString(KHOA_GIAO_DIEN, GIAO_DIEN_SANG);
        if (GIAO_DIEN_TOI.equals(giaoDien) || GIAO_DIEN_HE_THONG.equals(giaoDien)) return giaoDien;
        return GIAO_DIEN_SANG;
    }

    public static float layCoChu(Context context) {
        float coChu = tep(context).getFloat(KHOA_CO_CHU, CO_CHU_VUA);
        // Giá trị lạ (vd. sửa tay tệp cài đặt) thì về cỡ Vừa
        if (coChu == CO_CHU_NHO || coChu == CO_CHU_LON || coChu == CO_CHU_RAT_LON) return coChu;
        return CO_CHU_VUA;
    }

    // Lưu giao diện mới và áp ngay cho cả App
    public static void luuGiaoDien(Context context, String giaoDien) {
        tep(context).edit().putString(KHOA_GIAO_DIEN, giaoDien).apply();
        phienBan++;
        apDungGiaoDien(context);
    }

    // Lưu cỡ chữ mới. Màn đang mở được tạo lại khi hiện lại (xem TechNewsApp)
    public static void luuCoChu(Context context, float coChu) {
        tep(context).edit().putFloat(KHOA_CO_CHU, coChu).apply();
        phienBan++;
    }

    public static int layPhienBan() {
        return phienBan;
    }

    // Báo AppCompat chế độ sáng/tối. AppCompat tự tạo lại các màn đang mở nếu chế độ thực sự đổi.
    public static void apDungGiaoDien(Context context) {
        String giaoDien = layGiaoDien(context);
        int cheDo = GIAO_DIEN_TOI.equals(giaoDien) ? AppCompatDelegate.MODE_NIGHT_YES
                : GIAO_DIEN_HE_THONG.equals(giaoDien) ? AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM
                : AppCompatDelegate.MODE_NIGHT_NO;
        if (AppCompatDelegate.getDefaultNightMode() != cheDo) AppCompatDelegate.setDefaultNightMode(cheDo);
    }

    // Áp cỡ chữ cho 1 màn. Phải gọi TRƯỚC setContentView (TechNewsApp gọi trong onActivityCreated).
    // Lấy cỡ chữ gốc của máy (Resources.getSystem) nhân hệ số, nên gọi nhiều lần không bị nhân dồn.
    @SuppressWarnings("deprecation") // xem giải thích trong TechNewsApp.apDungCoChu
    public static void apDungCoChu(Activity manHinh) {
        Resources taiNguyen = manHinh.getResources();
        float coChuMoi = Resources.getSystem().getConfiguration().fontScale * layCoChu(manHinh);
        Configuration cauHinh = taiNguyen.getConfiguration();
        if (cauHinh.fontScale == coChuMoi) return;
        Configuration cauHinhMoi = new Configuration(cauHinh);
        cauHinhMoi.fontScale = coChuMoi;
        taiNguyen.updateConfiguration(cauHinhMoi, taiNguyen.getDisplayMetrics());
    }

    // Màn đang ở chế độ tối? (dùng để chọn màu chữ của thanh trạng thái)
    public static boolean dangToi(Context context) {
        int cheDo = context.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        return cheDo == Configuration.UI_MODE_NIGHT_YES;
    }
}
