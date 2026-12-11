package com.example.technews.chung;

import android.content.Context;
import android.content.SharedPreferences;

// Lưu phiên đăng nhập trong máy (SharedPreferences). KHÔNG lưu mật khẩu.
public class PhienDangNhap {

    private static final String TEN_FILE = "phien_dang_nhap";
    private static final String KHOA_TOKEN = "access_token";
    private static final String KHOA_REFRESH = "refresh_token";
    private static final String KHOA_HO_TEN = "ho_ten";
    private static final String KHOA_EMAIL = "email";

    // Mở file lưu phiên (chỉ app này đọc được)
    private static SharedPreferences moFile(Context context) {
        return context.getSharedPreferences(TEN_FILE, Context.MODE_PRIVATE);
    }

    // Lưu kết quả đăng nhập trả về từ POST /api/auth/login
    public static void luu(Context context, KetQuaDangNhap ketQua) {
        SharedPreferences.Editor ghi = moFile(context).edit();
        ghi.putString(KHOA_TOKEN, ketQua.access_token);
        ghi.putString(KHOA_REFRESH, ketQua.refresh_token);
        if (ketQua.user != null) {
            ghi.putString(KHOA_HO_TEN, ketQua.user.full_name);
            ghi.putString(KHOA_EMAIL, ketQua.user.email);
        }
        ghi.apply();
    }

    // Token để gắn vào header Authorization: "Bearer <access_token>", chưa đăng nhập → null
    public static String layToken(Context context) {
        String token = moFile(context).getString(KHOA_TOKEN, null);
        return token == null ? null : "Bearer " + token;
    }

    // Refresh token (dùng để xin token mới khi hết hạn)
    public static String layRefreshToken(Context context) {
        return moFile(context).getString(KHOA_REFRESH, null);
    }

    // Họ tên người đang đăng nhập
    public static String layHoTen(Context context) {
        return moFile(context).getString(KHOA_HO_TEN, null);
    }

    // Email người đang đăng nhập
    public static String layEmail(Context context) {
        return moFile(context).getString(KHOA_EMAIL, null);
    }

    // Đã đăng nhập chưa (có token là đã đăng nhập)
    public static boolean daDangNhap(Context context) {
        return moFile(context).getString(KHOA_TOKEN, null) != null;
    }

    // Đăng xuất: xóa hết phiên
    public static void xoa(Context context) {
        moFile(context).edit().clear().apply();
    }
}
