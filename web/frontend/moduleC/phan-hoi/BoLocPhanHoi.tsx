"use client";

// Thanh lọc của trang phản hồi (C05, W21-FE). Không tự gọi API: chỉ báo bộ lọc mới cho trang (onDoi),
// trang ghi lên URL rồi tải lại bảng.

import { Button, Flex, Select, theme } from "antd";
import { ClearOutlined } from "@ant-design/icons";
import { NHAN_LOAI_PHAN_HOI, NHAN_TRANG_THAI_PHAN_HOI } from "@/frontend/shared/dinh-dang";
import type { LoaiPhanHoi, TrangThaiPhanHoi } from "@/shared/kieu-du-lieu";

/** Bộ lọc đang chọn — trùng tên tham số API / URL. null = Tất cả. */
export type GiaTriBoLocPhanHoi = {
  status: TrangThaiPhanHoi | null;
  type: LoaiPhanHoi | null;
};

export const BO_LOC_TRONG: GiaTriBoLocPhanHoi = { status: null, type: null };

/** "" = Tất cả (Select không nhận value null cho 1 lựa chọn). */
const TAT_CA = "";

const LUA_CHON_TRANG_THAI = [
  { value: TAT_CA, label: "Tất cả trạng thái" },
  ...(Object.keys(NHAN_TRANG_THAI_PHAN_HOI) as TrangThaiPhanHoi[]).map((trangThai) => ({
    value: trangThai,
    label: NHAN_TRANG_THAI_PHAN_HOI[trangThai].nhan,
  })),
];

const LUA_CHON_LOAI = [
  { value: TAT_CA, label: "Tất cả loại" },
  ...(Object.keys(NHAN_LOAI_PHAN_HOI) as LoaiPhanHoi[]).map((loai) => ({ value: loai, label: NHAN_LOAI_PHAN_HOI[loai] })),
];

type Props = {
  giaTri: GiaTriBoLocPhanHoi;
  onDoi: (giaTriMoi: GiaTriBoLocPhanHoi) => void;
};

export default function BoLocPhanHoi({ giaTri, onDoi }: Props) {
  const { token } = theme.useToken();
  return (
    <Flex
      wrap
      gap={8}
      align="center"
      style={{ marginBottom: 16, padding: 12, background: token.colorFillQuaternary, borderRadius: token.borderRadiusLG }}
    >
      <Select<string>
        aria-label="Trạng thái"
        options={LUA_CHON_TRANG_THAI}
        value={giaTri.status ?? TAT_CA}
        onChange={(trangThai) => onDoi({ ...giaTri, status: (trangThai || null) as TrangThaiPhanHoi | null })}
        style={{ width: 180 }}
      />
      <Select<string>
        aria-label="Loại phản hồi"
        options={LUA_CHON_LOAI}
        value={giaTri.type ?? TAT_CA}
        onChange={(loai) => onDoi({ ...giaTri, type: (loai || null) as LoaiPhanHoi | null })}
        style={{ width: 200 }}
      />
      <Button icon={<ClearOutlined />} onClick={() => onDoi(BO_LOC_TRONG)}>
        Xóa bộ lọc
      </Button>
    </Flex>
  );
}
