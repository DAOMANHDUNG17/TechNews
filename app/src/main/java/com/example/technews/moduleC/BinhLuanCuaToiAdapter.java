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
import com.example.technews.chung.ChuyenMan;
import com.example.technews.chung.NgayGio;

import java.util.ArrayList;
import java.util.List;

// Đổ danh sách bình luận của tôi vào RecyclerView, mỗi bình luận 1 dòng layout/item_binh_luan_cua_toi.xml (C13 – Khánh).
// Bấm 1 dòng → mở Chi tiết bài của bình luận đó.
public class BinhLuanCuaToiAdapter extends RecyclerView.Adapter<BinhLuanCuaToiAdapter.DongBinhLuan> {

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
        View dong = LayoutInflater.from(cha.getContext()).inflate(R.layout.item_binh_luan_cua_toi, cha, false);
        return new DongBinhLuan(dong);
    }

    // Đổ dữ liệu 1 bình luận vào 1 dòng
    @Override
    public void onBindViewHolder(@NonNull DongBinhLuan dong, int viTri) {
        Comment binhLuan = danhSach.get(viTri);
        Context context = dong.itemView.getContext();
        if (binhLuan.article_title == null || binhLuan.article_title.isEmpty()) {
            dong.txtTenBai.setText(R.string.c_bai_khong_ten);
        } else {
            dong.txtTenBai.setText(binhLuan.article_title);
        }
        dong.txtNoiDung.setText(binhLuan.content);
        dong.txtThoiGian.setText(NgayGio.hienThi(binhLuan.created_at));
        dong.txtTrangThai.setText(tenTrangThai(binhLuan.status));
        dong.txtTrangThai.setTextColor(ContextCompat.getColor(context, mauTrangThai(binhLuan.status)));
        dong.itemView.setOnClickListener(v -> ChuyenMan.moChiTietBai(v.getContext(), binhLuan.article_id));
    }

    // Số dòng trong danh sách
    @Override
    public int getItemCount() {
        return danhSach.size();
    }

    // Tên trạng thái: approved = Đã hiện, hidden = Bị ẩn, pending (dữ liệu cũ) = Chờ duyệt
    private static int tenTrangThai(String trangThai) {
        if ("approved".equals(trangThai)) return R.string.c_nhan_da_hien;
        if ("hidden".equals(trangThai)) return R.string.c_nhan_bi_an;
        return R.string.c_nhan_cho_duyet;
    }

    // Màu nhãn: Đã hiện = xanh, Bị ẩn = xám, Chờ duyệt = vàng đậm
    private static int mauTrangThai(String trangThai) {
        if ("approved".equals(trangThai)) return R.color.mau_tang;
        if ("hidden".equals(trangThai)) return R.color.mau_chu_nhat;
        return R.color.mau_vang;
    }

    // Giữ các view của 1 dòng bình luận
    static class DongBinhLuan extends RecyclerView.ViewHolder {
        TextView txtTenBai;
        TextView txtNoiDung;
        TextView txtThoiGian;
        TextView txtTrangThai;

        DongBinhLuan(View dong) {
            super(dong);
            txtTenBai = dong.findViewById(R.id.txtTenBai);
            txtNoiDung = dong.findViewById(R.id.txtNoiDung);
            txtThoiGian = dong.findViewById(R.id.txtThoiGian);
            txtTrangThai = dong.findViewById(R.id.txtTrangThai);
        }
    }
}
