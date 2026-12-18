package com.example.technews.moduleC;

import android.app.Activity;
import android.content.Intent;
import android.widget.Button;

import com.example.technews.R;
import com.example.technews.chung.ChuyenMan;

// Móc nối nút Bình luận ở màn Chi tiết bài (moduleB) với phần Bình luận (moduleC).
// Khánh làm ở task Bình luận: hiện số bình luận đã duyệt trên nút (vd. "Bình luận (3)").
// Hiện tại: chỉ đặt chữ "Bình luận" và bấm thì mở BinhLuanActivity của bài.
public class NutBinhLuan {

    // Gọi trong ChiTietBaiActivity.hienBaiViet(...) sau khi tải bài thành công
    public static void gan(Activity manHinh, Button nut, long maBai) {
        nut.setText(R.string.c_nut_binh_luan);
        nut.setOnClickListener(v -> {
            Intent yDinh = new Intent(manHinh, BinhLuanActivity.class);
            yDinh.putExtra(ChuyenMan.MA_BAI, maBai);
            manHinh.startActivity(yDinh);
        });
    }
}
