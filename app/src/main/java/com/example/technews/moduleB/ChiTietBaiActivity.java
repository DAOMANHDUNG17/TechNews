package com.example.technews.moduleB;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.net.Uri;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.text.TextUtils;
import android.view.View;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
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

import com.bumptech.glide.Glide;
import com.example.technews.R;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.Category;
import com.example.technews.chung.ChuyenMan;
import com.example.technews.chung.KenhTinHieu;
import com.example.technews.chung.NgayGio;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.PhienDangNhap;
import com.example.technews.chung.XuLyLoi;
import com.example.technews.moduleA.GhiLichSuDoc;
import com.example.technews.moduleC.NutBinhLuan;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Màn Chi tiết bài viết (B01 – Thịnh)
public class ChiTietBaiActivity extends AppCompatActivity {

    // (1) Khai báo view và dữ liệu
    private TextView txtTieuDeMan;
    private LinearLayout vungTrangThai;
    private ProgressBar pbDangTai;
    private TextView txtThongBao;
    private Button btnThuLai;

    private ScrollView vungNoiDung;
    private View thanhHanhDongDay;
    private ImageView imgAnhBai;
    private TextView txtDanhMuc;
    private TextView txtTieuDe;
    private TextView txtNgayDang;
    private TextView txtTomTat;
    private TextView txtNoiDung;
    private LinearLayout khungGhiChuSv;
    private TextView txtGhiChuSv;
    private TextView txtNguon;
    private Button btnDocBaiGoc;
    private Button btnLuuBai;
    private Button btnBaoLinkLoi;
    private Button btnThich;
    private Button btnNghe;
    private Button btnBinhLuan;

    // Khung Hiểu nhanh (3 ý chính + nút Hỏi AI)
    private LinearLayout khungHieuNhanh;
    private View vungBaY;
    private TextView[] cacDongY;
    private Button btnHoiAi;
    private KhungHoiAi khungHoiAi; // khung chat, tạo khi bấm Hỏi AI lần đầu

    private long maBai;
    private ArticleDetail baiHienTai;
    private boolean dangTai = false; // tránh gọi API trùng khi đang tải
    private boolean dangGuiBaoLoi = false; // khóa nút Báo link lỗi trong lúc gửi
    private boolean daLuu = false; // bài hiện tại đã được lưu hay chưa
    private boolean dangXuLyLuu = false; // khóa nút Lưu/Bỏ lưu trong lúc gọi API
    private int soLuotThich = 0; // tổng số lượt thích của bài
    private boolean daThich = false; // người dùng hiện tại đã thích bài hay chưa
    private boolean dangXuLyThich = false; // khóa nút Thích trong lúc gọi API

    // Thời gian thực (KenhTinHieu): có người thích / bỏ thích đúng bài này, hoặc vừa nối lại mạng → đếm lại lượt thích.
    // Đang gửi Thích của chính mình thì bỏ qua (kết quả gửi sẽ cập nhật số).
    private final KenhTinHieu.NguoiNghe nguoiNgheTinHieu = (suKien, loai, ma) -> {
        boolean dungBai = KenhTinHieu.TIM.equals(suKien) && KenhTinHieu.LOAI_BAI.equals(loai) && ma == maBai;
        if ((dungBai || KenhTinHieu.KET_NOI_LAI.equals(suKien)) && baiHienTai != null && !dangXuLyThich) {
            taiLuotThich();
        }
    };
    private Call<PhanHoiDuLieu<LuotThich>> lanGoiLuotThich;
    private TextToSpeech mayDoc; // máy đọc văn bản tiếng Việt (B13)
    private boolean ttsSanSang = false;
    private boolean hoTroTiengViet = false;
    private boolean dangDoc = false;
    private String maDoanCuoi = "";

    // (2) Mở màn
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        maBai = getIntent().getLongExtra(ChuyenMan.MA_BAI, -1);
        if (maBai <= 0) {
            // Thiếu mã bài -> báo rồi đóng màn
            Toast.makeText(this, R.string.b_thieu_ma_bai, Toast.LENGTH_SHORT).show();
            finish();
            return;
        }
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_chi_tiet_bai);
        tranhThanhHeThong();
        anhXa();
        ganSuKien();
        khoiTaoMayDoc();
        taiDuLieu();
    }

    // Mỗi lần quay lại màn Chi tiết (vd. sau khi đăng nhập) thì kiểm tra lại trạng thái đã lưu và lượt thích
    @Override
    protected void onResume() {
        super.onResume();
        if (maBai > 0) {
            kiemTraTrangThaiLuu();
            if (baiHienTai != null) {
                taiLuotThich();
            }
        }
        KenhTinHieu.dangKy(nguoiNgheTinHieu);
    }

    // Rời màn thì thôi nghe tín hiệu
    @Override
    protected void onPause() {
        KenhTinHieu.huyDangKy(nguoiNgheTinHieu);
        super.onPause();
    }

    // Rời màn thì dừng đọc ngay (B13)
    @Override
    protected void onStop() {
        dungDoc();
        super.onStop();
    }

    @Override
    protected void onDestroy() {
        if (lanGoiLuotThich != null) {
            lanGoiLuotThich.cancel();
            lanGoiLuotThich = null;
        }
        if (khungHoiAi != null) {
            khungHoiAi.huy();
            khungHoiAi = null;
        }
        if (mayDoc != null) {
            mayDoc.stop();
            mayDoc.shutdown();
            mayDoc = null;
        }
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
        txtTieuDeMan = findViewById(R.id.txtTieuDeMan);
        txtTieuDeMan.setText(R.string.b_tieu_de_chi_tiet);

        vungTrangThai = findViewById(R.id.vungTrangThai);
        pbDangTai = findViewById(R.id.pbDangTai);
        txtThongBao = findViewById(R.id.txtThongBao);
        btnThuLai = findViewById(R.id.btnThuLai);

        vungNoiDung = findViewById(R.id.vungNoiDung);
        thanhHanhDongDay = findViewById(R.id.thanhHanhDongDay);
        imgAnhBai = findViewById(R.id.imgAnhBai);
        txtDanhMuc = findViewById(R.id.txtDanhMuc);
        txtTieuDe = findViewById(R.id.txtTieuDe);
        txtNgayDang = findViewById(R.id.txtNgayDang);
        txtTomTat = findViewById(R.id.txtTomTat);
        txtNoiDung = findViewById(R.id.txtNoiDung);
        khungGhiChuSv = findViewById(R.id.khungGhiChuSv);
        txtGhiChuSv = findViewById(R.id.txtGhiChuSv);
        txtNguon = findViewById(R.id.txtNguon);
        btnDocBaiGoc = findViewById(R.id.btnDocBaiGoc);
        btnLuuBai = findViewById(R.id.btnLuuBai);
        btnBaoLinkLoi = findViewById(R.id.btnBaoLinkLoi);
        btnThich = findViewById(R.id.btnThich);
        btnNghe = findViewById(R.id.btnNghe);
        btnBinhLuan = findViewById(R.id.btnBinhLuan);
        khungHieuNhanh = findViewById(R.id.khungHieuNhanh);
        vungBaY = findViewById(R.id.vungBaY);
        cacDongY = new TextView[]{findViewById(R.id.txtY1), findViewById(R.id.txtY2), findViewById(R.id.txtY3)};
        btnHoiAi = findViewById(R.id.btnHoiAi);
    }

    // Gắn sự kiện cho các nút
    private void ganSuKien() {
        btnThuLai.setOnClickListener(v -> taiDuLieu());
        btnDocBaiGoc.setOnClickListener(v -> moBaiGoc());
        btnLuuBai.setOnClickListener(v -> xuLyLuuBai());
        btnBaoLinkLoi.setOnClickListener(v -> xuLyBaoLinkLoi());
        // Thích bài (B12) và Nghe đọc bài (B13)
        btnThich.setOnClickListener(v -> xuLyThichBai());
        btnNghe.setOnClickListener(v -> xuLyNgheBai());
        btnHoiAi.setOnClickListener(v -> moHoiAi());
        View btnQuayLaiTrangThai = findViewById(R.id.btnQuayLaiTrangThai);
        if (btnQuayLaiTrangThai != null) btnQuayLaiTrangThai.setOnClickListener(v -> finish());
    }

    // Khởi tạo máy đọc TextToSpeech tiếng Việt (B13)
    private void khoiTaoMayDoc() {
        mayDoc = new TextToSpeech(this, trangThai -> {
            if (isFinishing() || isDestroyed() || mayDoc == null) return;
            ttsSanSang = true;
            if (trangThai != TextToSpeech.SUCCESS) return;
            int ketQua = mayDoc.setLanguage(new Locale("vi", "VN"));
            hoTroTiengViet = ketQua != TextToSpeech.LANG_MISSING_DATA
                    && ketQua != TextToSpeech.LANG_NOT_SUPPORTED;
            if (hoTroTiengViet) {
                mayDoc.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) {}

                    @Override
                    public void onDone(String id) {
                        if (maDoanCuoi.equals(id)) ketThucDocTrenUi();
                    }

                    @Override
                    public void onError(String id) {
                        ketThucDocTrenUi();
                    }
                });
            }
        });
    }

    // Bấm nút Nghe bài / Dừng: đọc lần lượt tiêu đề -> mô tả ngắn -> nội dung (B13)
    private void xuLyNgheBai() {
        if (dangDoc) {
            dungDoc();
            return;
        }
        if (baiHienTai == null) return;
        if (!ttsSanSang) {
            Toast.makeText(this, R.string.b_dang_chuan_bi_giong_doc, Toast.LENGTH_SHORT).show();
            return;
        }
        if (!hoTroTiengViet || mayDoc == null) {
            Toast.makeText(this, R.string.b_chua_co_giong_doc_viet, Toast.LENGTH_SHORT).show();
            return;
        }
        String vanBan = ghepNoiDungDoc(baiHienTai);
        if (vanBan.isEmpty()) return;

        // Chia đoạn nhỏ hơn giới hạn của TextToSpeech và đưa vào hàng đợi đọc liên tiếp
        int gioiHan = Math.max(500, TextToSpeech.getMaxSpeechInputLength() - 100);
        int batDau = 0;
        int stt = 0;
        while (batDau < vanBan.length()) {
            int ketThuc = Math.min(batDau + gioiHan, vanBan.length());
            if (ketThuc < vanBan.length()) {
                int ngat = vanBan.lastIndexOf(' ', ketThuc);
                if (ngat > batDau) ketThuc = ngat;
            }
            maDoanCuoi = "doc_" + stt;
            int cheDo = (stt == 0) ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD;
            mayDoc.speak(vanBan.substring(batDau, ketThuc).trim(), cheDo, null, maDoanCuoi);
            batDau = ketThuc;
            stt++;
        }
        dangDoc = true;
        capNhatNutNghe();
    }

    // Dừng đọc và đưa nút về "Nghe bài"
    private void dungDoc() {
        if (mayDoc != null) mayDoc.stop();
        if (dangDoc) {
            dangDoc = false;
            capNhatNutNghe();
        }
    }

    // Đưa nút về "Nghe bài" trên luồng giao diện sau khi đọc xong hoặc lỗi
    private void ketThucDocTrenUi() {
        runOnUiThread(() -> {
            if (isFinishing() || isDestroyed()) return;
            dangDoc = false;
            capNhatNutNghe();
        });
    }

    // Đổi chữ và màu nền nút Nghe trên ảnh bìa theo trạng thái đang đọc
    private void capNhatNutNghe() {
        btnNghe.setText(dangDoc ? R.string.b_nut_dung : R.string.b_nut_nghe);
        btnNghe.setBackgroundTintList(ColorStateList.valueOf(dangDoc ? 0xD9D91B2C : 0x660F172A));
    }

    // Ghép lần lượt: tiêu đề -> mô tả ngắn -> nội dung
    private String ghepNoiDungDoc(ArticleDetail bai) {
        StringBuilder boGhep = new StringBuilder();
        if (coNoiDung(bai.title)) boGhep.append(bai.title.trim()).append(". ");
        if (coNoiDung(bai.summary)) boGhep.append(bai.summary.trim()).append(". ");
        if (coNoiDung(bai.content)) boGhep.append(bai.content.trim());
        return boGhep.toString().trim();
    }

    // (3) Gọi API GET /api/articles/{id} lấy chi tiết bài viết
    private void taiDuLieu() {
        if (dangTai) return;
        dangTai = true;
        hienDangTai();
        ApiClient.taoApi(ApiModuleB.class)
                .layChiTietBai(maBai)
                .enqueue(new Callback<PhanHoiDuLieu<ArticleDetail>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDuLieu<ArticleDetail>> call,
                                           @NonNull Response<PhanHoiDuLieu<ArticleDetail>> phanHoi) {
                        dangTai = false;
                        if (isFinishing() || isDestroyed()) return;
                        if (!phanHoi.isSuccessful() || phanHoi.body() == null) {
                            // Lỗi từ API (kể cả 404 bài nháp/ẩn/không tồn tại) -> hiện câu tiếng Việt của API
                            hienLoi(XuLyLoi.layThongBao(phanHoi));
                        } else if (phanHoi.body().data == null) {
                            hienTrong(getString(R.string.b_thieu_ma_bai));
                        } else {
                            baiHienTai = phanHoi.body().data;
                            hienBaiViet(baiHienTai);
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDuLieu<ArticleDetail>> call,
                                          @NonNull Throwable loi) {
                        dangTai = false;
                        if (isFinishing() || isDestroyed()) return;
                        hienLoi(XuLyLoi.thongBaoMatMang());
                    }
                });
    }

    // Tên mọi danh mục của bài, danh mục chính đứng đầu: "AI · Bảo mật · Di động"
    private static String tenCacDanhMuc(ArticleDetail bai) {
        if (bai.categories == null || bai.categories.isEmpty()) return bai.category_name;
        List<String> cacTen = new ArrayList<>();
        for (Category danhMuc : bai.categories) cacTen.add(danhMuc.name);
        return TextUtils.join(" · ", cacTen);
    }

    // (4) Đổ dữ liệu bài viết lên màn hình
    private void hienBaiViet(ArticleDetail bai) {
        hienAnh(bai.image_url);

        String tenDanhMuc = tenCacDanhMuc(bai);
        if (coNoiDung(tenDanhMuc)) {
            txtDanhMuc.setText(tenDanhMuc);
            txtDanhMuc.setVisibility(View.VISIBLE);
        } else {
            txtDanhMuc.setVisibility(View.GONE);
        }

        txtTieuDe.setText(coNoiDung(bai.title) ? bai.title.trim() : "");

        String ngayDang = NgayGio.hienThi(bai.published_at);
        if (coNoiDung(ngayDang)) {
            txtNgayDang.setText(ngayDang);
            txtNgayDang.setVisibility(View.VISIBLE);
        } else {
            txtNgayDang.setVisibility(View.GONE);
        }

        hienHieuNhanh(bai.quick_points);

        if (coNoiDung(bai.summary)) {
            txtTomTat.setText(bai.summary.trim());
            txtTomTat.setVisibility(View.VISIBLE);
        } else {
            txtTomTat.setVisibility(View.GONE);
        }

        if (coNoiDung(bai.content)) {
            txtNoiDung.setText(bai.content.trim());
        } else {
            txtNoiDung.setText(R.string.b_khong_co_noi_dung);
        }

        // Khung "Dành cho sinh viên CNTT" chỉ hiện khi student_note có nội dung
        if (coNoiDung(bai.student_note)) {
            txtGhiChuSv.setText(bai.student_note.trim());
            khungGhiChuSv.setVisibility(View.VISIBLE);
        } else {
            khungGhiChuSv.setVisibility(View.GONE);
        }

        if (coNoiDung(bai.source_name)) {
            txtNguon.setText(getString(R.string.b_nguon_bai, bai.source_name.trim()));
            txtNguon.setVisibility(View.VISIBLE);
        } else {
            txtNguon.setVisibility(View.GONE);
        }

        hienNoiDung();

        // Móc nối GĐ2 (chỉ chạy khi tải bài thành công): Thích bài (Thịnh), Lịch sử đọc (Dũng), Bình luận (Khánh)
        taiLuotThich();
        GhiLichSuDoc.ghi(this, maBai);
        NutBinhLuan.gan(this, btnBinhLuan, maBai);
    }

    // Khung Hiểu nhanh: đủ 3 ý thì hiện cả khung; chưa có thì bỏ nền và lề, chỉ còn nút "Hỏi AI về bài này"
    private void hienHieuNhanh(List<String> cacY) {
        boolean duBaY = cacY != null && cacY.size() == cacDongY.length;
        vungBaY.setVisibility(duBaY ? View.VISIBLE : View.GONE);
        khungHieuNhanh.setBackgroundResource(duBaY ? R.drawable.b_nen_hieu_nhanh : 0);
        int le = duBaY ? Math.round(14 * getResources().getDisplayMetrics().density) : 0; // 14dp
        khungHieuNhanh.setPadding(le, le, le, le);
        if (duBaY) {
            for (int i = 0; i < cacDongY.length; i++) cacDongY[i].setText(cacY.get(i));
        }
    }

    // Mở khung chat hỏi AI: chưa đăng nhập -> mở Đăng nhập. Mở lại thì hội thoại cũ còn nguyên
    private void moHoiAi() {
        if (baiHienTai == null) return;
        if (!PhienDangNhap.daDangNhap(this)) {
            ChuyenMan.moDangNhap(this);
            return;
        }
        if (khungHoiAi == null) khungHoiAi = new KhungHoiAi(this, maBai);
        khungHoiAi.mo();
    }

    // Tải ảnh bài viết bằng Glide; không có ảnh hoặc lỗi -> ảnh mặc định
    private void hienAnh(String duongDanAnh) {
        imgAnhBai.setBackgroundResource(R.drawable.nen_hero_do);
        if (!coNoiDung(duongDanAnh)) {
            Glide.with(this).clear(imgAnhBai);
            imgAnhBai.setImageDrawable(null);
            return;
        }
        Glide.with(this)
                .load(duongDanAnh.trim())
                .centerCrop()
                .into(imgAnhBai);
    }

    // Mở trang nguồn bài viết; chỉ cho phép đường dẫn bắt đầu bằng https://
    private void moBaiGoc() {
        if (baiHienTai == null || !coNoiDung(baiHienTai.source_url)) {
            Toast.makeText(this, R.string.b_link_goc_khong_hop_le, Toast.LENGTH_SHORT).show();
            return;
        }
        String duongDan = baiHienTai.source_url.trim();
        Uri uri = Uri.parse(duongDan);
        if (!duongDan.startsWith("https://") || !coNoiDung(uri.getHost())) {
            Toast.makeText(this, R.string.b_link_goc_khong_hop_le, Toast.LENGTH_SHORT).show();
            return;
        }
        try {
            Intent yDinh = new Intent(Intent.ACTION_VIEW, uri);
            startActivity(yDinh);
        } catch (ActivityNotFoundException loi) {
            Toast.makeText(this, R.string.b_khong_mo_duoc_link, Toast.LENGTH_SHORT).show();
        }
    }

    // Gọi API GET /api/me/favorites/{id} kiểm tra bài này đã lưu chưa để cập nhật chữ nút
    private void kiemTraTrangThaiLuu() {
        String token = PhienDangNhap.layToken(this);
        if (token == null) {
            daLuu = false;
            capNhatNutLuu();
            return;
        }
        ApiClient.taoApi(ApiModuleB.class)
                .kiemTraDaLuu(token, maBai)
                .enqueue(new Callback<PhanHoiDuLieu<TrangThaiLuu>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDuLieu<TrangThaiLuu>> call,
                                           @NonNull Response<PhanHoiDuLieu<TrangThaiLuu>> phanHoi) {
                        if (isFinishing() || isDestroyed()) return;
                        if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                            daLuu = phanHoi.body().data.saved;
                            capNhatNutLuu();
                        } else if (XuLyLoi.laHetPhien(phanHoi)) {
                            PhienDangNhap.xoa(ChiTietBaiActivity.this);
                            daLuu = false;
                            capNhatNutLuu();
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDuLieu<TrangThaiLuu>> call,
                                          @NonNull Throwable loi) {
                        // Mất mạng khi kiểm tra trạng thái lưu -> giữ nguyên nút, không văng app
                    }
                });
    }

    // Xử lý bấm nút Lưu / Bỏ lưu: chưa đăng nhập -> mở Đăng nhập; đã đăng nhập -> gọi API
    private void xuLyLuuBai() {
        if (baiHienTai == null || dangXuLyLuu) return;
        if (!PhienDangNhap.daDangNhap(this)) {
            ChuyenMan.moDangNhap(this);
            return;
        }
        if (daLuu) {
            boLuuBai();
        } else {
            luuBai();
        }
    }

    // Gọi API POST /api/me/favorites lưu bài viết (409 coi như đã lưu)
    private void luuBai() {
        String token = PhienDangNhap.layToken(this);
        if (token == null) {
            ChuyenMan.moDangNhap(this);
            return;
        }
        dangXuLyLuu = true;
        btnLuuBai.setEnabled(false);

        ApiClient.taoApi(ApiModuleB.class)
                .luuBai(token, new YeuCauLuuBai(maBai))
                .enqueue(new Callback<PhanHoiDuLieu<Object>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDuLieu<Object>> call,
                                           @NonNull Response<PhanHoiDuLieu<Object>> phanHoi) {
                        dangXuLyLuu = false;
                        if (isFinishing() || isDestroyed()) return;
                        btnLuuBai.setEnabled(true);
                        if (phanHoi.isSuccessful() || phanHoi.code() == 409) {
                            // 201 thành công hoặc 409 đã lưu rồi -> coi như đã lưu
                            daLuu = true;
                            capNhatNutLuu();
                            Toast.makeText(ChiTietBaiActivity.this, R.string.b_da_luu_bai, Toast.LENGTH_SHORT).show();
                        } else if (XuLyLoi.laHetPhien(phanHoi)) {
                            xuLyHetPhienLuu(phanHoi);
                        } else {
                            Toast.makeText(ChiTietBaiActivity.this, XuLyLoi.layThongBao(phanHoi), Toast.LENGTH_SHORT).show();
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDuLieu<Object>> call,
                                          @NonNull Throwable loi) {
                        dangXuLyLuu = false;
                        if (isFinishing() || isDestroyed()) return;
                        btnLuuBai.setEnabled(true);
                        Toast.makeText(ChiTietBaiActivity.this, XuLyLoi.thongBaoMatMang(), Toast.LENGTH_SHORT).show();
                    }
                });
    }

    // Gọi API DELETE /api/me/favorites/{id} bỏ lưu bài viết
    private void boLuuBai() {
        String token = PhienDangNhap.layToken(this);
        if (token == null) {
            ChuyenMan.moDangNhap(this);
            return;
        }
        dangXuLyLuu = true;
        btnLuuBai.setEnabled(false);

        ApiClient.taoApi(ApiModuleB.class)
                .boLuuBai(token, maBai)
                .enqueue(new Callback<Void>() {
                    @Override
                    public void onResponse(@NonNull Call<Void> call,
                                           @NonNull Response<Void> phanHoi) {
                        dangXuLyLuu = false;
                        if (isFinishing() || isDestroyed()) return;
                        btnLuuBai.setEnabled(true);
                        if (phanHoi.isSuccessful() || phanHoi.code() == 404) {
                            // 204 bỏ lưu xong hoặc 404 chưa lưu -> đồng bộ về chưa lưu
                            daLuu = false;
                            capNhatNutLuu();
                            Toast.makeText(ChiTietBaiActivity.this, R.string.b_da_bo_luu_bai, Toast.LENGTH_SHORT).show();
                        } else if (XuLyLoi.laHetPhien(phanHoi)) {
                            xuLyHetPhienLuu(phanHoi);
                        } else {
                            Toast.makeText(ChiTietBaiActivity.this, XuLyLoi.layThongBao(phanHoi), Toast.LENGTH_SHORT).show();
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<Void> call,
                                          @NonNull Throwable loi) {
                        dangXuLyLuu = false;
                        if (isFinishing() || isDestroyed()) return;
                        btnLuuBai.setEnabled(true);
                        Toast.makeText(ChiTietBaiActivity.this, XuLyLoi.thongBaoMatMang(), Toast.LENGTH_SHORT).show();
                    }
                });
    }

    // Xử lý lỗi 401 khi lưu / bỏ lưu: xóa phiên, đặt lại nút và mở màn Đăng nhập
    private void xuLyHetPhienLuu(Response<?> phanHoi) {
        PhienDangNhap.xoa(this);
        daLuu = false;
        capNhatNutLuu();
        Toast.makeText(this, XuLyLoi.layThongBao(phanHoi), Toast.LENGTH_SHORT).show();
        ChuyenMan.moDangNhap(this);
    }

    // Đổi chữ và màu kính mờ nút Lưu trên ảnh bìa theo trạng thái đã lưu / chưa lưu
    private void capNhatNutLuu() {
        btnLuuBai.setText(daLuu ? R.string.b_nut_bo_luu : R.string.b_nut_luu_bai);
        int mauNen = daLuu ? 0xD9D91B2C : 0x660F172A;
        btnLuuBai.setBackgroundTintList(ColorStateList.valueOf(mauNen));
    }

    // Gọi API GET /api/articles/{id}/likes lấy số lượt thích và trạng thái đã thích (token không bắt buộc)
    private void taiLuotThich() {
        if (lanGoiLuotThich != null) {
            lanGoiLuotThich.cancel();
        }
        String token = PhienDangNhap.daDangNhap(this) ? PhienDangNhap.layToken(this) : null;
        lanGoiLuotThich = ApiClient.taoApi(ApiModuleB.class).layLuotThich(token, maBai);
        lanGoiLuotThich.enqueue(new Callback<PhanHoiDuLieu<LuotThich>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<LuotThich>> call,
                                   @NonNull Response<PhanHoiDuLieu<LuotThich>> phanHoi) {
                if (call.isCanceled() || isFinishing() || isDestroyed()) return;
                if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                    LuotThich duLieu = phanHoi.body().data;
                    soLuotThich = Math.max(0, duLieu.like_count);
                    daThich = duLieu.liked;
                    capNhatNutThich();
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<LuotThich>> call, @NonNull Throwable loi) {
                // Mất mạng lúc tải số lượt thích: không văng, giữ trạng thái hiện tại
            }
        });
    }

    // Xử lý bấm nút Thích / Bỏ thích: chưa đăng nhập -> mở Đăng nhập; đang gửi -> bỏ qua
    private void xuLyThichBai() {
        if (baiHienTai == null || dangXuLyThich) return;
        if (!PhienDangNhap.daDangNhap(this)) {
            ChuyenMan.moDangNhap(this);
            return;
        }
        if (daThich) {
            boThichBai();
        } else {
            thichBai();
        }
    }

    // Gọi API POST /api/me/likes để thích bài viết
    private void thichBai() {
        String token = PhienDangNhap.layToken(this);
        if (token == null) {
            ChuyenMan.moDangNhap(this);
            return;
        }
        dangXuLyThich = true;
        btnThich.setEnabled(false);

        ApiClient.taoApi(ApiModuleB.class)
                .thichBai(token, new YeuCauThichBai(maBai))
                .enqueue(new Callback<PhanHoiDuLieu<LuotThich>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDuLieu<LuotThich>> call,
                                           @NonNull Response<PhanHoiDuLieu<LuotThich>> phanHoi) {
                        dangXuLyThich = false;
                        if (isFinishing() || isDestroyed()) return;
                        btnThich.setEnabled(true);
                        if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                            LuotThich duLieu = phanHoi.body().data;
                            soLuotThich = Math.max(0, duLieu.like_count);
                            daThich = duLieu.liked;
                            capNhatNutThich();
                        } else if (phanHoi.code() == 409) {
                            // Đã thích từ trước -> coi như đã thích và gọi lại GET likes đồng bộ số
                            daThich = true;
                            capNhatNutThich();
                            taiLuotThich();
                        } else if (XuLyLoi.laHetPhien(phanHoi)) {
                            xuLyHetPhienThich(phanHoi);
                        } else {
                            // 403 tài khoản bị khóa hoặc lỗi khác -> hiện câu của API
                            Toast.makeText(ChiTietBaiActivity.this, XuLyLoi.layThongBao(phanHoi), Toast.LENGTH_SHORT).show();
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDuLieu<LuotThich>> call, @NonNull Throwable loi) {
                        dangXuLyThich = false;
                        if (isFinishing() || isDestroyed()) return;
                        btnThich.setEnabled(true);
                        Toast.makeText(ChiTietBaiActivity.this, XuLyLoi.thongBaoMatMang(), Toast.LENGTH_SHORT).show();
                    }
                });
    }

    // Gọi API DELETE /api/me/likes/{articleId} để bỏ thích bài viết
    private void boThichBai() {
        String token = PhienDangNhap.layToken(this);
        if (token == null) {
            ChuyenMan.moDangNhap(this);
            return;
        }
        dangXuLyThich = true;
        btnThich.setEnabled(false);

        ApiClient.taoApi(ApiModuleB.class)
                .boThichBai(token, maBai)
                .enqueue(new Callback<PhanHoiDuLieu<LuotThich>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDuLieu<LuotThich>> call,
                                           @NonNull Response<PhanHoiDuLieu<LuotThich>> phanHoi) {
                        dangXuLyThich = false;
                        if (isFinishing() || isDestroyed()) return;
                        btnThich.setEnabled(true);
                        if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                            LuotThich duLieu = phanHoi.body().data;
                            soLuotThich = Math.max(0, duLieu.like_count);
                            daThich = duLieu.liked;
                            capNhatNutThich();
                        } else if (phanHoi.code() == 404) {
                            // Chưa thích -> đặt lại chưa thích và gọi lại GET likes đồng bộ số
                            daThich = false;
                            capNhatNutThich();
                            taiLuotThich();
                        } else if (XuLyLoi.laHetPhien(phanHoi)) {
                            xuLyHetPhienThich(phanHoi);
                        } else {
                            Toast.makeText(ChiTietBaiActivity.this, XuLyLoi.layThongBao(phanHoi), Toast.LENGTH_SHORT).show();
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDuLieu<LuotThich>> call, @NonNull Throwable loi) {
                        dangXuLyThich = false;
                        if (isFinishing() || isDestroyed()) return;
                        btnThich.setEnabled(true);
                        Toast.makeText(ChiTietBaiActivity.this, XuLyLoi.thongBaoMatMang(), Toast.LENGTH_SHORT).show();
                    }
                });
    }

    // Xử lý lỗi 401 khi thích / bỏ thích: xóa phiên, đặt lại nút và mở màn Đăng nhập
    private void xuLyHetPhienThich(Response<?> phanHoi) {
        PhienDangNhap.xoa(this);
        daLuu = false;
        daThich = false;
        capNhatNutLuu();
        capNhatNutThich();
        Toast.makeText(this, XuLyLoi.layThongBao(phanHoi), Toast.LENGTH_SHORT).show();
        ChuyenMan.moDangNhap(this);
    }

    // Cập nhật chữ "♡ N" / "♥ N" và màu nút Thích theo trạng thái đã thích
    private void capNhatNutThich() {
        btnThich.setText(getString(daThich ? R.string.b_thich_roi : R.string.b_thich_chua, soLuotThich));
        int mauChu = ContextCompat.getColor(this, daThich ? R.color.mau_chinh : R.color.mau_chu);
        int mauNen = ContextCompat.getColor(this, daThich ? R.color.mau_chinh_nhat : R.color.mau_nen_o);
        btnThich.setTextColor(mauChu);
        btnThich.setBackgroundTintList(ColorStateList.valueOf(mauNen));
    }

    // Xử lý bấm nút Báo link lỗi: chưa đăng nhập -> mở Đăng nhập; đã đăng nhập -> hỏi xác nhận
    private void xuLyBaoLinkLoi() {
        if (baiHienTai == null || dangGuiBaoLoi) return;
        if (!PhienDangNhap.daDangNhap(this)) {
            ChuyenMan.moDangNhap(this);
            return;
        }
        new AlertDialog.Builder(this)
                .setTitle(R.string.b_xac_nhan_bao_loi_tieu_de)
                .setMessage(R.string.b_xac_nhan_bao_loi_noi_dung)
                .setNegativeButton(R.string.b_nut_huy, null)
                .setPositiveButton(R.string.b_nut_gui_bao_loi, (hopThoai, nut) -> guiBaoLinkLoi())
                .show();
    }

    // Gọi API POST /api/me/feedback gửi báo link lỗi, khóa nút trong lúc gửi
    private void guiBaoLinkLoi() {
        String token = PhienDangNhap.layToken(this);
        if (token == null) {
            ChuyenMan.moDangNhap(this);
            return;
        }
        String tieuDeBai = coNoiDung(baiHienTai.title) ? baiHienTai.title.trim() : String.valueOf(maBai);
        String tieuDeGui = catChuoi(getString(R.string.b_tieu_de_bao_loi, tieuDeBai), 150);
        String noiDungGui;
        if (coNoiDung(baiHienTai.source_url)) {
            noiDungGui = catChuoi(getString(R.string.b_noi_dung_bao_loi, baiHienTai.source_url.trim()), 2000);
        } else {
            noiDungGui = getString(R.string.b_noi_dung_bao_loi_khong_link);
        }

        dangGuiBaoLoi = true;
        btnBaoLinkLoi.setEnabled(false);

        YeuCauBaoLoi yeuCau = new YeuCauBaoLoi(tieuDeGui, noiDungGui, maBai);
        ApiClient.taoApi(ApiModuleB.class)
                .baoLinkLoi(token, yeuCau)
                .enqueue(new Callback<PhanHoiDuLieu<Object>>() {
                    @Override
                    public void onResponse(@NonNull Call<PhanHoiDuLieu<Object>> call,
                                           @NonNull Response<PhanHoiDuLieu<Object>> phanHoi) {
                        dangGuiBaoLoi = false;
                        if (isFinishing() || isDestroyed()) return;
                        btnBaoLinkLoi.setEnabled(true);
                        if (phanHoi.isSuccessful()) {
                            Toast.makeText(ChiTietBaiActivity.this, R.string.b_da_gui_bao_loi, Toast.LENGTH_SHORT).show();
                        } else if (XuLyLoi.laHetPhien(phanHoi)) {
                            PhienDangNhap.xoa(ChiTietBaiActivity.this);
                            Toast.makeText(ChiTietBaiActivity.this, XuLyLoi.layThongBao(phanHoi), Toast.LENGTH_SHORT).show();
                            ChuyenMan.moDangNhap(ChiTietBaiActivity.this);
                        } else {
                            Toast.makeText(ChiTietBaiActivity.this, XuLyLoi.layThongBao(phanHoi), Toast.LENGTH_SHORT).show();
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<PhanHoiDuLieu<Object>> call,
                                          @NonNull Throwable loi) {
                        dangGuiBaoLoi = false;
                        if (isFinishing() || isDestroyed()) return;
                        btnBaoLinkLoi.setEnabled(true);
                        Toast.makeText(ChiTietBaiActivity.this, XuLyLoi.thongBaoMatMang(), Toast.LENGTH_SHORT).show();
                    }
                });
    }

    // Cắt chuỗi không vượt quá số ký tự Unicode tối đa (khớp char_length của máy chủ)
    private String catChuoi(String chuoi, int toiDa) {
        if (chuoi == null) return "";
        String daTrim = chuoi.trim();
        if (daTrim.codePointCount(0, daTrim.length()) <= toiDa) return daTrim;
        int viTri = daTrim.offsetByCodePoints(0, toiDa);
        return daTrim.substring(0, viTri).trim();
    }

    // Kiểm tra chuỗi có chữ thật (không null và không toàn khoảng trắng)
    private boolean coNoiDung(String chuoi) {
        return chuoi != null && !chuoi.trim().isEmpty();
    }

    // Hiện trạng thái đang tải
    private void hienDangTai() {
        vungNoiDung.setVisibility(View.GONE);
        if (thanhHanhDongDay != null) thanhHanhDongDay.setVisibility(View.GONE);
        vungTrangThai.setVisibility(View.VISIBLE);
        pbDangTai.setVisibility(View.VISIBLE);
        txtThongBao.setVisibility(View.GONE);
        btnThuLai.setVisibility(View.GONE);
    }

    // Hiện trạng thái trống (chữ xám)
    private void hienTrong(String thongBao) {
        vungNoiDung.setVisibility(View.GONE);
        if (thanhHanhDongDay != null) thanhHanhDongDay.setVisibility(View.GONE);
        vungTrangThai.setVisibility(View.VISIBLE);
        pbDangTai.setVisibility(View.GONE);
        txtThongBao.setVisibility(View.VISIBLE);
        txtThongBao.setTextColor(ContextCompat.getColor(this, R.color.mau_chu_phu));
        txtThongBao.setText(thongBao);
        btnThuLai.setVisibility(View.GONE);
    }

    // Hiện trạng thái lỗi (chữ đỏ kèm nút Thử lại)
    private void hienLoi(String thongBao) {
        vungNoiDung.setVisibility(View.GONE);
        if (thanhHanhDongDay != null) thanhHanhDongDay.setVisibility(View.GONE);
        vungTrangThai.setVisibility(View.VISIBLE);
        pbDangTai.setVisibility(View.GONE);
        txtThongBao.setVisibility(View.VISIBLE);
        txtThongBao.setTextColor(ContextCompat.getColor(this, R.color.mau_loi));
        txtThongBao.setText(thongBao);
        btnThuLai.setVisibility(View.VISIBLE);
    }

    // Hiện vùng nội dung chi tiết bài viết
    private void hienNoiDung() {
        vungTrangThai.setVisibility(View.GONE);
        vungNoiDung.setVisibility(View.VISIBLE);
        if (thanhHanhDongDay != null) thanhHanhDongDay.setVisibility(View.VISIBLE);
    }
}
