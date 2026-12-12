package com.example.technews.chung;

import android.content.Context;
import android.content.Intent;

import com.example.technews.moduleB.ChiTietBaiActivity;
import com.example.technews.moduleC.DangNhapActivity;

// Mở các màn dùng chung giữa các module
public class ChuyenMan {

    // Tên khóa gửi mã bài sang màn Chi tiết bài
    public static final String MA_BAI = "article_id";

    // Mở màn Chi tiết bài (moduleB)
    public static void moChiTietBai(Context context, long maBai) {
        Intent yDinh = new Intent(context, ChiTietBaiActivity.class);
        yDinh.putExtra(MA_BAI, maBai);
        context.startActivity(yDinh);
    }

    // Mở màn Đăng nhập (moduleC); đăng nhập xong màn đó finish() là về màn trước
    public static void moDangNhap(Context context) {
        context.startActivity(new Intent(context, DangNhapActivity.class));
    }
}
