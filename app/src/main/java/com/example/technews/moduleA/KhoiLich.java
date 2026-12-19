package com.example.technews.moduleA;

import android.app.Activity;
import android.app.DatePickerDialog;
import android.view.LayoutInflater;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.annotation.NonNull;

import com.example.technews.R;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.PhanHoiDuLieu;

import java.util.Calendar;
import java.util.GregorianCalendar;
import java.util.Locale;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Móc nối thẻ Lịch Việt ở tab Tiện ích (layout/khoi_lich.xml), gọi từ TienIchActivity.onResume().
// Ngày, âm lịch, sự kiện lấy từ GET /api/utilities/calendar (không gửi ngày = hôm nay giờ Việt Nam).
// Mỗi lần quay lại tab là 1 thẻ mới nên thẻ luôn về hôm nay.
public class KhoiLich {

    private final Activity manHinh;
    private final View the;

    // (1) Khai báo view
    private TextView txtThu;
    private TextView txtNgayDuong;
    private TextView txtThangNam;
    private TextView txtNgayAm;
    private TextView txtNamAm;
    private TextView txtSuKien;

    private Calendar ngayDangHien = Calendar.getInstance(); // ngày của máy cho tới khi API trả lời
    private Call<PhanHoiDuLieu<NgayLich>> lanGoi;           // lần gọi API đang chờ

    // (2) Xóa thẻ cũ (tránh nhân đôi khi quay lại tab), thêm thẻ mới vào khung rồi tải hôm nay
    public static void hien(Activity manHinh, LinearLayout khung) {
        khung.removeAllViews();
        KhoiLich khoi = new KhoiLich(manHinh, khung);
        khung.addView(khoi.the);
        khoi.anhXa();
        khoi.ganSuKien();
        khoi.taiDuLieu(null);
    }

    private KhoiLich(Activity manHinh, LinearLayout khung) {
        this.manHinh = manHinh;
        this.the = LayoutInflater.from(manHinh).inflate(R.layout.khoi_lich, khung, false);
    }

    // Tìm các view trong thẻ
    private void anhXa() {
        txtThu = the.findViewById(R.id.txtThu);
        txtNgayDuong = the.findViewById(R.id.txtNgayDuong);
        txtThangNam = the.findViewById(R.id.txtThangNam);
        txtNgayAm = the.findViewById(R.id.txtNgayAm);
        txtNamAm = the.findViewById(R.id.txtNamAm);
        txtSuKien = the.findViewById(R.id.txtSuKien);
    }

    // Gắn sự kiện: Đổi ngày; bấm thẻ hoặc Xem lịch tháng thì mở màn Lịch ở ngày đang hiện
    private void ganSuKien() {
        the.findViewById(R.id.btnDoiNgay).setOnClickListener(v -> chonNgay());
        the.findViewById(R.id.btnXemLichThang).setOnClickListener(v -> moLich());
        the.setOnClickListener(v -> moLich());
    }

    // (3) Gọi API lịch của 1 ngày ("YYYY-MM-DD"), null = hôm nay
    private void taiDuLieu(String ngay) {
        if (lanGoi != null) lanGoi.cancel(); // đổi ngày liên tiếp: chỉ nhận ngày chọn sau cùng
        hienNgayDuong();
        hienAmLichTrong(R.string.dang_tai);
        lanGoi = ApiClient.taoApi(ApiModuleA.class).layLichNgay(ngay);
        lanGoi.enqueue(new Callback<PhanHoiDuLieu<NgayLich>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<NgayLich>> call,
                                   @NonNull Response<PhanHoiDuLieu<NgayLich>> phanHoi) {
                if (call.isCanceled()) return;
                if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                    hienLich(phanHoi.body().data);
                } else {
                    hienAmLichTrong(R.string.a_loi_am_lich);
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<NgayLich>> call, @NonNull Throwable loi) {
                if (!call.isCanceled()) hienAmLichTrong(R.string.a_loi_am_lich);
            }
        });
    }

    // (4) Điền cả thẻ theo ngày API trả
    private void hienLich(NgayLich lich) {
        ngayDangHien = NgayLich.docNgay(lich.date);
        hienNgayDuong();
        txtThu.setText(lich.weekday.toUpperCase(new Locale("vi")));
        txtNgayAm.setText(manHinh.getString(R.string.a_am_lich, lich.chuNgayAm(manHinh)));
        txtNamAm.setText(manHinh.getString(R.string.a_nam_am, lich.lunar.year_name));
        txtSuKien.setText(lich.chuSuKien(manHinh));
    }

    // Điền ô ngày dương từ ngayDangHien: thứ, ngày, "TH.12 - 2026"
    private void hienNgayDuong() {
        String[] cacThu = manHinh.getResources().getStringArray(R.array.a_cac_thu); // [0] = Chủ nhật
        txtThu.setText(cacThu[ngayDangHien.get(Calendar.DAY_OF_WEEK) - Calendar.SUNDAY]);
        txtNgayDuong.setText(String.valueOf(ngayDangHien.get(Calendar.DAY_OF_MONTH)));
        txtThangNam.setText(manHinh.getString(R.string.a_thang_nam,
                ngayDangHien.get(Calendar.MONTH) + 1, ngayDangHien.get(Calendar.YEAR)));
    }

    // Chưa có âm lịch: để "—" và ghi 1 câu ở dòng sự kiện (đang tải / không tải được)
    private void hienAmLichTrong(int cau) {
        txtNgayAm.setText(R.string.a_ngay_am_chua_co);
        txtNamAm.setText(R.string.a_nam_am_chua_co);
        txtSuKien.setText(cau);
    }

    // Đổi ngày: chọn trong hộp lịch của Android (giới hạn 1900–2100 như API) rồi tải lại thẻ
    private void chonNgay() {
        DatePickerDialog hopThoai = new DatePickerDialog(manHinh, (v, nam, thang, ngay) -> {
            ngayDangHien = new GregorianCalendar(nam, thang, ngay);
            taiDuLieu(chuNgayDangHien());
        }, ngayDangHien.get(Calendar.YEAR), ngayDangHien.get(Calendar.MONTH), ngayDangHien.get(Calendar.DAY_OF_MONTH));
        hopThoai.getDatePicker().setMinDate(
                new GregorianCalendar(LichActivity.NAM_DAU, Calendar.JANUARY, 1).getTimeInMillis());
        hopThoai.getDatePicker().setMaxDate(
                new GregorianCalendar(LichActivity.NAM_CUOI, Calendar.DECEMBER, 31).getTimeInMillis());
        hopThoai.show();
    }

    // Mở màn Lịch tháng ở ngày đang hiện
    private void moLich() {
        LichActivity.mo(manHinh, chuNgayDangHien());
    }

    // Ngày đang hiện dạng "YYYY-MM-DD"
    private String chuNgayDangHien() {
        return NgayLich.ghiNgay(ngayDangHien.get(Calendar.YEAR),
                ngayDangHien.get(Calendar.MONTH) + 1, ngayDangHien.get(Calendar.DAY_OF_MONTH));
    }
}
