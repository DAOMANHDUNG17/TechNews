"use client";

// Thanh lọc của bảng bài viết (A06, W10). Không tự gọi API bài: chỉ báo bộ lọc mới cho trang (onDoi),
// trang ghi lên URL rồi tải lại bảng.

import { useState } from "react";
import { Button, Flex, Input, Select, theme } from "antd";
import { ClearOutlined } from "@ant-design/icons";
import { NHAN_TRANG_THAI_BAI } from "@/frontend/shared/dinh-dang";
import type { Category, TrangThaiBai } from "@/shared/kieu-du-lieu";

/** Bộ lọc đang chọn — trùng tên tham số API / URL. null = không lọc. */
export type GiaTriBoLoc = {
  q: string | null;
  category_id: number | null;
  status: TrangThaiBai | null;
};

export const BO_LOC_TRONG: GiaTriBoLoc = { q: null, category_id: null, status: null };

/** Bỏ dấu + chữ thường để gõ "bao mat" vẫn tìm thấy "Bảo mật". */
function boDau(chuoi: string): string {
  return chuoi.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
}

const LUA_CHON_TRANG_THAI = (Object.keys(NHAN_TRANG_THAI_BAI) as TrangThaiBai[]).map((trangThai) => ({
  value: trangThai,
  label: NHAN_TRANG_THAI_BAI[trangThai].nhan,
}));

type Props = {
  giaTri: GiaTriBoLoc;
  /** Danh mục từ GET /api/admin/categories (gồm cả danh mục ẩn). */
  danhMuc: Category[];
  onDoi: (giaTriMoi: GiaTriBoLoc) => void;
};

export default function BoLocBai({ giaTri, danhMuc, onDoi }: Props) {
  const { token } = theme.useToken();
  // Ô tìm giữ chữ đang gõ; chỉ báo lên trang khi Enter / bấm kính lúp (không gọi API mỗi phím).
  const [tuKhoa, setTuKhoa] = useState(giaTri.q ?? "");
  // URL đổi từ bên ngoài (Xóa bộ lọc, Back) → cập nhật lại ô tìm (cách React khuyên, không dùng effect)
  const [qTruoc, setQTruoc] = useState(giaTri.q);
  if (giaTri.q !== qTruoc) {
    setQTruoc(giaTri.q);
    setTuKhoa(giaTri.q ?? "");
  }

  const luaChonDanhMuc = danhMuc.map((d) => ({
    value: d.id,
    label: d.is_visible === false ? `${d.name} (ẩn)` : d.name,
  }));

  return (
    <Flex
      wrap
      gap={8}
      align="center"
      style={{ marginBottom: 16, padding: 12, background: token.colorFillQuaternary, borderRadius: token.borderRadiusLG }}
    >
      <Input.Search
        placeholder="Tìm theo tiêu đề"
        allowClear
        value={tuKhoa}
        onChange={(e) => setTuKhoa(e.target.value)}
        // Enter, bấm kính lúp, hoặc bấm nút xóa (×) → tìm lại
        onSearch={(chu) => onDoi({ ...giaTri, q: chu.trim() || null })}
        style={{ width: 280 }}
      />
      <Select<number>
        placeholder="Danh mục"
        allowClear
        showSearch={{
          filterOption: (chuGo, luaChon) => boDau(String(luaChon?.label ?? "")).includes(boDau(chuGo)),
        }}
        options={luaChonDanhMuc}
        value={giaTri.category_id ?? undefined}
        onChange={(id) => onDoi({ ...giaTri, category_id: id ?? null })}
        style={{ width: 220 }}
      />
      <Select<TrangThaiBai>
        placeholder="Trạng thái"
        allowClear
        options={LUA_CHON_TRANG_THAI}
        value={giaTri.status ?? undefined}
        onChange={(trangThai) => onDoi({ ...giaTri, status: trangThai ?? null })}
        style={{ width: 160 }}
      />
      <Button icon={<ClearOutlined />} onClick={() => onDoi(BO_LOC_TRONG)}>
        Xóa bộ lọc
      </Button>
    </Flex>
  );
}
