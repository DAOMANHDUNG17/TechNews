package com.example.technews.moduleA;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.recyclerview.widget.GridLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.example.technews.R;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.XuLyLoi;

import java.util.Calendar;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Màn Lịch Việt (GĐ2 – Dũng): lưới 1 tháng có ngày dương + ngày âm, bấm 1 ngày xem chi tiết bên dưới.
// API: GET /api/utilities/calendar/month (lưới) và GET /api/utilities/calendar?date= (chi tiết 1 ngày)
public class LichActivity extends AppCompatActivity {

    // Tên khóa gửi ngày "YYYY-MM-DD" sang màn này; không gửi thì mở hôm nay
    public static final String NGAY = "ngay";

    // Khoảng năm API hỗ trợ (BR35)
    public static final int NAM_DAU = 1900;
    public static final int NAM_CUOI = 2100;

    // Khóa giữ tháng đang xem khi xoay màn
    private static final String NAM = "nam";
    private static final String THANG = "thang";

    // (1) Khai báo view
    private TextView txtTieuDeMan;
    private TextView btnThangTruoc;
    private TextView txtThangNam;
    private TextView btnThangSau;
    private TextView btnHomNay;
    private ProgressBar pbDangTai;
    private RecyclerView dsNgay;
    private LinearLayout khungChiTiet;
    private TextView txtNgayChon;
    private TextView txtAmLich;
    private TextView txtSuKien;
    private TextView txtThongBao;
    private Button btnThuLai;

    private NgayLichAdapter adapterNgay;
    private String ngayChon;   // ngày đang chọn; null = hôm nay, chờ API cho biết là ngày nào
    private int nam;           // tháng đang xem
    private int thang;         // 1–12
    private Call<PhanHoiDuLieu<LichThang>> lanGoiThang;
    private Call<PhanHoiDuLieu<NgayLich>> lanGoiNgay;

    // Mở màn Lịch ở 1 ngày, vd. LichActivity.mo(this, "2026-12-18")
    public static void mo(Context context, String ngay) {
        Intent yDinh = new Intent(context, LichActivity.class);
        yDinh.putExtra(NGAY, ngay);
        context.startActivity(yDinh);
    }

    // (2) Mở màn: ngày đang chọn lấy từ lần trước (xoay màn) hoặc từ thẻ Lịch gửi sang
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_lich);
        tranhThanhHeThong();
        anhXa();
        ganSuKien();
        if (savedInstanceState == null) {
            datNgayChon(getIntent().getStringExtra(NGAY));
        } else {
            datNgayChon(savedInstanceState.getString(NGAY));
            if (ngayChon != null) {
                nam = savedInstanceState.getInt(NAM);
                thang = savedInstanceState.getInt(THANG);
            }
        }
        taiDuLieu();
    }

    // Xoay màn: giữ ngày đang chọn và tháng đang xem
    @Override
    protected void onSaveInstanceState(@NonNull Bundle trangThai) {
        super.onSaveInstanceState(trangThai);
        trangThai.putString(NGAY, ngayChon);
        trangThai.putInt(NAM, nam);
        trangThai.putInt(THANG, thang);
    }

    // Đóng màn thì bỏ các lần gọi API chưa xong
    @Override
    protected void onDestroy() {
        super.onDestroy();
        if (lanGoiThang != null) lanGoiThang.cancel();
        if (lanGoiNgay != null) lanGoiNgay.cancel();
    }

    // Không để thanh trạng thái / thanh điều hướng che nội dung
    private void tranhThanhHeThong() {
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets thanhHeThong = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(thanhHeThong.left, thanhHeThong.top, thanhHeThong.right, thanhHeThong.bottom);
            return insets;
        });
    }

    // Tìm các view trong XML, gắn lưới 7 cột với adapter
    private void anhXa() {
        txtTieuDeMan = findViewById(R.id.txtTieuDeMan);
        txtTieuDeMan.setText(R.string.a_tieu_de_lich);
        btnThangTruoc = findViewById(R.id.btnThangTruoc);
        txtThangNam = findViewById(R.id.txtThangNam);
        btnThangSau = findViewById(R.id.btnThangSau);
        btnHomNay = findViewById(R.id.btnHomNay);
        pbDangTai = findViewById(R.id.pbDangTai);
        dsNgay = findViewById(R.id.dsNgay);
        khungChiTiet = findViewById(R.id.khungChiTiet);
        txtNgayChon = findViewById(R.id.txtNgayChon);
        txtAmLich = findViewById(R.id.txtAmLich);
        txtSuKien = findViewById(R.id.txtSuKien);
        txtThongBao = findViewById(R.id.txtThongBao);
        btnThuLai = findViewById(R.id.btnThuLai);

        adapterNgay = new NgayLichAdapter(this::bamNgay);
        dsNgay.setLayoutManager(new GridLayoutManager(this, 7));
        dsNgay.setAdapter(adapterNgay);
    }

    // Gắn sự kiện: tháng trước / sau, Hôm nay, Thử lại
    private void ganSuKien() {
        btnThangTruoc.setOnClickListener(v -> doiThang(-1));
        btnThangSau.setOnClickListener(v -> doiThang(1));
        btnHomNay.setOnClickListener(v -> {
            datNgayChon(null);
            taiDuLieu();
        });
        btnThuLai.setOnClickListener(v -> taiDuLieu());
    }

    // Đặt ngày đang chọn và chuyển tháng đang xem theo ngày đó
    private void datNgayChon(String ngay) {
        ngayChon = ngay;
        adapterNgay.datNgayChon(ngay);
        if (ngay == null) return;
        Calendar lich = NgayLich.docNgay(ngay);
        nam = lich.get(Calendar.YEAR);
        thang = lich.get(Calendar.MONTH) + 1;
    }

    // Bấm ‹ (-1) hoặc › (+1): sang tháng khác, ngày đang chọn giữ nguyên
    private void doiThang(int buoc) {
        thang += buoc;
        if (thang == 0) {
            thang = 12;
            nam--;
        } else if (thang == 13) {
            thang = 1;
            nam++;
        }
        taiThang();
    }

    // Bấm 1 ô trong lưới: tô viền ô đó và tải chi tiết
    private void bamNgay(String ngay) {
        datNgayChon(ngay);
        anLoi();
        taiNgay();
    }

    // (3) Tải dữ liệu. Chưa biết hôm nay là ngày nào thì hỏi API trước, có ngày rồi mới tải tháng
    private void taiDuLieu() {
        if (ngayChon != null) {
            taiThang();
        } else {
            if (lanGoiThang != null) lanGoiThang.cancel();
            hienDangTaiThang();
            datNutDieuHuong(btnThangTruoc, false);
            datNutDieuHuong(btnThangSau, false);
        }
        taiNgay();
    }

    // Gọi API lưới của tháng đang xem
    private void taiThang() {
        hienDangTaiThang();
        txtThangNam.setText(getString(R.string.a_thang_dang_xem, thang, nam));
        datNutDieuHuong(btnThangTruoc, nam > NAM_DAU || thang > 1);
        datNutDieuHuong(btnThangSau, nam < NAM_CUOI || thang < 12);

        if (lanGoiThang != null) lanGoiThang.cancel(); // bấm nhanh: chỉ nhận tháng sau cùng
        lanGoiThang = ApiClient.taoApi(ApiModuleA.class).layLichThang(nam, thang);
        lanGoiThang.enqueue(new Callback<PhanHoiDuLieu<LichThang>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<LichThang>> call,
                                   @NonNull Response<PhanHoiDuLieu<LichThang>> phanHoi) {
                if (call.isCanceled()) return;
                if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                    hienThang(phanHoi.body().data);
                } else {
                    hienLoi(XuLyLoi.layThongBao(phanHoi));
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<LichThang>> call, @NonNull Throwable loi) {
                if (!call.isCanceled()) hienLoi(XuLyLoi.thongBaoMatMang());
            }
        });
    }

    // Gọi API chi tiết của ngày đang chọn (null = hôm nay)
    private void taiNgay() {
        if (lanGoiNgay != null) lanGoiNgay.cancel();
        lanGoiNgay = ApiClient.taoApi(ApiModuleA.class).layLichNgay(ngayChon);
        lanGoiNgay.enqueue(new Callback<PhanHoiDuLieu<NgayLich>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<NgayLich>> call,
                                   @NonNull Response<PhanHoiDuLieu<NgayLich>> phanHoi) {
                if (call.isCanceled()) return;
                if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                    NgayLich lich = phanHoi.body().data;
                    hienChiTiet(lich);
                    if (ngayChon == null) { // vừa biết hôm nay là ngày nào
                        datNgayChon(lich.date);
                        taiThang();
                    }
                } else {
                    hienLoiChiTiet(XuLyLoi.layThongBao(phanHoi));
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<NgayLich>> call, @NonNull Throwable loi) {
                if (!call.isCanceled()) hienLoiChiTiet(XuLyLoi.thongBaoMatMang());
            }
        });
    }

    // (4) Hiển thị: đang tải lưới
    private void hienDangTaiThang() {
        anLoi();
        dsNgay.setVisibility(View.GONE);
        pbDangTai.setVisibility(View.VISIBLE);
    }

    // Hiển thị lưới của tháng
    private void hienThang(LichThang lichThang) {
        pbDangTai.setVisibility(View.GONE);
        adapterNgay.datThang(lichThang.days);
        dsNgay.setVisibility(View.VISIBLE);
    }

    // Hiển thị khối chi tiết: "Thứ Sáu, 18/12/2026", âm lịch, sự kiện
    private void hienChiTiet(NgayLich lich) {
        Calendar ngay = NgayLich.docNgay(lich.date);
        txtNgayChon.setText(getString(R.string.a_ngay_chon, lich.weekday,
                ngay.get(Calendar.DAY_OF_MONTH), ngay.get(Calendar.MONTH) + 1, ngay.get(Calendar.YEAR)));
        txtAmLich.setText(getString(R.string.a_am_lich_day_du, lich.chuNgayAm(this), lich.lunar.year_name));
        txtSuKien.setText(lich.chuSuKien(this));
        khungChiTiet.setVisibility(View.VISIBLE);
    }

    // Không tải được chi tiết ngày: ẩn khối chi tiết cũ (của ngày khác) rồi báo lỗi
    private void hienLoiChiTiet(String cauLoi) {
        khungChiTiet.setVisibility(View.GONE);
        hienLoi(cauLoi);
    }

    // Hiển thị câu lỗi màu đỏ kèm nút Thử lại (lưới đã tải được thì vẫn giữ)
    private void hienLoi(String cauLoi) {
        pbDangTai.setVisibility(View.GONE);
        txtThongBao.setText(cauLoi);
        txtThongBao.setVisibility(View.VISIBLE);
        btnThuLai.setVisibility(View.VISIBLE);
    }

    // Ẩn câu lỗi và nút Thử lại
    private void anLoi() {
        txtThongBao.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
    }

    // Nút ‹ › : hết khoảng 1900–2100 thì mờ đi và không bấm được
    private void datNutDieuHuong(TextView nut, boolean duocBam) {
        nut.setEnabled(duocBam);
        nut.setAlpha(duocBam ? 1f : 0.3f);
    }
}
