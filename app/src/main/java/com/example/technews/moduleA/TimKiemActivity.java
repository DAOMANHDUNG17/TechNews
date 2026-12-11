package com.example.technews.moduleA;

import android.os.Bundle;
import android.widget.TextView;

import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.example.technews.R;
import com.example.technews.chung.ThanhTabDuoi;

// Màn Tìm kiếm (A03 – Dũng). Đang giữ chỗ.
public class TimKiemActivity extends AppCompatActivity {

    // (1) Khai báo view
    private TextView txtTieuDeMan;

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_tim_kiem);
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
        txtTieuDeMan.setText(R.string.a_tieu_de_tim_kiem);
    }

    // Gắn sự kiện: thanh tab dưới
    private void ganSuKien() {
        ThanhTabDuoi.gan(this, ThanhTabDuoi.TIM_KIEM);
    }

    // (3) Tải dữ liệu — chưa có, chủ sở hữu viết tiếp
    private void taiDuLieu() {
    }
}
