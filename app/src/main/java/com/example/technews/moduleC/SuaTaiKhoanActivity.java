package com.example.technews.moduleC;

import android.os.Bundle;
import android.text.InputFilter;
import android.text.InputType;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.EditText;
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

import com.example.technews.R;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.ChuyenMan;
import com.example.technews.chung.KetQuaDangNhap;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.PhienDangNhap;
import com.example.technews.chung.Profile;
import com.example.technews.chung.XuLyLoi;

import java.util.HashMap;
import java.util.Map;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Màn Sửa tài khoản (GD2-SUATK – Khánh): xem và sửa họ tên, số điện thoại, giới tính, địa điểm; đổi mật khẩu.
// Email chỉ hiện, không đổi được. Mỗi hộp thoại chỉ gửi đúng 1 trường qua PATCH /api/me.
public class SuaTaiKhoanActivity extends AppCompatActivity {

    // Khớp kiểm tra của API (database/09_ho_so_mo_rong.sql): số di động Việt Nam 10 số, bắt đầu bằng 0
    private static final String DINH_DANG_SO_DIEN_THOAI = "^0[0-9]{9}$";
    private static final int DO_DAI_SO_DIEN_THOAI = 10;
    private static final int DO_DAI_TOI_DA = 100;
    private static final int MAT_KHAU_TOI_THIEU = 8;
    // Giá trị gender gửi API, cùng thứ tự với các lựa chọn Nam / Nữ / Khác trong hộp thoại
    private static final String[] CAC_GIOI_TINH = {"male", "female", "other"};

    // (1) Khai báo view
    private View cuonSuaTaiKhoan;
    private View khungTrangThai;
    private ProgressBar pbDangTai;
    private TextView txtThongBao;
    private Button btnThuLai;
    private Button btnDangNhap;
    private TextView txtChuCaiTen;
    private TextView txtEmail;
    private TextView txtSoDienThoai;
    private TextView txtHoTen;
    private TextView txtGioiTinh;
    private TextView txtDiaDiem;
    private View dongMatKhau;
    private View dongSoDienThoai;
    private View dongHoTen;
    private View dongGioiTinh;
    private View dongDiaDiem;

    private ApiModuleC api;
    // Hồ sơ đang hiện (null khi chưa tải xong)
    private Profile hoSo;
    // Lần gọi API đang chạy, giữ lại để hủy khi rời màn
    private Call<?> lanGoiHoSo;
    private Call<?> lanGoiThayDoi;
    // Hộp thoại đang mở, đóng khi rời màn (xoay màn) để không bị rò cửa sổ
    private AlertDialog hopThoaiDangMo;
    // Đang hiện "hết phiên": đăng nhập lại xong quay về thì tải lại
    private boolean dangHetPhien;

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_sua_tai_khoan);
        tranhThanhHeThong();
        api = ApiClient.taoApi(ApiModuleC.class);
        anhXa();
        ganSuKien();
        taiDuLieu();
    }

    // Vừa đăng nhập lại từ trạng thái hết phiên → tải lại hồ sơ
    @Override
    protected void onResume() {
        super.onResume();
        if (dangHetPhien && PhienDangNhap.daDangNhap(this)) taiDuLieu();
    }

    // Rời màn: hủy lần gọi còn dở, đóng hộp thoại đang mở
    @Override
    protected void onDestroy() {
        if (lanGoiHoSo != null) lanGoiHoSo.cancel();
        if (lanGoiThayDoi != null) lanGoiThayDoi.cancel();
        dongHopThoai();
        super.onDestroy();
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
        TextView txtTieuDeMan = findViewById(R.id.txtTieuDeMan);
        txtTieuDeMan.setText(R.string.c_tieu_de_sua_tai_khoan);
        cuonSuaTaiKhoan = findViewById(R.id.cuonSuaTaiKhoan);
        khungTrangThai = findViewById(R.id.khungTrangThai);
        pbDangTai = findViewById(R.id.pbDangTai);
        txtThongBao = findViewById(R.id.txtThongBao);
        btnThuLai = findViewById(R.id.btnThuLai);
        btnDangNhap = findViewById(R.id.btnDangNhap);
        txtChuCaiTen = findViewById(R.id.txtChuCaiTen);
        txtEmail = findViewById(R.id.txtEmail);
        txtSoDienThoai = findViewById(R.id.txtSoDienThoai);
        txtHoTen = findViewById(R.id.txtHoTen);
        txtGioiTinh = findViewById(R.id.txtGioiTinh);
        txtDiaDiem = findViewById(R.id.txtDiaDiem);
        dongMatKhau = findViewById(R.id.dongMatKhau);
        dongSoDienThoai = findViewById(R.id.dongSoDienThoai);
        dongHoTen = findViewById(R.id.dongHoTen);
        dongGioiTinh = findViewById(R.id.dongGioiTinh);
        dongDiaDiem = findViewById(R.id.dongDiaDiem);
    }

    // Gắn sự kiện: mỗi dòng mở 1 hộp thoại (Email chỉ hiện, không bấm được)
    private void ganSuKien() {
        btnThuLai.setOnClickListener(v -> taiDuLieu());
        btnDangNhap.setOnClickListener(v -> ChuyenMan.moDangNhap(this));
        dongMatKhau.setOnClickListener(v -> moHopThoaiDoiMatKhau());
        dongSoDienThoai.setOnClickListener(v -> moHopThoaiNhap(R.string.c_nhan_so_dien_thoai, "phone",
                hoSo.phone, R.string.c_goi_y_so_dien_thoai, InputType.TYPE_CLASS_PHONE, DO_DAI_SO_DIEN_THOAI));
        dongHoTen.setOnClickListener(v -> moHopThoaiNhap(R.string.c_nhan_ho_va_ten, "full_name",
                hoSo.full_name, R.string.c_goi_y_ho_ten,
                InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PERSON_NAME
                        | InputType.TYPE_TEXT_FLAG_CAP_WORDS, DO_DAI_TOI_DA));
        dongGioiTinh.setOnClickListener(v -> moHopThoaiGioiTinh());
        dongDiaDiem.setOnClickListener(v -> moHopThoaiNhap(R.string.c_nhan_dia_diem, "location",
                hoSo.location, R.string.c_goi_y_dia_diem,
                InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS, DO_DAI_TOI_DA));
    }

    // (3) Tải dữ liệu: GET /api/me
    private void taiDuLieu() {
        if (lanGoiHoSo != null) lanGoiHoSo.cancel();
        if (!PhienDangNhap.daDangNhap(this)) {
            hienHetPhien(getString(R.string.c_het_phien));
            return;
        }
        dangHetPhien = false;
        hienTrangThai(true, null, false);
        Call<PhanHoiDuLieu<Profile>> lanGoi = api.layHoSo(PhienDangNhap.layToken(this));
        lanGoiHoSo = lanGoi;
        lanGoi.enqueue(new Callback<PhanHoiDuLieu<Profile>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<Profile>> call,
                                   @NonNull Response<PhanHoiDuLieu<Profile>> phanHoi) {
                if (call.isCanceled() || isDestroyed()) return;
                if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                    hienHoSo(phanHoi.body().data);
                } else if (XuLyLoi.laHetPhien(phanHoi)) {
                    hetPhien();
                } else {
                    hienTrangThai(false, XuLyLoi.layThongBao(phanHoi), true);
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<Profile>> call, @NonNull Throwable loi) {
                if (call.isCanceled() || isDestroyed()) return;
                hienTrangThai(false, XuLyLoi.thongBaoMatMang(), true);
            }
        });
    }

    // API trả 401: xóa phiên cũ và mời đăng nhập lại (giống màn Tài khoản)
    private void hetPhien() {
        PhienDangNhap.xoa(this);
        hienHetPhien(getString(R.string.c_het_phien));
    }

    // (4) Hộp thoại nhập 1 giá trị: họ tên / số điện thoại / địa điểm. Để trống rồi Lưu = xóa (gửi "")
    private void moHopThoaiNhap(int tieuDe, String truong, String giaTriCu, int goiY, int kieuNhap, int doDaiToiDa) {
        View noiDung = getLayoutInflater().inflate(R.layout.hop_thoai_sua_thong_tin, null);
        EditText edtGiaTri = noiDung.findViewById(R.id.edtGiaTri);
        TextView txtLoiHopThoai = noiDung.findViewById(R.id.txtLoiHopThoai);
        edtGiaTri.setHint(goiY);
        edtGiaTri.setInputType(kieuNhap);
        edtGiaTri.setFilters(new InputFilter[]{new InputFilter.LengthFilter(doDaiToiDa)});
        String cu = giaTriCu == null ? "" : giaTriCu;
        edtGiaTri.setText(cu);
        edtGiaTri.setSelection(edtGiaTri.length());

        AlertDialog hopThoai = taoHopThoai(tieuDe, noiDung);
        if (hopThoai.getWindow() != null) {
            hopThoai.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_VISIBLE);
        }
        edtGiaTri.requestFocus();
        // Gắn sau khi hiện để hộp thoại không tự đóng khi nhập sai
        hopThoai.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            String giaTri = edtGiaTri.getText().toString().trim();
            String cauLoi = kiemTraTruoc(truong, giaTri);
            if (cauLoi != null) {
                hienLoiHopThoai(txtLoiHopThoai, cauLoi);
            } else if (giaTri.equals(cu)) {
                hopThoai.dismiss(); // không đổi gì thì khỏi gọi API
            } else {
                guiThayDoi(truong, giaTri, hopThoai, txtLoiHopThoai);
            }
        });
    }

    // Kiểm tra sơ bộ trước khi gửi, câu lỗi giống API. Hợp lệ → null
    private String kiemTraTruoc(String truong, String giaTri) {
        if (truong.equals("full_name") && giaTri.isEmpty()) return getString(R.string.c_hay_nhap_ho_ten);
        if (truong.equals("phone") && !giaTri.isEmpty() && !giaTri.matches(DINH_DANG_SO_DIEN_THOAI)) {
            return getString(R.string.c_so_dien_thoai_sai);
        }
        return null;
    }

    // Hộp thoại chọn giới tính: chọn 1 rồi Lưu; "Bỏ chọn" = xóa (gửi "")
    private void moHopThoaiGioiTinh() {
        String[] cacLuaChon = {getString(R.string.c_gioi_tinh_nam), getString(R.string.c_gioi_tinh_nu),
                getString(R.string.c_gioi_tinh_khac)};
        int dangLa = viTriGioiTinh(hoSo.gender);
        int[] dangChon = {dangLa};
        AlertDialog hopThoai = new AlertDialog.Builder(this)
                .setTitle(R.string.c_nhan_gioi_tinh)
                .setSingleChoiceItems(cacLuaChon, dangLa, (hop, viTri) -> dangChon[0] = viTri)
                .setPositiveButton(R.string.c_nut_luu, null)
                .setNeutralButton(R.string.c_nut_bo_chon, null)
                .setNegativeButton(R.string.c_nut_huy, null)
                .create();
        hienHopThoai(hopThoai);
        hopThoai.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            if (dangChon[0] < 0 || dangChon[0] == dangLa) {
                hopThoai.dismiss(); // chưa chọn hoặc không đổi
            } else {
                guiThayDoi("gender", CAC_GIOI_TINH[dangChon[0]], hopThoai, null);
            }
        });
        hopThoai.getButton(AlertDialog.BUTTON_NEUTRAL).setOnClickListener(v -> {
            if (dangLa < 0) {
                hopThoai.dismiss(); // đang trống sẵn
            } else {
                guiThayDoi("gender", "", hopThoai, null);
            }
        });
    }

    // Gọi PATCH /api/me với đúng 1 trường. Xong: đóng hộp thoại, cập nhật dòng, Toast "Đã cập nhật".
    // Lỗi 400: hiện câu lỗi của API ngay trong hộp thoại (hộp chọn giới tính không có chỗ → Toast)
    private void guiThayDoi(String truong, String giaTri, AlertDialog hopThoai, TextView txtLoiHopThoai) {
        khoaNut(hopThoai, true);
        if (txtLoiHopThoai != null) txtLoiHopThoai.setVisibility(View.GONE);
        Map<String, Object> thayDoi = new HashMap<>();
        thayDoi.put(truong, giaTri);
        Call<PhanHoiDuLieu<Profile>> lanGoi = api.suaHoSo(PhienDangNhap.layToken(this), thayDoi);
        lanGoiThayDoi = lanGoi;
        lanGoi.enqueue(new Callback<PhanHoiDuLieu<Profile>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<Profile>> call,
                                   @NonNull Response<PhanHoiDuLieu<Profile>> phanHoi) {
                if (call.isCanceled() || isDestroyed()) return;
                if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                    hopThoai.dismiss();
                    hienHoSo(phanHoi.body().data);
                    Toast.makeText(SuaTaiKhoanActivity.this, R.string.c_da_cap_nhat, Toast.LENGTH_SHORT).show();
                } else if (XuLyLoi.laHetPhien(phanHoi)) {
                    hopThoai.dismiss();
                    hetPhien();
                } else {
                    khoaNut(hopThoai, false);
                    hienLoiHopThoai(txtLoiHopThoai, XuLyLoi.layThongBao(phanHoi));
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<Profile>> call, @NonNull Throwable loi) {
                if (call.isCanceled() || isDestroyed()) return;
                khoaNut(hopThoai, false);
                hienLoiHopThoai(txtLoiHopThoai, XuLyLoi.thongBaoMatMang());
            }
        });
    }

    // (5) Hộp thoại đổi mật khẩu: 3 ô, nhập lại không khớp thì báo ngay, không gọi API
    private void moHopThoaiDoiMatKhau() {
        View noiDung = getLayoutInflater().inflate(R.layout.hop_thoai_doi_mat_khau, null);
        EditText edtMatKhauHienTai = noiDung.findViewById(R.id.edtMatKhauHienTai);
        EditText edtMatKhauMoi = noiDung.findViewById(R.id.edtMatKhauMoi);
        EditText edtNhapLaiMatKhau = noiDung.findViewById(R.id.edtNhapLaiMatKhau);
        TextView txtLoiHopThoai = noiDung.findViewById(R.id.txtLoiHopThoai);

        AlertDialog hopThoai = taoHopThoai(R.string.c_doi_mat_khau, noiDung);
        hopThoai.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            // Không cắt khoảng trắng: mật khẩu được phép có dấu cách (API cũng không cắt)
            String matKhauCu = edtMatKhauHienTai.getText().toString();
            String matKhauMoi = edtMatKhauMoi.getText().toString();
            String nhapLai = edtNhapLaiMatKhau.getText().toString();
            String cauLoi = null;
            if (matKhauCu.isEmpty()) {
                cauLoi = getString(R.string.c_hay_nhap_mat_khau_hien_tai);
            } else if (matKhauMoi.codePointCount(0, matKhauMoi.length()) < MAT_KHAU_TOI_THIEU) {
                cauLoi = getString(R.string.c_mat_khau_moi_qua_ngan);
            } else if (nhapLai.isEmpty()) {
                cauLoi = getString(R.string.c_hay_nhap_lai_mat_khau);
            } else if (!nhapLai.equals(matKhauMoi)) {
                cauLoi = getString(R.string.c_mat_khau_khong_khop);
            } else if (matKhauMoi.equals(matKhauCu)) {
                cauLoi = getString(R.string.c_mat_khau_moi_trung_cu);
            }
            if (cauLoi != null) {
                hienLoiHopThoai(txtLoiHopThoai, cauLoi);
            } else {
                doiMatKhau(matKhauCu, matKhauMoi, hopThoai, txtLoiHopThoai);
            }
        });
    }

    // Gọi POST /api/me/password. Mật khẩu hiện tại sai → 400, hiện câu lỗi trong hộp thoại
    private void doiMatKhau(String matKhauCu, String matKhauMoi, AlertDialog hopThoai, TextView txtLoiHopThoai) {
        khoaNut(hopThoai, true);
        txtLoiHopThoai.setVisibility(View.GONE);
        Call<PhanHoiDuLieu<ApiModuleC.KetQuaDoiMatKhau>> lanGoi = api.doiMatKhau(PhienDangNhap.layToken(this),
                new ApiModuleC.ThongTinDoiMatKhau(matKhauCu, matKhauMoi));
        lanGoiThayDoi = lanGoi;
        lanGoi.enqueue(new Callback<PhanHoiDuLieu<ApiModuleC.KetQuaDoiMatKhau>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<ApiModuleC.KetQuaDoiMatKhau>> call,
                                   @NonNull Response<PhanHoiDuLieu<ApiModuleC.KetQuaDoiMatKhau>> phanHoi) {
                if (call.isCanceled() || isDestroyed()) return;
                if (phanHoi.isSuccessful()) {
                    dangNhapLai(matKhauMoi, hopThoai);
                } else if (XuLyLoi.laHetPhien(phanHoi)) {
                    hopThoai.dismiss();
                    hetPhien();
                } else {
                    khoaNut(hopThoai, false);
                    hienLoiHopThoai(txtLoiHopThoai, XuLyLoi.layThongBao(phanHoi));
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<ApiModuleC.KetQuaDoiMatKhau>> call,
                                  @NonNull Throwable loi) {
                if (call.isCanceled() || isDestroyed()) return;
                khoaNut(hopThoai, false);
                hienLoiHopThoai(txtLoiHopThoai, XuLyLoi.thongBaoMatMang());
            }
        });
    }

    // Đổi mật khẩu xong, máy chủ hủy mọi phiên của tài khoản → đăng nhập lại ngay bằng mật khẩu mới
    // và lưu token mới, để người dùng vẫn ở trạng thái đăng nhập. Mật khẩu không được lưu vào máy.
    private void dangNhapLai(String matKhauMoi, AlertDialog hopThoai) {
        Call<PhanHoiDuLieu<KetQuaDangNhap>> lanGoi =
                api.dangNhap(new ApiModuleC.ThongTinDangNhap(hoSo.email, matKhauMoi));
        lanGoiThayDoi = lanGoi;
        lanGoi.enqueue(new Callback<PhanHoiDuLieu<KetQuaDangNhap>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<KetQuaDangNhap>> call,
                                   @NonNull Response<PhanHoiDuLieu<KetQuaDangNhap>> phanHoi) {
                if (call.isCanceled() || isDestroyed()) return;
                hopThoai.dismiss();
                if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                    PhienDangNhap.luu(SuaTaiKhoanActivity.this, phanHoi.body().data);
                    Toast.makeText(SuaTaiKhoanActivity.this, R.string.c_da_doi_mat_khau, Toast.LENGTH_SHORT).show();
                } else {
                    daDoiMatKhauNhungMatPhien();
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<KetQuaDangNhap>> call, @NonNull Throwable loi) {
                if (call.isCanceled() || isDestroyed()) return;
                hopThoai.dismiss();
                daDoiMatKhauNhungMatPhien();
            }
        });
    }

    // Mật khẩu đã đổi nhưng không đăng nhập lại được (mất mạng...) → phiên cũ đã bị hủy, mời đăng nhập lại
    private void daDoiMatKhauNhungMatPhien() {
        PhienDangNhap.xoa(this);
        Toast.makeText(this, R.string.c_da_doi_mat_khau_dang_nhap_lai, Toast.LENGTH_LONG).show();
        hienHetPhien(getString(R.string.c_da_doi_mat_khau_dang_nhap_lai));
    }

    // Tạo + hiện hộp thoại có nút Lưu / Hủy (nút Lưu gắn sự kiện sau để không tự đóng khi nhập sai)
    private AlertDialog taoHopThoai(int tieuDe, View noiDung) {
        AlertDialog hopThoai = new AlertDialog.Builder(this)
                .setTitle(tieuDe)
                .setView(noiDung)
                .setPositiveButton(R.string.c_nut_luu, null)
                .setNegativeButton(R.string.c_nut_huy, null)
                .create();
        hienHopThoai(hopThoai);
        return hopThoai;
    }

    // Hiện hộp thoại và nhớ lại để đóng khi rời màn
    private void hienHopThoai(AlertDialog hopThoai) {
        dongHopThoai();
        hopThoaiDangMo = hopThoai;
        hopThoai.show();
    }

    private void dongHopThoai() {
        if (hopThoaiDangMo != null && hopThoaiDangMo.isShowing()) hopThoaiDangMo.dismiss();
        hopThoaiDangMo = null;
    }

    // Đang gửi thì khóa nút Lưu (và Bỏ chọn nếu có) để không bấm 2 lần
    private void khoaNut(AlertDialog hopThoai, boolean khoa) {
        Button btnLuu = hopThoai.getButton(AlertDialog.BUTTON_POSITIVE);
        Button btnBoChon = hopThoai.getButton(AlertDialog.BUTTON_NEUTRAL);
        if (btnLuu != null) btnLuu.setEnabled(!khoa);
        if (btnBoChon != null) btnBoChon.setEnabled(!khoa);
    }

    // Hiện câu lỗi trong hộp thoại; hộp không có chỗ hiện lỗi (giới tính) thì dùng Toast
    private void hienLoiHopThoai(TextView txtLoiHopThoai, String cauLoi) {
        if (txtLoiHopThoai == null) {
            Toast.makeText(this, cauLoi, Toast.LENGTH_LONG).show();
            return;
        }
        txtLoiHopThoai.setText(cauLoi);
        txtLoiHopThoai.setVisibility(View.VISIBLE);
    }

    // (6) Hiển thị
    // Đang tải (dangTai) hoặc báo lỗi (cauLoi) + nút Thử lại
    private void hienTrangThai(boolean dangTai, String cauLoi, boolean coThuLai) {
        cuonSuaTaiKhoan.setVisibility(View.GONE);
        khungTrangThai.setVisibility(View.VISIBLE);
        pbDangTai.setVisibility(dangTai ? View.VISIBLE : View.GONE);
        txtThongBao.setVisibility(cauLoi == null ? View.GONE : View.VISIBLE);
        txtThongBao.setText(cauLoi);
        txtThongBao.setTextColor(ContextCompat.getColor(this, R.color.mau_loi));
        btnThuLai.setVisibility(coThuLai ? View.VISIBLE : View.GONE);
        btnDangNhap.setVisibility(View.GONE);
    }

    // Hết phiên / chưa đăng nhập: câu nhắc (chữ xám) + nút Đăng nhập
    private void hienHetPhien(String cauNhac) {
        dongHopThoai();
        dangHetPhien = true;
        hoSo = null;
        cuonSuaTaiKhoan.setVisibility(View.GONE);
        khungTrangThai.setVisibility(View.VISIBLE);
        pbDangTai.setVisibility(View.GONE);
        txtThongBao.setText(cauNhac);
        txtThongBao.setTextColor(ContextCompat.getColor(this, R.color.mau_chu_phu));
        txtThongBao.setVisibility(View.VISIBLE);
        btnThuLai.setVisibility(View.GONE);
        btnDangNhap.setVisibility(View.VISIBLE);
    }

    // Hồ sơ lấy từ API: điền vào các dòng
    private void hienHoSo(Profile moi) {
        hoSo = moi;
        khungTrangThai.setVisibility(View.GONE);
        cuonSuaTaiKhoan.setVisibility(View.VISIBLE);
        txtChuCaiTen.setText(layChuCaiTen(moi.full_name));
        txtEmail.setText(moi.email);
        hienGiaTri(txtHoTen, moi.full_name);
        hienGiaTri(txtSoDienThoai, moi.phone);
        hienGiaTri(txtGioiTinh, tenGioiTinh(moi.gender));
        hienGiaTri(txtDiaDiem, moi.location);
    }

    // Có giá trị → chữ thường; chưa có → "Chưa có" màu chính (đỏ)
    private void hienGiaTri(TextView txt, String giaTri) {
        boolean trong = giaTri == null || giaTri.trim().isEmpty();
        txt.setText(trong ? getString(R.string.c_chua_co) : giaTri);
        txt.setTextColor(ContextCompat.getColor(this, trong ? R.color.mau_chinh : R.color.mau_chu));
    }

    // male → Nam, female → Nữ, other → Khác; chưa có → null
    private String tenGioiTinh(String gioiTinh) {
        int viTri = viTriGioiTinh(gioiTinh);
        if (viTri == 0) return getString(R.string.c_gioi_tinh_nam);
        if (viTri == 1) return getString(R.string.c_gioi_tinh_nu);
        if (viTri == 2) return getString(R.string.c_gioi_tinh_khac);
        return null;
    }

    // Vị trí của giới tính trong CAC_GIOI_TINH; chưa có → -1
    private int viTriGioiTinh(String gioiTinh) {
        for (int i = 0; i < CAC_GIOI_TINH.length; i++) {
            if (CAC_GIOI_TINH[i].equals(gioiTinh)) return i;
        }
        return -1;
    }

    // Chữ cái đầu của tên (từ cuối trong họ tên), giống thẻ hồ sơ ở màn Tài khoản
    private String layChuCaiTen(String hoTen) {
        if (hoTen == null || hoTen.trim().isEmpty()) return "?";
        String[] cacTu = hoTen.trim().split("\\s+");
        String ten = cacTu[cacTu.length - 1];
        return ten.substring(0, ten.offsetByCodePoints(0, 1)).toUpperCase();
    }
}
