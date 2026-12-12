package com.example.technews.moduleA;

import android.content.Context;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.LayoutInflater;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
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

// Màn Trang chủ (A01, A02 – Dũng): ô tìm kiếm + hàng danh mục + danh sách tin mới nhất
public class TrangChuActivity extends AppCompatActivity {

    // Số bài lấy mỗi lần
    private static final int SO_BAI = 20;

    // (1) Khai báo view
    private TextView txtTieuDeMan;
    private EditText edtTimNhanh;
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

    // Mỗi lần quay lại Trang chủ thì tải lại để thấy bài mới xuất bản, danh mục mới hiện
    @Override
    protected void onResume() {
        super.onResume();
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
        txtTieuDeMan.setText(R.string.a_tieu_de_trang_chu);
        edtTimNhanh = findViewById(R.id.edtTimNhanh);
        cuonDanhMuc = findViewById(R.id.cuonDanhMuc);
        khungDanhMuc = findViewById(R.id.khungDanhMuc);
        pbDangTai = findViewById(R.id.pbDangTai);
        dsBaiViet = findViewById(R.id.dsBaiViet);
        txtThongBao = findViewById(R.id.txtThongBao);
        btnThuLai = findViewById(R.id.btnThuLai);

        adapterBai = new BaiVietAdapter();
        dsBaiViet.setLayoutManager(new LinearLayoutManager(this));
        dsBaiViet.setAdapter(adapterBai);
    }

    // Gắn sự kiện: thanh tab dưới, ô tìm nhanh, nút Thử lại
    private void ganSuKien() {
        ThanhTabDuoi.gan(this, ThanhTabDuoi.TRANG_CHU);
        edtTimNhanh.setOnEditorActionListener((v, hanhDong, suKien) -> {
            boolean bamTim = hanhDong == EditorInfo.IME_ACTION_SEARCH;
            boolean bamEnter = suKien != null && suKien.getKeyCode() == KeyEvent.KEYCODE_ENTER
                    && suKien.getAction() == KeyEvent.ACTION_DOWN;
            if (bamTim || bamEnter) {
                timNhanh();
                return true;
            }
            return false;
        });
        btnThuLai.setOnClickListener(v -> {
            taiDanhMuc();
            taiDuLieu();
        });
    }

    // Ô tìm nhanh: có từ khóa → sang màn Tìm kiếm (tìm luôn), rồi xóa ô và ẩn bàn phím
    private void timNhanh() {
        String tuKhoa = edtTimNhanh.getText().toString().trim();
        if (tuKhoa.isEmpty()) {
            Toast.makeText(this, R.string.a_hay_nhap_tu_khoa, Toast.LENGTH_SHORT).show();
            return;
        }
        TimKiemActivity.mo(this, tuKhoa);
        edtTimNhanh.setText("");
        InputMethodManager banPhim = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
        banPhim.hideSoftInputFromWindow(edtTimNhanh.getWindowToken(), 0);
        edtTimNhanh.clearFocus();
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
