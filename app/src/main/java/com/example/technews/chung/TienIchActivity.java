package com.example.technews.chung;

import android.content.Intent;
import android.os.Bundle;
import android.widget.TextView;

import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.example.technews.R;
import com.example.technews.moduleA.ThoiTietActivity;
import com.example.technews.moduleB.TyGiaActivity;
import com.example.technews.moduleC.GiaVangActivity;

// Tab Tiện ích (GĐ2 – khung chung): 3 dòng mở màn Thời tiết (Dũng), Tỷ giá (Thịnh), Giá vàng (Khánh)
public class TienIchActivity extends AppCompatActivity {

    // (1) Khai báo view
    private TextView txtTieuDeMan;
    private TextView btnThoiTiet;
    private TextView btnTyGia;
    private TextView btnGiaVang;

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_tien_ich);
        tranhThanhHeThong();
        anhXa();
        ganSuKien();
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
        txtTieuDeMan.setText(R.string.tieu_de_tien_ich);
        btnThoiTiet = findViewById(R.id.btnThoiTiet);
        btnTyGia = findViewById(R.id.btnTyGia);
        btnGiaVang = findViewById(R.id.btnGiaVang);
    }

    // Gắn sự kiện: thanh tab dưới (kèm kính lúp) và 3 dòng tiện ích
    private void ganSuKien() {
        ThanhTabDuoi.gan(this, ThanhTabDuoi.TIEN_ICH);
        btnThoiTiet.setOnClickListener(v -> startActivity(new Intent(this, ThoiTietActivity.class)));
        btnTyGia.setOnClickListener(v -> startActivity(new Intent(this, TyGiaActivity.class)));
        btnGiaVang.setOnClickListener(v -> startActivity(new Intent(this, GiaVangActivity.class)));
    }
}
