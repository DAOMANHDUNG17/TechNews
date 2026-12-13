package com.example.technews.moduleB;

import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.example.technews.R;
import com.example.technews.chung.ChuyenMan;

// Màn Chi tiết bài viết (B01 – Thịnh)
public class ChiTietBaiActivity extends AppCompatActivity {

    // (1) Khai báo view và dữ liệu
    private TextView txtTieuDeMan;
    private LinearLayout vungTrangThai;
    private ProgressBar pbDangTai;
    private TextView txtThongBao;
    private Button btnThuLai;

    private ScrollView vungNoiDung;
    private ImageView imgAnhBai;
    private TextView txtDanhMuc;
    private TextView txtTieuDe;
    private TextView txtNgayDang;
    private TextView txtTomTat;
    private TextView txtNoiDung;
    private LinearLayout khungGhiChuSv;
    private TextView txtGhiChuSv;
    private TextView txtNguon;
    private Button btnDocBaiGoc;
    private Button btnLuuBai;
    private Button btnBaoLinkLoi;

    private long maBai;

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        maBai = getIntent().getLongExtra(ChuyenMan.MA_BAI, -1);
        if (maBai <= 0) {
            // Thiếu mã bài -> báo rồi đóng màn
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

        vungTrangThai = findViewById(R.id.vungTrangThai);
        pbDangTai = findViewById(R.id.pbDangTai);
        txtThongBao = findViewById(R.id.txtThongBao);
        btnThuLai = findViewById(R.id.btnThuLai);

        vungNoiDung = findViewById(R.id.vungNoiDung);
        imgAnhBai = findViewById(R.id.imgAnhBai);
        txtDanhMuc = findViewById(R.id.txtDanhMuc);
        txtTieuDe = findViewById(R.id.txtTieuDe);
        txtNgayDang = findViewById(R.id.txtNgayDang);
        txtTomTat = findViewById(R.id.txtTomTat);
        txtNoiDung = findViewById(R.id.txtNoiDung);
        khungGhiChuSv = findViewById(R.id.khungGhiChuSv);
        txtGhiChuSv = findViewById(R.id.txtGhiChuSv);
        txtNguon = findViewById(R.id.txtNguon);
        btnDocBaiGoc = findViewById(R.id.btnDocBaiGoc);
        btnLuuBai = findViewById(R.id.btnLuuBai);
        btnBaoLinkLoi = findViewById(R.id.btnBaoLinkLoi);
    }

    // Gắn sự kiện cho các nút
    private void ganSuKien() {
        btnThuLai.setOnClickListener(v -> taiDuLieu());
    }

    // (3) Tải dữ liệu bài viết — sẽ gọi GET /api/articles/{id} ở bước kế tiếp
    private void taiDuLieu() {
        hienTrong(getString(R.string.b_giu_cho_chi_tiet, maBai));
    }

    // (4) Hiện trạng thái đang tải
    private void hienDangTai() {
        vungNoiDung.setVisibility(View.GONE);
        vungTrangThai.setVisibility(View.VISIBLE);
        pbDangTai.setVisibility(View.VISIBLE);
        txtThongBao.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
    }

    // Hiện trạng thái trống (chữ xám)
    private void hienTrong(String thongBao) {
        vungNoiDung.setVisibility(View.GONE);
        vungTrangThai.setVisibility(View.VISIBLE);
        pbDangTai.setVisibility(View.GONE);
        txtThongBao.setVisibility(View.VISIBLE);
        txtThongBao.setTextColor(ContextCompat.getColor(this, R.color.mau_chu_phu));
        txtThongBao.setText(thongBao);
        btnThuLai.setVisibility(View.GONE);
    }

    // Hiện trạng thái lỗi (chữ đỏ kèm nút Thử lại)
    private void hienLoi(String thongBao) {
        vungNoiDung.setVisibility(View.GONE);
        vungTrangThai.setVisibility(View.VISIBLE);
        pbDangTai.setVisibility(View.GONE);
        txtThongBao.setVisibility(View.VISIBLE);
        txtThongBao.setTextColor(ContextCompat.getColor(this, R.color.mau_loi));
        txtThongBao.setText(thongBao);
        btnThuLai.setVisibility(View.VISIBLE);
    }

    // Hiện vùng nội dung chi tiết bài viết
    private void hienNoiDung() {
        vungTrangThai.setVisibility(View.GONE);
        vungNoiDung.setVisibility(View.VISIBLE);
    }
}
