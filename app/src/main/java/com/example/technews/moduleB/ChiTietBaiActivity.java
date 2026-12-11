package com.example.technews.moduleB;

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

// Màn Chi tiết bài (B01 – Thịnh). Đang giữ chỗ: chỉ hiện mã bài nhận được.
public class ChiTietBaiActivity extends AppCompatActivity {

    // (1) Khai báo view
    private TextView txtTieuDeMan;
    private TextView txtGiuCho;
    private long maBai;

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        maBai = getIntent().getLongExtra(ChuyenMan.MA_BAI, -1);
        if (maBai <= 0) {
            // Thiếu mã bài → báo rồi đóng màn
            Toast.makeText(this, R.string.b_thieu_ma_bai, Toast.LENGTH_SHORT).show();
            finish();
            return;
        }
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_chi_tiet_bai);
        tranhThanhHeThong();
        anhXa();
        ganSuKien();
        taiDuLieu();
    }

    // Không để thanh trạng thái / thanh điều hướng che nội dung
    private void tranhThanhHeThong() {
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets thanhHeThong = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(thanhHeThong.left, thanhHeThong.top, thanhHeThong.right, thanhHeThong.bottom);
            return insets;
        });
    }

    // Tìm các view trong XML
    private void anhXa() {
        txtTieuDeMan = findViewById(R.id.txtTieuDeMan);
        txtTieuDeMan.setText(R.string.b_tieu_de_chi_tiet);
        txtGiuCho = findViewById(R.id.txtGiuCho);
    }

    // Gắn sự kiện — chưa có
    private void ganSuKien() {
    }

    // (3) Tải dữ liệu — Thịnh thay bằng gọi GET /api/articles/:id
    private void taiDuLieu() {
        hienGiuCho();
    }

    // (4) Hiển thị chữ giữ chỗ kèm mã bài
    private void hienGiuCho() {
        txtGiuCho.setText(getString(R.string.b_giu_cho_chi_tiet, maBai));
    }
}
