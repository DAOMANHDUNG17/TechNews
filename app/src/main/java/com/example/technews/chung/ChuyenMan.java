package com.example.technews.chung;

import android.app.ActivityOptions;
import android.content.Context;
import android.content.Intent;

import com.example.technews.R;
import com.example.technews.moduleB.ChiTietBaiActivity;
import com.example.technews.moduleC.DangNhapActivity;

// Mở các màn dùng chung kèm hiệu ứng trượt ngang mượt mà (không phóng to)
public class ChuyenMan {

    public static final String MA_BAI = "article_id";

    public static void moChiTietBai(Context context, long maBai) {
        Intent yDinh = new Intent(context, ChiTietBaiActivity.class);
        yDinh.putExtra(MA_BAI, maBai);
        ActivityOptions tuyChon = ActivityOptions.makeCustomAnimation(context, R.anim.truot_vao_phai, R.anim.truot_ra_trai);
        context.startActivity(yDinh, tuyChon.toBundle());
    }

    public static void moDangNhap(Context context) {
        Intent yDinh = new Intent(context, DangNhapActivity.class);
        ActivityOptions tuyChon = ActivityOptions.makeCustomAnimation(context, R.anim.truot_vao_phai, R.anim.truot_ra_trai);
        context.startActivity(yDinh, tuyChon.toBundle());
    }
}
