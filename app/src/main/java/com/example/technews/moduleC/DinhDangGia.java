package com.example.technews.moduleC;

import android.content.Context;
import android.view.View;
import android.widget.TextView;

import androidx.core.content.ContextCompat;

import com.example.technews.R;
import com.example.technews.chung.NgayGio;

import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.util.Locale;

// Cách hiện giá vàng dùng chung cho thẻ ở tab Tiện ích và màn Giá vàng
public class DinhDangGia {

    // Số có dấu chấm ngăn hàng nghìn: 150500000 → "150.500.000"
    public static String giaDep(long gia) {
        DecimalFormatSymbols kyHieu = new DecimalFormatSymbols(Locale.US);
        kyHieu.setGroupingSeparator('.');
        return new DecimalFormat("#,###", kyHieu).format(gia);
    }

    // Chênh lệch: tăng → "▲ 500.000" xanh, giảm → "▼ 300.000" đỏ, 0 hoặc chưa có → ẩn
    public static void ganChenhLech(TextView txtDoi, Long chenhLech) {
        if (chenhLech == null || chenhLech == 0) {
            txtDoi.setVisibility(View.GONE);
            return;
        }
        Context nguCanh = txtDoi.getContext();
        boolean tang = chenhLech > 0;
        txtDoi.setText(nguCanh.getString(tang ? R.string.c_gia_tang : R.string.c_gia_giam, giaDep(Math.abs(chenhLech))));
        txtDoi.setTextColor(ContextCompat.getColor(nguCanh, tang ? R.color.mau_tang : R.color.mau_giam));
        txtDoi.setVisibility(View.VISIBLE);
    }

    // Đơn vị: luong → "đ/lượng", chi → "đ/chỉ"
    public static String donVi(Context nguCanh, String unit) {
        return nguCanh.getString("chi".equals(unit) ? R.string.c_don_vi_chi : R.string.c_don_vi_luong);
    }

    // Giờ cập nhật dạng "HH:mm dd/MM" (giờ Việt Nam); sai định dạng → ""
    public static String gioCapNhat(String iso) {
        String day = NgayGio.hienThi(iso); // "dd/MM/yyyy HH:mm"
        if (day.length() < 16) return "";
        return day.substring(11) + " " + day.substring(0, 5);
    }
}
