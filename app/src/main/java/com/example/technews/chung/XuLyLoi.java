package com.example.technews.chung;

import com.google.gson.Gson;

import okhttp3.ResponseBody;
import retrofit2.Response;

// Đổi lỗi API thành câu tiếng Việt để hiện cho người dùng
public class XuLyLoi {

    private static final String LOI_CHUNG = "Có lỗi xảy ra, vui lòng thử lại sau";
    private static final String LOI_MAT_MANG = "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.";

    // Khuôn lỗi của API: { "error": { "code": "...", "message": "..." } }
    private static class PhanHoiLoi {
        ChiTietLoi error;
    }

    private static class ChiTietLoi {
        String code;
        String message;
    }

    // Đọc error.message của API; đọc không được thì trả câu chung
    public static String layThongBao(Response<?> phanHoi) {
        try {
            ResponseBody than = phanHoi.errorBody();
            if (than == null) return LOI_CHUNG;
            PhanHoiLoi loi = new Gson().fromJson(than.string(), PhanHoiLoi.class);
            if (loi != null && loi.error != null && loi.error.message != null) {
                return loi.error.message;
            }
        } catch (Exception e) {
            // Không đọc được nội dung lỗi → dùng câu chung
        }
        return LOI_CHUNG;
    }

    // Câu báo khi không gọi được máy chủ (onFailure của Retrofit)
    public static String thongBaoMatMang() {
        return LOI_MAT_MANG;
    }

    // Lỗi 401 = chưa đăng nhập hoặc phiên đã hết hạn
    public static boolean laHetPhien(Response<?> phanHoi) {
        return phanHoi.code() == 401;
    }
}
