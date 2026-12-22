package com.example.technews.moduleB;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.widget.AdapterView;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.Spinner;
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
import com.example.technews.chung.NgayGio;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.XuLyLoi;

import java.util.ArrayList;
import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Màn Tỷ giá ngoại tệ và Đổi tiền (B11 – Thịnh). Gọi GET /api/utilities/exchange-rates; đổi tiền tính ngay trên App.
public class TyGiaActivity extends AppCompatActivity {

    private static final double SO_TIEN_TOI_DA = 1_000_000_000d;
    private static final String KHOA_CHIEU = "chieu_ngoai_te_sang_vnd";
    private static final String KHOA_VI_TRI = "vi_tri_ngoai_te";
    private static final String KHOA_KET_QUA = "ket_qua_doi";

    // (1) Khai báo view và dữ liệu
    private TextView txtTieuDeMan;
    private LinearLayout khungTrangThai;
    private ProgressBar pbDangTai;
    private TextView txtThongBao;
    private Button btnThuLai;

    private ScrollView khungNoiDung;
    private Spinner spNgoaiTe;
    private EditText edtSoTien;
    private Button btnDoiChieu;
    private Button btnDoiTien;
    private TextView txtKetQuaDoi;
    private LinearLayout khungDanhSachTyGia;
    private TextView txtNguonCapNhat;

    private List<TyGia.NgoaiTe> danhSachNgoaiTe = new ArrayList<>();
    private boolean chieuNgoaiTeSangVnd = true;
    private int viTriDangChon = 0;
    private String ketQuaLuu = "";
    private boolean dangTai = false;

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (savedInstanceState != null) {
            chieuNgoaiTeSangVnd = savedInstanceState.getBoolean(KHOA_CHIEU, true);
            viTriDangChon = savedInstanceState.getInt(KHOA_VI_TRI, 0);
            ketQuaLuu = savedInstanceState.getString(KHOA_KET_QUA, "");
        }
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_ty_gia);
        tranhThanhHeThong();
        anhXa();
        ganSuKien();
        taiDuLieu();
    }

    // Lưu trạng thái đổi chiều và ngoại tệ đang chọn khi xoay màn hình
    @Override
    protected void onSaveInstanceState(@NonNull Bundle outState) {
        super.onSaveInstanceState(outState);
        outState.putBoolean(KHOA_CHIEU, chieuNgoaiTeSangVnd);
        outState.putInt(KHOA_VI_TRI, viTriDangChon);
        outState.putString(KHOA_KET_QUA, ketQuaLuu);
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
        txtTieuDeMan.setText(R.string.b_tieu_de_ty_gia);

        khungTrangThai = findViewById(R.id.khungTrangThai);
        pbDangTai = findViewById(R.id.pbDangTai);
        txtThongBao = findViewById(R.id.txtThongBao);
        btnThuLai = findViewById(R.id.btnThuLai);

        khungNoiDung = findViewById(R.id.khungNoiDung);
        spNgoaiTe = findViewById(R.id.spNgoaiTe);
        edtSoTien = findViewById(R.id.edtSoTien);
        btnDoiChieu = findViewById(R.id.btnDoiChieu);
        btnDoiTien = findViewById(R.id.btnDoiTien);
        txtKetQuaDoi = findViewById(R.id.txtKetQuaDoi);
        khungDanhSachTyGia = findViewById(R.id.khungDanhSachTyGia);
        txtNguonCapNhat = findViewById(R.id.txtNguonCapNhat);

        capNhatNutChieu();
    }

    // Gắn sự kiện cho các nút và Spinner
    private void ganSuKien() {
        btnThuLai.setOnClickListener(v -> taiDuLieu());
        btnDoiTien.setOnClickListener(v -> tinhDoiTien(true));
        btnDoiChieu.setOnClickListener(v -> {
            chieuNgoaiTeSangVnd = !chieuNgoaiTeSangVnd;
            capNhatNutChieu();
            if (!edtSoTien.getText().toString().trim().isEmpty()) {
                tinhDoiTien(false);
            }
        });
        edtSoTien.setOnEditorActionListener((v, hanhDong, suKien) -> {
            if (hanhDong == EditorInfo.IME_ACTION_DONE) {
                tinhDoiTien(true);
                return true;
            }
            return false;
        });
        spNgoaiTe.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {
            @Override
            public void onItemSelected(AdapterView<?> parent, View view, int position, long id) {
                viTriDangChon = position;
                if (!edtSoTien.getText().toString().trim().isEmpty()) {
                    tinhDoiTien(false);
                }
            }

            @Override
            public void onNothingSelected(AdapterView<?> parent) {
            }
        });
    }

    // (3) Gọi API GET /api/utilities/exchange-rates lấy bảng tỷ giá
    private void taiDuLieu() {
        if (dangTai) return;
        dangTai = true;
        hienDangTai();
        ApiClient.taoApi(ApiModuleB.class)
                .layTyGia()
                .enqueue(new Callback<PhanHoiDuLieu<TyGia>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDuLieu<TyGia>> call,
                                           @NonNull Response<PhanHoiDuLieu<TyGia>> phanHoi) {
                        dangTai = false;
                        if (isFinishing() || isDestroyed()) return;
                        if (!phanHoi.isSuccessful() || phanHoi.body() == null) {
                            hienLoi(XuLyLoi.layThongBao(phanHoi));
                        } else if (phanHoi.body().data == null
                                || phanHoi.body().data.rates == null
                                || phanHoi.body().data.rates.isEmpty()) {
                            hienTrong(getString(R.string.b_khong_co_du_lieu_ty_gia));
                        } else {
                            hienTyGia(phanHoi.body().data);
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDuLieu<TyGia>> call, @NonNull Throwable loi) {
                        dangTai = false;
                        if (isFinishing() || isDestroyed()) return;
                        hienLoi(XuLyLoi.thongBaoMatMang());
                    }
                });
    }

    // (4) Đổ dữ liệu 8 ngoại tệ lên Spinner, danh sách và dòng nguồn/giờ cập nhật
    private void hienTyGia(TyGia tyGia) {
        danhSachNgoaiTe = tyGia.rates;

        // Nạp Spinner chọn ngoại tệ
        List<String> mucSpinner = new ArrayList<>();
        for (TyGia.NgoaiTe muc : danhSachNgoaiTe) {
            String co = muc.flag != null ? muc.flag : "";
            String ma = muc.code != null ? muc.code : "";
            String ten = muc.name != null ? muc.name : "";
            mucSpinner.add(getString(R.string.b_muc_spinner_ngoai_te, co, ma, ten).trim());
        }
        ArrayAdapter<String> adapterSpinner = new ArrayAdapter<>(
                this, android.R.layout.simple_spinner_item, mucSpinner);
        adapterSpinner.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        spNgoaiTe.setAdapter(adapterSpinner);
        if (viTriDangChon >= 0 && viTriDangChon < danhSachNgoaiTe.size()) {
            spNgoaiTe.setSelection(viTriDangChon);
        }

        // Đổ 8 dòng tỷ giá vào khungDanhSachTyGia
        khungDanhSachTyGia.removeAllViews();
        LayoutInflater boTaoView = LayoutInflater.from(this);
        for (int i = 0; i < danhSachNgoaiTe.size(); i++) {
            TyGia.NgoaiTe muc = danhSachNgoaiTe.get(i);
            View dong = boTaoView.inflate(R.layout.item_dong_ty_gia, khungDanhSachTyGia, false);
            TextView txtCoMa = dong.findViewById(R.id.txtCoMa);
            TextView txtTenNgoaiTe = dong.findViewById(R.id.txtTenNgoaiTe);
            TextView txtGiaVnd = dong.findViewById(R.id.txtGiaVnd);
            TextView txtPhanTram = dong.findViewById(R.id.txtPhanTram);

            String co = muc.flag != null ? muc.flag : "";
            String ma = muc.code != null ? muc.code : "";
            txtCoMa.setText(getString(R.string.b_co_va_ma, co, ma).trim());
            txtTenNgoaiTe.setText(muc.name != null ? muc.name : "");
            txtGiaVnd.setText(getString(R.string.b_gia_vnd, TyGia.dinhDangVnd(muc.vnd)));

            if (muc.change_percent != null && muc.change_percent > 0) {
                txtPhanTram.setText(getString(R.string.b_ty_gia_tang,
                        TyGia.dinhDangPhanTram(muc.change_percent)));
                txtPhanTram.setTextColor(ContextCompat.getColor(this, R.color.mau_tang));
                txtPhanTram.setVisibility(View.VISIBLE);
            } else if (muc.change_percent != null && muc.change_percent < 0) {
                txtPhanTram.setText(getString(R.string.b_ty_gia_giam,
                        TyGia.dinhDangPhanTram(muc.change_percent)));
                txtPhanTram.setTextColor(ContextCompat.getColor(this, R.color.mau_giam));
                txtPhanTram.setVisibility(View.VISIBLE);
            } else {
                txtPhanTram.setVisibility(View.GONE);
            }

            if (i == danhSachNgoaiTe.size() - 1) {
                dong.findViewById(R.id.vachNganDong).setVisibility(View.GONE);
            }
            khungDanhSachTyGia.addView(dong);
        }

        // Ghi rõ nguồn và giờ cập nhật (BR20 bắt buộc)
        String nguon = tyGia.source_name != null ? tyGia.source_name.trim() : "";
        String capNhat = NgayGio.hienThi(tyGia.updated_at);
        txtNguonCapNhat.setText(getString(R.string.b_nguon_va_cap_nhat, nguon, capNhat));

        if (!ketQuaLuu.isEmpty()) {
            txtKetQuaDoi.setText(ketQuaLuu);
            txtKetQuaDoi.setVisibility(View.VISIBLE);
        }
        hienNoiDung();
    }

    // Kiểm tra số tiền nhập và tính kết quả quy đổi trực tiếp trên App (không gọi API – BR21)
    private void tinhDoiTien(boolean hienLoiTrong) {
        if (danhSachNgoaiTe.isEmpty()) return;
        String chuoiNhap = edtSoTien.getText().toString().trim();
        if (chuoiNhap.isEmpty()) {
            if (hienLoiTrong) {
                edtSoTien.setError(getString(R.string.b_loi_so_tien_trong));
            }
            anKetQua();
            return;
        }

        // Chấp nhận dấu chấm hoặc dấu phẩy làm dấu thập phân (vd. 1,234 hoặc 1.234)
        String chuanHoa = chuoiNhap.replace(',', '.');
        if (!chuanHoa.matches("^-?\\d+(\\.\\d+)?$")) {
            edtSoTien.setError(getString(R.string.b_loi_so_tien_khong_hop_le));
            anKetQua();
            return;
        }

        double soTien;
        try {
            soTien = Double.parseDouble(chuanHoa);
        } catch (NumberFormatException loi) {
            edtSoTien.setError(getString(R.string.b_loi_so_tien_khong_hop_le));
            anKetQua();
            return;
        }

        if (soTien <= 0) {
            edtSoTien.setError(getString(R.string.b_loi_so_tien_nho_hon_0));
            anKetQua();
            return;
        }
        if (soTien > SO_TIEN_TOI_DA) {
            edtSoTien.setError(getString(R.string.b_loi_so_tien_qua_lon));
            anKetQua();
            return;
        }

        int viTriDauCham = chuanHoa.indexOf('.');
        if (viTriDauCham >= 0 && chuanHoa.length() - viTriDauCham - 1 > 2) {
            edtSoTien.setError(getString(R.string.b_loi_thap_phan));
            anKetQua();
            return;
        }

        edtSoTien.setError(null);
        int viTri = spNgoaiTe.getSelectedItemPosition();
        if (viTri < 0 || viTri >= danhSachNgoaiTe.size()) return;
        TyGia.NgoaiTe ngoaiTe = danhSachNgoaiTe.get(viTri);
        if (ngoaiTe.vnd <= 0) return;

        String ma = ngoaiTe.code != null ? ngoaiTe.code : "";
        String donViVnd = getString(R.string.b_don_vi_vnd);
        if (chieuNgoaiTeSangVnd) {
            double ketQuaVnd = soTien * ngoaiTe.vnd;
            String soGoc = (viTriDauCham >= 0) ? TyGia.dinhDangNgoaiTe(soTien) : TyGia.dinhDangVnd(soTien);
            ketQuaLuu = getString(R.string.b_ket_qua_doi_tien, soGoc, ma, TyGia.dinhDangVnd(ketQuaVnd), donViVnd);
        } else {
            double ketQuaNgoaiTe = soTien / ngoaiTe.vnd;
            String soGoc = (viTriDauCham >= 0) ? TyGia.dinhDangNgoaiTe(soTien) : TyGia.dinhDangVnd(soTien);
            ketQuaLuu = getString(R.string.b_ket_qua_doi_tien, soGoc, donViVnd, TyGia.dinhDangNgoaiTe(ketQuaNgoaiTe), ma);
        }

        txtKetQuaDoi.setText(ketQuaLuu);
        txtKetQuaDoi.setVisibility(View.VISIBLE);
    }

    // Ẩn dòng kết quả khi nhập lỗi
    private void anKetQua() {
        ketQuaLuu = "";
        txtKetQuaDoi.setVisibility(View.GONE);
    }

    // Cập nhật nhãn nút đổi chiều quy đổi
    private void capNhatNutChieu() {
        btnDoiChieu.setText(chieuNgoaiTeSangVnd
                ? R.string.b_chieu_ngoai_te_sang_vnd
                : R.string.b_chieu_vnd_sang_ngoai_te);
    }

    // Hiện trạng thái đang tải
    private void hienDangTai() {
        khungNoiDung.setVisibility(View.GONE);
        khungTrangThai.setVisibility(View.VISIBLE);
        pbDangTai.setVisibility(View.VISIBLE);
        txtThongBao.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
    }

    // Hiện trạng thái trống (chữ xám)
    private void hienTrong(String thongBao) {
        khungNoiDung.setVisibility(View.GONE);
        khungTrangThai.setVisibility(View.VISIBLE);
        pbDangTai.setVisibility(View.GONE);
        txtThongBao.setVisibility(View.VISIBLE);
        txtThongBao.setTextColor(ContextCompat.getColor(this, R.color.mau_chu_phu));
        txtThongBao.setText(thongBao);
        btnThuLai.setVisibility(View.GONE);
    }

    // Hiện trạng thái lỗi (chữ đỏ kèm nút Thử lại)
    private void hienLoi(String thongBao) {
        khungNoiDung.setVisibility(View.GONE);
        khungTrangThai.setVisibility(View.VISIBLE);
        pbDangTai.setVisibility(View.GONE);
        txtThongBao.setVisibility(View.VISIBLE);
        txtThongBao.setTextColor(ContextCompat.getColor(this, R.color.mau_loi));
        txtThongBao.setText(thongBao);
        btnThuLai.setVisibility(View.VISIBLE);
    }

    // Hiện nội dung chính màn Tỷ giá
    private void hienNoiDung() {
        khungTrangThai.setVisibility(View.GONE);
        khungNoiDung.setVisibility(View.VISIBLE);
    }
}
