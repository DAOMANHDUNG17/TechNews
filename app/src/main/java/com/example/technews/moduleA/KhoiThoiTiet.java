package com.example.technews.moduleA;

import android.app.Activity;
import android.content.Intent;
import android.view.LayoutInflater;
import android.view.View;
import android.widget.LinearLayout;

import com.example.technews.R;

// Móc nối thẻ Thời tiết ở tab Tiện ích (layout/khoi_thoi_tiet.xml), gọi từ TienIchActivity.onResume().
// Dũng làm ở task Thời tiết: GET /api/utilities/weather?city=<mã đã chọn>, 4 ô = 4 ngày tới.
// Hiện tại: thẻ mẫu với số liệu "—" và 4 ô ngày mẫu.
public class KhoiThoiTiet {

    // Số ô ngày hiện trong thẻ
    private static final int SO_NGAY = 4;

    // Xóa thẻ cũ (tránh nhân đôi khi quay lại tab), thêm thẻ mới vào khung
    public static void hien(Activity manHinh, LinearLayout khung) {
        khung.removeAllViews();
        LayoutInflater boTaoView = LayoutInflater.from(manHinh);
        View the = boTaoView.inflate(R.layout.khoi_thoi_tiet, khung, false);

        // Mỗi ngày 1 ô item_ngay_thoi_tiet.xml (đang để chữ mẫu trong XML)
        LinearLayout khungCacNgay = the.findViewById(R.id.khungCacNgay);
        for (int i = 0; i < SO_NGAY; i++) {
            khungCacNgay.addView(boTaoView.inflate(R.layout.item_ngay_thoi_tiet, khungCacNgay, false));
        }

        the.setOnClickListener(v -> manHinh.startActivity(new Intent(manHinh, ThoiTietActivity.class)));
        khung.addView(the);
    }
}
