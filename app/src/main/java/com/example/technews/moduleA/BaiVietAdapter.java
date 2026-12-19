package com.example.technews.moduleA;

import android.content.Context;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageView;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;

import com.bumptech.glide.Glide;
import com.example.technews.R;
import com.example.technews.chung.ArticleCard;
import com.example.technews.chung.ChuyenMan;
import com.example.technews.chung.NgayGio;

import java.util.ArrayList;
import java.util.List;

// Đổ danh sách bài vào RecyclerView, mỗi bài 1 dòng layout/item_bai_viet.xml.
// Dùng chung cho Trang chủ (A01), Danh mục (A02), Tìm kiếm (A03) và Lịch sử đọc (dòng ngày ghi "Đọc lúc …").
public class BaiVietAdapter extends RecyclerView.Adapter<BaiVietAdapter.DongBai> {

    private final List<ArticleCard> danhSach = new ArrayList<>();

    // Thay toàn bộ danh sách
    public void datDanhSach(List<? extends ArticleCard> baiMoi) {
        danhSach.clear();
        danhSach.addAll(baiMoi);
        notifyDataSetChanged();
    }

    // Nối thêm bài vào cuối (phân trang)
    public void themVao(List<? extends ArticleCard> baiThem) {
        int viTriDau = danhSach.size();
        danhSach.addAll(baiThem);
        notifyItemRangeInserted(viTriDau, baiThem.size());
    }

    // Tạo 1 dòng từ XML
    @NonNull
    @Override
    public DongBai onCreateViewHolder(@NonNull ViewGroup cha, int loai) {
        View dong = LayoutInflater.from(cha.getContext()).inflate(R.layout.item_bai_viet, cha, false);
        return new DongBai(dong);
    }

    // Đổ dữ liệu 1 bài vào 1 dòng
    @Override
    public void onBindViewHolder(@NonNull DongBai dong, int viTri) {
        ArticleCard bai = danhSach.get(viTri);
        dong.txtDanhMuc.setText(bai.category_name);
        dong.txtTieuDe.setText(bai.title);
        dong.txtTomTat.setText(bai.summary);
        dong.txtNgayDang.setText(chuNgay(dong.itemView.getContext(), bai));
        hienAnh(dong.imgAnhBai, bai.image_url);
        dong.itemView.setOnClickListener(v -> ChuyenMan.moChiTietBai(v.getContext(), bai.id));
    }

    // Dòng ngày: bình thường là ngày đăng; bài trong Lịch sử đọc thì ghi lần đọc gần nhất
    private String chuNgay(Context context, ArticleCard bai) {
        if (bai instanceof BaiDaDoc) {
            return context.getString(R.string.a_doc_luc, NgayGio.hienThi(((BaiDaDoc) bai).last_read_at));
        }
        return NgayGio.hienThi(bai.published_at);
    }

    // Số dòng
    @Override
    public int getItemCount() {
        return danhSach.size();
    }

    // Tải ảnh bài bằng Glide; không có ảnh hoặc ảnh lỗi → ảnh mặc định
    private void hienAnh(ImageView imgAnhBai, String duongDanAnh) {
        if (duongDanAnh == null || duongDanAnh.trim().isEmpty()) {
            Glide.with(imgAnhBai).clear(imgAnhBai);
            imgAnhBai.setImageResource(R.drawable.anh_mac_dinh);
            return;
        }
        Glide.with(imgAnhBai)
                .load(duongDanAnh)
                .placeholder(R.drawable.anh_mac_dinh)
                .error(R.drawable.anh_mac_dinh)
                .into(imgAnhBai);
    }

    // Giữ các view của 1 dòng bài
    static class DongBai extends RecyclerView.ViewHolder {
        ImageView imgAnhBai;
        TextView txtDanhMuc;
        TextView txtTieuDe;
        TextView txtTomTat;
        TextView txtNgayDang;

        DongBai(View dong) {
            super(dong);
            imgAnhBai = dong.findViewById(R.id.imgAnhBai);
            txtDanhMuc = dong.findViewById(R.id.txtDanhMuc);
            txtTieuDe = dong.findViewById(R.id.txtTieuDe);
            txtTomTat = dong.findViewById(R.id.txtTomTat);
            txtNgayDang = dong.findViewById(R.id.txtNgayDang);
        }
    }
}
