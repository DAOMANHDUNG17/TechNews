package com.example.technews.moduleC;

import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.View;
import android.view.inputmethod.InputMethodManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.example.technews.R;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.ChuyenMan;
import com.example.technews.chung.KenhTinHieu;
import com.example.technews.chung.PhanHoiDanhSach;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.PhienDangNhap;
import com.example.technews.chung.XuLyLoi;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Màn Bình luận của 1 bài (C12 – Khánh), mở từ nút Bình luận ở Chi tiết bài qua NutBinhLuan.
// Ai cũng xem được bình luận đang hiện; đã đăng nhập thì gửi được. Máy chủ tự lọc từ cấm:
// không có từ cấm → hiện ngay; có từ cấm → tự ẩn (Admin vẫn Ẩn / Hiện lại được trên Web).
// VIDEO-APP2: mở kèm MA_VIDEO (từ tab Video) thì dùng API bình luận video; cùng khuôn Comment nên phần còn lại giữ nguyên.
// Thời gian thực (KenhTinHieu): có người bình luận / Admin ẩn, hiện lại ở đúng bài (video) này → tự tải ngầm trang đầu.
public class BinhLuanActivity extends AppCompatActivity {

    // Extra mã video ngắn (mở từ tab Video). Có mã video thì bỏ qua mã bài
    public static final String MA_VIDEO = "video_id";

    // Số bình luận lấy mỗi trang và số ký tự tối đa (khớp máy chủ)
    private static final int SO_BINH_LUAN = 20;
    private static final int TOI_DA_KY_TU = 500;

    // (1) Khai báo view và dữ liệu
    private TextView txtTieuDeMan;
    private RecyclerView dsBinhLuan;
    private Button btnTaiThem;
    private LinearLayout khungTrangThai;
    private ProgressBar pbDangTai;
    private TextView txtThongBao;
    private Button btnThuLai;
    private LinearLayout khungGui;
    private EditText edtBinhLuan;
    private Button btnGui;
    private TextView txtDemKyTu;
    private Button btnDangNhap;

    private BinhLuanAdapter adapterBinhLuan;
    private long maBai;
    private long maVideo;
    private int trangHienTai = 1;
    // Lần gọi danh sách gần nhất, giữ lại để hủy khi tải lại hoặc đóng màn
    private Call<PhanHoiDanhSach<Comment>> lanGoi;
    private Call<PhanHoiDuLieu<Comment>> lanGui;
    // Lần tải ngầm trang đầu khi có tín hiệu thời gian thực
    private Call<PhanHoiDanhSach<Comment>> lanLamMoi;

    // Tín hiệu bình luận của đúng bài (video) này, hoặc vừa nối lại mạng → hẹn tải ngầm (gộp tín hiệu dồn dập)
    private final KenhTinHieu.NguoiNghe nguoiNgheTinHieu = (suKien, loai, ma) -> {
        boolean dungMuc = KenhTinHieu.BINH_LUAN.equals(suKien) && (maVideo > 0
                ? KenhTinHieu.LOAI_VIDEO.equals(loai) && ma == maVideo
                : KenhTinHieu.LOAI_BAI.equals(loai) && ma == maBai);
        if (dungMuc || KenhTinHieu.KET_NOI_LAI.equals(suKien)) henLamMoi();
    };
    private final Runnable lamMoi = this::lamMoiNgam;

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        maBai = getIntent().getLongExtra(ChuyenMan.MA_BAI, -1);
        maVideo = getIntent().getLongExtra(MA_VIDEO, -1);
        if (maBai <= 0 && maVideo <= 0) {
            // Thiếu cả mã bài lẫn mã video → báo rồi đóng màn
            Toast.makeText(this, R.string.c_thieu_ma_bai, Toast.LENGTH_SHORT).show();
            finish();
            return;
        }
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_binh_luan);
        tranhThanhHeThong();
        anhXa();
        ganSuKien();
        taiTrang(1);
    }

    // Mỗi lần màn hiện lại (vd. vừa đăng nhập xong quay về) thì đổi vùng gửi cho đúng
    @Override
    protected void onResume() {
        super.onResume();
        hienVungGui();
        KenhTinHieu.dangKy(nguoiNgheTinHieu);
    }

    // Rời màn (sang màn khác, bấm Home) thì thôi nghe tín hiệu
    @Override
    protected void onPause() {
        KenhTinHieu.huyDangKy(nguoiNgheTinHieu);
        if (dsBinhLuan != null) dsBinhLuan.removeCallbacks(lamMoi);
        super.onPause();
    }

    // Đóng màn thì hủy các lần gọi còn dở
    @Override
    protected void onDestroy() {
        if (lanGoi != null) lanGoi.cancel();
        if (lanGui != null) lanGui.cancel();
        if (lanLamMoi != null) lanLamMoi.cancel();
        super.onDestroy();
    }

    // Không để thanh hệ thống và bàn phím che nội dung (ô gửi luôn nằm trên bàn phím)
    private void tranhThanhHeThong() {
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets vung = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.ime());
            v.setPadding(vung.left, vung.top, vung.right, vung.bottom);
            return insets;
        });
    }

    // Tìm các view trong XML và gắn adapter cho danh sách
    private void anhXa() {
        txtTieuDeMan = findViewById(R.id.txtTieuDeMan);
        txtTieuDeMan.setText(R.string.c_tieu_de_binh_luan);
        dsBinhLuan = findViewById(R.id.dsBinhLuan);
        btnTaiThem = findViewById(R.id.btnTaiThem);
        khungTrangThai = findViewById(R.id.khungTrangThai);
        pbDangTai = findViewById(R.id.pbDangTai);
        txtThongBao = findViewById(R.id.txtThongBao);
        btnThuLai = findViewById(R.id.btnThuLai);
        khungGui = findViewById(R.id.khungGui);
        edtBinhLuan = findViewById(R.id.edtBinhLuan);
        btnGui = findViewById(R.id.btnGui);
        txtDemKyTu = findViewById(R.id.txtDemKyTu);
        btnDangNhap = findViewById(R.id.btnDangNhap);

        adapterBinhLuan = new BinhLuanAdapter();
        dsBinhLuan.setLayoutManager(new LinearLayoutManager(this));
        dsBinhLuan.setAdapter(adapterBinhLuan);
        capNhatBoDem();
    }

    // Gắn sự kiện: Thử lại, Tải thêm, Gửi, Đăng nhập, gõ chữ thì đếm ký tự
    private void ganSuKien() {
        btnThuLai.setOnClickListener(v -> taiTrang(1));
        btnTaiThem.setOnClickListener(v -> taiTrang(trangHienTai + 1));
        btnGui.setOnClickListener(v -> guiBinhLuan());
        btnDangNhap.setOnClickListener(v -> ChuyenMan.moDangNhap(this));
        edtBinhLuan.addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {
            }

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {
            }

            @Override
            public void afterTextChanged(Editable s) {
                capNhatBoDem();
            }
        });
    }

    // (3) Gọi GET /api/articles/{id}/comments (hoặc /api/videos/{id}/comments) theo số trang;
    // trang 1 thay danh sách, trang sau nối thêm
    private void taiTrang(int trang) {
        if (lanGoi != null) lanGoi.cancel();
        if (trang == 1) hienDangTai();
        btnTaiThem.setEnabled(false);

        ApiModuleC api = ApiClient.taoApi(ApiModuleC.class);
        lanGoi = maVideo > 0
                ? api.layBinhLuanCuaVideo(maVideo, trang, SO_BINH_LUAN)
                : api.layBinhLuanCuaBai(maBai, trang, SO_BINH_LUAN);
        lanGoi.enqueue(new Callback<PhanHoiDanhSach<Comment>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDanhSach<Comment>> call,
                                   @NonNull Response<PhanHoiDanhSach<Comment>> phanHoi) {
                if (call.isCanceled()) return;
                btnTaiThem.setEnabled(true);
                if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                    trangHienTai = trang;
                    hienDanhSach(phanHoi.body(), trang);
                } else {
                    hienLoi(XuLyLoi.layThongBao(phanHoi), trang);
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDanhSach<Comment>> call, @NonNull Throwable loi) {
                if (call.isCanceled()) return;
                btnTaiThem.setEnabled(true);
                hienLoi(XuLyLoi.thongBaoMatMang(), trang);
            }
        });
    }

    // Kiểm tra ô nhập rồi gọi POST /api/me/comments (hoặc /api/me/video-comments)
    private void guiBinhLuan() {
        String noiDung = edtBinhLuan.getText().toString().trim();
        if (noiDung.isEmpty()) {
            edtBinhLuan.requestFocus();
            edtBinhLuan.setError(getString(R.string.c_hay_nhap_binh_luan));
            return;
        }
        if (demKyTu(noiDung) > TOI_DA_KY_TU) {
            edtBinhLuan.requestFocus();
            edtBinhLuan.setError(getString(R.string.c_binh_luan_qua_dai));
            return;
        }
        btnGui.setEnabled(false);

        ApiModuleC api = ApiClient.taoApi(ApiModuleC.class);
        String token = PhienDangNhap.layToken(this);
        lanGui = maVideo > 0
                ? api.guiBinhLuanVideo(token, new ApiModuleC.ThongTinBinhLuanVideo(maVideo, noiDung))
                : api.guiBinhLuan(token, new ApiModuleC.ThongTinBinhLuan(maBai, noiDung));
        lanGui.enqueue(new Callback<PhanHoiDuLieu<Comment>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<Comment>> call,
                                   @NonNull Response<PhanHoiDuLieu<Comment>> phanHoi) {
                if (call.isCanceled()) return;
                btnGui.setEnabled(true);
                if (phanHoi.isSuccessful()) {
                    Comment binhLuan = phanHoi.body() != null ? phanHoi.body().data : null;
                    guiXong(binhLuan != null ? binhLuan.status : null);
                } else if (XuLyLoi.laHetPhien(phanHoi)) {
                    // Hết phiên: xóa phiên, hiện nút Đăng nhập, vẫn giữ chữ đã nhập
                    PhienDangNhap.xoa(BinhLuanActivity.this);
                    Toast.makeText(BinhLuanActivity.this, R.string.c_het_phien, Toast.LENGTH_SHORT).show();
                    hienVungGui();
                } else {
                    // 400 / 403 / 404 / 409: hiện câu của API
                    Toast.makeText(BinhLuanActivity.this, XuLyLoi.layThongBao(phanHoi), Toast.LENGTH_LONG).show();
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<Comment>> call, @NonNull Throwable loi) {
                if (call.isCanceled()) return;
                btnGui.setEnabled(true);
                Toast.makeText(BinhLuanActivity.this, XuLyLoi.thongBaoMatMang(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    // Thời gian thực: chờ 0,7 giây rồi mới tải (nhiều tín hiệu liền nhau chỉ tải 1 lần)
    private void henLamMoi() {
        dsBinhLuan.removeCallbacks(lamMoi);
        dsBinhLuan.postDelayed(lamMoi, 700);
    }

    // Tải ngầm trang đầu rồi gộp vào danh sách: không hiện vòng xoay, không làm nhảy chỗ đang đọc.
    // Danh sách chưa hiện (đang tải, trống, lỗi) → tải lại bình thường từ trang 1.
    private void lamMoiNgam() {
        if (isFinishing() || isDestroyed()) return;
        if (dsBinhLuan.getVisibility() != View.VISIBLE) {
            taiTrang(1);
            return;
        }
        if (lanLamMoi != null) lanLamMoi.cancel();
        ApiModuleC api = ApiClient.taoApi(ApiModuleC.class);
        lanLamMoi = maVideo > 0
                ? api.layBinhLuanCuaVideo(maVideo, 1, SO_BINH_LUAN)
                : api.layBinhLuanCuaBai(maBai, 1, SO_BINH_LUAN);
        lanLamMoi.enqueue(new Callback<PhanHoiDanhSach<Comment>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDanhSach<Comment>> call,
                                   @NonNull Response<PhanHoiDanhSach<Comment>> phanHoi) {
                if (call.isCanceled() || isFinishing() || isDestroyed()) return;
                if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                    gopVaoDanhSach(phanHoi.body());
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDanhSach<Comment>> call, @NonNull Throwable loi) {
                // Tải ngầm lỗi (mất mạng) → giữ danh sách đang có, không báo
            }
        });
    }

    // Gộp trang đầu mới vào danh sách; đang ở đầu danh sách thì cuộn lên để thấy bình luận mới
    private void gopVaoDanhSach(PhanHoiDanhSach<Comment> ketQua) {
        LinearLayoutManager boCuc = (LinearLayoutManager) dsBinhLuan.getLayoutManager();
        boolean dangODau = boCuc == null || boCuc.findFirstVisibleItemPosition() <= 0;
        adapterBinhLuan.gopTrangDau(ketQua.data, ketQua.conTrangSau());
        if (adapterBinhLuan.getItemCount() == 0) {
            moKhungTrangThai();
            hienThongBao(getString(R.string.c_chua_co_binh_luan), R.color.mau_chu_phu);
            return;
        }
        if (dangODau) dsBinhLuan.scrollToPosition(0);
        // Chưa tải thêm trang nào thì nút Tải thêm theo trang đầu mới; đã tải thêm thì giữ như cũ
        if (trangHienTai == 1) btnTaiThem.setVisibility(ketQua.conTrangSau() ? View.VISIBLE : View.GONE);
    }

    // Đếm ký tự như máy chủ (emoji tính 1)
    private int demKyTu(String chuoi) {
        return chuoi.codePointCount(0, chuoi.length());
    }

    // (4) Hiển thị: gửi xong → xóa ô, ẩn bàn phím rồi xem trạng thái máy chủ trả về
    //   "hidden"  = có từ cấm, bị tự ẩn → hộp thoại báo, không thêm vào danh sách
    //   còn lại ("approved") = hiện ngay → Toast và tải lại từ trang 1 để thấy bình luận mới ở đầu
    private void guiXong(String trangThai) {
        edtBinhLuan.setText("");
        edtBinhLuan.clearFocus();
        InputMethodManager banPhim = (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
        if (banPhim != null) banPhim.hideSoftInputFromWindow(edtBinhLuan.getWindowToken(), 0);
        if ("hidden".equals(trangThai)) {
            new AlertDialog.Builder(this)
                    .setMessage(R.string.c_binh_luan_bi_an)
                    .setPositiveButton(R.string.c_nut_da_hieu, null)
                    .show();
            return;
        }
        Toast.makeText(this, R.string.c_da_gui_binh_luan, Toast.LENGTH_SHORT).show();
        dsBinhLuan.scrollToPosition(0);
        taiTrang(1);
    }

    // Hiển thị: đã đăng nhập → ô nhập + Gửi + bộ đếm; chưa → nút "Đăng nhập để bình luận"
    private void hienVungGui() {
        boolean daDangNhap = PhienDangNhap.daDangNhap(this);
        khungGui.setVisibility(daDangNhap ? View.VISIBLE : View.GONE);
        txtDemKyTu.setVisibility(daDangNhap ? View.VISIBLE : View.GONE);
        btnDangNhap.setVisibility(daDangNhap ? View.GONE : View.VISIBLE);
    }

    // Hiển thị: bộ đếm "n/500", đỏ khi quá giới hạn
    private void capNhatBoDem() {
        int soKyTu = demKyTu(edtBinhLuan.getText().toString().trim());
        txtDemKyTu.setText(getString(R.string.c_dem_ky_tu, soKyTu));
        int mau = soKyTu > TOI_DA_KY_TU ? R.color.mau_loi : R.color.mau_chu_nhat;
        txtDemKyTu.setTextColor(ContextCompat.getColor(this, mau));
    }

    // Hiển thị: ẩn danh sách, mở vùng trạng thái (mọi view bên trong đang ẩn)
    private void moKhungTrangThai() {
        dsBinhLuan.setVisibility(View.GONE);
        btnTaiThem.setVisibility(View.GONE);
        pbDangTai.setVisibility(View.GONE);
        txtThongBao.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
        khungTrangThai.setVisibility(View.VISIBLE);
    }

    // Hiển thị: đang tải (đã có danh sách thì giữ nguyên cho đỡ nháy)
    private void hienDangTai() {
        if (dsBinhLuan.getVisibility() == View.VISIBLE) return;
        moKhungTrangThai();
        pbDangTai.setVisibility(View.VISIBLE);
    }

    // Hiển thị: danh sách, hoặc "Chưa có bình luận nào" khi trống
    private void hienDanhSach(PhanHoiDanhSach<Comment> ketQua, int trang) {
        if (trang > 1) {
            adapterBinhLuan.themVao(ketQua.data);
        } else {
            adapterBinhLuan.datDanhSach(ketQua.data);
        }
        if (adapterBinhLuan.getItemCount() == 0) {
            moKhungTrangThai();
            hienThongBao(getString(R.string.c_chua_co_binh_luan), R.color.mau_chu_phu);
            return;
        }
        khungTrangThai.setVisibility(View.GONE);
        dsBinhLuan.setVisibility(View.VISIBLE);
        btnTaiThem.setVisibility(ketQua.conTrangSau() ? View.VISIBLE : View.GONE);
    }

    // Hiển thị: lỗi trang đầu → câu đỏ + Thử lại; lỗi khi tải thêm → chỉ báo, giữ danh sách đang có
    private void hienLoi(String cauLoi, int trang) {
        if (trang > 1) {
            Toast.makeText(this, cauLoi, Toast.LENGTH_SHORT).show();
            return;
        }
        moKhungTrangThai();
        hienThongBao(cauLoi, R.color.mau_loi);
        btnThuLai.setVisibility(View.VISIBLE);
    }

    // Đặt chữ và màu cho câu thông báo
    private void hienThongBao(String cau, int mau) {
        txtThongBao.setText(cau);
        txtThongBao.setTextColor(ContextCompat.getColor(this, mau));
        txtThongBao.setVisibility(View.VISIBLE);
    }
}
