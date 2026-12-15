package com.example.technews.moduleC;

import android.content.Context;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.recyclerview.widget.RecyclerView;

import com.example.technews.R;
import com.example.technews.chung.NgayGio;

import java.util.ArrayList;
import java.util.List;

// Đổ danh sách phản hồi vào RecyclerView, mỗi phản hồi 1 dòng layout/item_phan_hoi.xml (C03 – Khánh)
public class PhanHoiAdapter extends RecyclerView.Adapter<PhanHoiAdapter.DongPhanHoi> {

    private final List<Feedback> danhSach = new ArrayList<>();

    // Thay toàn bộ danh sách
    public void datDanhSach(List<Feedback> danhSachMoi) {
        danhSach.clear();
        danhSach.addAll(danhSachMoi);
        notifyDataSetChanged();
    }

    // Nối thêm vào cuối khi tải trang tiếp theo
    public void themVao(List<Feedback> phanThem) {
        int viTriDau = danhSach.size();
        danhSach.addAll(phanThem);
        notifyItemRangeInserted(viTriDau, phanThem.size());
    }

    // Tạo 1 dòng từ XML
    @NonNull
    @Override
    public DongPhanHoi onCreateViewHolder(@NonNull ViewGroup cha, int loai) {
        View dong = LayoutInflater.from(cha.getContext()).inflate(R.layout.item_phan_hoi, cha, false);
        return new DongPhanHoi(dong);
    }

    // Đổ dữ liệu 1 phản hồi vào 1 dòng
    @Override
    public void onBindViewHolder(@NonNull DongPhanHoi dong, int viTri) {
        Feedback phanHoi = danhSach.get(viTri);
        Context context = dong.itemView.getContext();
        dong.txtLoai.setText(NhanPhanHoi.tenLoai(phanHoi.type));
        dong.txtTieuDe.setText(phanHoi.title);
        dong.txtTrangThai.setText(NhanPhanHoi.tenTrangThai(phanHoi.status));
        dong.txtTrangThai.setTextColor(ContextCompat.getColor(context, NhanPhanHoi.mauTrangThai(phanHoi.status)));
        dong.txtNgayGui.setText(NgayGio.hienThi(phanHoi.created_at));
        dong.itemView.setOnClickListener(v -> ChiTietPhanHoiActivity.mo(v.getContext(), phanHoi.id));
    }

    // Số dòng trong danh sách
    @Override
    public int getItemCount() {
        return danhSach.size();
    }

    // Giữ các view của 1 dòng phản hồi
    static class DongPhanHoi extends RecyclerView.ViewHolder {
        TextView txtLoai;
        TextView txtTieuDe;
        TextView txtTrangThai;
        TextView txtNgayGui;

        DongPhanHoi(View dong) {
            super(dong);
            txtLoai = dong.findViewById(R.id.txtLoai);
            txtTieuDe = dong.findViewById(R.id.txtTieuDe);
            txtTrangThai = dong.findViewById(R.id.txtTrangThai);
            txtNgayGui = dong.findViewById(R.id.txtNgayGui);
        }
    }
}
