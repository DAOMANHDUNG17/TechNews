package com.example.technews.chung;

import android.app.Activity;
import android.app.ActivityOptions;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Typeface;
import android.widget.TextView;

import androidx.core.content.ContextCompat;

import com.example.technews.R;
import com.example.technews.moduleA.DanhSachDanhMucActivity;
import com.example.technews.moduleA.TrangChuActivity;
import com.example.technews.moduleA.VideoActivity;
import com.example.technews.moduleC.TaiKhoanActivity;

// Gắn sự kiện cho thanh tab dưới (layout/thanh_tab_duoi.xml)
public class ThanhTabDuoi {

    // Mã các tab, truyền vào gan(...) để biết đang ở tab nào
    public static final int TRANG_CHU = 0;
    public static final int DANH_MUC = 1;
    public static final int TIEN_ICH = 2;
    public static final int TAI_KHOAN = 3;
    public static final int VIDEO = 4; // tab giữa thanh; số mới để không đổi mã các tab cũ

    // Tô đậm tab đang ở, bấm tab khác thì mở màn tương ứng.
    // Màn nào có thanh tab thì cũng tự có kính lúp trên thanh tiêu đề (ThanhTieuDe)
    public static void gan(Activity manHinh, int tabDangChon) {
        ganMotTab(manHinh, R.id.tabTrangChu, TRANG_CHU, tabDangChon, TrangChuActivity.class);
        ganMotTab(manHinh, R.id.tabDanhMuc, DANH_MUC, tabDangChon, DanhSachDanhMucActivity.class);
        ganMotTab(manHinh, R.id.tabVideo, VIDEO, tabDangChon, VideoActivity.class);
        ganMotTab(manHinh, R.id.tabTienIch, TIEN_ICH, tabDangChon, TienIchActivity.class);
        ganMotTab(manHinh, R.id.tabTaiKhoan, TAI_KHOAN, tabDangChon, TaiKhoanActivity.class);
        ThanhTieuDe.ganNutTimKiem(manHinh);
    }

    // Tô màu 1 tab và gắn sự kiện bấm
    private static void ganMotTab(Activity manHinh, int idTab, int maTab, int tabDangChon, Class<?> manDich) {
        TextView tab = manHinh.findViewById(idTab);
        boolean dangChon = maTab == tabDangChon;
        int mau = ContextCompat.getColor(manHinh, dangChon ? R.color.mau_chinh : R.color.mau_chu_nhat);
        tab.setTextColor(mau);
        tab.setTypeface(null, dangChon ? Typeface.BOLD : Typeface.NORMAL);
        tab.setCompoundDrawableTintList(ColorStateList.valueOf(mau));
        tab.setBackgroundResource(0);
        tab.setOnClickListener(v -> {
            if (dangChon) return;
            Intent yDinh = new Intent(manHinh, manDich);
            yDinh.addFlags(Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
            ActivityOptions tuyChon = ActivityOptions.makeCustomAnimation(manHinh, R.anim.tab_vao, R.anim.tab_ra);
            manHinh.startActivity(yDinh, tuyChon.toBundle());
        });
    }
}
