package com.example.technews.moduleB;

import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageView;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;

import com.bumptech.glide.Glide;
import com.bumptech.glide.load.resource.bitmap.CenterCrop;
import com.bumptech.glide.load.resource.bitmap.RoundedCorners;
import com.example.technews.R;
import com.example.technews.chung.ChuyenMan;
import com.example.technews.chung.NgayGio;

import java.util.ArrayList;
import java.util.List;

// Đổ danh sách bài đã lưu vào RecyclerView, mỗi bài 1 dòng layout/item_bai_da_luu.xml (B03 – Thịnh)
public class BaiDaLuuAdapter extends RecyclerView.Adapter<BaiDaLuuAdapter.DongBaiDaLuu> {

    private final List<SavedArticle> danhSach = new ArrayList<>();

    // Thay toàn bộ danh sách bài đã lưu
    public void datDanhSach(List<SavedArticle> baiMoi) {
        danhSach.clear();
        danhSach.addAll(baiMoi);
        notifyDataSetChanged();
    }

    // Nối thêm bài vào cuối khi tải trang tiếp theo
    public void themVao(List<SavedArticle> baiThem) {
        int viTriDau = danhSach.size();
        danhSach.addAll(baiThem);
        notifyItemRangeInserted(viTriDau, baiThem.size());
    }

    // Tạo 1 dòng từ XML
    @NonNull
    @Override
    public DongBaiDaLuu onCreateViewHolder(@NonNull ViewGroup cha, int loai) {
        View dong = LayoutInflater.from(cha.getContext()).inflate(R.layout.item_bai_da_luu, cha, false);
        return new DongBaiDaLuu(dong);
    }

    // Đổ dữ liệu 1 bài đã lưu vào 1 dòng
    @Override
    public void onBindViewHolder(@NonNull DongBaiDaLuu dong, int viTri) {
        SavedArticle bai = danhSach.get(viTri);
        dong.txtDanhMuc.setText(bai.category_name);
        dong.txtTieuDe.setText(bai.title);

        String thoiGian = NgayGio.hienThi(bai.saved_at);
        if (!thoiGian.isEmpty()) {
            dong.txtThoiGianLuu.setText(dong.itemView.getContext().getString(R.string.b_thoi_gian_luu, thoiGian));
            dong.txtThoiGianLuu.setVisibility(View.VISIBLE);
        } else {
            dong.txtThoiGianLuu.setVisibility(View.GONE);
        }

        hienAnh(dong.imgAnhBai, bai.image_url);
        dong.itemView.setOnClickListener(v -> ChuyenMan.moChiTietBai(v.getContext(), bai.id));
    }

    // Số dòng trong danh sách
    @Override
    public int getItemCount() {
        return danhSach.size();
    }

    // Tải ảnh bài bằng Glide; không có ảnh hoặc lỗi -> ảnh mặc định
    private void hienAnh(ImageView imgAnhBai, String duongDanAnh) {
        if (duongDanAnh == null || duongDanAnh.trim().isEmpty()) {
            Glide.with(imgAnhBai).clear(imgAnhBai);
            imgAnhBai.setImageResource(R.drawable.anh_mac_dinh);
            return;
        }
        Glide.with(imgAnhBai)
                .load(duongDanAnh.trim())
                .transform(new CenterCrop(), new RoundedCorners(28))
                .placeholder(R.drawable.anh_mac_dinh)
                .error(R.drawable.anh_mac_dinh)
                .into(imgAnhBai);
    }

    // Giữ các view của 1 dòng bài đã lưu
    static class DongBaiDaLuu extends RecyclerView.ViewHolder {
        ImageView imgAnhBai;
        TextView txtDanhMuc;
        TextView txtTieuDe;
        TextView txtThoiGianLuu;

        DongBaiDaLuu(View dong) {
            super(dong);
            imgAnhBai = dong.findViewById(R.id.imgAnhBai);
            txtDanhMuc = dong.findViewById(R.id.txtDanhMuc);
            txtTieuDe = dong.findViewById(R.id.txtTieuDe);
            txtThoiGianLuu = dong.findViewById(R.id.txtThoiGianLuu);
        }
    }
}
