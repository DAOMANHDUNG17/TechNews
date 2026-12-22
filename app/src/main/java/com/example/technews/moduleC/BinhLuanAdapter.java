package com.example.technews.moduleC;

import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;

import com.example.technews.R;
import com.example.technews.chung.NgayGio;

import java.util.ArrayList;
import java.util.List;

// Đổ bình luận đã duyệt vào RecyclerView, mỗi bình luận 1 dòng layout/item_binh_luan.xml (C12 – Khánh)
public class BinhLuanAdapter extends RecyclerView.Adapter<BinhLuanAdapter.DongBinhLuan> {

    private final List<Comment> danhSach = new ArrayList<>();

    // Thay toàn bộ danh sách
    public void datDanhSach(List<Comment> danhSachMoi) {
        danhSach.clear();
        danhSach.addAll(danhSachMoi);
        notifyDataSetChanged();
    }

    // Nối thêm vào cuối khi tải trang tiếp theo
    public void themVao(List<Comment> phanThem) {
        int viTriDau = danhSach.size();
        danhSach.addAll(phanThem);
        notifyItemRangeInserted(viTriDau, phanThem.size());
    }

    // Tạo 1 dòng từ XML
    @NonNull
    @Override
    public DongBinhLuan onCreateViewHolder(@NonNull ViewGroup cha, int loai) {
        View dong = LayoutInflater.from(cha.getContext()).inflate(R.layout.item_binh_luan, cha, false);
        return new DongBinhLuan(dong);
    }

    // Đổ dữ liệu 1 bình luận vào 1 dòng
    @Override
    public void onBindViewHolder(@NonNull DongBinhLuan dong, int viTri) {
        Comment binhLuan = danhSach.get(viTri);
        dong.txtNguoiViet.setText(binhLuan.author_name);
        dong.txtThoiGian.setText(NgayGio.hienThi(binhLuan.created_at));
        dong.txtNoiDung.setText(binhLuan.content);
    }

    // Số dòng trong danh sách
    @Override
    public int getItemCount() {
        return danhSach.size();
    }

    // Giữ các view của 1 dòng bình luận
    static class DongBinhLuan extends RecyclerView.ViewHolder {
        TextView txtNguoiViet;
        TextView txtThoiGian;
        TextView txtNoiDung;

        DongBinhLuan(@NonNull View dong) {
            super(dong);
            txtNguoiViet = dong.findViewById(R.id.txtNguoiViet);
            txtThoiGian = dong.findViewById(R.id.txtThoiGian);
            txtNoiDung = dong.findViewById(R.id.txtNoiDung);
        }
    }
}
