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
import java.util.HashSet;
import java.util.List;
import java.util.Set;

// Đổ bình luận đã duyệt vào RecyclerView, mỗi bình luận 1 dòng layout/item_binh_luan.xml (C12 – Khánh)
public class BinhLuanAdapter extends RecyclerView.Adapter<BinhLuanAdapter.DongBinhLuan> {

    private final List<Comment> danhSach = new ArrayList<>();

    // Thay toàn bộ danh sách
    public void datDanhSach(List<Comment> danhSachMoi) {
        danhSach.clear();
        danhSach.addAll(danhSachMoi);
        notifyDataSetChanged();
    }

    // Nối thêm vào cuối khi tải trang tiếp theo. Bỏ bình luận đã có (vừa có bình luận mới chèn lên đầu
    // thì trang sau của máy chủ lùi lại, có thể trùng vài dòng đã hiện)
    public void themVao(List<Comment> phanThem) {
        Set<Long> daCo = new HashSet<>();
        for (Comment binhLuan : danhSach) daCo.add(binhLuan.id);
        int viTriDau = danhSach.size();
        for (Comment binhLuan : phanThem) {
            if (daCo.add(binhLuan.id)) danhSach.add(binhLuan);
        }
        notifyItemRangeInserted(viTriDau, danhSach.size() - viTriDau);
    }

    // Thời gian thực: gộp trang đầu vừa tải lại vào danh sách đang hiện.
    // Trang đầu là bản đúng cho các bình luận từ dòng cuối của nó trở lên (mã bình luận tăng dần theo thời gian):
    //   - bình luận mới → hiện ở đầu; bình luận vừa bị Admin ẩn → mất; Admin hiện lại → hiện đúng chỗ
    //   - phần đã tải thêm cũ hơn trang đầu thì giữ nguyên
    // conTrangSau = false → trang đầu đã là toàn bộ bình luận. Trả về số bình luận mới (chưa có trước đó).
    public int gopTrangDau(List<Comment> trangDau, boolean conTrangSau) {
        Set<Long> daCo = new HashSet<>();
        for (Comment binhLuan : danhSach) daCo.add(binhLuan.id);
        long maNhoNhat = Long.MAX_VALUE;
        Set<Long> trongTrangDau = new HashSet<>();
        List<Comment> moi = new ArrayList<>();
        int soMoi = 0;
        for (Comment binhLuan : trangDau) {
            if (!trongTrangDau.add(binhLuan.id)) continue;
            moi.add(binhLuan);
            maNhoNhat = Math.min(maNhoNhat, binhLuan.id);
            if (!daCo.contains(binhLuan.id)) soMoi++;
        }
        if (conTrangSau) {
            for (Comment binhLuan : danhSach) {
                if (binhLuan.id < maNhoNhat && !trongTrangDau.contains(binhLuan.id)) moi.add(binhLuan);
            }
        }
        danhSach.clear();
        danhSach.addAll(moi);
        notifyDataSetChanged();
        return soMoi;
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
