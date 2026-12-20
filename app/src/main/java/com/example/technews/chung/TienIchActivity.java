package com.example.technews.chung;

import android.content.Intent;
import android.os.Bundle;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.example.technews.R;
import com.example.technews.moduleA.GiaXangActivity;
import com.example.technews.moduleA.KhoiGiaXang;
import com.example.technews.moduleA.KhoiLich;
import com.example.technews.moduleA.KhoiThoiTiet;
import com.example.technews.moduleA.LichActivity;
import com.example.technews.moduleA.ThoiTietActivity;
import com.example.technews.moduleB.KhoiNgoaiTe;
import com.example.technews.moduleB.TyGiaActivity;
import com.example.technews.moduleC.GiaVangActivity;
import com.example.technews.moduleC.KhoiGiaVang;

// Tab Tiện ích (GĐ2 – khung chung): bảng tổng hợp 5 phần Lịch Việt (Dũng), Thời tiết (Dũng),
// Giá xăng (Dũng), Ngoại tệ (Thịnh), Giá vàng (Khánh). Màn này chỉ có khung rỗng; thẻ bên trong do lớp Khoi... của
// từng người tự thêm vào, màn này không biết trong thẻ có gì.
public class TienIchActivity extends AppCompatActivity {

    // (1) Khai báo view
    private TextView txtTieuDeMan;
    private TextView btnXemLich;
    private TextView btnXemThoiTiet;
    private TextView btnXemGiaXang;
    private TextView btnDoiTien;
    private TextView btnXemGiaVang;
    private LinearLayout khungLich;
    private LinearLayout khungThoiTiet;
    private LinearLayout khungGiaXang;
    private LinearLayout khungNgoaiTe;
    private LinearLayout khungGiaVang;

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

    // Mỗi lần quay lại tab thì gọi lại 5 móc nối (sau này mỗi lớp tự tải lại số liệu của mình)
    @Override
    protected void onResume() {
        super.onResume();
        KhoiLich.hien(this, khungLich);
        KhoiThoiTiet.hien(this, khungThoiTiet);
        KhoiGiaXang.hien(this, khungGiaXang);
        KhoiNgoaiTe.hien(this, khungNgoaiTe);
        KhoiGiaVang.hien(this, khungGiaVang);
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
        btnXemLich = findViewById(R.id.btnXemLich);
        btnXemThoiTiet = findViewById(R.id.btnXemThoiTiet);
        btnXemGiaXang = findViewById(R.id.btnXemGiaXang);
        btnDoiTien = findViewById(R.id.btnDoiTien);
        btnXemGiaVang = findViewById(R.id.btnXemGiaVang);
        khungLich = findViewById(R.id.khungLich);
        khungThoiTiet = findViewById(R.id.khungThoiTiet);
        khungGiaXang = findViewById(R.id.khungGiaXang);
        khungNgoaiTe = findViewById(R.id.khungNgoaiTe);
        khungGiaVang = findViewById(R.id.khungGiaVang);
    }

    // Gắn sự kiện: thanh tab dưới (kèm kính lúp), 5 chữ bấm ở hàng tiêu đề và 5 ô lối tắt
    private void ganSuKien() {
        ThanhTabDuoi.gan(this, ThanhTabDuoi.TIEN_ICH);
        btnXemLich.setOnClickListener(v -> startActivity(new Intent(this, LichActivity.class)));
        btnXemThoiTiet.setOnClickListener(v -> startActivity(new Intent(this, ThoiTietActivity.class)));
        btnXemGiaXang.setOnClickListener(v -> startActivity(new Intent(this, GiaXangActivity.class)));
        btnDoiTien.setOnClickListener(v -> startActivity(new Intent(this, TyGiaActivity.class)));
        btnXemGiaVang.setOnClickListener(v -> startActivity(new Intent(this, GiaVangActivity.class)));
        findViewById(R.id.oNhanhLich).setOnClickListener(v -> startActivity(new Intent(this, LichActivity.class)));
        findViewById(R.id.oNhanhThoiTiet).setOnClickListener(v -> startActivity(new Intent(this, ThoiTietActivity.class)));
        findViewById(R.id.oNhanhGiaXang).setOnClickListener(v -> startActivity(new Intent(this, GiaXangActivity.class)));
        findViewById(R.id.oNhanhNgoaiTe).setOnClickListener(v -> startActivity(new Intent(this, TyGiaActivity.class)));
        findViewById(R.id.oNhanhGiaVang).setOnClickListener(v -> startActivity(new Intent(this, GiaVangActivity.class)));
    }
}
