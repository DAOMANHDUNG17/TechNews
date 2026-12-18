package com.example.technews.moduleA;

import android.os.Bundle;
import android.widget.TextView;

import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.example.technews.R;

// Màn Lịch Việt / lịch tháng (GĐ2 – giữ chỗ, mở từ thẻ Lịch ở tab Tiện ích). Ai làm thật: Dũng (moduleA), task Lịch.
// API: GET /api/utilities/calendar?date=YYYY-MM-DD. Khi làm thật thì tạo activity_lich.xml riêng thay cho màn giữ chỗ.
public class LichActivity extends AppCompatActivity {

    // (1) Khai báo view
    private TextView txtTieuDeMan;
    private TextView txtNoiDungGiuCho;

    // (2) Mở màn (dùng chung layout giữ chỗ, không có thanh tab, Back để quay về)
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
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

    // Tìm các view, đặt tiêu đề và câu giữ chỗ
    private void anhXa() {
        txtTieuDeMan = findViewById(R.id.txtTieuDeMan);
        txtTieuDeMan.setText(R.string.a_tieu_de_lich);
        txtNoiDungGiuCho = findViewById(R.id.txtNoiDungGiuCho);
        txtNoiDungGiuCho.setText(R.string.dang_phat_trien);
    }
}
