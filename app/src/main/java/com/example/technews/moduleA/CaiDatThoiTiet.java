package com.example.technews.moduleA;

import android.content.Context;
import android.content.SharedPreferences;

// Nhớ thành phố xem thời tiết trong máy (SharedPreferences): mở lại App vẫn còn (R15).
// Lưu cả tên để thẻ vẫn ghi đúng thành phố khi mất mạng.
public class CaiDatThoiTiet {

    private static final String TEN_FILE = "cai_dat_thoi_tiet";
    private static final String KHOA_MA = "ma_thanh_pho";
    private static final String KHOA_TEN = "ten_thanh_pho";

    // Chưa chọn lần nào thì xem Hà Nội (BR19)
    private static final String MA_MAC_DINH = "ha-noi";
    private static final String TEN_MAC_DINH = "Hà Nội";

    // Mở file cài đặt (chỉ app này đọc được)
    private static SharedPreferences moFile(Context context) {
        return context.getSharedPreferences(TEN_FILE, Context.MODE_PRIVATE);
    }

    // Lưu thành phố vừa chọn
    public static void luu(Context context, ThanhPho thanhPho) {
        moFile(context).edit()
                .putString(KHOA_MA, thanhPho.code)
                .putString(KHOA_TEN, thanhPho.name)
                .apply();
    }

    // Mã thành phố để gọi API, vd. "da-nang"
    public static String layMa(Context context) {
        return moFile(context).getString(KHOA_MA, MA_MAC_DINH);
    }

    // Tên thành phố để hiển thị, vd. "Đà Nẵng"
    public static String layTen(Context context) {
        return moFile(context).getString(KHOA_TEN, TEN_MAC_DINH);
    }
}
