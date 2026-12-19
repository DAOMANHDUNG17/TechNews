package com.example.technews.moduleB;

import android.app.Activity;
import android.content.Intent;
import android.view.LayoutInflater;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.TextView;

import com.example.technews.R;

// Móc nối thẻ Ngoại tệ ở tab Tiện ích (layout/khoi_ngoai_te.xml), gọi từ TienIchActivity.onResume().
// Thịnh làm ở task Tỷ giá: gọi GET /api/utilities/exchange-rates, mỗi ngoại tệ 1 ô item_ngoai_te.
// Hiện tại: 3 ô mẫu USD, EUR, JPY với giá "—".
public class KhoiNgoaiTe {

    // Mã các ô mẫu (chuỗi có cờ emoji)
    private static final int[] O_MAU = {R.string.b_ngoai_te_usd, R.string.b_ngoai_te_eur, R.string.b_ngoai_te_jpy};

    // Xóa thẻ cũ (tránh nhân đôi khi quay lại tab), thêm thẻ mới vào khung
    public static void hien(Activity manHinh, LinearLayout khung) {
        khung.removeAllViews();
        LayoutInflater boTaoView = LayoutInflater.from(manHinh);
        View the = boTaoView.inflate(R.layout.khoi_ngoai_te, khung, false);

        // Mỗi ngoại tệ 1 ô item_ngoai_te.xml; ô cuối ẩn vạch ngăn bên phải.
        // Hàng vuốt ngang giữ lại cú chạm (để vuốt), nên từng ô cũng phải tự gắn sự kiện bấm
        LinearLayout khungDanhSach = the.findViewById(R.id.khungDanhSachNgoaiTe);
        for (int i = 0; i < O_MAU.length; i++) {
            View o = boTaoView.inflate(R.layout.item_ngoai_te, khungDanhSach, false);
            TextView txtMaNgoaiTe = o.findViewById(R.id.txtMaNgoaiTe);
            txtMaNgoaiTe.setText(O_MAU[i]);
            if (i == O_MAU.length - 1) o.findViewById(R.id.vachNgoaiTe).setVisibility(View.GONE);
            o.setOnClickListener(v -> moTyGia(manHinh));
            khungDanhSach.addView(o);
        }

        the.setOnClickListener(v -> moTyGia(manHinh));
        khung.addView(the);
    }

    // Mở màn Tỷ giá (đang là màn giữ chỗ)
    private static void moTyGia(Activity manHinh) {
        manHinh.startActivity(new Intent(manHinh, TyGiaActivity.class));
    }
}
