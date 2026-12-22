package com.example.technews.moduleA;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;

import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.example.technews.R;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.Category;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.ThanhTabDuoi;
import com.example.technews.chung.XuLyLoi;

import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Tab Danh mục (GĐ2 – Dũng): liệt kê các danh mục đang hiện; bấm 1 danh mục → màn Danh mục (A02) xem bài
public class DanhSachDanhMucActivity extends AppCompatActivity {

    // (1) Khai báo view
    private TextView txtTieuDeMan;
    private ProgressBar pbDangTai;
    private ScrollView cuonDanhSach;
    private LinearLayout khungDanhSach;
    private TextView txtThongBao;
    private Button btnThuLai;

    private boolean dangTai = false; // đang có 1 lần gọi API chưa xong

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_danh_sach_danh_muc);
        tranhThanhHeThong();
        anhXa();
        ganSuKien();
    }

    // Bấm tab chỉ đưa màn cũ lên trước, nên mỗi lần màn hiện lại thì tải lại (thấy danh mục mới/ẩn)
    @Override
    protected void onResume() {
        super.onResume();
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
        txtTieuDeMan.setText(R.string.a_tieu_de_danh_sach_danh_muc);
        pbDangTai = findViewById(R.id.pbDangTai);
        cuonDanhSach = findViewById(R.id.cuonDanhSach);
        khungDanhSach = findViewById(R.id.khungDanhSach);
        txtThongBao = findViewById(R.id.txtThongBao);
        btnThuLai = findViewById(R.id.btnThuLai);
    }

    // Gắn sự kiện: thanh tab dưới (kèm kính lúp), nút Thử lại
    private void ganSuKien() {
        ThanhTabDuoi.gan(this, ThanhTabDuoi.DANH_MUC);
        btnThuLai.setOnClickListener(v -> taiDuLieu());
    }

    // (3) Gọi API GET /api/categories: các danh mục đang hiện, đã sắp theo thứ tự
    private void taiDuLieu() {
        if (dangTai) return;
        dangTai = true;
        hienDangTai();
        ApiClient.taoApi(ApiModuleA.class).layDanhMuc().enqueue(new Callback<PhanHoiDuLieu<List<Category>>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<List<Category>>> call,
                                   @NonNull Response<PhanHoiDuLieu<List<Category>>> phanHoi) {
                dangTai = false;
                if (!phanHoi.isSuccessful() || phanHoi.body() == null) {
                    hienLoi(XuLyLoi.layThongBao(phanHoi));
                } else if (phanHoi.body().data == null || phanHoi.body().data.isEmpty()) {
                    hienTrong();
                } else {
                    hienDanhSach(phanHoi.body().data);
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<List<Category>>> call, @NonNull Throwable loi) {
                dangTai = false;
                hienLoi(XuLyLoi.thongBaoMatMang());
            }
        });
    }

    // (4) Hiển thị: đang tải (chỉ hiện vòng xoay khi chưa có danh mục nào trên màn)
    private void hienDangTai() {
        txtThongBao.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
        if (khungDanhSach.getChildCount() == 0) {
            cuonDanhSach.setVisibility(View.GONE);
            pbDangTai.setVisibility(View.VISIBLE);
        }
    }

    // Hiển thị danh sách: mỗi danh mục 1 thẻ (item_danh_muc.xml), bấm → màn Danh mục A02
    private void hienDanhSach(List<Category> danhSach) {
        khungDanhSach.removeAllViews();
        LayoutInflater boTaoView = LayoutInflater.from(this);
        for (Category danhMuc : danhSach) {
            View the = boTaoView.inflate(R.layout.item_danh_muc, khungDanhSach, false);
            TextView txtTenDanhMuc = the.findViewById(R.id.txtTenDanhMuc);
            TextView txtMoTaDanhMuc = the.findViewById(R.id.txtMoTaDanhMuc);
            txtTenDanhMuc.setText(danhMuc.name);
            boolean coMoTa = danhMuc.description != null && !danhMuc.description.trim().isEmpty();
            txtMoTaDanhMuc.setText(coMoTa ? danhMuc.description.trim() : "");
            txtMoTaDanhMuc.setVisibility(coMoTa ? View.VISIBLE : View.GONE);
            the.setOnClickListener(v -> DanhMucActivity.mo(this, danhMuc.code, danhMuc.name));
            khungDanhSach.addView(the);
        }
        pbDangTai.setVisibility(View.GONE);
        txtThongBao.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
        cuonDanhSach.setVisibility(View.VISIBLE);
    }

    // Hiển thị khi chưa có danh mục nào (không có nút Thử lại)
    private void hienTrong() {
        hienThongBao(getString(R.string.a_chua_co_danh_muc), R.color.mau_chu_phu, false);
    }

    // Hiển thị câu lỗi màu đỏ kèm nút Thử lại
    private void hienLoi(String thongBao) {
        hienThongBao(thongBao, R.color.mau_loi, true);
    }

    // Hiện khối thông báo (xóa danh sách cũ, ẩn vòng xoay)
    private void hienThongBao(String noiDung, int mauChu, boolean coNutThuLai) {
        khungDanhSach.removeAllViews();
        pbDangTai.setVisibility(View.GONE);
        cuonDanhSach.setVisibility(View.GONE);
        txtThongBao.setText(noiDung);
        txtThongBao.setTextColor(ContextCompat.getColor(this, mauChu));
        txtThongBao.setVisibility(View.VISIBLE);
        btnThuLai.setVisibility(coNutThuLai ? View.VISIBLE : View.GONE);
    }
}
