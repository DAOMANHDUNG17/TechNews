package com.example.technews.moduleC;

import android.app.Activity;
import android.content.Intent;
import android.view.LayoutInflater;
import android.view.View;
import android.widget.LinearLayout;

import com.example.technews.R;

// Móc nối thẻ Giá vàng ở tab Tiện ích (layout/khoi_gia_vang.xml), gọi từ TienIchActivity.onResume().
// Khánh làm ở task Giá vàng: gọi GET /api/utilities/gold-prices, lấy loại đầu tiên;
// ▲ xanh mau_tang khi tăng, ▼ đỏ mau_giam khi giảm, chưa có lần trước thì ẩn txtDoiMua/txtDoiBan.
// Hiện tại: thẻ mẫu, số liệu "—" (chữ mẫu viết sẵn trong XML).
public class KhoiGiaVang {

    // Xóa thẻ cũ (tránh nhân đôi khi quay lại tab), thêm thẻ mới vào khung
    public static void hien(Activity manHinh, LinearLayout khung) {
        khung.removeAllViews();
        View the = LayoutInflater.from(manHinh).inflate(R.layout.khoi_gia_vang, khung, false);
        the.setOnClickListener(v -> manHinh.startActivity(new Intent(manHinh, GiaVangActivity.class)));
        khung.addView(the);
    }
}
