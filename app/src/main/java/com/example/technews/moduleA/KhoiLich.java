package com.example.technews.moduleA;

import android.app.Activity;
import android.content.Intent;
import android.view.LayoutInflater;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import com.example.technews.R;

import java.util.Calendar;

// Móc nối thẻ Lịch Việt ở tab Tiện ích (layout/khoi_lich.xml), gọi từ TienIchActivity.onResume().
// Dũng làm ở task Lịch: GET /api/utilities/calendar?date=YYYY-MM-DD để điền ngày âm, năm âm, sự kiện;
// Đổi ngày = DatePickerDialog rồi gọi lại API.
// Hiện tại: tự điền ngày dương hôm nay (Calendar của máy), phần âm lịch để "—".
public class KhoiLich {

    // Xóa thẻ cũ (tránh nhân đôi khi quay lại tab), thêm thẻ mới vào khung
    public static void hien(Activity manHinh, LinearLayout khung) {
        khung.removeAllViews();
        View the = LayoutInflater.from(manHinh).inflate(R.layout.khoi_lich, khung, false);
        dienNgayDuongHomNay(manHinh, the);

        the.findViewById(R.id.btnDoiNgay).setOnClickListener(v ->
                Toast.makeText(manHinh, R.string.dang_phat_trien, Toast.LENGTH_SHORT).show());
        the.findViewById(R.id.btnXemLichThang).setOnClickListener(v -> moLich(manHinh));
        the.setOnClickListener(v -> moLich(manHinh));
        khung.addView(the);
    }

    // Điền ô ngày dương: thứ (tiếng Việt), ngày, "TH.12 - 2026"
    private static void dienNgayDuongHomNay(Activity manHinh, View the) {
        Calendar homNay = Calendar.getInstance();
        String[] cacThu = manHinh.getResources().getStringArray(R.array.a_cac_thu); // [0] = Chủ nhật
        TextView txtThu = the.findViewById(R.id.txtThu);
        TextView txtNgayDuong = the.findViewById(R.id.txtNgayDuong);
        TextView txtThangNam = the.findViewById(R.id.txtThangNam);
        txtThu.setText(cacThu[homNay.get(Calendar.DAY_OF_WEEK) - Calendar.SUNDAY]);
        txtNgayDuong.setText(String.valueOf(homNay.get(Calendar.DAY_OF_MONTH)));
        txtThangNam.setText(manHinh.getString(R.string.a_thang_nam,
                homNay.get(Calendar.MONTH) + 1, homNay.get(Calendar.YEAR)));
    }

    // Mở màn Lịch tháng (đang là màn giữ chỗ)
    private static void moLich(Activity manHinh) {
        manHinh.startActivity(new Intent(manHinh, LichActivity.class));
    }
}
