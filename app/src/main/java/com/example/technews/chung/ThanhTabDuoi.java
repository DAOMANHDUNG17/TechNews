package com.example.technews.chung;

import android.app.Activity;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Typeface;
import android.widget.TextView;

import androidx.core.content.ContextCompat;

import com.example.technews.R;
import com.example.technews.moduleA.TimKiemActivity;
import com.example.technews.moduleA.TrangChuActivity;
import com.example.technews.moduleB.DaLuuActivity;
import com.example.technews.moduleC.TaiKhoanActivity;

// Gắn sự kiện cho thanh tab dưới (layout/thanh_tab_duoi.xml)
public class ThanhTabDuoi {

    // Mã các tab, truyền vào gan(...) để biết đang ở tab nào
    public static final int TRANG_CHU = 0;
    public static final int TIM_KIEM = 1;
    public static final int DA_LUU = 2;
    public static final int TAI_KHOAN = 3;

    // Tô đậm tab đang ở, bấm tab khác thì mở màn tương ứng
    public static void gan(Activity manHinh, int tabDangChon) {
        ganMotTab(manHinh, R.id.tabTrangChu, TRANG_CHU, tabDangChon, TrangChuActivity.class);
        ganMotTab(manHinh, R.id.tabTimKiem, TIM_KIEM, tabDangChon, TimKiemActivity.class);
        ganMotTab(manHinh, R.id.tabDaLuu, DA_LUU, tabDangChon, DaLuuActivity.class);
        ganMotTab(manHinh, R.id.tabTaiKhoan, TAI_KHOAN, tabDangChon, TaiKhoanActivity.class);
    }

    // Tô màu 1 tab và gắn sự kiện bấm
    private static void ganMotTab(Activity manHinh, int idTab, int maTab, int tabDangChon, Class<?> manDich) {
        TextView tab = manHinh.findViewById(idTab);
        boolean dangChon = maTab == tabDangChon;
        int mau = ContextCompat.getColor(manHinh, dangChon ? R.color.mau_chinh : R.color.mau_chu_phu);
        tab.setTextColor(mau);
        tab.setTypeface(null, dangChon ? Typeface.BOLD : Typeface.NORMAL);
        tab.setCompoundDrawableTintList(ColorStateList.valueOf(mau));
        tab.setOnClickListener(v -> {
            if (dangChon) return;
            Intent yDinh = new Intent(manHinh, manDich);
            yDinh.addFlags(Intent.FLAG_ACTIVITY_REORDER_TO_FRONT | Intent.FLAG_ACTIVITY_NO_ANIMATION);
            manHinh.startActivity(yDinh);
        });
    }
}
