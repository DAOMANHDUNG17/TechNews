package com.example.technews.chung;

import android.os.Bundle;
import android.widget.RadioGroup;
import android.widget.TextView;

import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.example.technews.R;

// Màn Cài đặt hiển thị (chung): chọn Sáng / Tối / Theo hệ thống và cỡ chữ Nhỏ → Rất lớn.
// Mở từ màn Tài khoản, khách chưa đăng nhập cũng dùng được. Lưu và áp ngay (CaiDatHienThi + TechNewsApp).
public class CaiDatHienThiActivity extends AppCompatActivity {

    // (1) Khai báo view
    private RadioGroup nhomGiaoDien;
    private RadioGroup nhomCoChu;

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_cai_dat_hien_thi);
        tranhThanhHeThong();
        anhXa();
        hienCaiDatDangDung();
        ganSuKien();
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
        txtTieuDeMan.setText(R.string.hien_thi_tieu_de);
        nhomGiaoDien = findViewById(R.id.nhomGiaoDien);
        nhomCoChu = findViewById(R.id.nhomCoChu);
    }

    // Đánh dấu lựa chọn đang lưu. Gọi trước ganSuKien để việc đánh dấu không bị coi là người dùng vừa chọn.
    private void hienCaiDatDangDung() {
        String giaoDien = CaiDatHienThi.layGiaoDien(this);
        nhomGiaoDien.check(CaiDatHienThi.GIAO_DIEN_TOI.equals(giaoDien) ? R.id.rdoToi
                : CaiDatHienThi.GIAO_DIEN_HE_THONG.equals(giaoDien) ? R.id.rdoTheoHeThong
                : R.id.rdoSang);

        float coChu = CaiDatHienThi.layCoChu(this);
        nhomCoChu.check(coChu == CaiDatHienThi.CO_CHU_NHO ? R.id.rdoNho
                : coChu == CaiDatHienThi.CO_CHU_LON ? R.id.rdoLon
                : coChu == CaiDatHienThi.CO_CHU_RAT_LON ? R.id.rdoRatLon
                : R.id.rdoVua);
    }

    // Chọn xong là lưu + áp ngay. Hệ thống khôi phục nút đã chọn sau khi xoay màn cũng gọi lại đây,
    // nên chỉ làm khi lựa chọn khác cài đặt đang lưu.
    private void ganSuKien() {
        nhomGiaoDien.setOnCheckedChangeListener((nhom, idChon) -> {
            String giaoDien = idChon == R.id.rdoToi ? CaiDatHienThi.GIAO_DIEN_TOI
                    : idChon == R.id.rdoTheoHeThong ? CaiDatHienThi.GIAO_DIEN_HE_THONG
                    : CaiDatHienThi.GIAO_DIEN_SANG;
            if (giaoDien.equals(CaiDatHienThi.layGiaoDien(this))) return;
            // AppCompat tự tạo lại màn này (và các màn đang mở) nếu chế độ sáng/tối thực sự đổi
            CaiDatHienThi.luuGiaoDien(this, giaoDien);
        });
        nhomCoChu.setOnCheckedChangeListener((nhom, idChon) -> {
            float coChu = idChon == R.id.rdoNho ? CaiDatHienThi.CO_CHU_NHO
                    : idChon == R.id.rdoLon ? CaiDatHienThi.CO_CHU_LON
                    : idChon == R.id.rdoRatLon ? CaiDatHienThi.CO_CHU_RAT_LON
                    : CaiDatHienThi.CO_CHU_VUA;
            if (coChu == CaiDatHienThi.layCoChu(this)) return;
            CaiDatHienThi.luuCoChu(this, coChu);
            recreate(); // tạo lại màn này ngay để thấy cỡ chữ mới; màn khác tạo lại khi hiện lại
        });
    }
}
