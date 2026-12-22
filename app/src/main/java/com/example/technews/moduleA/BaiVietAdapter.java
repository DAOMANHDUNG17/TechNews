package com.example.technews.moduleA;

import android.content.Context;
import android.content.Intent;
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
import com.example.technews.chung.ArticleCard;
import com.example.technews.chung.ChuyenMan;
import com.example.technews.chung.NgayGio;
import com.example.technews.moduleB.TyGiaActivity;
import com.example.technews.moduleC.GiaVangActivity;

import java.util.ArrayList;
import java.util.List;

// Đổ danh sách bài vào RecyclerView theo phong cách Crystal SuperApp
public class BaiVietAdapter extends RecyclerView.Adapter<BaiVietAdapter.DongBai> {

    private static final int LOAI_NOI_BAT = 0;
    private static final int LOAI_THUONG = 1;

    private final List<ArticleCard> danhSach = new ArrayList<>();
    private final boolean coBaiNoiBat;

    public BaiVietAdapter() {
        this(false);
    }

    public BaiVietAdapter(boolean coBaiNoiBat) {
        this.coBaiNoiBat = coBaiNoiBat;
    }

    @Override
    public int getItemViewType(int viTri) {
        return (coBaiNoiBat && viTri == 0) ? LOAI_NOI_BAT : LOAI_THUONG;
    }

    public void datDanhSach(List<? extends ArticleCard> baiMoi) {
        danhSach.clear();
        danhSach.addAll(baiMoi);
        notifyDataSetChanged();
    }

    public void themVao(List<? extends ArticleCard> baiThem) {
        int viTriDau = danhSach.size();
        danhSach.addAll(baiThem);
        notifyItemRangeInserted(viTriDau, baiThem.size());
    }

    @NonNull
    @Override
    public DongBai onCreateViewHolder(@NonNull ViewGroup cha, int loai) {
        int layoutId = (loai == LOAI_NOI_BAT) ? R.layout.item_bai_viet_noi_bat : R.layout.item_bai_viet;
        View dong = LayoutInflater.from(cha.getContext()).inflate(layoutId, cha, false);
        return new DongBai(dong);
    }

    @Override
    public void onBindViewHolder(@NonNull DongBai dong, int viTri) {
        ArticleCard bai = danhSach.get(viTri);
        boolean laHero = coBaiNoiBat && viTri == 0;
        String tenDanhMuc = bai.category_name != null ? bai.category_name : "Công nghệ";
        dong.txtDanhMuc.setText(tenDanhMuc);
        dong.txtTieuDe.setText(bai.title);
        dong.txtTomTat.setText(bai.summary);
        dong.txtNgayDang.setText(chuNgay(dong.itemView.getContext(), bai));
        hienAnh(dong.imgAnhBai, bai.image_url, laHero ? 40 : 32);

        if (laHero && dong.theHeroVip != null) {
            dong.theHeroVip.setOnClickListener(v -> ChuyenMan.moChiTietBai(v.getContext(), bai.id));
            dong.itemView.setOnClickListener(null);
            ganNutNhanh(dong);
        } else {
            dong.itemView.setOnClickListener(v -> ChuyenMan.moChiTietBai(v.getContext(), bai.id));
        }
    }

    private void ganNutNhanh(DongBai dong) {
        if (dong.btnNhanhLich != null) {
            dong.btnNhanhLich.setOnClickListener(v ->
                    v.getContext().startActivity(new Intent(v.getContext(), LichActivity.class)));
        }
        if (dong.btnNhanhThoiTiet != null) {
            dong.btnNhanhThoiTiet.setOnClickListener(v ->
                    v.getContext().startActivity(new Intent(v.getContext(), ThoiTietActivity.class)));
        }
        if (dong.btnNhanhGiaVang != null) {
            dong.btnNhanhGiaVang.setOnClickListener(v ->
                    v.getContext().startActivity(new Intent(v.getContext(), GiaVangActivity.class)));
        }
        if (dong.btnNhanhTyGia != null) {
            dong.btnNhanhTyGia.setOnClickListener(v ->
                    v.getContext().startActivity(new Intent(v.getContext(), TyGiaActivity.class)));
        }
        if (dong.btnXemTatCaTin != null) {
            dong.btnXemTatCaTin.setOnClickListener(v ->
                    v.getContext().startActivity(new Intent(v.getContext(), DanhSachDanhMucActivity.class)));
        }
    }

    private String chuNgay(Context context, ArticleCard bai) {
        if (bai instanceof BaiDaDoc) {
            return context.getString(R.string.a_doc_luc, NgayGio.hienThi(((BaiDaDoc) bai).last_read_at));
        }
        return NgayGio.hienThi(bai.published_at);
    }

    @Override
    public int getItemCount() {
        return danhSach.size();
    }

    private void hienAnh(ImageView imgAnhBai, String duongDanAnh, int boGocPx) {
        imgAnhBai.setBackgroundResource(R.drawable.anh_mac_dinh);
        if (duongDanAnh == null || duongDanAnh.trim().isEmpty()) {
            Glide.with(imgAnhBai).clear(imgAnhBai);
            imgAnhBai.setImageDrawable(null);
            return;
        }
        Glide.with(imgAnhBai)
                .load(duongDanAnh)
                .transform(new CenterCrop(), new RoundedCorners(boGocPx))
                .into(imgAnhBai);
    }

    static class DongBai extends RecyclerView.ViewHolder {
        View theHeroVip;
        View btnNhanhLich;
        View btnNhanhThoiTiet;
        View btnNhanhGiaVang;
        View btnNhanhTyGia;
        View btnXemTatCaTin;
        ImageView imgAnhBai;
        TextView txtDanhMuc;
        TextView txtTieuDe;
        TextView txtTomTat;
        TextView txtNgayDang;

        DongBai(View dong) {
            super(dong);
            theHeroVip = dong.findViewById(R.id.theHeroVip);
            btnNhanhLich = dong.findViewById(R.id.btnNhanhLich);
            btnNhanhThoiTiet = dong.findViewById(R.id.btnNhanhThoiTiet);
            btnNhanhGiaVang = dong.findViewById(R.id.btnNhanhGiaVang);
            btnNhanhTyGia = dong.findViewById(R.id.btnNhanhTyGia);
            btnXemTatCaTin = dong.findViewById(R.id.btnXemTatCaTin);
            imgAnhBai = dong.findViewById(R.id.imgAnhBai);
            txtDanhMuc = dong.findViewById(R.id.txtDanhMuc);
            txtTieuDe = dong.findViewById(R.id.txtTieuDe);
            txtTomTat = dong.findViewById(R.id.txtTomTat);
            txtNgayDang = dong.findViewById(R.id.txtNgayDang);
        }
    }
}
