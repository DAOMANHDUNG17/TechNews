package com.example.technews.chung;

import android.app.Activity;
import android.view.View;
import android.widget.ImageView;

import com.example.technews.R;
import com.example.technews.moduleA.TimKiemActivity;

// Thanh tiêu đề dùng chung (layout/thanh_tieu_de.xml): chữ tiêu đề + nút kính lúp (mặc định ẩn)
public class ThanhTieuDe {

    // Hiện kính lúp, bấm thì mở màn Tìm kiếm với ô trống.
    // ThanhTabDuoi.gan(...) đã tự gọi hàm này, nên 4 màn tab không phải thêm dòng nào.
    // Màn không có thanh tab (Chi tiết bài, Danh mục A02, Tìm kiếm...) không gọi → không có kính lúp.
    public static void ganNutTimKiem(Activity manHinh) {
        ImageView btnTimKiem = manHinh.findViewById(R.id.btnTimKiem);
        if (btnTimKiem == null) return;
        btnTimKiem.setVisibility(View.VISIBLE);
        btnTimKiem.setOnClickListener(v -> TimKiemActivity.mo(manHinh, null));
    }
}
