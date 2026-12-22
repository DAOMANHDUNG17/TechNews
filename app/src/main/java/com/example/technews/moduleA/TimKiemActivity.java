package com.example.technews.moduleA;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.Button;
import android.widget.EditText;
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

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Màn Tìm kiếm (A03 – Dũng): tìm bài theo từ khóa trong tiêu đề hoặc tóm tắt, phân trang bằng nút "Tải thêm".
// GĐ2: không còn là tab; mở bằng kính lúp trên thanh tiêu đề (ThanhTieuDe), Back để về màn trước
public class TimKiemActivity extends AppCompatActivity {

    // Số bài mỗi trang. Dữ liệu demo ít nên để 5 cho thấy phân trang; muốn đổi chỉ sửa dòng này
    private static final int SO_BAI_MOI_TRANG = 5;
    // Độ trễ gợi ý khi đang gõ (ms) để tránh gọi API liên tục mỗi phím
    private static final long DO_TRE_GO_MS = 300L;

    // Tên khóa gửi từ khóa sang màn này (null/rỗng = mở với ô trống)
    public static final String TU_KHOA = "tu_khoa";

    // (1) Khai báo view
    private TextView txtTieuDeMan;
    private EditText edtTuKhoa;
    private Button btnTim;
    private TextView txtKetQua;
    private ProgressBar pbDangTai;
    private RecyclerView dsBaiViet;
    private TextView txtThongBao;
    private Button btnThuLai;
    private Button btnTaiThem;

    private BaiVietAdapter adapterBai;
    private boolean dangTai = false;     // đang có 1 lần gọi API chưa xong
    private String tuKhoaDangTim;        // từ khóa của kết quả đang hiện
    private int trangDaTai = 0;          // đã tải tới trang nào
    private int trangBiLoi = 1;          // trang vừa gọi lỗi (để Thử lại gọi đúng trang đó)
    private Call<PhanHoiDanhSach<ArticleCard>> lanGoiHienTai;
    private final Handler boDemGio = new Handler(Looper.getMainLooper());
    private Runnable lenhTimTuDong;

    // Mở màn Tìm kiếm: có từ khóa thì tìm luôn, vd. TimKiemActivity.mo(this, "android");
    // truyền null thì ô trống, bàn phím bật sẵn (kính lúp gọi kiểu này)
    public static void mo(Context context, String tuKhoa) {
        Intent yDinh = new Intent(context, TimKiemActivity.class);
        yDinh.putExtra(TU_KHOA, tuKhoa);
        context.startActivity(yDinh);
    }

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_tim_kiem);
        tranhThanhHeThong();
        anhXa();
        ganSuKien();
        hienChuaTim();
        if (savedInstanceState == null) {
            nhanTuKhoa(getIntent());
            if (edtTuKhoa.getText().toString().trim().isEmpty()) moBanPhim();
        }
    }

    @Override
    protected void onDestroy() {
        huyHenGio();
        huyLanGoi();
        super.onDestroy();
    }

    // Xoay màn: Android điền lại chữ cũ vào ô ở bước này (sau onCreate) → tìm lại để hiện kết quả
    @Override
    protected void onRestoreInstanceState(@NonNull Bundle savedInstanceState) {
        super.onRestoreInstanceState(savedInstanceState);
        if (!edtTuKhoa.getText().toString().trim().isEmpty()) timMoi();
    }

    // Có từ khóa gửi kèm → điền vào ô rồi tìm luôn; mở từ kính lúp (không kèm) thì giữ ô trống
    private void nhanTuKhoa(Intent intent) {
        String tuKhoa = intent.getStringExtra(TU_KHOA);
        if (tuKhoa == null || tuKhoa.trim().isEmpty()) return;
        intent.removeExtra(TU_KHOA); // đã dùng rồi, không tìm lại khi quay về màn này
        edtTuKhoa.setText(tuKhoa);
        edtTuKhoa.setSelection(edtTuKhoa.length());
        timMoi();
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
        txtTieuDeMan.setText(R.string.a_tieu_de_tim_kiem);
        edtTuKhoa = findViewById(R.id.edtTuKhoa);
        btnTim = findViewById(R.id.btnTim);
        txtKetQua = findViewById(R.id.txtKetQua);
        pbDangTai = findViewById(R.id.pbDangTai);
        dsBaiViet = findViewById(R.id.dsBaiViet);
        txtThongBao = findViewById(R.id.txtThongBao);
        btnThuLai = findViewById(R.id.btnThuLai);
        btnTaiThem = findViewById(R.id.btnTaiThem);

        adapterBai = new BaiVietAdapter();
        dsBaiViet.setLayoutManager(new LinearLayoutManager(this));
        dsBaiViet.setAdapter(adapterBai);
    }

    // Gắn sự kiện: gõ đến đâu gợi ý đến đó, nút Tìm, nút tìm trên bàn phím, Thử lại, Tải thêm
    private void ganSuKien() {
        edtTuKhoa.addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {}

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {}

            @Override
            public void afterTextChanged(Editable s) {
                xuLyKhiDangGo(s != null ? s.toString().trim() : "");
            }
        });
        btnTim.setOnClickListener(v -> timMoi());
        edtTuKhoa.setOnEditorActionListener((v, hanhDong, suKien) -> {
            boolean bamTim = hanhDong == EditorInfo.IME_ACTION_SEARCH;
            boolean bamEnter = suKien != null && suKien.getKeyCode() == KeyEvent.KEYCODE_ENTER
                    && suKien.getAction() == KeyEvent.ACTION_DOWN;
            if (bamTim || bamEnter) {
                timMoi();
                return true;
            }
            return false;
        });
        btnThuLai.setOnClickListener(v -> goiApi(trangBiLoi));
        btnTaiThem.setOnClickListener(v -> taiThem());
    }

    // Gõ đến đâu gợi ý đến đó: dừng gõ 300ms tự tìm (không ẩn bàn phím); xóa trắng thì về trạng thái ban đầu
    private void xuLyKhiDangGo(String tuKhoa) {
        huyHenGio();
        if (tuKhoa.isEmpty()) {
            huyLanGoi();
            tuKhoaDangTim = null;
            trangDaTai = 0;
            hienChuaTim();
            return;
        }
        lenhTimTuDong = () -> timTuDong(tuKhoa);
        boDemGio.postDelayed(lenhTimTuDong, DO_TRE_GO_MS);
    }

    // Tự động tìm khi người dùng đang gõ (giữ bàn phím mở, hủy lần gọi cũ nếu còn dang dở)
    private void timTuDong(String tuKhoa) {
        if (tuKhoa.equals(tuKhoaDangTim) && trangDaTai > 0) return;
        huyLanGoi();
        tuKhoaDangTim = tuKhoa;
        trangDaTai = 0;
        goiApi(1);
    }

    // Bấm Tìm: kiểm tra ô, ẩn bàn phím, tải trang 1 mới nhất
    private void timMoi() {
        huyHenGio();
        String tuKhoa = edtTuKhoa.getText().toString().trim();
        if (tuKhoa.isEmpty()) {
            Toast.makeText(this, R.string.a_hay_nhap_tu_khoa, Toast.LENGTH_SHORT).show();
            return;
        }
        anBanPhim();
        huyLanGoi();
        tuKhoaDangTim = tuKhoa;
        trangDaTai = 0;
        adapterBai.datDanhSach(new ArrayList<>());
        goiApi(1);
    }

    private void huyHenGio() {
        if (lenhTimTuDong != null) {
            boDemGio.removeCallbacks(lenhTimTuDong);
            lenhTimTuDong = null;
        }
    }

    private void huyLanGoi() {
        if (lanGoiHienTai != null) {
            lanGoiHienTai.cancel();
            lanGoiHienTai = null;
        }
        dangTai = false;
    }

    // Bấm "Tải thêm": tải trang kế tiếp của từ khóa đang tìm
    private void taiThem() {
        if (dangTai || tuKhoaDangTim == null) return;
        goiApi(trangDaTai + 1);
    }

    // Ô trống: đặt con trỏ vào ô và bật bàn phím ngay khi màn hiện
    private void moBanPhim() {
        edtTuKhoa.requestFocus();
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_VISIBLE
                | WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
    }

    // Ẩn bàn phím
    private void anBanPhim() {
        InputMethodManager banPhim = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
        banPhim.hideSoftInputFromWindow(edtTuKhoa.getWindowToken(), 0);
        edtTuKhoa.clearFocus();
    }

    // (3) Gọi API: tìm từ khóa đang tìm ở 1 trang
    private void goiApi(int trang) {
        if (dangTai) return;
        dangTai = true;
        if (trang == 1) hienDangTai();
        else hienDangTaiThem();
        lanGoiHienTai = ApiClient.taoApi(ApiModuleA.class)
                .layDanhSachBai(null, tuKhoaDangTim, trang, SO_BAI_MOI_TRANG);
        lanGoiHienTai.enqueue(new Callback<PhanHoiDanhSach<ArticleCard>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDanhSach<ArticleCard>> call,
                                   @NonNull Response<PhanHoiDanhSach<ArticleCard>> phanHoi) {
                if (call.isCanceled() || isFinishing() || isDestroyed()) return;
                dangTai = false;
                if (phanHoi.isSuccessful() && phanHoi.body() != null) {
                    xuLyKetQua(trang, phanHoi.body());
                } else {
                    xuLyLoi(trang, XuLyLoi.layThongBao(phanHoi));
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDanhSach<ArticleCard>> call, @NonNull Throwable loi) {
                if (call.isCanceled() || isFinishing() || isDestroyed()) return;
                dangTai = false;
                xuLyLoi(trang, XuLyLoi.thongBaoMatMang());
            }
        });
    }

    // Có kết quả: trang 1 thì thay danh sách, trang sau thì nối thêm
    private void xuLyKetQua(int trang, PhanHoiDanhSach<ArticleCard> ketQua) {
        trangDaTai = trang;
        boolean coBai = ketQua.data != null && !ketQua.data.isEmpty();
        int tongSo = ketQua.meta != null ? ketQua.meta.total : 0;
        if (trang == 1 && !coBai) {
            hienKhongCoKetQua();
        } else if (trang == 1) {
            adapterBai.datDanhSach(ketQua.data);
            hienKetQua(tongSo, ketQua.conTrangSau());
        } else {
            if (coBai) adapterBai.themVao(ketQua.data);
            hienNutTaiThem(coBai && ketQua.conTrangSau());
        }
    }

    // Lỗi: trang 1 thì hiện câu lỗi + Thử lại; tải thêm lỗi thì giữ danh sách, chỉ báo Toast
    private void xuLyLoi(int trang, String thongBao) {
        trangBiLoi = trang;
        if (trang == 1) {
            hienLoi(thongBao);
        } else {
            Toast.makeText(this, thongBao, Toast.LENGTH_SHORT).show();
            hienNutTaiThem(true);
        }
    }

    // (4) Hiển thị: chưa tìm (mở màn lần đầu)
    private void hienChuaTim() {
        hienThongBao(getString(R.string.a_chua_tim), R.color.mau_chu_phu, false);
    }

    // Hiển thị: đang tải trang 1 (giữ danh sách cũ nếu đang gõ đổi từ khóa để không nháy trắng)
    private void hienDangTai() {
        txtThongBao.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
        btnTaiThem.setVisibility(View.GONE);
        if (adapterBai.getItemCount() == 0) {
            txtKetQua.setVisibility(View.GONE);
            dsBaiViet.setVisibility(View.GONE);
            pbDangTai.setVisibility(View.VISIBLE);
        }
    }

    // Hiển thị: đang tải thêm (nút đổi chữ và bị khóa)
    private void hienDangTaiThem() {
        btnTaiThem.setText(R.string.dang_tai);
        btnTaiThem.setEnabled(false);
    }

    // Hiển thị danh sách kết quả + dòng "Tìm thấy N bài"
    private void hienKetQua(int tongSo, boolean conTrangSau) {
        pbDangTai.setVisibility(View.GONE);
        txtThongBao.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
        dsBaiViet.setVisibility(View.VISIBLE);
        txtKetQua.setText(getString(R.string.a_tim_thay, tongSo, tuKhoaDangTim));
        txtKetQua.setVisibility(View.VISIBLE);
        hienNutTaiThem(conTrangSau);
    }

    // Hiện / ẩn nút "Tải thêm" (khôi phục chữ và cho bấm lại)
    private void hienNutTaiThem(boolean hien) {
        btnTaiThem.setText(R.string.a_nut_tai_them);
        btnTaiThem.setEnabled(true);
        btnTaiThem.setVisibility(hien ? View.VISIBLE : View.GONE);
    }

    // Hiển thị: không có bài nào khớp (không có nút Thử lại)
    private void hienKhongCoKetQua() {
        hienThongBao(getString(R.string.a_khong_tim_thay, tuKhoaDangTim), R.color.mau_chu_phu, false);
    }

    // Hiển thị câu lỗi màu đỏ kèm nút Thử lại
    private void hienLoi(String thongBao) {
        hienThongBao(thongBao, R.color.mau_loi, true);
    }

    // Hiện khối thông báo (ẩn vòng xoay, danh sách, dòng kết quả, nút Tải thêm)
    private void hienThongBao(String noiDung, int mauChu, boolean coNutThuLai) {
        adapterBai.datDanhSach(new ArrayList<>());
        pbDangTai.setVisibility(View.GONE);
        dsBaiViet.setVisibility(View.GONE);
        txtKetQua.setVisibility(View.GONE);
        btnTaiThem.setVisibility(View.GONE);
        txtThongBao.setText(noiDung);
        txtThongBao.setTextColor(ContextCompat.getColor(this, mauChu));
        txtThongBao.setVisibility(View.VISIBLE);
        btnThuLai.setVisibility(coNutThuLai ? View.VISIBLE : View.GONE);
    }
}
