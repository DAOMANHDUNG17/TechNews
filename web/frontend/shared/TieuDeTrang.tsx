"use client";

// Đầu trang dùng chung cho mọi trang Admin (W-UI) + logo TechNews.
//   <TieuDeTrang tieuDe="Quản lý bài viết" moTa="Tìm, lọc và mở bài để sửa" hanhDong={<Button type="primary">...</Button>} />
// Màu lấy từ theme (giao-dien.ts), không tự ghi mã màu.

import type { ReactNode } from "react";
import { Flex, Typography, theme } from "antd";
import { ReadOutlined } from "@ant-design/icons";
import { MAU } from "@/frontend/shared/giao-dien";

type Props = {
  tieuDe: ReactNode;
  /** 1 dòng chữ xám dưới tiêu đề. */
  moTa?: ReactNode;
  /** Bên cạnh tiêu đề: Tag trạng thái, "• Chưa lưu"... */
  phuTieuDe?: ReactNode;
  /** Nút bên phải (tự xuống dòng khi màn hẹp). */
  hanhDong?: ReactNode;
  /** Ô đếm nhỏ cạnh tiêu đề (vd. tổng số bài). Không truyền → không hiện. */
  soLuong?: number;
};

/** Ô đếm nhỏ cạnh tiêu đề (W-UI2, kiểu S-Link). */
export function OSoLuong({ soLuong }: { soLuong: number }) {
  const { token } = theme.useToken();
  return (
    <span
      style={{
        display: "inline-block",
        minWidth: 24,
        padding: "0 7px",
        lineHeight: "22px",
        textAlign: "center",
        fontSize: 13,
        fontWeight: 600,
        color: token.colorPrimary,
        background: MAU.chinhRatNhat,
        border: `1px solid ${token.colorPrimaryBorder}`,
        borderRadius: 6,
      }}
    >
      {soLuong}
    </span>
  );
}

/** Đầu trang: nằm thẳng trên nền xám (không trong thẻ). */
export default function TieuDeTrang({ tieuDe, moTa, phuTieuDe, hanhDong, soLuong }: Props) {
  return (
    <Flex justify="space-between" align="flex-start" wrap gap={12} style={{ marginBottom: 20 }}>
      <Flex vertical gap={2} style={{ minWidth: 0 }}>
        <Flex align="center" gap={10} wrap>
          <Typography.Title level={4} style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
            {tieuDe}
          </Typography.Title>
          {soLuong !== undefined && <OSoLuong soLuong={soLuong} />}
          {phuTieuDe}
        </Flex>
        {moTa && <Typography.Text type="secondary">{moTa}</Typography.Text>}
      </Flex>
      {hanhDong && (
        <Flex gap={8} wrap align="center">
          {hanhDong}
        </Flex>
      )}
    </Flex>
  );
}

/** Tiêu đề 1 khối trong trang, đặt NGOÀI thẻ, phía trên (W-UI2). */
export function DauMuc({ tieuDe, soLuong, hanhDong }: { tieuDe: ReactNode; soLuong?: number; hanhDong?: ReactNode }) {
  return (
    <Flex justify="space-between" align="center" wrap gap={12} style={{ marginBottom: 12 }}>
      <Flex align="center" gap={10}>
        <Typography.Title level={5} style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>
          {tieuDe}
        </Typography.Title>
        {soLuong !== undefined && <OSoLuong soLuong={soLuong} />}
      </Flex>
      {hanhDong && (
        <Flex gap={8} wrap align="center">
          {hanhDong}
        </Flex>
      )}
    </Flex>
  );
}

/** Logo: icon sách màu chính + "TechNews" 2 tông ("Tech" màu chữ thường, "News" màu chính). chiIcon = khi menu thu gọn. */
export function LogoTechNews({ chiIcon = false, coChu = 18 }: { chiIcon?: boolean; coChu?: number }) {
  const { token } = theme.useToken();
  return (
    <Flex align="center" justify="center" gap={10} style={{ whiteSpace: "nowrap" }}>
      <ReadOutlined style={{ color: token.colorPrimary, fontSize: coChu + 6 }} />
      {!chiIcon && (
        <span style={{ fontSize: coChu, fontWeight: 700, letterSpacing: "-0.2px", color: token.colorText }}>
          Tech<span style={{ color: token.colorPrimary }}>News</span>
        </span>
      )}
    </Flex>
  );
}
