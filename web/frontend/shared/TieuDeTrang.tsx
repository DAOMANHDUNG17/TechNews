"use client";

// Đầu trang dùng chung cho mọi trang Admin (W-UI) + logo TechNews.
//   <TieuDeTrang tieuDe="Quản lý bài viết" moTa="Tìm, lọc và mở bài để sửa" hanhDong={<Button type="primary">...</Button>} />
// Màu lấy từ theme (giao-dien.ts), không tự ghi mã màu.

import type { ReactNode } from "react";
import { Flex, Typography, theme } from "antd";
import { ReadOutlined } from "@ant-design/icons";

type Props = {
  tieuDe: ReactNode;
  /** 1 dòng chữ xám dưới tiêu đề. */
  moTa?: ReactNode;
  /** Bên cạnh tiêu đề: Tag trạng thái, "• Chưa lưu"... */
  phuTieuDe?: ReactNode;
  /** Nút bên phải (tự xuống dòng khi màn hẹp). */
  hanhDong?: ReactNode;
};

export default function TieuDeTrang({ tieuDe, moTa, phuTieuDe, hanhDong }: Props) {
  return (
    <Flex justify="space-between" align="flex-start" wrap gap={12} style={{ marginBottom: 20 }}>
      <Flex vertical gap={2} style={{ minWidth: 0 }}>
        <Flex align="center" gap={8} wrap>
          <Typography.Title level={4} style={{ margin: 0 }}>
            {tieuDe}
          </Typography.Title>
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
