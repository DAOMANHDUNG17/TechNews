package com.example.technews.moduleA;

import android.os.Bundle;
import android.text.SpannableString;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.view.LayoutInflater;
import android.view.View;
import android.widget.Button;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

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
import com.example.technews.chung.Category;
import com.example.technews.chung.PhanHoiDanhSach;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.ThanhTabDuoi;
import com.example.technews.chung.XuLyLoi;

import java.util.ArrayList;
import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Màn Trang chủ (A01, A02 – Dũng): hàng danh mục + danh sách tin mới nhất.
// Tìm kiếm mở bằng kính lúp trên thanh tiêu đề (ThanhTabDuoi.gan tự gắn)
public class TrangChuActivity extends AppCompatActivity {

    // Số bài lấy mỗi lần
    private static final int SO_BAI = 20;

    // (1) Khai báo view
    private TextView txtTieuDeMan;
    private HorizontalScrollView cuonDanhMuc;
    private LinearLayout khungDanhMuc;
    private ProgressBar pbDangTai;
    private RecyclerView dsBaiViet;
    private TextView txtThongBao;
    private Button btnThuLai;

    private BaiVietAdapter adapterBai;
    private boolean dangTai = false; // đang có 1 lần gọi API chưa xong

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_trang_chu);
        tranhThanhHeThong();
        anhXa();
        ganSuKien();
    }

    // Mỗi lần quay lại Trang chủ thì tải lại để thấy bài mới xuất bản, danh mục mới hiện, chuỗi ngày đọc mới
    @Override
    protected void onResume() {
        super.onResume();
        NhanChuoiDoc.hien(this, findViewById(R.id.txtChuoiTieuDe));
        taiDanhMuc();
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

    // Tìm các view trong XML, gắn danh sách với adapter
    private void anhXa() {
        txtTieuDeMan = findViewById(R.id.txtTieuDeMan);
        SpannableString logo = new SpannableString("TechNews");
        logo.setSpan(new ForegroundColorSpan(ContextCompat.getColor(this, R.color.mau_chinh)),
                4, 8, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        txtTieuDeMan.setText(logo);
        View txtPhuDeMan = findViewById(R.id.txtPhuDeMan);
        if (txtPhuDeMan != null) txtPhuDeMan.setVisibility(View.VISIBLE);
        cuonDanhMuc = findViewById(R.id.cuonDanhMuc);
        khungDanhMuc = findViewById(R.id.khungDanhMuc);
        pbDangTai = findViewById(R.id.pbDangTai);
        dsBaiViet = findViewById(R.id.dsBaiViet);
        txtThongBao = findViewById(R.id.txtThongBao);
        btnThuLai = findViewById(R.id.btnThuLai);

        adapterBai = new BaiVietAdapter(true);
        dsBaiViet.setLayoutManager(new LinearLayoutManager(this));
        dsBaiViet.setAdapter(adapterBai);
    }

    // Gắn sự kiện: thanh tab dưới (kèm kính lúp), nút Thử lại
    private void ganSuKien() {
        ThanhTabDuoi.gan(this, ThanhTabDuoi.TRANG_CHU);
        btnThuLai.setOnClickListener(v -> {
            taiDanhMuc();
            taiDuLieu();
        });
    }

    // (3) Gọi API: lấy các danh mục đang hiện cho hàng danh mục nổi bật
    private void taiDanhMuc() {
        ApiClient.taoApi(ApiModuleA.class).layDanhMuc().enqueue(new Callback<PhanHoiDuLieu<List<Category>>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<List<Category>>> call,
                                   @NonNull Response<PhanHoiDuLieu<List<Category>>> phanHoi) {
                if (phanHoi.isSuccessful() && phanHoi.body() != null) {
                    hienDanhMuc(phanHoi.body().data);
                } else {
                    hienDanhMuc(null);
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<List<Category>>> call, @NonNull Throwable loi) {
                hienDanhMuc(null); // câu lỗi chính do phần tải bài hiện
            }
        });
    }

    // Gọi API: lấy trang 1 danh sách bài mới nhất
    private void taiDuLieu() {
        if (dangTai) return;
        dangTai = true;
        hienDangTai();
        ApiClient.taoApi(ApiModuleA.class)
                .layDanhSachBai(null, null, 1, SO_BAI)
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

    // (4) Hiển thị hàng danh mục: mỗi danh mục 1 nút (item_nut_danh_muc.xml); lỗi hoặc rỗng → ẩn cả hàng
    private void hienDanhMuc(List<Category> danhSach) {
        khungDanhMuc.removeAllViews();
        if (danhSach == null || danhSach.isEmpty()) {
            cuonDanhMuc.setVisibility(View.GONE);
            return;
        }
        LayoutInflater boTaoView = LayoutInflater.from(this);
        // Chip 'Mới nhất' xanh nổi bật ở đầu hàng giống chuẩn Crystal SuperApp
        TextView chipMoiNhat = (TextView) boTaoView.inflate(R.layout.item_nut_danh_muc, khungDanhMuc, false);
        chipMoiNhat.setText("Mới nhất");
        chipMoiNhat.setBackgroundResource(R.drawable.nen_chip_chon);
        chipMoiNhat.setTextColor(ContextCompat.getColor(this, R.color.white));
        khungDanhMuc.addView(chipMoiNhat);
        for (Category danhMuc : danhSach) {
            TextView nut = (TextView) boTaoView.inflate(R.layout.item_nut_danh_muc, khungDanhMuc, false);
            nut.setText(danhMuc.name);
            nut.setOnClickListener(v -> DanhMucActivity.mo(this, danhMuc.code, danhMuc.name));
            khungDanhMuc.addView(nut);
        }
        cuonDanhMuc.setVisibility(View.VISIBLE);
    }

    // Hiển thị: đang tải (chỉ hiện vòng xoay khi chưa có bài nào trên màn)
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

    // Hiển thị khi chưa có bài nào (không có nút Thử lại)
    private void hienTrong() {
        adapterBai.datDanhSach(new ArrayList<>());
        hienThongBao(getString(R.string.a_chua_co_bai), R.color.mau_chu_phu, false);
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
