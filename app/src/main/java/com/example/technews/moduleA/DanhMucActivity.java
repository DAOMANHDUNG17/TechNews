package com.example.technews.moduleA;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.example.technews.R;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.ArticleCard;
import com.example.technews.chung.PhanHoiDanhSach;
import com.example.technews.chung.XuLyLoi;

import java.util.ArrayList;
import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Màn Danh mục (A02 – Dũng): danh sách bài của 1 danh mục. Không có thanh tab dưới, Back để quay về.
public class DanhMucActivity extends AppCompatActivity {

    // Tên khóa gửi mã và tên danh mục sang màn này
    public static final String MA_DANH_MUC = "category_code";
    public static final String TEN_DANH_MUC = "category_name";

    // Số bài lấy mỗi lần
    private static final int SO_BAI = 50;

    // (1) Khai báo view
    private TextView txtTieuDeMan;
    private ProgressBar pbDangTai;
    private RecyclerView dsBaiViet;
    private TextView txtThongBao;
    private Button btnThuLai;

    private BaiVietAdapter adapterBai;
    private String maDanhMuc;
    private String tenDanhMuc;
    private boolean dangTai = false; // đang có 1 lần gọi API chưa xong

    // Mở màn Danh mục, vd. DanhMucActivity.mo(this, "ai", "Trí tuệ nhân tạo")
    public static void mo(Context context, String maDanhMuc, String tenDanhMuc) {
        Intent yDinh = new Intent(context, DanhMucActivity.class);
        yDinh.putExtra(MA_DANH_MUC, maDanhMuc);
        yDinh.putExtra(TEN_DANH_MUC, tenDanhMuc);
        context.startActivity(yDinh);
    }

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        maDanhMuc = getIntent().getStringExtra(MA_DANH_MUC);
        tenDanhMuc = getIntent().getStringExtra(TEN_DANH_MUC);
        if (maDanhMuc == null || maDanhMuc.trim().isEmpty()) {
            // Thiếu mã danh mục → báo rồi đóng màn
            Toast.makeText(this, R.string.a_khong_tim_thay_danh_muc, Toast.LENGTH_SHORT).show();
            finish();
            return;
        }
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_danh_muc);
        tranhThanhHeThong();
        anhXa();
        ganSuKien();
    }

    // Mỗi lần quay lại màn này thì tải lại danh sách bài
    @Override
    protected void onResume() {
        super.onResume();
        if (maDanhMuc != null) taiDuLieu();
    }

    // Không để thanh trạng thái / thanh điều hướng che nội dung
    private void tranhThanhHeThong() {
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets thanhHeThong = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(thanhHeThong.left, thanhHeThong.top, thanhHeThong.right, thanhHeThong.bottom);
            return insets;
        });
    }

    // Tìm các view trong XML, đặt tiêu đề = tên danh mục, gắn danh sách với adapter
    private void anhXa() {
        txtTieuDeMan = findViewById(R.id.txtTieuDeMan);
        txtTieuDeMan.setText(tenDanhMuc != null ? tenDanhMuc : maDanhMuc);
        pbDangTai = findViewById(R.id.pbDangTai);
        dsBaiViet = findViewById(R.id.dsBaiViet);
        txtThongBao = findViewById(R.id.txtThongBao);
        btnThuLai = findViewById(R.id.btnThuLai);

        adapterBai = new BaiVietAdapter();
        dsBaiViet.setLayoutManager(new LinearLayoutManager(this));
        dsBaiViet.setAdapter(adapterBai);
    }

    // Gắn sự kiện: nút Thử lại (bấm bài đã do BaiVietAdapter lo)
    private void ganSuKien() {
        btnThuLai.setOnClickListener(v -> taiDuLieu());
    }

    // (3) Gọi API: lấy bài của danh mục này
    private void taiDuLieu() {
        if (dangTai) return;
        dangTai = true;
        hienDangTai();
        ApiClient.taoApi(ApiModuleA.class)
                .layDanhSachBai(maDanhMuc, null, 1, SO_BAI)
                .enqueue(new Callback<PhanHoiDanhSach<ArticleCard>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDanhSach<ArticleCard>> call,
                                           @NonNull Response<PhanHoiDanhSach<ArticleCard>> phanHoi) {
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
                    public void onFailure(@NonNull Call<PhanHoiDanhSach<ArticleCard>> call, @NonNull Throwable loi) {
                        dangTai = false;
                        hienLoi(XuLyLoi.thongBaoMatMang());
                    }
                });
    }

    // (4) Hiển thị: đang tải (chỉ hiện vòng xoay khi chưa có bài nào trên màn)
    private void hienDangTai() {
        txtThongBao.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
        if (adapterBai.getItemCount() == 0) {
            dsBaiViet.setVisibility(View.GONE);
            pbDangTai.setVisibility(View.VISIBLE);
        }
    }

    // Hiển thị danh sách bài
    private void hienDanhSach(List<ArticleCard> danhSach) {
        adapterBai.datDanhSach(danhSach);
        pbDangTai.setVisibility(View.GONE);
        txtThongBao.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
        dsBaiViet.setVisibility(View.VISIBLE);
    }

    // Hiển thị khi danh mục chưa có bài (không có nút Thử lại)
    private void hienTrong() {
        adapterBai.datDanhSach(new ArrayList<>());
        hienThongBao(getString(R.string.a_danh_muc_chua_co_bai), R.color.mau_chu_phu, false);
    }

    // Hiển thị câu lỗi màu đỏ kèm nút Thử lại
    private void hienLoi(String thongBao) {
        adapterBai.datDanhSach(new ArrayList<>());
        hienThongBao(thongBao, R.color.mau_loi, true);
    }

    // Hiện khối thông báo (ẩn vòng xoay và danh sách)
    private void hienThongBao(String noiDung, int mauChu, boolean coNutThuLai) {
        pbDangTai.setVisibility(View.GONE);
        dsBaiViet.setVisibility(View.GONE);
        txtThongBao.setText(noiDung);
        txtThongBao.setTextColor(ContextCompat.getColor(this, mauChu));
        txtThongBao.setVisibility(View.VISIBLE);
        btnThuLai.setVisibility(coNutThuLai ? View.VISIBLE : View.GONE);
    }
}
