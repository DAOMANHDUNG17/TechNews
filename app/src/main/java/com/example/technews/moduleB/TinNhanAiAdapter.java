package com.example.technews.moduleB;

import android.view.Gravity;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.recyclerview.widget.RecyclerView;

import com.example.technews.R;

import java.util.List;

// Đổ danh sách tin nhắn vào khung chat hỏi AI
public class TinNhanAiAdapter extends RecyclerView.Adapter<TinNhanAiAdapter.KhungTin> {

    // Mỗi tin rộng tối đa 84% danh sách
    private static final float TI_LE_RONG = 0.84f;

    private final List<TinNhanAi> danhSach; // dùng chung với KhungHoiAi

    public TinNhanAiAdapter(List<TinNhanAi> danhSach) {
        this.danhSach = danhSach;
    }

    // Giữ view của 1 tin nhắn
    static class KhungTin extends RecyclerView.ViewHolder {
        final TextView txtTinNhan;

        KhungTin(View view) {
            super(view);
            txtTinNhan = view.findViewById(R.id.txtTinNhan);
        }
    }

    @NonNull
    @Override
    public KhungTin onCreateViewHolder(@NonNull ViewGroup cha, int loai) {
        View view = LayoutInflater.from(cha.getContext()).inflate(R.layout.item_tin_nhan_ai, cha, false);
        KhungTin khung = new KhungTin(view);
        int beRong = cha.getWidth() - cha.getPaddingLeft() - cha.getPaddingRight();
        khung.txtTinNhan.setMaxWidth((int) (beRong * TI_LE_RONG));
        return khung;
    }

    // Người đọc: bên phải, nền đỏ chữ trắng. AI: bên trái, nền xám
    @Override
    public void onBindViewHolder(@NonNull KhungTin khung, int viTri) {
        TinNhanAi tin = danhSach.get(viTri);
        boolean nguoiDoc = tin.laNguoiDoc();
        TextView txt = khung.txtTinNhan;

        txt.setText(tin.text);
        txt.setTextColor(ContextCompat.getColor(txt.getContext(), nguoiDoc ? R.color.white : R.color.mau_chu));
        txt.setBackgroundResource(nguoiDoc ? R.drawable.b_nen_tin_nguoi_doc : R.drawable.b_nen_tin_ai);

        FrameLayout.LayoutParams viTriTin = (FrameLayout.LayoutParams) txt.getLayoutParams();
        viTriTin.gravity = nguoiDoc ? Gravity.END : Gravity.START;
        txt.setLayoutParams(viTriTin);
    }

    @Override
    public int getItemCount() {
        return danhSach.size();
    }
}
