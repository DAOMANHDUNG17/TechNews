package com.example.technews.moduleA;

import java.util.Locale;

// Giá 1 mặt hàng xăng dầu trong BangGiaXang. Tên trường giống JSON của API.
public class GiaXang {
    public String name; // "Xăng E5 RON 92-II"
    public String unit; // "VND/lít"
    public Integer region1;
    public Integer region2; // null = nguồn không có giá vùng 2

    // "VND/lít" → "đ/lít"
    public String donVi() {
        return unit == null ? "" : unit.replace("VND", "đ");
    }

    // 17340 → "17.340"; null → "—"
    public static String dinhDangGia(Integer gia) {
        if (gia == null) return "—";
        return String.format(Locale.US, "%,d", gia).replace(',', '.');
    }
}
