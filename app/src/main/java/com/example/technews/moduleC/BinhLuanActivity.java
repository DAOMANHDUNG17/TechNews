package com.example.technews.moduleC;

import android.os.Bundle;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.example.technews.R;
import com.example.technews.chung.ChuyenMan;

// Màn Bình luận của 1 bài (GĐ2 – giữ chỗ, mở từ nút Bình luận ở Chi tiết bài qua NutBinhLuan).
// Ai làm thật: Khánh (moduleC), task Bình luận.
// API: chưa chốt (theo tài liệu GĐ2 khi nhóm duyệt); gửi bình luận cần đăng nhập.
public class BinhLuanActivity extends AppCompatActivity {

    // (1) Khai báo view và dữ liệu
    private TextView txtTieuDeMan;
    private TextView txtNoiDungGiuCho;
    private long maBai;

    // (2) Mở màn (dùng chung layout giữ chỗ, không có thanh tab, Back để quay về)
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        maBai = getIntent().getLongExtra(ChuyenMan.MA_BAI, -1);
        if (maBai <= 0) {
            // Thiếu mã bài → báo rồi đóng màn
            Toast.makeText(this, R.string.c_thieu_ma_bai, Toast.LENGTH_SHORT).show();
            finish();
            return;
        }
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_dang_phat_trien);
        tranhThanhHeThong();
        anhXa();
    }

    // Không để thanh trạng thái / thanh điều hướng che nội dung
    private void tranhThanhHeThong() {
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets thanhHeThong = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(thanhHeThong.left, thanhHeThong.top, thanhHeThong.right, thanhHeThong.bottom);
            return insets;
        });
    }

    // Tìm các view, đặt tiêu đề và câu giữ chỗ kèm mã bài
    private void anhXa() {
        txtTieuDeMan = findViewById(R.id.txtTieuDeMan);
        txtTieuDeMan.setText(R.string.c_tieu_de_binh_luan);
        txtNoiDungGiuCho = findViewById(R.id.txtNoiDungGiuCho);
        txtNoiDungGiuCho.setText(getString(R.string.c_binh_luan_giu_cho, maBai));
    }
}
