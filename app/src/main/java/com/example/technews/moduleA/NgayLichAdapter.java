package com.example.technews.moduleA;

import android.content.Context;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.recyclerview.widget.RecyclerView;

import com.example.technews.R;

import java.util.ArrayList;
import java.util.List;

// Đổ các ngày của 1 tháng vào lưới 7 cột (T2 … CN) của màn Lịch Việt, mỗi ô layout/item_ngay_lich.xml
public class NgayLichAdapter extends RecyclerView.Adapter<NgayLichAdapter.ONgay> {

    private static final int CHU_NHAT = 7; // weekday của API: 1 = Thứ Hai … 7 = Chủ nhật

    // Việc cần làm khi bấm 1 ngày (màn Lịch truyền vào)
    public interface KhiBamNgay {
        void bam(String ngay);
    }

    private final List<LichThang.NgayTrongThang> cacO = new ArrayList<>(); // null = ô trống đầu tháng
    private final KhiBamNgay khiBamNgay;
    private String ngayChon; // ngày đang chọn "YYYY-MM-DD"

    public NgayLichAdapter(KhiBamNgay khiBamNgay) {
        this.khiBamNgay = khiBamNgay;
    }

    // Thay cả tháng: thêm ô trống để ngày 1 rơi đúng cột thứ của nó
    public void datThang(List<LichThang.NgayTrongThang> cacNgay) {
        cacO.clear();
        for (int i = 1; i < cacNgay.get(0).weekday; i++) cacO.add(null);
        cacO.addAll(cacNgay);
        notifyDataSetChanged();
    }

    // Đổi ô đang chọn (ô có viền)
    public void datNgayChon(String ngay) {
        ngayChon = ngay;
        notifyDataSetChanged();
    }

    // Tạo 1 ô từ XML
    @NonNull
    @Override
    public ONgay onCreateViewHolder(@NonNull ViewGroup cha, int loai) {
        return new ONgay(LayoutInflater.from(cha.getContext()).inflate(R.layout.item_ngay_lich, cha, false));
    }

    // Đổ dữ liệu 1 ngày vào 1 ô
    @Override
    public void onBindViewHolder(@NonNull ONgay o, int viTri) {
        LichThang.NgayTrongThang ngay = cacO.get(viTri);
        if (ngay == null) { // ô trống đầu tháng
            o.itemView.setVisibility(View.INVISIBLE);
            o.itemView.setOnClickListener(null);
            return;
        }
        Context context = o.itemView.getContext();
        o.itemView.setVisibility(View.VISIBLE);
        o.txtNgayDuong.setText(String.valueOf(ngay.day));
        int mauSo = ngay.weekday == CHU_NHAT ? R.color.mau_loi : R.color.mau_chu;
        o.txtNgayDuong.setTextColor(ContextCompat.getColor(context, mauSo));

        // Ngày âm: mùng 1 thì ghi kèm tháng ("1/11")
        o.txtNgayAm.setText(ngay.lunar_day == 1
                ? context.getString(R.string.a_ngay_am, ngay.lunar_day, ngay.lunar_month)
                : String.valueOf(ngay.lunar_day));

        boolean coSuKien = ngay.events != null && !ngay.events.isEmpty();
        o.txtChamSuKien.setVisibility(coSuKien ? View.VISIBLE : View.INVISIBLE);

        o.itemView.setBackground(taoNen(context, ngay.is_today, ngay.date.equals(ngayChon)));
        o.itemView.setOnClickListener(v -> khiBamNgay.bam(ngay.date));
    }

    // Nền ô: hôm nay tô màu chính nhạt, ô đang chọn có viền màu chính
    private GradientDrawable taoNen(Context context, boolean laHomNay, boolean dangChon) {
        float matDo = context.getResources().getDisplayMetrics().density; // đổi dp ra px
        GradientDrawable nen = new GradientDrawable();
        nen.setCornerRadius(8 * matDo);
        nen.setColor(laHomNay ? ContextCompat.getColor(context, R.color.mau_chinh_nhat) : Color.TRANSPARENT);
        if (dangChon) nen.setStroke(Math.round(2 * matDo), ContextCompat.getColor(context, R.color.mau_chinh));
        return nen;
    }

    // Số ô (cả ô trống đầu tháng)
    @Override
    public int getItemCount() {
        return cacO.size();
    }

    // Giữ các view của 1 ô ngày
    static class ONgay extends RecyclerView.ViewHolder {
        TextView txtNgayDuong;
        TextView txtNgayAm;
        TextView txtChamSuKien;

        ONgay(View o) {
            super(o);
            txtNgayDuong = o.findViewById(R.id.txtNgayDuong);
            txtNgayAm = o.findViewById(R.id.txtNgayAm);
            txtChamSuKien = o.findViewById(R.id.txtChamSuKien);
        }
    }
}
