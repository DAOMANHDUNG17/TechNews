package com.example.technews.moduleC;

import android.os.Bundle;
import android.widget.Button;
import android.widget.TextView;

import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.example.technews.R;

// Màn Đăng nhập (C01 – Khánh). Đang giữ chỗ. Đăng nhập xong gọi finish() để về màn trước.
public class DangNhapActivity extends AppCompatActivity {

    // (1) Khai báo view
    private TextView txtTieuDeMan;
    private Button btnQuayLai;

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_dang_nhap);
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
        txtTieuDeMan.setText(R.string.c_tieu_de_dang_nhap);
        btnQuayLai = findViewById(R.id.btnQuayLai);
    }

    // Gắn sự kiện: nút Quay lại đóng màn
    private void ganSuKien() {
        btnQuayLai.setOnClickListener(v -> finish());
    }

    // (3) Tải dữ liệu — chưa có, Khánh viết tiếp
    private void taiDuLieu() {
    }
}
