"use client";

// Thanh lọc của trang tài khoản (C06, W22-FE). Không tự gọi API: chỉ báo bộ lọc mới cho trang (onDoi),
// trang ghi lên URL rồi tải lại bảng.

import { useState } from "react";
import { Button, Flex, Input, Select, theme } from "antd";
import { ClearOutlined } from "@ant-design/icons";
import type { TrangThaiTaiKhoan, VaiTro } from "@/shared/kieu-du-lieu";
import { NHAN_TRANG_THAI_TAI_KHOAN, NHAN_VAI_TRO } from "@/frontend/moduleC/tai-khoan/nhan";

/** Bộ lọc đang chọn — trùng tên tham số API / URL. null = Tất cả / không tìm. */
export type GiaTriBoLocTaiKhoan = {
  q: string | null;
  role: VaiTro | null;
  status: TrangThaiTaiKhoan | null;
};

export const BO_LOC_TRONG: GiaTriBoLocTaiKhoan = { q: null, role: null, status: null };

/** "" = Tất cả (Select không nhận value null cho 1 lựa chọn). */
const TAT_CA = "";

const LUA_CHON_VAI_TRO = [
  { value: TAT_CA, label: "Tất cả vai trò" },
  ...(Object.keys(NHAN_VAI_TRO) as VaiTro[]).map((vaiTro) => ({ value: vaiTro, label: NHAN_VAI_TRO[vaiTro].nhan })),
];

const LUA_CHON_TRANG_THAI = [
  { value: TAT_CA, label: "Tất cả trạng thái" },
  ...(Object.keys(NHAN_TRANG_THAI_TAI_KHOAN) as TrangThaiTaiKhoan[]).map((trangThai) => ({
    value: trangThai,
    label: NHAN_TRANG_THAI_TAI_KHOAN[trangThai].nhan,
  })),
];

type Props = {
  giaTri: GiaTriBoLocTaiKhoan;
  onDoi: (giaTriMoi: GiaTriBoLocTaiKhoan) => void;
};

export default function BoLocTaiKhoan({ giaTri, onDoi }: Props) {
  const { token } = theme.useToken();
  // Ô tìm giữ chữ đang gõ; chỉ báo lên trang khi Enter / bấm kính lúp (không gọi API mỗi phím).
  const [tuKhoa, setTuKhoa] = useState(giaTri.q ?? "");
  // URL đổi từ bên ngoài (Xóa bộ lọc, Back) → cập nhật lại ô tìm (cách React khuyên, không dùng effect)
  const [qTruoc, setQTruoc] = useState(giaTri.q);
  if (giaTri.q !== qTruoc) {
    setQTruoc(giaTri.q);
    setTuKhoa(giaTri.q ?? "");
  }

  return (
    <Flex
      wrap
      gap={8}
      align="center"
      style={{ marginBottom: 16, padding: 12, background: token.colorFillQuaternary, borderRadius: token.borderRadiusLG }}
    >
      <Input.Search
        placeholder="Tìm theo email hoặc họ tên"
        allowClear
        value={tuKhoa}
        onChange={(e) => setTuKhoa(e.target.value)}
        // Enter, bấm kính lúp, hoặc bấm nút xóa (×) → tìm lại
        onSearch={(chu) => onDoi({ ...giaTri, q: chu.trim() || null })}
        style={{ width: 300 }}
      />
      <Select<string>
        aria-label="Vai trò"
        options={LUA_CHON_VAI_TRO}
        value={giaTri.role ?? TAT_CA}
        onChange={(vaiTro) => onDoi({ ...giaTri, role: (vaiTro || null) as VaiTro | null })}
        style={{ width: 180 }}
      />
      <Select<string>
        aria-label="Trạng thái"
        options={LUA_CHON_TRANG_THAI}
        value={giaTri.status ?? TAT_CA}
        onChange={(trangThai) => onDoi({ ...giaTri, status: (trangThai || null) as TrangThaiTaiKhoan | null })}
        style={{ width: 180 }}
      />
      <Button icon={<ClearOutlined />} onClick={() => onDoi(BO_LOC_TRONG)}>
        Xóa bộ lọc
      </Button>
    </Flex>
  );
}
