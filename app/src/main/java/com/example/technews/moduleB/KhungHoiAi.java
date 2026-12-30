package com.example.technews.moduleB;

import android.app.Activity;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.EditText;
import android.widget.ImageButton;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.core.view.OneShotPreDrawListener;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.example.technews.R;
import com.example.technews.chung.ApiClient;
import com.example.technews.chung.ChuyenMan;
import com.example.technews.chung.PhanHoiDuLieu;
import com.example.technews.chung.PhienDangNhap;
import com.example.technews.chung.XuLyLoi;
import com.google.android.material.bottomsheet.BottomSheetBehavior;
import com.google.android.material.bottomsheet.BottomSheetDialog;

import java.util.ArrayList;
import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

// Khung chat hỏi AI về bài đang đọc, trượt lên từ đáy màn Chi tiết bài.
// ChiTietBaiActivity tạo 1 khung và dùng suốt màn: đóng rồi mở lại thì hội thoại còn nguyên.
// Hội thoại chỉ nằm trong bộ nhớ: không lưu vào máy, không ghi Log. Thoát màn Chi tiết là mất.
public class KhungHoiAi {

    // Máy chủ chờ AI tới 25 giây nên lời gọi này phải chờ lâu hơn các API khác (giây)
    private static final int SO_GIAY_CHO = 35;
    // Số tin gần nhất gửi kèm để AI hiểu câu hỏi nối tiếp
    private static final int SO_TIN_LICH_SU = 6;
    // Khung cao 80% màn hình
    private static final float TI_LE_CAO = 0.8f;

    // (1) View và dữ liệu
    private final Activity manHinh;
    private final long maBai;
    private final BottomSheetDialog hopThoai;
    private final RecyclerView dsTinNhan;
    private final TextView txtThongBaoAi;
    private final EditText edtCauHoi;
    private final ImageButton btnGuiCauHoi;
    private final TextView[] cacNutGoiY;

    private final List<TinNhanAi> cacTin = new ArrayList<>(); // tin đầu tiên luôn là lời chào
    private final TinNhanAiAdapter adapterTinNhan = new TinNhanAiAdapter(cacTin);
    private Call<PhanHoiDuLieu<TraLoiAi>> lanGoi; // khác null = đang chờ AI trả lời
    private boolean hetLuot = false; // đã dùng hết lượt hỏi hôm nay

    // (2) Tạo khung (chưa hiện)
    public KhungHoiAi(Activity manHinh, long maBai) {
        this.manHinh = manHinh;
        this.maBai = maBai;

        hopThoai = new BottomSheetDialog(manHinh);
        hopThoai.setContentView(R.layout.khung_hoi_ai);
        dsTinNhan = hopThoai.findViewById(R.id.dsTinNhan);
        txtThongBaoAi = hopThoai.findViewById(R.id.txtThongBaoAi);
        edtCauHoi = hopThoai.findViewById(R.id.edtCauHoi);
        btnGuiCauHoi = hopThoai.findViewById(R.id.btnGuiCauHoi);
        cacNutGoiY = new TextView[]{
                hopThoai.findViewById(R.id.btnGoiY1),
                hopThoai.findViewById(R.id.btnGoiY2),
                hopThoai.findViewById(R.id.btnGoiY3)
        };

        cacTin.add(new TinNhanAi(TinNhanAi.AI, manHinh.getString(R.string.b_ai_loi_chao)));
        dsTinNhan.setLayoutManager(new LinearLayoutManager(manHinh));
        dsTinNhan.setAdapter(adapterTinNhan);

        caiDatKhung();
        ganSuKien();
        capNhatNut();
    }

    // Chiều cao, cách kéo và bàn phím của khung
    private void caiDatKhung() {
        View khungDay = layKhungDay();
        int caoManHinh = manHinh.getResources().getDisplayMetrics().heightPixels;
        khungDay.getLayoutParams().height = (int) (caoManHinh * TI_LE_CAO);

        // Kéo xuống là đóng luôn, không dừng ở nửa chừng
        hopThoai.getBehavior().setSkipCollapsed(true);

        // Bàn phím mở: BottomSheetDialog tự chừa chỗ ở đáy khung nên ô nhập nằm ngay trên bàn phím
        if (hopThoai.getWindow() != null) {
            hopThoai.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE
                    | WindowManager.LayoutParams.SOFT_INPUT_STATE_HIDDEN);
        }

        // Ngón tay đang ở danh sách tin nhắn thì chỉ cuộn danh sách, không kéo cả khung
        dsTinNhan.addOnItemTouchListener(new RecyclerView.SimpleOnItemTouchListener() {
            @Override
            public boolean onInterceptTouchEvent(@NonNull RecyclerView ds, @NonNull MotionEvent cham) {
                int kieu = cham.getActionMasked();
                boolean nhacTay = kieu == MotionEvent.ACTION_UP || kieu == MotionEvent.ACTION_CANCEL;
                hopThoai.getBehavior().setDraggable(nhacTay);
                return false;
            }
        });
    }

    // View ngoài cùng của khung (do BottomSheetDialog tạo)
    private View layKhungDay() {
        return hopThoai.findViewById(com.google.android.material.R.id.design_bottom_sheet);
    }

    // Gắn sự kiện: nút X, Gửi, 3 câu gợi ý, gõ chữ thì mở / khóa nút Gửi
    private void ganSuKien() {
        hopThoai.findViewById(R.id.btnDongChat).setOnClickListener(v -> hopThoai.dismiss());
        btnGuiCauHoi.setOnClickListener(v -> {
            String cauHoi = edtCauHoi.getText().toString().trim();
            edtCauHoi.setText("");
            guiCauHoi(cauHoi);
        });
        for (TextView nut : cacNutGoiY) {
            nut.setOnClickListener(v -> guiCauHoi(nut.getText().toString()));
        }
        edtCauHoi.addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {
            }

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {
            }

            @Override
            public void afterTextChanged(Editable s) {
                capNhatNut();
            }
        });
    }

    // Mở khung (lần đầu hoặc mở lại)
    public void mo() {
        if (hopThoai.isShowing()) return;
        hopThoai.show();
        hopThoai.getBehavior().setState(BottomSheetBehavior.STATE_EXPANDED);
        // Thư viện tự tô nền khung lúc xếp chỗ lần đầu → đổi sang nền của mình ngay trước khi vẽ
        View khungDay = layKhungDay();
        OneShotPreDrawListener.add(khungDay, () -> khungDay.setBackgroundResource(R.drawable.b_nen_khung_chat));
    }

    // Thoát màn Chi tiết: hủy lời gọi đang chờ và đóng khung
    public void huy() {
        if (lanGoi != null) lanGoi.cancel();
        hopThoai.dismiss();
    }

    // (3) Gọi POST /api/me/ai-questions
    private void guiCauHoi(String cauHoi) {
        if (cauHoi.isEmpty() || lanGoi != null || hetLuot) return;

        List<TinNhanAi> lichSu = layLichSu(); // lấy TRƯỚC khi thêm câu đang hỏi
        cacTin.add(new TinNhanAi(TinNhanAi.NGUOI_DOC, cauHoi));
        cacTin.add(new TinNhanAi(TinNhanAi.AI, manHinh.getString(R.string.b_ai_dang_tra_loi)));
        adapterTinNhan.notifyItemRangeInserted(cacTin.size() - 2, 2);
        dsTinNhan.scrollToPosition(cacTin.size() - 1);
        hienThongBao("", R.color.mau_chu_phu);

        lanGoi = ApiClient.taoApi(ApiModuleB.class, SO_GIAY_CHO)
                .hoiAi(PhienDangNhap.layToken(manHinh), new YeuCauHoiAi(maBai, cauHoi, lichSu));
        capNhatNut();
        lanGoi.enqueue(new Callback<PhanHoiDuLieu<TraLoiAi>>() {
            @Override
            public void onResponse(@NonNull Call<PhanHoiDuLieu<TraLoiAi>> call,
                                   @NonNull Response<PhanHoiDuLieu<TraLoiAi>> phanHoi) {
                if (call.isCanceled()) return; // đã thoát màn
                lanGoi = null;
                if (phanHoi.isSuccessful() && phanHoi.body() != null && phanHoi.body().data != null) {
                    hienTraLoi(cauHoi, phanHoi.body().data);
                } else if (XuLyLoi.laHetPhien(phanHoi)) {
                    xuLyHetPhien(cauHoi, XuLyLoi.layThongBao(phanHoi));
                } else {
                    // 400 / 403 / 404 / 429 / 502: hiện câu của API
                    traLaiCauHoi(cauHoi, XuLyLoi.layThongBao(phanHoi));
                }
            }

            @Override
            public void onFailure(@NonNull Call<PhanHoiDuLieu<TraLoiAi>> call, @NonNull Throwable loi) {
                if (call.isCanceled()) return;
                lanGoi = null;
                traLaiCauHoi(cauHoi, XuLyLoi.thongBaoMatMang()); // mất mạng hoặc quá giờ
            }
        });
    }

    // Tối đa 6 tin gần nhất, bỏ lời chào (vị trí 0)
    private List<TinNhanAi> layLichSu() {
        int tu = Math.max(1, cacTin.size() - SO_TIN_LICH_SU);
        return new ArrayList<>(cacTin.subList(tu, cacTin.size()));
    }

    // (4) Thành công: thay "Đang trả lời…" bằng câu trả lời, cuộn để thấy ĐẦU câu trả lời
    private void hienTraLoi(String cauHoi, TraLoiAi traLoi) {
        int viTri = cacTin.size() - 1;
        cacTin.set(viTri, new TinNhanAi(TinNhanAi.AI, traLoi.answer));
        adapterTinNhan.notifyItemChanged(viTri);
        ((LinearLayoutManager) dsTinNhan.getLayoutManager()).scrollToPositionWithOffset(viTri, 0);

        // Câu gợi ý đã dùng thì ẩn
        for (TextView nut : cacNutGoiY) {
            if (cauHoi.contentEquals(nut.getText())) nut.setVisibility(View.GONE);
        }
        hetLuot = traLoi.remaining <= 0;
        hienThongBao(hetLuot
                ? manHinh.getString(R.string.b_ai_het_luot)
                : manHinh.getString(R.string.b_ai_con_luot, traLoi.remaining), R.color.mau_chu_phu);
        capNhatNut();
    }

    // Lỗi: bỏ câu hỏi và "Đang trả lời…" khỏi danh sách, trả chữ lại ô nhập để bấm Gửi là hỏi lại được
    private void traLaiCauHoi(String cauHoi, String cauLoi) {
        int viTri = cacTin.size() - 2;
        cacTin.subList(viTri, cacTin.size()).clear();
        adapterTinNhan.notifyItemRangeRemoved(viTri, 2);

        // Bấm câu gợi ý lúc đang gõ dở thì giữ chữ đang gõ (câu gợi ý vẫn còn để bấm lại)
        if (edtCauHoi.getText().toString().trim().isEmpty()) {
            edtCauHoi.setText(cauHoi);
            edtCauHoi.setSelection(edtCauHoi.length());
        }
        hienThongBao(cauLoi, R.color.mau_loi);
        capNhatNut();
    }

    // 401: xóa phiên, đóng khung, mở Đăng nhập. Khung đã đóng nên báo bằng Toast
    private void xuLyHetPhien(String cauHoi, String cauLoi) {
        traLaiCauHoi(cauHoi, "");
        PhienDangNhap.xoa(manHinh);
        hopThoai.dismiss();
        Toast.makeText(manHinh, cauLoi, Toast.LENGTH_SHORT).show();
        ChuyenMan.moDangNhap(manHinh);
    }

    // Đặt chữ và màu cho dòng thông báo; câu rỗng thì ẩn dòng
    private void hienThongBao(String cau, int mau) {
        txtThongBaoAi.setText(cau);
        txtThongBaoAi.setTextColor(ContextCompat.getColor(manHinh, mau));
        txtThongBaoAi.setVisibility(cau.isEmpty() ? View.GONE : View.VISIBLE);
    }

    // Đang chờ AI hoặc hết lượt thì khóa hết; ô trống thì chỉ khóa nút Gửi
    private void capNhatNut() {
        boolean duocHoi = lanGoi == null && !hetLuot;
        boolean coChu = !edtCauHoi.getText().toString().trim().isEmpty();
        edtCauHoi.setEnabled(duocHoi);
        btnGuiCauHoi.setEnabled(duocHoi && coChu);
        btnGuiCauHoi.setAlpha(duocHoi && coChu ? 1f : 0.4f);
        for (TextView nut : cacNutGoiY) {
            nut.setEnabled(duocHoi);
            nut.setAlpha(duocHoi ? 1f : 0.5f);
        }
    }
}
